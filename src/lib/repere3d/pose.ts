// Camera numbers the visitor can type, and a short path of keyframes for the free guide.

import { focalFor } from "./capture.ts";

export interface CameraNumbers {
  lat: number;
  lon: number;
  /** Degrees from north, clockwise. */
  heading: number;
  /** Degrees, 0 level, negative looks down. */
  tilt: number;
  /** 36×24 mm equivalent, from the vertical field of view. */
  focal: number;
  /** Metres above the ground under the camera. */
  height: number;
}

export interface CameraKey {
  lat: number;
  lon: number;
  heading: number;
  tilt: number;
  fov: number;
  height: number;
}

export type EaseName = "linear" | "easeIn" | "easeOut" | "easeInOut";

/** A key on a shot. `roll` is degrees of horizon roll (0 when omitted). `ease` eases toward the next key. */
export interface PathKey extends CameraKey {
  roll?: number;
  ease?: EaseName;
}

export const PATH_MAX = 8;
/** How long « Aperçu du trajet » plays the keys. The free guide uses the same length. */
export const PATH_SECONDS = 5;

function wrap(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function numbersFrom(view: { lat: number; lon: number; heading: number; pitch: number; height: number }, fov: number): CameraNumbers {
  const clamped = Math.max(10, Math.min(100, fov));
  return {
    lat: Math.round(view.lat * 1e6) / 1e6,
    lon: Math.round(view.lon * 1e6) / 1e6,
    heading: Math.round(wrap(view.heading) * 10) / 10,
    tilt: Math.round(view.pitch * 10) / 10,
    focal: focalFor(clamped),
    height: Math.round(Math.max(0, view.height) * 10) / 10,
  };
}

const EASES: readonly EaseName[] = ["linear", "easeIn", "easeOut", "easeInOut"];

function keptRoll(key: CameraKey): number | undefined {
  const roll = (key as PathKey).roll;
  return typeof roll === "number" && Number.isFinite(roll) ? roll : undefined;
}

export function pushKey(keys: readonly CameraKey[], key: CameraKey): PathKey[] {
  if (keys.length >= PATH_MAX) return [...keys];
  const next: PathKey = {
    lat: key.lat,
    lon: key.lon,
    heading: wrap(key.heading),
    tilt: key.tilt,
    fov: key.fov,
    height: key.height,
  };
  const roll = keptRoll(key);
  if (roll !== undefined) next.roll = roll;
  const ease = (key as PathKey).ease;
  if (ease && EASES.includes(ease)) next.ease = ease;
  return [...keys, next];
}

function lerpAngle(a: number, b: number, t: number): number {
  const delta = ((b - a + 540) % 360) - 180;
  return wrap(a + delta * t);
}

/** u is 0 at the first keyframe and 1 at the last. Heading takes the short way around. Linear, by key index. */
export function samplePath(keys: readonly CameraKey[], u: number): PathKey {
  if (keys.length === 0) throw new Error("empty");
  if (keys.length === 1) return keys[0];
  const span = Math.max(0, Math.min(1, u)) * (keys.length - 1);
  const index = Math.min(keys.length - 2, Math.floor(span));
  const t = span - index;
  const a = keys[index];
  const b = keys[index + 1];
  const pose: PathKey = {
    lat: a.lat + (b.lat - a.lat) * t,
    lon: a.lon + (b.lon - a.lon) * t,
    heading: lerpAngle(a.heading, b.heading, t),
    tilt: a.tilt + (b.tilt - a.tilt) * t,
    fov: a.fov + (b.fov - a.fov) * t,
    height: a.height + (b.height - a.height) * t,
  };
  const rollA = keptRoll(a);
  const rollB = keptRoll(b);
  if (rollA !== undefined || rollB !== undefined) pose.roll = (rollA ?? 0) + ((rollB ?? 0) - (rollA ?? 0)) * t;
  return pose;
}
