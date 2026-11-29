// The text step returns only this JSON. The server accepts it after Zod, or it says so
// and leaves the scene untouched. No model name travels with the object.

import { z } from "zod";

export const volumeSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(80),
  kind: z.string().min(1).max(40),
  shape: z.string().min(1).max(40),
  pos: z.tuple([z.number(), z.number(), z.number()]),
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  rotY: z.number(),
}).strict();

export const sceneSchema = z.object({
  label: z.string().min(1).max(160),
  night: z.boolean(),
  volumes: z.array(volumeSchema).min(1).max(80),
}).strict();

export type Volume = z.infer<typeof volumeSchema>;
export type VolumeScene = z.infer<typeof sceneSchema>;

/**
 * The live text call is off. It would be billed on the visitor's account, and this
 * step has no measured credit figure, so the screen claims neither "free" nor a price.
 */
export const VOLUME_STEP_BILLED = false;
export const VOLUME_STEP_CREDITS = 0;

export type VolumeChange =
  | { type: "move"; kind: string; index: number; dir: "left" | "right" | "closer" | "farther" }
  | { type: "resize"; kind: string; index: number; dir: "bigger" | "smaller" }
  | { type: "add"; kind: string; index: number }
  | { type: "remove"; kind: string; index: number }
  | { type: "none" }
  | { type: "invalid" };

const STRUCTURAL = new Set(["ground", "wall", "railing", "parapet", "post"]);

export function isStructural(kind: string): boolean {
  return STRUCTURAL.has(kind);
}

/** Pieces Uttu lists. The floor, the rails and the walls of the place stay in the view. */
export function listedVolumes(scene: VolumeScene): Volume[] {
  return scene.volumes.filter(volume => {
    if (volume.kind === "ground" || volume.kind === "railing" || volume.kind === "parapet" || volume.kind === "post") return false;
    if (volume.kind === "wall" && volume.id.startsWith("shell-")) return false;
    return true;
  });
}

export function pieceIndex(scene: VolumeScene, volume: Volume): number {
  const same = scene.volumes.filter(item => item.kind === volume.kind);
  const at = same.findIndex(item => item.id === volume.id);
  return at < 0 ? 1 : at + 1;
}

export function acceptScene(raw: string): { ok: true; scene: VolumeScene } | { ok: false } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false };
  }
  const parsed = sceneSchema.safeParse(data);
  if (!parsed.success) return { ok: false };
  if (!parsed.data.volumes.some(volume => volume.kind === "ground")) return { ok: false };
  const ids = new Set(parsed.data.volumes.map(volume => volume.id));
  if (ids.size !== parsed.data.volumes.length) return { ok: false };
  return { ok: true, scene: parsed.data };
}
