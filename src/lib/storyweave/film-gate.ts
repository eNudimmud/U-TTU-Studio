// The same gate the studio uses before a take leaves. The French sentence stays
// in priseGate; StoryWeave classifies the result and translates it.

import type { Balance } from "../credits.ts";
import { priseGate, type TakeQuote } from "../render/billed-quote.ts";
import type { ShownCost } from "./cost.ts";

export type FilmBlock = "unreadable" | "empty" | "low" | "unmeasured";

export interface FilmFacts {
  allowed: boolean;
  block: FilmBlock | null;
  basis: "measured" | "billed" | "estimated" | "none";
  credits: number | null;
  ceiling: number | null;
}

function figures(quote: TakeQuote): Pick<FilmFacts, "basis" | "credits" | "ceiling"> {
  if (quote.source === "unmeasured") return { basis: "none", credits: null, ceiling: null };
  if (quote.source === "balance") {
    return { basis: "measured", credits: quote.credits, ceiling: quote.high ?? quote.credits };
  }
  if (quote.source === "billed") {
    return { basis: "billed", credits: quote.measure.credits, ceiling: quote.measure.creditsHigh };
  }
  return { basis: "estimated", credits: quote.estimate.credits, ceiling: quote.estimate.creditsHigh };
}

/** The price line, without a balance check. */
export function filmLabel(quote: TakeQuote): ShownCost {
  const price = figures(quote);
  if (price.basis === "none" || price.credits === null || price.ceiling === null) return { kind: "before-launch" };
  if (price.basis === "estimated") return { kind: "estimated", credits: price.credits, ceiling: price.ceiling };
  if (price.basis === "measured") return { kind: "measured", credits: price.credits, ceiling: price.ceiling };
  return { kind: "billed", credits: price.credits, ceiling: price.ceiling };
}

/** Allowed only when priseGate allows it. A null balance is unreadable, never a success. */
export function filmFacts(balance: Balance | null, quote: TakeQuote): FilmFacts {
  const price = figures(quote);
  if (quote.source === "unmeasured") return { allowed: false, block: "unmeasured", ...price };
  const gate = priseGate(balance, quote);
  if (gate.allowed) return { allowed: true, block: null, ...price };
  if (!balance) return { allowed: false, block: "unreadable", ...price };
  if (balance.credits <= 0) return { allowed: false, block: "empty", ...price };
  return { allowed: false, block: "low", ...price };
}
