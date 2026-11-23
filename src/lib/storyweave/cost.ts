// What a StoryWeave control may print. A missing or unmeasured figure is never
// shown as zero and never invented: the screen says the price comes before launch.

import { ceil1, perMessageCeiling } from "../agent/uttu-comfy.ts";
import { directionRouterCredits } from "./direction-router.ts";

/**
 * One artistic text read on Router (GPT-6 Luna). The ceiling of the largest
 * direction body, at the conversation rate card. Not a second copy of the chat ceiling.
 */
export function directionReadCredits(): number {
  return directionRouterCredits();
}

/**
 * The figure a message shows once that read is counted.
 * Home, the Uttu line and the StoryWeave quote all use this number.
 */
export function messageCredits(k: Parameters<typeof perMessageCeiling>[0] = null): number {
  return ceil1(perMessageCeiling(k) + directionReadCredits());
}

export type CostLine = { kind: "estimated"; credits: number } | { kind: "before-launch" };

/** A positive finite number is an estimate. Anything else is not a price. */
export function costLine(credits: number | null | undefined): CostLine {
  if (typeof credits === "number" && Number.isFinite(credits) && credits > 0) return { kind: "estimated", credits };
  return { kind: "before-launch" };
}

export type ShownCost =
  | { kind: "ceiling"; credits: number }
  | { kind: "measured"; credits: number; ceiling: number }
  | { kind: "billed"; credits: number; ceiling: number }
  | { kind: "estimated"; credits: number; ceiling: number }
  | { kind: "before-launch" };

/**
 * What the agent quote shows. The direction read is part of the figure.
 * With no provider estimate, the message price is that figure and the ceiling
 * stays the approval cap.
 */
export function agentCost(
  quote: { estimatedCredits: number | null; uncertaintyCredits?: number | null; basis: string } | null | undefined,
  ceiling: number,
): ShownCost {
  const read = directionReadCredits();
  if (!quote || quote.estimatedCredits === null || quote.basis === "unavailable") {
    return { kind: "estimated", credits: messageCredits(null), ceiling };
  }
  const credits = ceil1(quote.estimatedCredits + (quote.uncertaintyCredits ?? 0) + read);
  const high = Math.max(credits, ceiling);
  if (quote.basis === "measured_similar_job") return { kind: "measured", credits, ceiling: high };
  return { kind: "estimated", credits, ceiling: high };
}
