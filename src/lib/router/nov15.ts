// Bodies and quotes for the credits-only Router tools measured on 15 Nov 2026.
// No network. Comfy stays mocked in tests. Prices are the billed figures, not catalogue ceilings.

import type { RouterFiles } from "./catalog.ts";

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Bria erase-with-a-mask. The catalogue lists 12.07; the billed call was half of that. */
export const ERASE_MASK_CREDITS = 6.03;
/** Bria add, replace, restore, and virtual try-on. */
export const BRIA_OBJECT_CREDITS = 12.07;
/** Stability recolor, sketch, and in-this-style. */
export const STABILITY_CONTROL_CREDITS = 10.55;
/** Stability style transfer. */
export const STYLE_TRANSFER_CREDITS = 16.88;
/** Recraft vector title. Recraft's own credit field is not a Comfy credit count. */
export const VECTOR_CREDITS = 24.14;
/** Kling Omni, 3 s, std, sound off. */
export const OMNI_CREDITS = 53.17;
export const OMNI_SECONDS = "3";
/** Bria erase in a video, per second. The model keeps the first 5 s. */
export const VIDEO_ERASE_PER_SECOND = 13.58;
export const VIDEO_ERASE_MAX_SECONDS = 5;
/** Bria remove / green / replace a video background, per second. */
export const VIDEO_BG_PER_SECOND = 10.55;
export const VIDEO_BG_MAX_SECONDS = 60;
/** Stability point-aware 3D. Both sides of the still must be at least this many pixels. */
export const SPA3D_CREDITS = 8.44;
export const SPA3D_MIN_SIDE = 640;
/** Gemini Flash Lite describing one still. This run billed 0.08; the card quotes 0.1. */
export const DESCRIBE_MODEL = "vertexai/gemini-3.1-flash-lite";
export const DESCRIBE_CREDITS = 0.08;
export const DESCRIBE_HIGH = 0.1;
export const DESCRIBE_PROMPT = "Describe only what is visible in this picture, in four sentences.";

export const VIDEO_BG_COLORS = ["Black", "White", "Transparent"] as const;
export type VideoBgColor = (typeof VIDEO_BG_COLORS)[number];
export const GREEN_SHADES = ["broadcast_green", "chroma_green", "blue_screen"] as const;
export type GreenShade = (typeof GREEN_SHADES)[number];

const HTTPS = (value?: string) => (value?.startsWith("https://") ? value : "");

/** Stills that must be a Comfy-signed https URL. A data URI is refused. */
export const HTTPS_STILLS = new Set(["dec-structure", "ret-recolorier", "dec-croquis", "dec-style", "dec-transfert", "3d-point", "vid-omni", "vid-fond-remplacer"]);
/** A second still is required, as base64 (try-on) or as an https URL (style transfer, Omni). */
export const SECOND_STILLS = new Set(["cast-essayage", "dec-transfert", "vid-omni"]);
/** Clips that must already be a public https URL. */
export const HTTPS_VIDEOS = new Set(["vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer", "vid-blockout"]);

export function eraseMaskBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "", mask: input.mask ?? "" };
}

export function addObjectBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "", instruction: input.prompt.trim() };
}

export function replaceObjectBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "", instruction: input.prompt.trim() };
}

export function recolorBody(input: RouterFiles): Record<string, unknown> {
  return {
    image: HTTPS(input.imageUrl),
    select_prompt: (input.selectPrompt ?? "").trim(),
    prompt: input.prompt.trim(),
  };
}

export function restoreBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "" };
}

export function tryOnBody(input: RouterFiles): Record<string, unknown> {
  const body: Record<string, unknown> = {
    person_image: input.image ?? "",
    garment_images: input.image2 ? [input.image2] : [],
  };
  const instruction = input.prompt.trim();
  if (instruction) body.instruction = instruction;
  return body;
}

