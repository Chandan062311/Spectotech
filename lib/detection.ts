import { DetectionPayload, AnimationType } from "./types";

type DetectionRule = {
  type: Exclude<AnimationType, "idle">;
  keywords: string[];
  baseScore: number;
  priority: number;
  reason: string;
};

const detectionRules: DetectionRule[] = [
  {
    type: "logical",
    keywords: [
      "seven",
      "proof",
      "theorem",
      "lemma",
      "therefore",
      "deduce",
      "axiom",
      "logical",
    ],
    baseScore: 84,
    priority: 3,
    reason:
      "Structured reasoning lexicon detected, aligning with the logical signature envelope.",
  },
  {
    type: "substitution",
    keywords: [
      "instead",
      "alias",
      "swap",
      "swapped",
      "replaced",
      "replace",
      "misattributed",
      "misattribute",
      "wrong",
      "incorrectly",
      "mistaken",
      "substitute",
      "entity",
      "person",
      "city",
    ],
    baseScore: 80,
    priority: 2,
    reason:
      "Entity replacement cues suggest the substitution signature with moderate spectral perturbation.",
  },
  {
    type: "semantic",
    keywords: [
      "semantic",
      "meaning",
      "context",
      "embedding",
      "similarity",
      "latent",
      "manifold",
      "alignment",
    ],
    baseScore: 78,
    priority: 1,
    reason:
      "Contextual semantics references point to smooth connectivity drift across layers.",
  },
  {
    type: "factual",
    keywords: [
      "data",
      "evidence",
      "measurement",
      "experiment",
      "dataset",
      "metric",
      "accuracy",
      "reported",
    ],
    baseScore: 76,
    priority: 0,
    reason:
      "Empirical vocabulary suggests stabilised low-frequency convergence consistent with factual mode.",
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function detectSignal(text: string): DetectionPayload {
  const tokens = tokenize(text);
  const normalized = text.toLowerCase();
  const uniqueTokens = new Set(tokens);

  let match: { rule: DetectionRule; keywords: string[] } | null = null;

  for (const rule of detectionRules) {
    const matches = rule.keywords.filter((keyword) =>
      uniqueTokens.has(keyword) || normalized.includes(keyword)
    );

    if (matches.length === 0) {
      continue;
    }

    if (
      match === null ||
      rule.priority > match.rule.priority ||
      (rule.priority === match.rule.priority && matches.length > match.keywords.length)
    ) {
      match = { rule, keywords: matches };
    }
  }

  if (!match) {
    const baselineScore = 64 + Math.min(8, Math.floor(tokens.length / 12));

    return {
      type: "semantic",
      score: baselineScore,
      reason:
        "No high-salience signatures detected; treating input as contextual/semantic analysis.",
      keywords: [],
    };
  }

  const variability = Math.min(6, Math.floor(tokens.length / 20));
  const score = Math.min(
    99,
    match.rule.baseScore + match.keywords.length * 3 + variability
  );

  const keywordLabel = match.keywords.length > 1 ? "tokens" : "token";
  const reason = `${match.rule.reason} Matched ${keywordLabel}: ${match.keywords.join(", ")}.`;

  return {
    type: match.rule.type,
    score,
    reason,
    keywords: match.keywords,
  };
}
