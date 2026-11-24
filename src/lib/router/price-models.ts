// Provider price formulas. Pure maths: no network, no catalog, no balance delta.
// Seedance 2.5 was checked against three 720p invoices (216 900 tokens, 418.85 credits)
// and against the Router's own min/max. Other tiers match those free quotes, not a second invoice.
// A guide shorter than 4 s is billed as 4 s. That floor is BytePlus's published "2–4 s" band.
// The exact cell is in a table that was not readable, so a guide under 4 s is still an assumption.

import { CREDITS_PER_USD } from "../credits.ts";

export { CREDITS_PER_USD };
/** Measured on the Router minimum and on gpt-image-2.6: provider USD × 1.43. */
export const COMFY_MARKUP = 1.43;
export const SEEDANCE_FPS = 24;
/** BytePlus bills a reference video as at least this many seconds. Unproven below 4 s. */
export const MIN_REF_SECONDS = 4;
/** The Router's unseen reference is the longest clip BytePlus accepts. */
export const SEEDANCE_MAX_REF_SECONDS = 30;
export const MARGIN_MIN = 0.01;
export const MARGIN_MAX = 0.15;
/** Until a real invoice exists for this setting. */
export const MARGIN_UNBILLED = 0.05;
export const DRIFT_WARN = 0.1;
/** A Router min/max tighter than this is one frame, not an unknown duration. */
export const WIDE_RANGE = 0.02;

export const SEEDANCE_MODEL = "byteplus/dreamina-seedance-2-5-260628";

export type SeedanceResolution = "480p" | "720p" | "1080p" | "4k";

/** Output pixels at 16:9. Other ratios at the same tier are almost the same count. */
const PIXELS: Record<SeedanceResolution, number> = {
  "480p": 854 * 480,
  "720p": 1280 * 720,
  "1080p": 1920 * 1080,
  "4k": 3840 * 2160,
};

const RATIO_FACTOR: Record<string, number> = {
  "16:9": 1,
  "9:16": 1,
  "1:1": 1,
  "4:3": 1.0063,
  "3:4": 1.0063,
  "21:9": 1.0049,
  "9:21": 1.0049,
};

/** USD per million tokens, without a reference video, then with one. */
const USD_PER_M: Record<SeedanceResolution, readonly [number, number]> = {
  "480p": [10.7, 6.4],
  "720p": [10.7, 6.4],
  "1080p": [11.7, 7],
  "4k": [4.7, 2.9],
};

/** Bria erase-in-video, cents per second. 4 s × this × 211 / 100 = 54.31 credits. */
export const BRIA_ERASE_CENTS_PER_SECOND = 6.435;
/** Bria video background, cents per second. 4 s × this × 211 / 100 = 42.20 credits. */
export const BRIA_BG_CENTS_PER_SECOND = 5;
export const BRIA_ERASE_MAX_SECONDS = 5;
export const BRIA_BG_MAX_SECONDS = 60;
/** MiniMax H3, 768P, no reference video: 9 cents a second, 94.95 credits for 5 s. */
export const MINIMAX_CENTS_PER_SECOND = 9;
/** BFL video-edit-v1. The catalogue's 45.25 credits is this rate for 5 s. No invoice yet. */
export const BFL_CREDITS_PER_SECOND = 9.05;

const round2 = (value: number) => Math.round(value * 100) / 100;

export function seedanceResolution(value: string | undefined): SeedanceResolution {
  const text = (value ?? "720p").trim().toLowerCase();
  if (text === "4k" || text === "2160p") return "4k";
  if (text === "480p" || text === "1080p" || text === "720p") return text;
  return "720p";
}

export interface SeedanceInput {
  outputSeconds: number;
  /** 0 means no reference video. A positive length is billed, and never under 4 s. */
  referenceSeconds?: number;
  resolution?: string;
  ratio?: string;
}

function perFrameTokens(resolution: SeedanceResolution, ratio: string | undefined): number {
  return PIXELS[resolution] * (RATIO_FACTOR[ratio ?? "16:9"] ?? 1) / 1024;
}

/** Output frames are 24×D+1. Reference frames are 24×max(guide, 4), or 0 when no video is sent. */
export function seedanceFrames(outputSeconds: number, referenceSeconds = 0): { output: number; reference: number } {
  const output = SEEDANCE_FPS * outputSeconds + 1;
  const reference = referenceSeconds > 0 ? SEEDANCE_FPS * Math.max(referenceSeconds, MIN_REF_SECONDS) : 0;
  return { output, reference };
}