export function sketchBody(input: RouterFiles): Record<string, unknown> {
  const strength = input.controlStrength && input.controlStrength > 0 && input.controlStrength <= 1 ? input.controlStrength : 0.7;
  return { image: HTTPS(input.imageUrl), prompt: input.prompt.trim(), control_strength: strength };
}

export function styleBody(input: RouterFiles): Record<string, unknown> {
  const fidelity = input.fidelity !== undefined && input.fidelity >= 0 && input.fidelity <= 1 ? input.fidelity : 0.5;
  const ratio = input.ratio === "9:16" || input.ratio === "1:1" || input.ratio === "16:9" ? input.ratio : input.aspect === "vertical" ? "9:16" : "16:9";
  return { image: HTTPS(input.imageUrl), prompt: input.prompt.trim(), aspect_ratio: ratio, fidelity };
}

export function styleTransferBody(input: RouterFiles): Record<string, unknown> {
  const change = input.changeStrength && input.changeStrength >= 0.1 && input.changeStrength <= 1 ? input.changeStrength : 0.9;
  const body: Record<string, unknown> = {
    init_image: HTTPS(input.imageUrl),
    style_image: HTTPS(input.image2Url),
    change_strength: change,
    composition_fidelity: 0.9,
    style_strength: 1,
  };
  const prompt = input.prompt.trim();
  if (prompt) body.prompt = prompt;
  return body;
}

export function vectorTitleBody(input: RouterFiles): Record<string, unknown> {
  return { prompt: input.prompt.trim(), n: 1 };
}

export function omniBody(input: RouterFiles): Record<string, unknown> {
  const ratio = input.ratio === "9:16" || input.ratio === "1:1" ? input.ratio : input.aspect === "vertical" ? "9:16" : "16:9";
  return {
    prompt: input.prompt.trim(),
    aspect_ratio: ratio,
    duration: OMNI_SECONDS,
    mode: "std",
    sound: "off",
    image_list: [
      { image_url: HTTPS(input.imageUrl) },
      { image_url: HTTPS(input.image2Url) },
    ],
  };
}

/** First frame and optional last frame. Duration stays 4 s, the length this quote was billed at. */
export function veoInstance(input: RouterFiles, frame: string): Record<string, unknown> {
  const mime = input.mime?.startsWith("image/") ? input.mime : "image/jpeg";
  const lastMime = input.lastMime?.startsWith("image/") ? input.lastMime : mime;
  const instance: Record<string, unknown> = { prompt: input.prompt.trim() };
  if (input.image) instance.image = { bytesBase64Encoded: input.image, mimeType: mime };
  if (input.lastImage) instance.lastFrame = { bytesBase64Encoded: input.lastImage, mimeType: lastMime };
  return {
    instances: [instance],
    parameters: {
      durationSeconds: 4,
      aspectRatio: frame === "9:16" ? "9:16" : "16:9",
      resolution: "720p",
      generateAudio: false,
      sampleCount: 1,
    },
  };
}

export function videoEraseBody(input: RouterFiles): Record<string, unknown> {
  return { video: HTTPS(input.videoUrl), mask: HTTPS(input.maskUrl), auto_trim: true };
}

export function videoRemoveBgBody(input: RouterFiles): Record<string, unknown> {
  const color = (VIDEO_BG_COLORS as readonly string[]).includes(input.background ?? "") ? input.background : "Black";
  const transparent = color === "Transparent";
  return {
    video: HTTPS(input.videoUrl),
    background_color: color,
    output_container_and_codec: transparent ? "webm_vp9" : "mp4_h264",
  };
}

export function videoGreenBody(input: RouterFiles): Record<string, unknown> {
  const shade = (GREEN_SHADES as readonly string[]).includes(input.background ?? "") ? input.background : "broadcast_green";
  return { video: HTTPS(input.videoUrl), green_shade: shade, output_container_and_codec: "mp4_h264" };
}

