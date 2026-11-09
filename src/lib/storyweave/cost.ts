// What a StoryWeave control may print. A missing or unmeasured figure is never
// shown as zero and never invented: the screen says the price comes before launch.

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

/** What the agent quote actually is. An unavailable basis stays a ceiling, not a fresh estimate. */
export function agentCost(
  quote: { estimatedCredits: number | null; uncertaintyCredits?: number | null; basis: string } | null | undefined,
  ceiling: number,
): ShownCost {
  if (!quote || quote.estimatedCredits === null || quote.basis === "unavailable") return { kind: "ceiling", credits: ceiling };
  const credits = Math.ceil(quote.estimatedCredits + (quote.uncertaintyCredits ?? 0));
  const high = Math.max(credits, ceiling);
  if (quote.basis === "measured_similar_job") return { kind: "measured", credits, ceiling: high };
  return { kind: "estimated", credits, ceiling: high };
}
