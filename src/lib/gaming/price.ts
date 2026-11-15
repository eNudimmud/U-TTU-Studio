import { formatEstimate } from "../credits.ts";
import { pricePhrase, type ModelPriceUnit } from "../outils/model-label.ts";
import type { WorkflowManifest } from "./types.ts";

const RATE: Record<string, ModelPriceUnit> = { run: "run", second: "second", image: "image" };

/** The figure on the card. A GPU tool never shows a credit line. A missing quote stays null. */
export function gamingQuote(manifest: WorkflowManifest): { low: number; high: number; unit: ModelPriceUnit } | null {
  if (manifest.billing === "gpu" || manifest.price.source !== "estimate_credits") return null;
  const unit = RATE[manifest.price.unit];
  if (!unit) return null;
  const high = manifest.price.high ?? manifest.price.credits;
  if (manifest.price.unit === "image" || manifest.price.unit === "second") {
    return { low: manifest.price.credits, high, unit };
  }
  const quantity = manifest.price.exampleQuantity ?? 1;
  return { low: manifest.price.credits * quantity, high: high * quantity, unit: "run" };
}

/** Reuses pricePhrase. A range is « ≈ low–high credits estimated ». */
export function gamingPriceLine(manifest: WorkflowManifest, locale?: string): string | null {
  const quote = gamingQuote(manifest);
  if (!quote) return null;
  const line = pricePhrase(quote.low, quote.unit, locale);
  if (quote.high <= quote.low) return line;
  const low = formatEstimate(quote.low, locale);
  const high = formatEstimate(quote.high, locale);
  const at = line.indexOf(low);
  if (at < 0) return line;
  return `${line.slice(0, at)}${low}–${high}${line.slice(at + low.length)}`;
}
