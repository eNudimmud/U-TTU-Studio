// Blockout → final render. Seedance 2.5 reference, measured 2026-11-23.
// No network. Comfy stays mocked in tests. The body never carries a model_provider field.
// Not a visitor card: the sheet comes later. A send still needs blockoutReady.

import { spendAllowed } from "../creation/quotes.ts";
import { focalFor } from "../repere3d/capture.ts";
import { boussole } from "../repere3d/contexte.ts";
import { samplePath, type CameraKey } from "../repere3d/pose.ts";
import type { RouterFiles } from "./catalog.ts";

/** 5 s of output plus 5 s of input at 720p billed 216_900 tokens. */
export const BLOCKOUT_TOKENS_PER_SECOND_720 = 21_690;
/** What that token count was priced at. 211 credits = 1 USD. */
export const BLOCKOUT_USD_PER_MILLION_TOKENS = 9.15;
export const BLOCKOUT_CREDITS_PER_USD = 211;
/** The paid test's bill for that 10 s of 720p video. The formula lands at 418.76. */
export const BLOCKOUT_BILLED_CREDITS_5S_720 = 418.85;

export const BLOCKOUT_RESOLUTIONS = ["480p", "720p", "1080p"] as const;
export type BlockoutResolution = (typeof BLOCKOUT_RESOLUTIONS)[number];
export const BLOCKOUT_LOOKS_MAX = 4;
export const BLOCKOUT_MODEL = "byteplus/dreamina-seedance-2-5-260628";

const HEIGHT: Record<BlockoutResolution, number> = { "480p": 480, "720p": 720, "1080p": 1080 };
const round2 = (value: number) => Math.round(value * 100) / 100;

export function isBlockoutResolution(value: string | undefined): value is BlockoutResolution {
  return (BLOCKOUT_RESOLUTIONS as readonly string[]).includes(value ?? "");
}

/** Integer seconds inside the 2–30 s window. A missing length stays missing. */
export function blockoutSeconds(raw: number | undefined): number | null {
  if (!(typeof raw === "number" && Number.isFinite(raw) && raw > 0)) return null;
  return Math.round(Math.min(30, Math.max(2, raw)));
}

export function blockoutResolution(value: string | undefined): BlockoutResolution {
  return isBlockoutResolution(value) ? value : "720p";
}

/** Tokens of the output clip plus the guide, scaled from the 720p measure by pixel area. */
export function blockoutTokens(seconds: number, resolution: BlockoutResolution = "720p"): number {
  const span = (blockoutSeconds(seconds) ?? 0) * 2;
  const height = HEIGHT[resolution];
  return Math.round(BLOCKOUT_TOKENS_PER_SECOND_720 * span * height * height / (720 * 720));
}

/**
 * Measured rate: tokens × 9.15 USD / million × 211 credits / USD.
 * 5 s at 720p (guide of the same length) is 418.76 credits. No length: no quote.
 */
export function blockoutQuote(options: { seconds?: number; resolution?: string } = {}): { credits: number; high: number; tokens: number } | null {
  const seconds = blockoutSeconds(options.seconds);
  if (seconds === null) return null;
  const tokens = blockoutTokens(seconds, blockoutResolution(options.resolution));
  const credits = round2(tokens * BLOCKOUT_USD_PER_MILLION_TOKENS / 1_000_000 * BLOCKOUT_CREDITS_PER_USD);
  return { credits, high: credits, tokens };
}

/** Nothing is sent without a public guide, a legal look count, a real quote and a confirm. */
export function blockoutReady(input: { video: boolean; looks: number; seconds?: number; resolution?: string; confirmed: boolean }): { ok: true } | { ok: false; reason: "video" | "looks" | "duration" | "confirm" } {
  if (!input.video) return { ok: false, reason: "video" };
  if (!Number.isInteger(input.looks) || input.looks < 0 || input.looks > BLOCKOUT_LOOKS_MAX) return { ok: false, reason: "looks" };
  const quote = blockoutQuote({ seconds: input.seconds, resolution: input.resolution });
  if (!quote) return { ok: false, reason: "duration" };
  if (!spendAllowed(quote.credits, input.confirmed)) return { ok: false, reason: "confirm" };
  return { ok: true };
}

function clean(text: string, max = 400): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

