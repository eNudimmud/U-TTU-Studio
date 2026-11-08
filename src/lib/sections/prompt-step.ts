// Which of the four recipe texts the current step asks for.
// Finish has none: it only improves a take that already exists.

import type { PromptUse } from "./styles.ts";

export function promptUseForStep(step: string | null): PromptUse | null {
  if (step === "finaliser") return null;
  if (step === "scene") return "set";
  if (step === "prise" || step === "montage") return "shoot";
  return "cast";
}
