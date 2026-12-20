// Metres, degrees and snaps for a direct edit. The same rules apply to every scene.

import type { Volume, VolumeScene } from "./schema.ts";

export const METRE_MIN = 0.05;
export const METRE_MAX = 30;
export const GRID_STEP = 0.5;
export const DRAG_STEP = 0.25;
export const WALL_REACH = 0.15;
export const TURN_STEP = 15;
export const DISTANCE_MIN = 0.8;
export const DISTANCE_MAX = 60;

export interface SnapPoint {
  x: number;
  z: number;
}

interface Sized {
  id: string;
  kind: string;
  pos: readonly [number, number, number];
  size: readonly [number, number, number];
  rotY: number;
}

export function clampDistance(distance: number): number {
  if (!Number.isFinite(distance)) return 8;
  return Math.min(DISTANCE_MAX, Math.max(DISTANCE_MIN, distance));
}

export function clampMetres(value: number): number {
  if (!Number.isFinite(value)) return METRE_MIN;
  const rounded = Math.round(value * 100) / 100;
  return Math.min(METRE_MAX, Math.max(METRE_MIN, rounded));
}

/** Accepts a dot or a comma. Incomplete text stays uncommitted. */
export function parseMetres(text: string): number | null {
  const cleaned = text.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return clampMetres(Number(cleaned));
}

export function formatMetres(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(clampMetres(value));
}

export function snapDegrees(degrees: number, snap: boolean): number {
  if (!Number.isFinite(degrees)) return 0;
  const wrapped = ((degrees % 360) + 360) % 360;
  if (!snap) return Math.round(wrapped * 100) / 100;
  return (Math.round(wrapped / TURN_STEP) * TURN_STEP) % 360;
}

export function degreesOf(radians: number): number {
  if (!Number.isFinite(radians)) return 0;
  return snapDegrees((radians * 180) / Math.PI, false);
}

export function radiansOf(degrees: number): number {
  return (snapDegrees(degrees, false) * Math.PI) / 180;
}

export function snapStep(value: number, enabled: boolean): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 100) / 100;
  if (!enabled) return rounded;
  return Math.round(rounded / DRAG_STEP) * DRAG_STEP;
}

function wallFaces(wall: Sized): { axis: "x" | "z"; at: number }[] {
  const halfW = wall.size[0] / 2;
  const halfD = wall.size[2] / 2;
  const cos = Math.cos(wall.rotY);
  const sin = Math.sin(wall.rotY);
  const xs: number[] = [];
  const zs: number[] = [];
  for (const [lx, lz] of [[-halfW, -halfD], [halfW, -halfD], [halfW, halfD], [-halfW, halfD]] as const) {
    xs.push(wall.pos[0] + lx * cos - lz * sin);
    zs.push(wall.pos[2] + lx * sin + lz * cos);
  }
  return [
    { axis: "x", at: Math.min(...xs) },
    { axis: "x", at: Math.max(...xs) },
    { axis: "z", at: Math.min(...zs) },
    { axis: "z", at: Math.max(...zs) },
  ];
}

/** Grid first, then a wall face within 0.15 m wins. The piece edge meets the face. */
export function snapPoint(piece: Sized, x: number, z: number, others: readonly Sized[], grid: boolean): SnapPoint {
  let nextX = snapStep(x, grid);
  let nextZ = snapStep(z, grid);
  const halfW = piece.size[0] / 2;
  const halfD = piece.size[2] / 2;
  for (const wall of others) {
    if (wall.kind !== "wall" || wall.id === piece.id) continue;
    for (const face of wallFaces(wall)) {
      if (face.axis === "x") {
        if (Math.abs(nextX - halfW - face.at) <= WALL_REACH) nextX = face.at + halfW;
        else if (Math.abs(nextX + halfW - face.at) <= WALL_REACH) nextX = face.at - halfW;
      } else if (Math.abs(nextZ - halfD - face.at) <= WALL_REACH) nextZ = face.at + halfD;
      else if (Math.abs(nextZ + halfD - face.at) <= WALL_REACH) nextZ = face.at - halfD;
    }
  }
  return { x: Math.round(nextX * 100) / 100, z: Math.round(nextZ * 100) / 100 };
}

function clone(scene: VolumeScene): VolumeScene {
  return {
    label: scene.label,
    night: scene.night,
    volumes: scene.volumes.map(volume => ({ ...volume, pos: [...volume.pos] as Volume["pos"], size: [...volume.size] as Volume["size"] })),
  };
}

export function setMetres(scene: VolumeScene, id: string, field: "w" | "h" | "d" | "x" | "z", metres: number): VolumeScene {
  const next = clone(scene);
  const piece = next.volumes.find(volume => volume.id === id);
  if (!piece || piece.kind === "ground") return scene;
  const value = clampMetres(metres);
  if (field === "w") piece.size[0] = value;
  if (field === "h") piece.size[1] = value;
  if (field === "d") piece.size[2] = value;
  if (field === "x") piece.pos[0] = value;
  if (field === "z") piece.pos[2] = value;
  piece.pos[1] = 0;
  return next;
}

export function setFacing(scene: VolumeScene, id: string, degrees: number, snap: boolean): VolumeScene {
  const next = clone(scene);
  const piece = next.volumes.find(volume => volume.id === id);
  if (!piece || piece.kind === "ground") return scene;
  piece.rotY = radiansOf(snapDegrees(degrees, snap));
  piece.pos[1] = 0;
  return next;
}

export function duplicateVolume(scene: VolumeScene, id: string, grid: boolean): VolumeScene {
  const next = clone(scene);
  const piece = next.volumes.find(volume => volume.id === id);
  if (!piece || piece.kind === "ground") return scene;
  const copy: Volume = {
    ...piece,
    id: `${piece.id}-copy`,
    pos: [piece.pos[0] + GRID_STEP, 0, piece.pos[2]],
    size: [...piece.size] as Volume["size"],
  };
  let n = 2;
  while (next.volumes.some(volume => volume.id === copy.id)) {
    copy.id = `${piece.id}-copy-${n}`;
    n += 1;
  }
  const snapped = snapPoint(copy, copy.pos[0], copy.pos[2], next.volumes, grid);
  copy.pos = [snapped.x, 0, snapped.z];
  next.volumes = [...next.volumes, copy];
  return next;
}