export function videoReplaceBgBody(input: RouterFiles): Record<string, unknown> {
  return {
    video: HTTPS(input.videoUrl),
    background_url: HTTPS(input.imageUrl),
    output_container_and_codec: "mp4_h264",
  };
}

export function spa3dBody(input: RouterFiles): Record<string, unknown> {
  return {
    image: HTTPS(input.imageUrl),
    foreground_ratio: 1.3,
    remesh: "none",
    texture_resolution: 1024,
  };
}

export function describeStillBody(imageBase64: string, mime = "image/jpeg", prompt = DESCRIBE_PROMPT): Record<string, unknown> {
  const type = mime.startsWith("image/") ? mime : "image/jpeg";
  return {
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        { inlineData: { mimeType: type, data: imageBase64 } },
      ],
    }],
    generationConfig: { maxOutputTokens: 256, temperature: 0.2, responseModalities: ["TEXT"] },
  };
}

/** Gemini Flash Lite text. A reasoning block is not a description. */
export function readGeminiText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || !candidates[0] || typeof candidates[0] !== "object") return null;
  const parts = (candidates[0] as { content?: { parts?: unknown } }).content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts.map(part => (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string" ? (part as { text: string }).text : "")).join("").trim();
  return text || null;
}

const PER_SECOND: Record<string, { rate: number; cap: number }> = {
  "vid-effacer-video": { rate: VIDEO_ERASE_PER_SECOND, cap: VIDEO_ERASE_MAX_SECONDS },
  "vid-fond-video": { rate: VIDEO_BG_PER_SECOND, cap: VIDEO_BG_MAX_SECONDS },
  "vid-vert": { rate: VIDEO_BG_PER_SECOND, cap: VIDEO_BG_MAX_SECONDS },
  "vid-fond-remplacer": { rate: VIDEO_BG_PER_SECOND, cap: VIDEO_BG_MAX_SECONDS },
};

/** Duration × the billed per-second rate. No length yet: the card waits, so the catalogue ceiling is never shown. */
export function videoSecondsQuote(toolId: string, seconds?: number): { credits: number; high: number } | null {
  const row = PER_SECOND[toolId];
  if (!row) return null;
  if (!(seconds && seconds > 0)) return null;
  const credits = round2(row.rate * Math.min(row.cap, seconds));
  return { credits, high: credits };
}

export function isPerSecondVideo(toolId: string): boolean {
  return toolId in PER_SECOND;
}

/** Pixel size that puts both sides at `min` or above, keeping the frame. */
export function targetMinSide(width: number, height: number, min = SPA3D_MIN_SIDE): { width: number; height: number } | null {
  if (!(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) return null;
  if (width >= min && height >= min) return { width: Math.round(width), height: Math.round(height) };
  const scale = min / Math.min(width, height);
  return { width: Math.ceil(width * scale - 1e-9), height: Math.ceil(height * scale - 1e-9) };
}

/** File extension for a Router result. SVG and GLB stay themselves even when the URL has no extension. */
export function routerResultExtension(type: string, sortie: "image" | "video" | "audio" | "mesh", sniffed?: "svg" | "glb" | null): string {
  if (sniffed === "svg") return "svg";
  if (sniffed === "glb" || sortie === "mesh") return "glb";
  const mime = type.toLowerCase();
  if (mime.includes("svg")) return "svg";
  if (mime.includes("gltf")) return "glb";
  if (sortie === "video" || mime.startsWith("video/")) return mime.includes("webm") ? "webm" : "mp4";
  if (sortie === "audio") return mime.includes("wav") ? "wav" : "mp3";
  return "png";
}

/** GLB magic is `glTF`. An SVG body has no `.svg` in the Recraft URL. */
export function sniffRouterBytes(bytes: Uint8Array): "svg" | "glb" | null {
  if (bytes.length >= 4 && bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) return "glb";
  const text = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 240))).trimStart().toLowerCase();
  if (text.startsWith("<svg") || text.startsWith("<?xml") || text.startsWith("<!doctype svg")) return "svg";
  return null;
}
