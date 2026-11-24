// The name shown on « Model » and in « Change model ». The figure is the same quote the
// confirm button uses (outilQuote → credit catalogue, else the GPU row). No second price table.
// A per-second model with no length yet shows its rate; once a length, resolution or reference
// count changes the quote, the line shows that new figure.

import { creditIsSingular, formatEstimate } from "../credits.ts";
import { readLocaleValue, type Locale } from "../i18n/config.ts";
import { creditQuote } from "../router/catalog.ts";
import type { Outil } from "./catalogue.ts";
import { GENJUTSU_TEMPLATE, genjutsuQuote, genjutsuResolution, type GenjutsuResolution } from "./genjutsu.ts";
import { OUTIL_SECONDS, outilQuote, type MeshChoix } from "./quote.ts";
import type { FinaliserSource } from "../suite/quote.ts";
import { VEED_TEMPLATE, VEED_TIERS, veedQuote, type VeedChoix } from "./veed.ts";

export type ModelPriceUnit = "run" | "second" | "image";

export interface ModelPrice {
  credits: number;
  unit: ModelPriceUnit;
}

/** The options that already move a quote: length, resolution, reference pictures, and the rest. */
export interface ModelQuoteOptions {
  seconds?: number;
  fluidifier?: boolean;
  mesh?: MeshChoix;
  resolution?: GenjutsuResolution;
  doublage?: Partial<VeedChoix>;
  source?: FinaliserSource;
  prompt?: string;
  images?: number;
  /** Continue a shot: the source is already a Luma generation, so no seed clip is added. */
  luma?: boolean;
  /** Crowd: how many distinct voices. Absent uses 4. */
  crowdVoices?: number;
}

/** `one` is used where creditIsSingular says so: French below 2 (« 1,5 crédit »), English, German and Spanish for exactly 1. */
const PHRASE: Record<Locale, { one: string; other: string; second: string; image: string }> = {
  en: { one: "credit estimated", other: "credits estimated", second: "per second", image: "per image" },
  fr: { one: "crédit estimé", other: "crédits estimés", second: "par seconde", image: "par image" },
  de: { one: "Credit geschätzt", other: "Credits geschätzt", second: "pro Sekunde", image: "pro Bild" },
  es: { one: "crédito estimado", other: "créditos estimados", second: "por segundo", image: "por imagen" },
};

const near = (a: number, b: number) => Math.abs(a - b) < 0.06;

/** Per-second rate, read by asking the quote function for one second and for two. */
function perSecondRate(outil: Outil, options: ModelQuoteOptions): number | null {
  if (creditQuote(outil.id, { seconds: 1 })) {
    const shared = { prompt: options.prompt, sourceHeight: options.source?.height, images: options.images };
    const one = creditQuote(outil.id, { ...shared, seconds: 1 });
    const two = creditQuote(outil.id, { ...shared, seconds: 2 });
    if (one && two && two.credits > one.credits && near(two.credits, Math.round(one.credits * 200) / 100)) return one.credits;
  }
  if (outil.template === GENJUTSU_TEMPLATE) {
    const size = genjutsuResolution(options.resolution);
    const four = genjutsuQuote(4, size);
    const eight = genjutsuQuote(8, size);
    if (four && eight && eight.credits > four.credits) return Math.round((eight.credits - four.credits) / 4 * 100) / 100;
  }
  if (outil.template === VEED_TEMPLATE) {
    const asked = options.doublage?.tier;
    const tier = asked && (VEED_TIERS as readonly string[]).includes(asked) ? asked : undefined;
    const one = veedQuote(1, tier);
    const two = veedQuote(2, tier);
    if (one && two && two.credits > one.credits && near(two.credits, one.credits * 2)) return one.credits;
  }
  return null;
}

/**
 * The price written next to a model name. When the confirm quote exists, this is that figure.
 * Otherwise a per-second model shows its rate, and a per-length tool shows one block.
 */
export function modelPrice(outil: Outil, options: ModelQuoteOptions = {}): ModelPrice | null {
  const quote = outilQuote(outil, { ...options, crowdVoices: options.crowdVoices });
  if (quote) return { credits: quote.credits, unit: outil.sortie === "image" ? "image" : "run" };
  const rate = perSecondRate(outil, options);
  if (rate !== null) return { credits: rate, unit: "second" };
  if (outil.parTranche) {
    const block = outilQuote(outil, { ...options, seconds: OUTIL_SECONDS });
    if (block) return { credits: block.credits, unit: "run" };
  }
  return null;
}

/** « ≈ 14.77 credits estimated », or with « per second » / « per image ». English if the locale is unknown. */
export function pricePhrase(credits: number, unit: ModelPriceUnit, locale?: string): string {
  const lang = readLocaleValue(locale);
  const words = PHRASE[lang];
  const figure = `≈ ${formatEstimate(credits, lang)} ${creditIsSingular(credits, lang) ? words.one : words.other}`;
  if (unit === "second") return `${figure} ${words.second}`;
  if (unit === "image") return `${figure} ${words.image}`;
  return figure;
}

/** « Kling · ≈ 14.77 credits estimated ». The name alone when this model has no quote. */
export function modelPriceLabel(name: string, price: ModelPrice | null, locale?: string): string {
  if (!price) return name;
  return `${name} · ${pricePhrase(price.credits, price.unit, locale)}`;
}
