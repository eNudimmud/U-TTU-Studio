// Declared estimate_credits figures. Nothing here calls Comfy.

import { formatEstimate } from "../credits.ts";
import type { Locale } from "../i18n/config.ts";
import { readLocaleValue } from "../i18n/config.ts";
import { pricePhrase, type ModelPriceUnit } from "../outils/model-label.ts";
import { seedanceFormulaQuote } from "./seedance-shot.ts";
import { selectDefault, type WorkflowManifest } from "./schema.ts";

export interface WorkflowQuote {
  credits: number;
  high: number;
  unit: "run" | "second" | "image" | "layer" | "minute" | "frames";
}

function quantity(manifest: WorkflowManifest, values: Record<string, unknown>): number {
  const price = manifest.price;
  if (price.source !== "estimate_credits") return 1;
  const key = price.unit === "second" ? "seconds"
    : price.unit === "image" ? "images"
    : price.unit === "layer" ? "layers"
    : price.unit === "minute" ? "minutes"
    : price.unit === "frames" ? "frames"
    : "";
  const given = key ? values[key] : undefined;
  if (typeof given === "number" && Number.isFinite(given) && given > 0) return given;
  if (price.exampleQuantity && price.exampleQuantity > 0) return price.exampleQuantity;
  if (price.unit === "second") return 5;
  if (price.unit === "frames") return price.per ?? 1;
  return 1;
}

/** A select option can carry its own estimate. The open choice is the declared default. */
function optionRate(manifest: WorkflowManifest, values: Record<string, unknown>): { credits: number; high: number } | null {
  for (const input of manifest.inputs) {
    if (input.kind !== "select") continue;
    const raw = values[input.key];
    const chosen = typeof raw === "string" && raw ? raw : selectDefault(input);
    const option = input.options.find(item => item.value === chosen);
    if (!option || option.credits === undefined) continue;
    return { credits: option.credits, high: option.high ?? option.credits };
  }
  return null;
}

/** The figure a confirm dialog may authorize. Null when the inventory has no estimate. */
export function workflowQuote(manifest: WorkflowManifest, values: Record<string, unknown> = {}): WorkflowQuote | null {
  const price = manifest.price;
  if (price.source !== "estimate_credits") return null;
  const formula = seedanceFormulaQuote(manifest, values);
  if (formula) return { credits: formula.credits, high: formula.high, unit: "run" };
  const count = quantity(manifest, values);
  const blocks = price.unit === "frames" ? Math.max(1, Math.ceil(count / (price.per ?? 1))) : price.unit === "run" ? 1 : count;
  const plus = price.plus ?? 0;
  const rate = optionRate(manifest, values);
  const credits = Math.round(((rate?.credits ?? price.credits) * blocks + plus) * 100) / 100;
  const rateHigh = rate?.high ?? price.high ?? price.credits;
  const high = Math.round((rateHigh * (price.unit === "run" ? 1 : blocks) + plus) * 100) / 100;
  return { credits, high: Math.max(credits, high), unit: price.unit };
}

/** « ≈ 22.65–37.7 credits estimated »: the words agree with the top of the range. */
function rangeLabel(credits: number, high: number, locale: Locale): string {
  const low = formatEstimate(credits, locale);
  const top = formatEstimate(high, locale);
  return pricePhrase(high, "run", locale).replace(top, `${low}–${top}`);
}

function quantityChosen(manifest: WorkflowManifest, values: Record<string, unknown>): boolean {
  const price = manifest.price;
  if (price.source !== "estimate_credits") return false;
  const key = price.unit === "second" ? "seconds"
    : price.unit === "image" ? "images"
    : price.unit === "layer" ? "layers"
    : price.unit === "minute" ? "minutes"
    : price.unit === "frames" ? "frames"
    : "";
  const given = key ? values[key] : undefined;
  return typeof given === "number" && Number.isFinite(given) && given > 0;
}

/**
 * The line on a card. With no chosen length, a rate stays a rate (`per second`, `per image`).
 * Once a length or a count is set, and for every flat figure, the line is `≈ X credits estimated`.
 */
export function workflowPriceLabel(manifest: WorkflowManifest, values: Record<string, unknown> = {}, locale?: string): string | null {
  const price = manifest.price;
  if (price.source !== "estimate_credits") return null;
  const lang = readLocaleValue(locale);
  const quote = workflowQuote(manifest, values);
  if (!quote) return null;
  // Seedance shots show the formula's shown figure (« ≈ 701 credits estimated »). The ceiling stays on the quote.
  if (price.formula === "seedance") return pricePhrase(quote.credits, "run", lang);
  if (quote.high > quote.credits) return rangeLabel(quote.credits, quote.high, lang);
  if ((price.plus ?? 0) > 0) return pricePhrase(quote.credits, "run", lang);
  if (!quantityChosen(manifest, values) && (price.unit === "second" || price.unit === "image")) {
    const unit: ModelPriceUnit = price.unit;
    return pricePhrase(price.credits, unit, lang);
  }
  return pricePhrase(quote.credits, "run", lang);
}

/**
 * The line once a length is chosen. A per-second total names that length,
 * so « ≈ 105 credits estimated » cannot be read as a different price from the card's « per second » rate.
 */
export function workflowChosenLabel(manifest: WorkflowManifest, values: Record<string, unknown> = {}, locale?: string): string | null {
  const label = workflowPriceLabel(manifest, values, locale);
  if (!label) return null;
  const price = manifest.price;
  if (price.source !== "estimate_credits" || price.unit !== "second") return label;
  const seconds = values.seconds;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return label;
  return `${label} · ${Math.round(seconds)} s`;
}
