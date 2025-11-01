import { readFile } from "node:fs/promises";
import path from "node:path";

type PaperChunk = {
  id: string;
  content: string;
  pages: number[];
  tokens: string[];
  contentLower: string;
};

type RetrievedChunk = {
  id: string;
  content: string;
  pages: number[];
  score: number;
};

const MAX_CHUNK_LENGTH = 900;

let cachedChunks: PaperChunk[] | null = null;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

function formatPages(pages: number[]): number[] {
  return Array.from(new Set(pages)).sort((a, b) => a - b);
}

async function loadPaperChunks(): Promise<PaperChunk[]> {
  if (cachedChunks) {
    return cachedChunks;
  }

  const paperPath = path.join(process.cwd(), "data", "graphsignal.txt");
  const raw = await readFile(paperPath, "utf8");
  const pages = raw.split("\f");

  const chunks: PaperChunk[] = [];
  let buffer = "";
  let bufferPages = new Set<number>();
  let chunkIndex = 0;

  const flush = () => {
    if (!buffer.trim()) {
      buffer = "";
      bufferPages = new Set<number>();
      return;
    }

    const content = buffer.trim();
    const tokens = tokenize(content);

    chunks.push({
      id: `chunk-${chunkIndex}`,
      content,
      pages: formatPages(Array.from(bufferPages)),
      tokens,
      contentLower: content.toLowerCase(),
    });

    chunkIndex += 1;
    buffer = "";
    bufferPages = new Set<number>();
  };

  pages.forEach((pageText, pageIndex) => {
    const pageNumber = pageIndex + 1;
    const paragraphs = pageText
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter((paragraph) => paragraph.length > 60);

    paragraphs.forEach((paragraph) => {
      if (!buffer) {
        buffer = paragraph;
        bufferPages.add(pageNumber);
        return;
      }

      const tentative = `${buffer}\n\n${paragraph}`;
      if (tentative.length > MAX_CHUNK_LENGTH) {
        flush();
        buffer = paragraph;
        bufferPages.add(pageNumber);
        return;
      }

      buffer = tentative;
      bufferPages.add(pageNumber);
    });
  });

  flush();

  cachedChunks = chunks;
  return chunks;
}

function scoreChunk(
  questionTokens: string[],
  chunkTokens: string[],
  chunkContentLower: string,
  questionLower: string
): number {
  if (questionTokens.length === 0 || chunkTokens.length === 0) {
    return 0;
  }

  const chunkTokenSet = new Set(chunkTokens);
  const queryTokenSet = new Set(questionTokens);

  let coverageHits = 0;
  queryTokenSet.forEach((token) => {
    if (chunkTokenSet.has(token)) {
      coverageHits += 1;
    }
  });

  const coverage = coverageHits / Math.max(queryTokenSet.size, 1);
  if (coverage === 0) {
    return 0;
  }

  let densityHits = 0;
  const overlapFrequencies = new Map<string, number>();

  chunkTokens.forEach((token) => {
    if (queryTokenSet.has(token)) {
      densityHits += 1;
      overlapFrequencies.set(token, (overlapFrequencies.get(token) ?? 0) + 1);
    }
  });

  const density = densityHits / chunkTokens.length;
  let repetitionBonus = 0;
  overlapFrequencies.forEach((value) => {
    if (value > 1) {
      repetitionBonus += Math.min(0.08, (value - 1) * 0.02);
    }
  });

  const questionBigrams: string[] = [];
  for (let index = 0; index < questionTokens.length - 1; index += 1) {
    const bigram = `${questionTokens[index]} ${questionTokens[index + 1]}`;
    if (bigram.trim().length > 3) {
      questionBigrams.push(bigram);
    }
  }

  let bigramBonus = 0;
  questionBigrams.forEach((bigram) => {
    if (chunkContentLower.includes(bigram)) {
      bigramBonus += 0.03;
    }
  });

  const phraseBonus = chunkContentLower.includes(questionLower) ? 0.12 : 0;

  return (
    coverage * 0.7 +
    Math.sqrt(Math.max(density, 0)) * 0.2 +
    repetitionBonus +
    Math.min(0.12, bigramBonus) +
    phraseBonus
  );
}

function ensureSelection(
  scored: RetrievedChunk[],
  allChunks: PaperChunk[],
  limit: number
): RetrievedChunk[] {
  if (scored.length >= limit) {
    return scored.slice(0, limit);
  }

  const fallbackChunks = allChunks
    .filter((chunk) => !scored.some((scoredChunk) => scoredChunk.id === chunk.id))
    .slice(0, limit - scored.length)
    .map((chunk) => ({
      id: chunk.id,
      content: chunk.content,
      pages: chunk.pages,
      score: 0,
    }));

  return [...scored, ...fallbackChunks];
}

export function formatPageRange(pages: number[]): string {
  if (pages.length === 0) {
    return "n/a";
  }

  const sorted = formatPages(pages);
  const ranges: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];

  for (let index = 1; index < sorted.length; index += 1) {
    const value = sorted[index];
    if (value === previous + 1) {
      previous = value;
      continue;
    }

    ranges.push(start === previous ? `${start}` : `${start}-${previous}`);
    start = value;
    previous = value;
  }

  ranges.push(start === previous ? `${start}` : `${start}-${previous}`);
  return ranges.join(", ");
}

export async function retrievePaperContext(
  question: string,
  limit = 3
): Promise<RetrievedChunk[]> {
  const chunks = await loadPaperChunks();
  const questionTokens = tokenize(question);
  const questionLower = question.toLowerCase();

  const scored = chunks
    .map((chunk) => ({
      id: chunk.id,
      content: chunk.content,
      pages: chunk.pages,
      score: scoreChunk(
        questionTokens,
        chunk.tokens,
        chunk.contentLower,
        questionLower
      ),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return ensureSelection(scored, chunks, limit);
}

export function buildContextBlock(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "";
  }

  return chunks
    .map((chunk, index) => {
      const pageLabel = formatPageRange(chunk.pages);
      return `Excerpt ${index + 1} (p. ${pageLabel}):\n${chunk.content}`;
    })
    .join("\n\n");
}

export type { RetrievedChunk };
