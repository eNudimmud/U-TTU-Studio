// A cinema camera is not a volume. Old scenes stay valid because this list is a sibling of the scene.

import { z } from "zod";
import { ASPECTS, clampFocal, type AspectId, type SensorId } from "./lens.ts";
import { clampMetres, snapDegrees } from "./precision.ts";

const SENSORS = ["s35", "ff", "m43", "phone"] as const;

export interface CinemaCamera {
  id: string;
  name: string;
  pos: [number, number, number];
  yaw: number;
  pitch: number;
  roll: number;
  focalMm: number;
  sensor: SensorId;
  aspect: AspectId;
}

const cameraSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  pos: z.tuple([z.number(), z.number(), z.number()]),
  yaw: z.number(),
  pitch: z.number(),
  roll: z.number(),
  focalMm: z.number(),
  sensor: z.enum(SENSORS),
  aspect: z.enum(ASPECTS),
}).strict();

export function acceptCameras(raw: unknown): CinemaCamera[] {
  if (!Array.isArray(raw)) return [];
  const cameras: CinemaCamera[] = [];
  for (const item of raw) {
    const parsed = cameraSchema.safeParse(item);
    if (parsed.success) cameras.push(parsed.data);
  }
  return cameras;
}

interface Placed {
  kind: string;
  pos: readonly [number, number, number];
}

/** A new camera stands outside the pieces, at eye height, looking back at them. */
export function addCamera(cameras: readonly CinemaCamera[], volumes: readonly Placed[]): CinemaCamera[] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const volume of volumes) {
    if (volume.kind === "ground") continue;
    minX = Math.min(minX, volume.pos[0]);
    maxX = Math.max(maxX, volume.pos[0]);
    minZ = Math.min(minZ, volume.pos[2]);
    maxZ = Math.max(maxZ, volume.pos[2]);
  }
  if (!Number.isFinite(minX)) {
    minX = -1;
    maxX = 1;
    minZ = -1;
    maxZ = 1;
  }
  const span = Math.max(2, maxX - minX, maxZ - minZ);
  let massX = 0;
  let massY = 0;
  let massZ = 0;
  let count = 0;
  for (const volume of volumes) {
    if (volume.kind === "ground") continue;
    massX += volume.pos[0];
    massY += 0.9;
    massZ += volume.pos[2];
    count += 1;
  }
  const cx = count ? massX / count : (minX + maxX) / 2;
  const cy = count ? massY / count : 0.9;
  const cz = count ? massZ / count : (minZ + maxZ) / 2;
  let n = cameras.length + 1;
  let id = `cam-${n}`;
  while (cameras.some(camera => camera.id === id)) {
    n += 1;
    id = `cam-${n}`;
  }
  const turn = cameras.length * (35 * Math.PI) / 180;
  const dist = Math.max(span * 1.35, 7);
  const x = Math.round((cx + Math.sin(turn) * dist) * 100) / 100;
  const z = Math.round((cz + Math.cos(turn) * dist) * 100) / 100;
  const dx = cx - x;
  const dz = cz - z;
  const next: CinemaCamera = {
    id,
    name: String(n),
    pos: [x, 1.6, z],
    yaw: Math.atan2(dx, -dz),
    pitch: Math.atan2(cy - 1.6, Math.hypot(dx, dz)),
    roll: 0,
    focalMm: 35,
    sensor: "s35",
    aspect: "16:9",
  };
  return [...cameras, next];
}

function mapCamera(cameras: readonly CinemaCamera[], id: string, edit: (camera: CinemaCamera) => CinemaCamera): CinemaCamera[] {
  return cameras.map(camera => camera.id === id ? edit(camera) : camera);
}

export function moveCamera(cameras: readonly CinemaCamera[], id: string, x: number, z: number): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, pos: [x, camera.pos[1], z] }));
}

export function setCameraHeight(cameras: readonly CinemaCamera[], id: string, metres: number): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, pos: [camera.pos[0], clampMetres(metres), camera.pos[2]] }));
}

export function setCameraTilt(cameras: readonly CinemaCamera[], id: string, degrees: number): CinemaCamera[] {
  const clamped = Math.min(89, Math.max(-89, degrees));
  return mapCamera(cameras, id, camera => ({ ...camera, pitch: (clamped * Math.PI) / 180 }));
}

export function setCameraYaw(cameras: readonly CinemaCamera[], id: string, degrees: number): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, yaw: (degrees * Math.PI) / 180 }));
}

export function turnCamera(cameras: readonly CinemaCamera[], id: string, degrees: number, snap: boolean): CinemaCamera[] {
  return mapCamera(cameras, id, camera => {
    const next = snapDegrees((camera.yaw * 180) / Math.PI + degrees, snap);
    return { ...camera, yaw: (next * Math.PI) / 180 };
  });
}

export function setCameraFocal(cameras: readonly CinemaCamera[], id: string, focalMm: number): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, focalMm: clampFocal(focalMm) }));
}

export function setCameraSensor(cameras: readonly CinemaCamera[], id: string, sensor: SensorId): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, sensor }));
}

export function setCameraAspect(cameras: readonly CinemaCamera[], id: string, aspect: AspectId): CinemaCamera[] {
  return mapCamera(cameras, id, camera => ({ ...camera, aspect }));
}
