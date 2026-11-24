// A silent H.264 MP4 of the 3D view, sized for a reference-video model.
// Loaded only when a guide is kept. The paid render never starts here.
//
// Provider floor (Seedance reference video): H.264, 24–60 fps, at least 407_696
// pixels a frame, 2–30 s. 1280×720 and 720×1280 are both 921_600 pixels.

import { PATH_SECONDS } from "./pose.ts";

export type GuideAspect = "16:9" | "9:16";

export const GUIDE_FPS = 24;
export const GUIDE_MIN_SECONDS = 2;
export const GUIDE_MAX_SECONDS = 30;
/** Pixels a reference-video model requires on every frame. */
export const GUIDE_MIN_PIXELS = 407_696;
/** The codec the file must be. Anything other than H.264 is refused. */
export const GUIDE_CODEC = "avc" as const;

/** 16:9 landscape. Kept as names the engine already imported. */
export const GUIDE_W = 1280;
export const GUIDE_H = 720;
/** Default length when the caller does not pass the path's own duration. */
export const GUIDE_SECONDS = PATH_SECONDS;

/**
 * SWISSIMAGE on the guide's ground, so the model sees real roofs and terrain
 * instead of a flat tint. The encode cost is the frame, not the texture; the
 * headless measure (scripts/mesures/guide-encode.mjs) stays well under a capture
 * the visitor already waits for, so the drape stays on unless a caller turns it off.
 */
export const GUIDE_PHOTO = true;

export function guideSize(aspect: GuideAspect = "16:9"): { width: number; height: number } {
  return aspect === "9:16" ? { width: 720, height: 1280 } : { width: GUIDE_W, height: GUIDE_H };
}

/** Path length forced into the 2–30 s window a reference video accepts. */
export function guideSeconds(raw: number): number {
  if (!Number.isFinite(raw)) return GUIDE_SECONDS;
  return Math.min(GUIDE_MAX_SECONDS, Math.max(GUIDE_MIN_SECONDS, raw));
}

/** Whole frames at GUIDE_FPS for a (clamped) duration. Integer seconds land on the second. */
export function guideFrameCount(seconds: number): number {
  return Math.round(guideSeconds(seconds) * GUIDE_FPS);
}

export function guidePixels(aspect: GuideAspect = "16:9"): number {
  const { width, height } = guideSize(aspect);
  return width * height;
}

export async function encodeGuide(input: {
  canvas: HTMLCanvasElement;
  frames: number;
  fps: number;
  draw(index: number): Promise<void>;
}): Promise<Blob> {
  const mediabunny = await import("mediabunny");
  const { width, height } = input.canvas;
  const codec = await mediabunny.getFirstEncodableVideoCodec([GUIDE_CODEC], { width, height }).catch(() => null);
  if (!codec) throw new Error("guide-unencodable");
  const target = new mediabunny.BufferTarget();
  const output = new mediabunny.Output({ format: new mediabunny.Mp4OutputFormat(), target });
  // Medium keeps roof edges readable. Low smeared the volumes the model has to follow.
  const picture = new mediabunny.CanvasSource(input.canvas, { codec, quality: mediabunny.QUALITY_MEDIUM });
  output.addVideoTrack(picture);
  await output.start();
  const frameDuration = 1 / input.fps;
  for (let index = 0; index < input.frames; index += 1) {
    await input.draw(index);
    await picture.add(index * frameDuration, frameDuration);
  }
  await output.finalize();
  if (!target.buffer) throw new Error("guide-empty");
  return new Blob([target.buffer], { type: "video/mp4" });
}