export function seedanceTokens(input: SeedanceInput): number {
  const frames = seedanceFrames(input.outputSeconds, input.referenceSeconds ?? 0);
  return perFrameTokens(seedanceResolution(input.resolution), input.ratio) * (frames.output + frames.reference);
}

/**
 * Credits for one Seedance clip. 5 s at 720p with a 5 s guide is 418.85.
 * BytePlus tokens are (input video seconds + output video seconds) × pixels × 24 / 1024.
 * A reference audio is not in that sum, so it does not change this figure.
 */
export function seedanceCredits(input: SeedanceInput): number {
  const withVideo = (input.referenceSeconds ?? 0) > 0;
  const usdPerM = USD_PER_M[seedanceResolution(input.resolution)][withVideo ? 1 : 0] * COMFY_MARKUP;
  return round2(seedanceTokens(input) * usdPerM / 1e6 * CREDITS_PER_USD);
}

/**
 * Rebuild the quote from the Router's own min and max.
 * min is the output alone (24×D frames). max is the output (24×D+1) plus a 30 s reference (24×30+1).
 * The real guide length replaces that 30 s. A guide under 4 s still pays for 4 s.
 */
export function seedanceFromEnvelope(minCents: number, maxCents: number, outputSeconds: number, referenceSeconds: number, maxReferenceSeconds = SEEDANCE_MAX_REF_SECONDS): number {
  const outputFrames = SEEDANCE_FPS * outputSeconds;
  const perOutput = minCents / outputFrames;
  const perReference = (maxCents - perOutput * (outputFrames + 1)) / (SEEDANCE_FPS * maxReferenceSeconds + 1);
  const billedReference = referenceSeconds > 0 ? Math.max(referenceSeconds, MIN_REF_SECONDS) : 0;
  const cents = perOutput * (outputFrames + 1) + perReference * SEEDANCE_FPS * billedReference;
  return round2(cents * CREDITS_PER_USD / 100);
}

/** The formula's credits sit inside the Router range. Outside, the written prices are out of date. */
export function insideEnvelope(credits: number, minCents: number, maxCents: number): boolean {
  const low = Math.min(minCents, maxCents) * CREDITS_PER_USD / 100;
  const high = Math.max(minCents, maxCents) * CREDITS_PER_USD / 100;
  return credits >= low - 0.05 && credits <= high + 0.05;
}

export function isWideRange(minCents: number, maxCents: number): boolean {
  if (!(maxCents > minCents) || maxCents <= 0) return false;
  return (maxCents - minCents) / maxCents > WIDE_RANGE;
}

/**
 * What a blockout rebase should call. The guide length is its own argument:
 * it is not copied from the output length. 1080p uses 7.0 USD/M, 4k uses 2.9.
 * `credits` is the precise figure. `shown` is what the screen prints (rounded up).
 * `ceiling` is the hidden stop before any invoice (5% above the precise figure).
 */
export function seedanceBlockoutQuote(input: SeedanceInput): { credits: number; shown: number; ceiling: number; tokens: number } | null {
  if (!(input.outputSeconds > 0)) return null;
  const referenceSeconds = input.referenceSeconds ?? 0;
  if (referenceSeconds < 0) return null;
  const credits = seedanceCredits({ ...input, referenceSeconds });
  const tokens = Math.round(seedanceTokens({ ...input, referenceSeconds }));
  return {
    credits,
    shown: Math.ceil(credits - 1e-9),
    ceiling: Math.ceil(credits * (1 + MARGIN_UNBILLED) - 1e-9),
    tokens,
  };
}

export type BriaVideoKind = "erase" | "background";

export function briaVideoKind(model: string): BriaVideoKind | null {
  const id = model.toLowerCase();
  if (!id.includes("bria") || !id.includes("video")) return null;
  return id.includes("erase") ? "erase" : "background";
}

export function briaVideoCredits(kind: BriaVideoKind, seconds: number): number {
  const cap = kind === "erase" ? BRIA_ERASE_MAX_SECONDS : BRIA_BG_MAX_SECONDS;
  const rate = kind === "erase" ? BRIA_ERASE_CENTS_PER_SECOND : BRIA_BG_CENTS_PER_SECOND;
  const billed = Math.min(cap, Math.max(0, seconds));
  return round2(billed * rate * CREDITS_PER_USD / 100);
}

/** 5 s at 768P with no video is 94.95 credits. A reference video is not in this base. */
export function minimaxBaseCredits(outputSeconds: number): number {
  return round2(outputSeconds * MINIMAX_CENTS_PER_SECOND * CREDITS_PER_USD / 100);
}

