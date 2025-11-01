// Legacy PDF classification support was removed to streamline deployment.
// This stub prevents import errors while signaling the feature is no longer available.

export type RemovedClassifier = never;

export function classifyDocument(): never {
  throw new Error("PDF classification is no longer supported in this build.");
}