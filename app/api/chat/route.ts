import { NextResponse } from "next/server";
import {
  buildContextBlock,
  formatPageRange,
  retrievePaperContext,
  type RetrievedChunk,
} from "@/lib/rag";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL ?? "deepseek/deepseek-chat";
const REFERER = process.env.OPENROUTER_SITE_URL ?? "http://localhost:3000";
const APP_TITLE = process.env.OPENROUTER_APP_TITLE ?? "GraphSignal Ops Deck";

function buildReferencePayload(chunks: RetrievedChunk[]) {
  return chunks.map((chunk, index) => ({
    id: chunk.id,
    label: `Excerpt ${index + 1}`,
    pages: chunk.pages,
    pageLabel: formatPageRange(chunk.pages),
    score: Number(chunk.score.toFixed(3)),
  }));
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body.question !== "string" || !body.question.trim()) {
      return NextResponse.json(
        { message: "Provide a non-empty question field in the request body." },
        { status: 400 }
      );
    }

    const question = body.question.trim();
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          message:
            "OpenRouter API key not configured. Add OPENROUTER_API_KEY to your .env.local file.",
        },
        { status: 503 }
      );
    }

    const contextChunks = await retrievePaperContext(question, 3);
    const contextBlock = buildContextBlock(contextChunks);

    const messages = [
      {
        role: "system",
        content:
          "You are an expert in graph signal processing assisting with hallucination detection research. Interpret the provided excerpts and answer with precise, referenced insights. Cite supporting passages with page markers like (p. 4-5). If the context does not contain the answer, state that explicitly.",
      },
      {
        role: "user",
        content: `Question: ${question}\n\nRelevant excerpts:\n${contextBlock}`,
      },
    ];

    const completionResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": REFERER,
        "X-Title": APP_TITLE,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages,
        temperature: 0.2,
        max_tokens: 800,
        top_p: 0.9,
      }),
    });

    if (!completionResponse.ok) {
      const errorPayload = await completionResponse.json().catch(() => null);
      const message =
        errorPayload?.error?.message ??
        errorPayload?.message ??
        `OpenRouter request failed with status ${completionResponse.status}`;

      return NextResponse.json({ message }, { status: completionResponse.status });
    }

    const data = (await completionResponse.json().catch(() => null)) as
      | {
          choices?: { message?: { content?: string } }[];
        }
      | null;

    const answer = data?.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      return NextResponse.json(
        { message: "OpenRouter response did not include an answer." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      answer,
      references: buildReferencePayload(contextChunks),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unexpected error while querying OpenRouter.",
      },
      { status: 500 }
    );
  }
}