function stamp(seconds: number): string {
  const rounded = Math.round(seconds * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** What the frame shows. The viewpoint, not the device (smart-prompting). */
function viewpoint(pose: CameraKey): string {
  const eye = pose.height <= 3
    ? "Seen from street level at eye height"
    : `Seen from about ${Math.round(pose.height)} m above the ground`;
  const focal = focalFor(pose.fov);
  const field = focal <= 24 ? "a wide view" : focal <= 55 ? "a natural view" : "a tight, compressed view";
  const tilt = Math.round(pose.tilt);
  const tiltText = tilt === 0 ? "with a level horizon" : tilt < 0 ? `looking ${-tilt}° down` : `looking ${tilt}° up`;
  return `${eye}, facing ${boussole(pose.heading)}, ${field}, ${tiltText}`;
}

function travel(a: CameraKey, b: CameraKey): string {
  const bits: string[] = [];
  if (Math.abs(b.height - a.height) >= 0.5) bits.push(b.height > a.height ? "the view rises" : "the view descends");
  const turn = Math.abs(((b.heading - a.heading + 540) % 360) - 180);
  if (turn >= 8) bits.push(`the view turns toward ${boussole(b.heading)}`);
  if (Math.abs(b.tilt - a.tilt) >= 3) bits.push(b.tilt < a.tilt ? "the view tilts down" : "the view tilts up");
  return bits.length ? ` ${bits[0].charAt(0).toUpperCase()}${bits[0].slice(1)}${bits.length > 1 ? `, ${bits.slice(1).join(", ")}` : ""}.` : "";
}

function beats(keys: readonly CameraKey[], seconds: number): string[] {
  if (keys.length === 0) return [`0–${stamp(seconds)} s: The same place, held.`];
  const span = Math.max(1, keys.length - 1);
  const lines: string[] = [];
  for (let i = 0; i < span; i += 1) {
    const a = samplePath(keys, i / span);
    const b = samplePath(keys, (i + 1) / span);
    lines.push(`${stamp(seconds * i / span)}–${stamp(seconds * (i + 1) / span)} s: ${viewpoint(a)}.${travel(a, b)}`);
  }
  return lines;
}

export interface BlockoutPromptInput {
  keys: readonly CameraKey[];
  seconds: number;
  /** Place name, when the view has one. */
  place?: string;
  /** Look references already chosen, 0–4. */
  looks?: number;
  /** The visitor's own words, kept as they wrote them. */
  wish?: string;
}

/**
 * English prompt for the reference task. What the finished picture shows.
 * @video_1 carries the camera and the layout. Each @image_n carries the look.
 */
export function blockoutPrompt(input: BlockoutPromptInput): string {
  const seconds = blockoutSeconds(input.seconds) ?? 5;
  const looks = Math.max(0, Math.min(BLOCKOUT_LOOKS_MAX, Math.round(input.looks ?? 0)));
  const where = clean(input.place ?? "", 80) || "this place";
  const images = Array.from({ length: looks }, (_, index) => `@image_${index + 1} is the look`);
  const references = [`@video_1 is the camera and the layout`, ...images].join(". ") + ".";
  const wish = clean(input.wish ?? "");
  const summary = `A photoreal view of ${where}, the same buildings and ground as @video_1${looks ? ", in the look of the reference images" : ""}.${wish ? ` ${wish}` : ""}`;
  const subject = `${where}, as it really looks. The buildings hold their count, their places and their roof shapes.`;
  const style = looks
    ? "Photoreal. The light and the materials are those of the reference images, and the place as it really looks."
    : "Photoreal, the place as it really looks.";
  const consistency = looks
    ? "Building count, placement and roof shapes stay those of @video_1 and the image references."
    : "Building count, placement and roof shapes stay those of @video_1.";
  return [
    `References. ${references}`,
    `Summary. ${summary}`,
    `Subject. ${subject}`,
    ...beats(input.keys, seconds),
    "Camera. Follow the @video_1 trajectory exactly.",
    `Style. ${style}`,
    `Consistency. ${consistency}`,
  ].join("\n");
}

/** Seedance 2.5 reference body. The guide is an https URL. Look images are too. No audio. */
export function blockoutBody(input: RouterFiles): Record<string, unknown> {
  const seconds = blockoutSeconds(input.seconds) ?? 5;
  const resolution = blockoutResolution(input.resolution);
  const ratio = input.ratio === "9:16" || input.aspect === "vertical" ? "9:16" : "16:9";
  const looks = (input.lookUrls ?? []).filter(url => url.startsWith("https://")).slice(0, BLOCKOUT_LOOKS_MAX);
  const video = input.videoUrl?.startsWith("https://") ? input.videoUrl : "";
  return {
    content: [
      { type: "text", text: input.prompt },
      { type: "video_url", role: "reference_video", video_url: { url: video } },
      ...looks.map(url => ({ type: "image_url", role: "reference_image", image_url: { url } })),
    ],
    duration: seconds,
    resolution,
    ratio,
    generate_audio: false,
    omni_reference_task_type: "reference",
  };
}
