// Blockout → final render. Seedance 2.5 reference.
// The price is seedanceBlockoutQuote: the guide length is its own argument.
// No network. Comfy stays mocked in tests. The body never carries a model_provider field.
// A visitor card on Make a video. A send still needs blockoutReady.

import { spendAllowed } from "../creation/quotes.ts";
import { focalFor } from "../repere3d/capture.ts";
import { boussole } from "../repere3d/contexte.ts";
import { samplePath, type CameraKey } from "../repere3d/pose.ts";
import type { RouterFiles } from "./catalog.ts";
import { seedanceBlockoutQuote, seedanceResolution, type SeedanceResolution } from "./price-models.ts";

/** The paid test's bill for 5 s out + 5 s in at 720p. The screen prints the quote rounded up. */
export const BLOCKOUT_BILLED_CREDITS_5S_720 = 418.85;

export const BLOCKOUT_RESOLUTIONS = ["480p", "720p", "1080p", "4k"] as const;
export type BlockoutResolution = SeedanceResolution;
export const BLOCKOUT_LOOKS_MAX = 4;
export const BLOCKOUT_MODEL = "byteplus/dreamina-seedance-2-5-260628";
/** Dreamina Seedance 2.5 reference audio: wav or mp3, 2–30 s. The body sends one https URL. */
export const BLOCKOUT_AUDIO_MIN_SECONDS = 2;
export const BLOCKOUT_AUDIO_MAX_SECONDS = 30;

const FRAMES: readonly (readonly [string, number])[] = [
  ["16:9", 16 / 9], ["9:16", 9 / 16], ["1:1", 1], ["4:3", 4 / 3], ["3:4", 3 / 4], ["21:9", 21 / 9], ["9:21", 9 / 21],
];

export function isBlockoutResolution(value: string | undefined): value is BlockoutResolution {
  return (BLOCKOUT_RESOLUTIONS as readonly string[]).includes(value ?? "");
}

/** The frame the picture actually has. Null when the size is unknown. */
export function blockoutRatio(width: number, height: number): string | null {
  if (!(width > 0 && height > 0)) return null;
  const value = width / height;
  let best: readonly [string, number] = FRAMES[0];
  let gap = Number.POSITIVE_INFINITY;
  for (const item of FRAMES) {
    const next = Math.abs(item[1] - value);
    if (next < gap) { gap = next; best = item; }
  }
  return best[0];
}

/**
 * What the screen prints. Output length and guide length are separate.
 * Until the guide is measured, the quote assumes a guide of the same length
 * (the with-video rate, never the no-reference tariff). 5 s at 720p 16:9 is 419.
 */
export function blockoutShown(input: { outputSeconds?: number; referenceSeconds?: number; resolution?: string; ratio?: string }): number | null {
  if (!(input.outputSeconds && input.outputSeconds > 0)) return null;
  const referenceSeconds = input.referenceSeconds && input.referenceSeconds > 0 ? input.referenceSeconds : input.outputSeconds;
  return seedanceBlockoutQuote({
    outputSeconds: input.outputSeconds,
    referenceSeconds,
    resolution: input.resolution,
    ratio: input.ratio,
  })?.shown ?? null;
}

/** Integer seconds inside the 2–30 s window. A missing length stays missing. */
export function blockoutSeconds(raw: number | undefined): number | null {
  if (!(typeof raw === "number" && Number.isFinite(raw) && raw > 0)) return null;
  return Math.round(Math.min(30, Math.max(2, raw)));
}

export function blockoutResolution(value: string | undefined): BlockoutResolution {
  return seedanceResolution(value);
}

