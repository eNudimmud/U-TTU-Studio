// The invented scene, kept in the browser. Old scenes stay valid. A bad record is ignored.

import { acceptCameras, type CinemaCamera } from "./cameras.ts";
import { acceptScene, type VolumeScene } from "./schema.ts";
import { acceptShots, type CinemaShot } from "./shots.ts";

export const BLOCKOUT_KEY = "u-ttu-blockout-v1";

export interface BlockoutFile {
  version: 1;
  scene: VolumeScene;
  cameras: CinemaCamera[];
  shots: CinemaShot[];
  savedAt?: string;
}

export function readBlockout(raw: string | null): BlockoutFile | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const record = data as { version?: unknown; scene?: unknown; cameras?: unknown; shots?: unknown; savedAt?: unknown };
  if (record.version !== 1) return null;
  const scene = acceptScene(JSON.stringify(record.scene ?? null));
  if (!scene.ok) return null;
  return {
    version: 1,
    scene: scene.scene,
    cameras: acceptCameras(record.cameras),
    shots: acceptShots(record.shots),
    ...(typeof record.savedAt === "string" ? { savedAt: record.savedAt } : {}),
  };
}

export function writeBlockout(storage: Pick<Storage, "setItem">, file: BlockoutFile): void {
  try {
    storage.setItem(BLOCKOUT_KEY, JSON.stringify(file));
  } catch {
    // A full disk leaves the previous record. The scene on screen is unchanged.
  }
}

export function clearBlockout(storage: Pick<Storage, "removeItem">): void {
  try {
    storage.removeItem(BLOCKOUT_KEY);
  } catch {
    // Nothing to clear.
  }
}
