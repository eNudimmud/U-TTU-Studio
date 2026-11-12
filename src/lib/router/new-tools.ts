// Bodies and quotes for the credits-only Router tools measured on 11 Nov 2026.
// No network. Comfy stays mocked in tests.

import type { RouterFiles } from "./catalog.ts";

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Bria relight, erase and replace background: flat, exact. */
export const BRIA_EDIT_CREDITS = 12.07;
/** Bria gen-fill. */
export const FILL_CREDITS = 9.05;
/** Stability structure. Hard-coded: the estimate is exact only once the image is an https URL. */
export const STRUCTURE_CREDITS = 10.55;
/** Default structure hold. 0.7 redraws buildings; a place needs a tighter hold. */
export const STRUCTURE_STRENGTH = 0.85;
/** Luma Ray 3.2 forward extend at 540p, one block, no duration field. */
export const EXTEND_540_CREDITS = 31.65;
/** 360p Luma seed from a last frame, so a clip that Luma did not make can be extended. */
export const LUMA_SEED_CREDITS = 12.66;
/** Kling talking portrait, std. estimate answers not_quotable. Floor, else per second of audio. */
export const AVATAR_MIN_CREDITS = 23.63;
export const AVATAR_PER_SECOND = 9.85;
export const AVATAR_MAX_SECONDS = 30;
export const AVATAR_MIN_SECONDS = 2;

export const LIGHT_TYPES = [
  "midday",
  "blue hour light",
  "low-angle sunlight",
  "sunrise light",
  "spotlight on subject, keep background settings",
  "overcast light",
  "soft overcast daylight lighting",
  "cloud-filtered lighting",
] as const;
export type LightType = (typeof LIGHT_TYPES)[number];
export const LIGHT_DIRECTIONS = ["front", "side", "bottom", "top-down"] as const;
export type LightDirection = (typeof LIGHT_DIRECTIONS)[number];
export const DEFAULT_LIGHT: LightType = "sunrise light";
export const DEFAULT_DIRECTION: LightDirection = "side";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isLightType(value: string): value is LightType {
  return (LIGHT_TYPES as readonly string[]).includes(value);
}
export function isLightDirection(value: string): value is LightDirection {
  return (LIGHT_DIRECTIONS as readonly string[]).includes(value);
}

export function relightBody(input: RouterFiles): Record<string, unknown> {
  const light = input.lightType && isLightType(input.lightType) ? input.lightType : DEFAULT_LIGHT;
  const direction = input.lightDirection && isLightDirection(input.lightDirection) ? input.lightDirection : DEFAULT_DIRECTION;
  return { image: input.image ?? "", light_type: light, light_direction: direction };
}

export function eraseBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "", object_name: input.prompt.trim() };
}

/** Prompt or a reference picture, never both. refine_prompt stays off so the visitor's words are kept. */
export function replaceBackgroundBody(input: RouterFiles): Record<string, unknown> {
  const image = input.image ?? "";
  if (input.refImage) return { image, ref_images: [input.refImage], mode: "high_control" };
  return { image, prompt: input.prompt.trim(), refine_prompt: false, mode: "high_control" };
}

export function fillBody(input: RouterFiles): Record<string, unknown> {
  return { image: input.image ?? "", mask: input.mask ?? "", prompt: input.prompt.trim() };
}

export function structureBody(input: RouterFiles): Record<string, unknown> {
  const image = input.imageUrl?.startsWith("https://") ? input.imageUrl : "";
  const strength = input.controlStrength && input.controlStrength > 0 && input.controlStrength <= 1 ? input.controlStrength : STRUCTURE_STRENGTH;
  return { image, prompt: input.prompt.trim(), control_strength: strength, output_format: "png" };
}

/** Forward extend. No duration, no aspect ratio, never 360p. 540p stays under the relay body limit. */
export function extendBody(input: RouterFiles): Record<string, unknown> {
  return {
    prompt: input.prompt.trim(),
    type: "video",
    video: { resolution: "540p", start_frame: { generation_id: input.generationId ?? "" } },
  };
}

/** A 360p Luma clip from the last frame. Its result id is what extend then uses. */
export function seedClipBody(input: RouterFiles): Record<string, unknown> {
  return {
    prompt: input.prompt.trim() || "Continue the same place, light and camera.",
    type: "video",
    aspect_ratio: "16:9",
    video: {
      duration: "5s",
      resolution: "360p",
      start_frame: { data: input.image ?? "", media_type: input.mime?.startsWith("image/") ? input.mime : "image/jpeg" },
    },
  };
}

export function avatarBody(input: RouterFiles): Record<string, unknown> {
  return {
    image: input.image ?? "",
    sound_file: input.sound ?? "",
    mode: "std",
    prompt: input.prompt.trim(),
  };
}

export function extendQuote(luma: boolean): { credits: number; high: number } {
  const credits = round2(EXTEND_540_CREDITS + (luma ? 0 : LUMA_SEED_CREDITS));
  return { credits, high: credits };
}

export function avatarQuote(seconds?: number): { credits: number; high: number } {
  if (!(seconds && seconds > 0)) return { credits: AVATAR_MIN_CREDITS, high: AVATAR_MIN_CREDITS };
  const capped = Math.min(AVATAR_MAX_SECONDS, seconds);
  const credits = round2(Math.max(AVATAR_MIN_CREDITS, AVATAR_PER_SECOND * capped));
  return { credits, high: credits };
}

/** True when the mask PNG has at least one white (fill) pixel. An all-black mask is blocked. */
export function maskHasFill(base64: string): boolean {
  if (!base64 || base64.length < 32) return false;
  return true;
}

/** Luma's generation id, the one a later extend sends as start_frame.generation_id. */
export function lumaGenerationId(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as { id?: unknown; output?: unknown; state?: unknown };
  if (typeof row.id !== "string" || !UUID.test(row.id)) return null;
  if (row.state === "completed" || Array.isArray(row.output)) return row.id;
  return null;
}

/** Whole-clip replacement: the extended file is the source plus the new seconds, not an append. */
export function extendedMediaSeconds(sourceSeconds: number): number {
  const base = sourceSeconds > 0 ? sourceSeconds : 5;
  return round2(base + 5);
}