/** Nothing is sent without a public guide, a legal look count, both lengths and a confirm. */
export function blockoutReady(input: { video: boolean; looks: number; seconds?: number; referenceSeconds?: number; resolution?: string; ratio?: string; confirmed: boolean }): { ok: true } | { ok: false; reason: "video" | "looks" | "duration" | "confirm" } {
  if (!input.video) return { ok: false, reason: "video" };
  if (!Number.isInteger(input.looks) || input.looks < 0 || input.looks > BLOCKOUT_LOOKS_MAX) return { ok: false, reason: "looks" };
  // A price can assume the guide length. A send cannot: the guide has to be measured.
  if (!(input.referenceSeconds && input.referenceSeconds > 0)) return { ok: false, reason: "duration" };
  const shown = blockoutShown({ outputSeconds: input.seconds, referenceSeconds: input.referenceSeconds, resolution: input.resolution, ratio: input.ratio });
  if (shown === null) return { ok: false, reason: "duration" };
  if (!spendAllowed(shown, input.confirmed)) return { ok: false, reason: "confirm" };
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

function beats(keys: readonly CameraKey[], seconds: number, shots?: readonly BlockoutShot[]): string[] {
  if (shots && shots.length > 0) {
    const sum = shots.reduce((total, shot) => total + Math.max(0, shot.seconds), 0) || 1;
    let cursor = 0;
    return shots.map(shot => {
      const dur = seconds * (Math.max(0, shot.seconds) / sum);
      const end = cursor + dur;
      const first = shot.keys[0];
      const last = shot.keys[shot.keys.length - 1] ?? first;
      const line = first
        ? `${stamp(cursor)}–${stamp(end)} s: ${viewpoint(first)}.${travel(first, last)}`
        : `${stamp(cursor)}–${stamp(end)} s: The same place, held.`;
      cursor = end;
      return line;
    });
  }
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

/** One shot of a multi-shot guide. Dated as its own block in the prompt. */
export interface BlockoutShot {
  seconds: number;
  keys: readonly CameraKey[];
}

export function shotsFromCapture(meta: unknown): BlockoutShot[] | null {
  if (!meta || typeof meta !== "object") return null;
  const path = (meta as { path?: { shots?: unknown } }).path;
  if (!path || !Array.isArray(path.shots)) return null;
  const shots: BlockoutShot[] = [];
  for (const shot of path.shots) {
    if (!shot || typeof shot !== "object") continue;
    const seconds = (shot as { seconds?: unknown }).seconds;
    const keys = (shot as { keys?: unknown }).keys;
    if (!(typeof seconds === "number" && seconds > 0 && Array.isArray(keys) && keys.length > 0)) continue;
    shots.push({ seconds, keys: keys as CameraKey[] });
  }
  return shots.length ? shots : null;
}

export interface BlockoutPromptInput {
  keys: readonly CameraKey[];
  seconds: number;
  /** When present, one dated beat per shot. The flat `keys` path stays for a single move. */
  shots?: readonly BlockoutShot[];
  /** Place name, when the view has one. */
  place?: string;
  /** Look references already chosen, 0–4. */
  looks?: number;
  /** The visitor's own words, kept as they wrote them. */
  wish?: string;
  /** A music reference is present, so the brief names @audio_1. */
  audio?: boolean;
}

/** wav or mp3 only. A different audio MIME is refused even when the name ends in .mp3. */
export function blockoutAudioKind(type: string, name: string): "wav" | "mp3" | null {
  const mime = type.toLowerCase();
  if (mime.startsWith("audio/") && mime !== "audio/wav" && mime !== "audio/x-wav" && mime !== "audio/wave" && mime !== "audio/mpeg" && mime !== "audio/mp3") return null;
  if (mime === "audio/wav" || mime === "audio/x-wav" || mime === "audio/wave" || /\.wav$/i.test(name)) return "wav";
  if (mime === "audio/mpeg" || mime === "audio/mp3" || /\.mp3$/i.test(name)) return "mp3";
  return null;
}

/** Whether this track can be a reference_audio. An unmeasured length is left for the model to refuse. */
export function blockoutAudioReady(input: { type: string; name: string; seconds: number | null }): "ok" | "format" | "length" {
  if (!blockoutAudioKind(input.type, input.name)) return "format";
  if (input.seconds !== null && (input.seconds < BLOCKOUT_AUDIO_MIN_SECONDS || input.seconds > BLOCKOUT_AUDIO_MAX_SECONDS)) return "length";
  return "ok";
}

/** Format, length, then size. Checked before the paid dialog opens. */
export function blockoutMusicGate(input: { type: string; name: string; seconds: number | null; bytes: number }, maxBytes: number): "ok" | "format" | "length" | "size" {
  const ready = blockoutAudioReady(input);
  if (ready !== "ok") return ready;
  if (input.bytes > maxBytes) return "size";
  return "ok";
}

/** Smooth when the visitor allows motion. Instant when they asked for less motion. */
export function blockoutScrollBehavior(reduce: boolean): "auto" | "smooth" {
  return reduce ? "auto" : "smooth";
}

/**
 * English prompt for the reference task. What the finished picture shows.
 * @video_1 carries the camera and the layout. Each @image_n carries the look. @audio_1 is the music, when one was chosen.
 */
export function blockoutPrompt(input: BlockoutPromptInput): string {
  const seconds = blockoutSeconds(input.seconds) ?? 5;
  const looks = Math.max(0, Math.min(BLOCKOUT_LOOKS_MAX, Math.round(input.looks ?? 0)));
  const where = clean(input.place ?? "", 80) || "this place";
  const images = Array.from({ length: looks }, (_, index) => `@image_${index + 1} is the look`);
  const references = [`@video_1 is the camera and the layout`, ...images, ...(input.audio ? ["@audio_1 is the music"] : [])].join(". ") + ".";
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
    ...beats(input.keys, seconds, input.shots),
    "Camera. Follow the @video_1 trajectory exactly.",
    `Style. ${style}`,
    `Consistency. ${consistency}`,
  ].join("\n");
}

/** Seedance 2.5 reference body. Guide, looks and music are https URLs. generate_audio stays false: the model does not invent a soundtrack. */
export function blockoutBody(input: RouterFiles): Record<string, unknown> {
  const seconds = blockoutSeconds(input.seconds);
  const resolution = blockoutResolution(input.resolution);
  const known = FRAMES.some(([name]) => name === input.ratio);
  const ratio = known ? input.ratio : input.aspect === "vertical" ? "9:16" : "16:9";
  const looks = (input.lookUrls ?? []).filter(url => url.startsWith("https://")).slice(0, BLOCKOUT_LOOKS_MAX);
  const video = input.videoUrl?.startsWith("https://") ? input.videoUrl : "";
  const audio = input.audioUrl?.startsWith("https://") ? input.audioUrl : "";
  return {
    content: [
      { type: "text", text: input.prompt },
      { type: "video_url", role: "reference_video", video_url: { url: video } },
      ...looks.map(url => ({ type: "image_url", role: "reference_image", image_url: { url } })),
      ...(audio ? [{ type: "audio_url", role: "reference_audio", audio_url: { url: audio } }] : []),
    ],
    ...(seconds ? { duration: seconds } : {}),
    resolution,
    ratio,
    generate_audio: false,
    omni_reference_task_type: "reference",
  };
}
