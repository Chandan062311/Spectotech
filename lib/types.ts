export type AnimationType = "idle" | "logical" | "factual" | "semantic" | "substitution";

export type DetectionPayload = {
  type: AnimationType;
  score: number;
  reason: string;
  keywords: string[];
};
