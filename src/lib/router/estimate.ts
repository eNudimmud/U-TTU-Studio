// One number from a Router estimate. An exact quote is shown as given.
// A min/max range is rebuilt from the length the studio knows. The Router maximum
// is never the quote: for Seedance that maximum is 30 s of unseen reference video.
// Anything the Router will not price is the quote without that part, then the
// factor measured on the last five invoices for the same setting.

import { type CostRecord } from "../credits.ts";
import {
  DRIFT_WARN,
  insideEnvelope,
  isWideRange,
  median,
  modelFormula,
  rebuildRange,
  spendMargin,
  type PriceFacts,
} from "./price-models.ts";

export type { PriceFacts };

const round2 = (value: number) => Math.round(value * 100) / 100;
const LAST_RUNS = 5;

export interface RouterEstimate {
  credits?: unknown;
  amount?: unknown;
  min_amount_cents?: unknown;
  max_amount_cents?: unknown;
  status?: unknown;
  kind?: unknown;
  not_quotable?: unknown;
}

/** Setting key: model, resolution, ratio, output length, guide length rounded, image count. */
export function priceProfile(facts: PriceFacts): string {
  const model = (facts.model ?? "model").toLowerCase();
  const resolution = (facts.resolution ?? "na").toLowerCase();
  const ratio = facts.ratio ?? "na";
  const output = facts.outputSeconds && facts.outputSeconds > 0 ? String(Math.round(facts.outputSeconds * 10) / 10) : "na";
  const guide = facts.referenceSeconds && facts.referenceSeconds > 0 ? String(Math.round(facts.referenceSeconds)) : "0";
  const images = String(Math.max(0, Math.round(facts.imageCount ?? 0)));
  return [model, resolution, ratio, output, guide, images].join("|");
}

function asEstimate(payload: unknown): RouterEstimate | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as { estimate?: unknown };
  if (row.estimate && typeof row.estimate === "object") return row.estimate as RouterEstimate;
  const bare = payload as RouterEstimate;
  if ("credits" in bare || "amount" in bare || "min_amount_cents" in bare || "max_amount_cents" in bare || "status" in bare || "not_quotable" in bare) return bare;
  return null;
}

function finite(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function isNotQuotable(estimate: RouterEstimate | null): boolean {
  if (!estimate) return false;
  if (estimate.not_quotable === true) return true;
  const status = typeof estimate.status === "string" ? estimate.status : typeof estimate.kind === "string" ? estimate.kind : "";
  return status === "not_quotable";
}

/**
 * An exact Router figure, in credits. A wide min/max is not a figure: the maximum
 * would bill a reference the studio did not send. A lone maximum (no minimum) stays,
 * which is how a short voice quote is still 1.56.
 */
export function estimateCredits(payload: unknown): number | null {
  const estimate = asEstimate(payload);
  if (!estimate) return null;
  const credits = finite(estimate.credits);
  if (credits !== null) return round2(credits);
  const min = finite(estimate.min_amount_cents);
  const max = finite(estimate.max_amount_cents);
  if (min !== null && max !== null && isWideRange(min, max)) return null;
  if (max !== null) return round2(max * 2.11);
  if (min !== null) return round2(min * 2.11);
  const usd = finite(estimate.amount);
  if (usd !== null) return round2(usd * 211);
  return null;
}

export type QuoteSource = "exact" | "range" | "formula" | "partial" | "measured";

export type HonestQuote =
  | {
    stale: false;
    /** Precise credits after the invoice factor. */
    credits: number;
    /** What the screen prints. Exact quotes keep their cents. Every other quote rounds up. */
    displayed: number;
    /** Hidden spend stop. The paid button needs the balance to cover this. */
    ceiling: number;
    runs: number;
    basis: "first" | "measured";
    source: QuoteSource;
    profile: string;
    margin: number;
    /** The latest invoice for this setting was more than 10% off the figure shown. */
    drift: boolean;
  }
  | { stale: true; reason: "out-of-date"; profile: string };

export function quoteAllowsSpend(quote: HonestQuote | null): boolean {
  return Boolean(quote && !quote.stale);
}

function billedRuns(profile: string, records: readonly CostRecord[]): CostRecord[] {
  return records
    .filter(record => record.profile === profile && typeof record.shown === "number" && record.shown > 0 && typeof record.credits === "number" && record.credits >= 0)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-LAST_RUNS);
}

function settle(raw: number, source: QuoteSource, profile: string, records: readonly CostRecord[]): HonestQuote {
  const runs = billedRuns(profile, records);
  // A measured fallback is already the median bill. Multiplying by billed/shown would apply that bill twice.
  const factor = source === "measured" || runs.length === 0 ? 1 : median(runs.map(record => (record.credits as number) / (record.shown as number)));
  const credits = round2(raw * factor);
  const errors = runs.map(record => Math.abs((record.credits as number) - (record.shown as number)) / (record.shown as number));
  const margin = spendMargin(errors, runs.length > 0);
  const last = runs[runs.length - 1];
  const drift = Boolean(last && last.shown && Math.abs((last.credits as number) - last.shown) / last.shown > DRIFT_WARN);
  return {
    stale: false,
    credits,
    displayed: source === "exact" ? credits : Math.ceil(credits - 1e-9),
    ceiling: Math.ceil(credits * (1 + margin) - 1e-9),
    runs: runs.length,
    basis: runs.length > 0 ? "measured" : "first",
    source,
    profile,
    margin,
    drift,
  };
}

/**
 * The one quote the screen may show. Prefer the Router's own range, rebuilt with the
 * real guide, over the written formula. If that formula falls outside the range, the
 * prices are out of date: nothing is shown and the paid button stays off.
 */
export function honestQuote(payload: unknown, facts: PriceFacts, records: readonly CostRecord[] = []): HonestQuote | null {
  const profile = priceProfile(facts);
  const estimate = asEstimate(payload);
  if (isNotQuotable(estimate)) {
    const raw = modelFormula(facts);
    return raw === null ? null : settle(raw, "partial", profile, records);
  }
  const min = estimate ? finite(estimate.min_amount_cents) : null;
  const max = estimate ? finite(estimate.max_amount_cents) : null;
  const wide = min !== null && max !== null && isWideRange(min, max);
  if (wide && min !== null && max !== null) {
    const formula = modelFormula(facts);
    if (formula !== null && !insideEnvelope(formula, min, max)) {
      return { stale: true, reason: "out-of-date", profile };
    }
    const rebuilt = rebuildRange(facts, min, max);
    if (rebuilt !== null) return settle(rebuilt, "range", profile, records);
    if (formula !== null) return settle(formula, "formula", profile, records);
    const runs = billedRuns(profile, records);
    if (runs.length) return settle(median(runs.map(record => record.credits as number)), "measured", profile, records);
    return null;
  }
  const exact = estimate ? estimateCredits(payload) : null;
  if (exact !== null) return settle(exact, "exact", profile, records);
  const formula = modelFormula(facts);
  return formula === null ? null : settle(formula, "formula", profile, records);
}