/** GPT Image 2.6: 211 × 1.43 × (5·text + 8·input image + 30·output image) / 1e6. */
export function gptImageCredits(textTokens: number, inputImageTokens: number, outputImageTokens: number): number {
  const usd = (5 * textTokens + 8 * inputImageTokens + 30 * outputImageTokens) / 1e6;
  return round2(usd * COMFY_MARKUP * CREDITS_PER_USD);
}

/** The delivered clip is as long as the source. Price the guide, not a different output length. */
export function bflVideoEditCredits(guideSeconds: number): number {
  return round2(BFL_CREDITS_PER_SECOND * guideSeconds);
}

export interface PriceFacts {
  model?: string;
  outputSeconds?: number;
  /** Absent: the guide length is unknown. 0: no reference video. */
  referenceSeconds?: number;
  resolution?: string;
  ratio?: string;
  imageCount?: number;
  textTokens?: number;
  inputImageTokens?: number;
  outputImageTokens?: number;
  /** Quote of the same request with the unpriced part removed. */
  baseCredits?: number;
}

function isSeedance(model: string): boolean {
  return model.includes("seedance");
}

function isGptImage(model: string): boolean {
  return model.includes("gpt-image");
}

function isMinimax(model: string): boolean {
  return model.includes("minimax");
}

function isBflVideo(model: string): boolean {
  return model.includes("bfl") && model.includes("video-edit");
}

/** The written formula for this model, or nothing when a length it needs is missing. */
export function modelFormula(facts: PriceFacts): number | null {
  const model = (facts.model ?? "").toLowerCase();
  const output = facts.outputSeconds;
  if (isSeedance(model)) {
    if (!(output && output > 0) || facts.referenceSeconds == null || facts.referenceSeconds < 0) return null;
    return seedanceCredits({
      outputSeconds: output,
      referenceSeconds: facts.referenceSeconds,
      resolution: facts.resolution,
      ratio: facts.ratio,
    });
  }
  const bria = briaVideoKind(model);
  if (bria && output && output > 0) return briaVideoCredits(bria, output);
  if (isBflVideo(model)) {
    const guide = facts.referenceSeconds && facts.referenceSeconds > 0 ? facts.referenceSeconds : output;
    if (!(guide && guide > 0)) return null;
    return bflVideoEditCredits(guide);
  }
  if (isMinimax(model)) {
    if (typeof facts.baseCredits === "number" && facts.baseCredits >= 0) return round2(facts.baseCredits);
    if (output && output > 0) return minimaxBaseCredits(output);
    return null;
  }
  if (isGptImage(model)) {
    const text = facts.textTokens;
    const input = facts.inputImageTokens;
    const produced = facts.outputImageTokens;
    if (text == null || input == null || produced == null) return null;
    if (text < 0 || input < 0 || produced < 0) return null;
    return gptImageCredits(text, input, produced);
  }
  if (typeof facts.baseCredits === "number" && facts.baseCredits >= 0) return round2(facts.baseCredits);
  return null;
}

/**
 * Replace the Router's assumed duration with the length the studio measured.
 * Seedance prefers its own min/max. Bria and BFL use the per-second rate × the guide.
 */
export function rebuildRange(facts: PriceFacts, minCents: number, maxCents: number): number | null {
  const model = (facts.model ?? "").toLowerCase();
  const output = facts.outputSeconds;
  if (isSeedance(model) && output && output > 0 && facts.referenceSeconds && facts.referenceSeconds > 0) {
    return seedanceFromEnvelope(minCents, maxCents, output, facts.referenceSeconds);
  }
  const bria = briaVideoKind(model);
  if (bria && output && output > 0) return briaVideoCredits(bria, output);
  if (isBflVideo(model)) {
    const guide = facts.referenceSeconds && facts.referenceSeconds > 0 ? facts.referenceSeconds : output;
    if (guide && guide > 0) return bflVideoEditCredits(guide);
  }
  return null;
}

/** Worst observed |bill − estimate| / estimate, clamped. 5% when nothing has been billed yet. */
export function spendMargin(relativeErrors: readonly number[], hasInvoice: boolean): number {
  if (!hasInvoice) return MARGIN_UNBILLED;
  const worst = relativeErrors.reduce((max, error) => Math.max(max, error), 0);
  return Math.min(MARGIN_MAX, Math.max(MARGIN_MIN, worst));
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}
