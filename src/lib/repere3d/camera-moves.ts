// Camera moves on the place already loaded in Repérage. Pure: no React, no engine, no network.
// Offsets are metres in the local frame, then converted with LocalFrame. No second projection.

import { focalFor, fovFor } from "./capture.ts";
import { LocalFrame, headingOf } from "./geo.ts";
import { GUIDE_MAX_SECONDS, GUIDE_MIN_SECONDS } from "./guide-video.ts";
import { pushKey, type CameraKey, type EaseName, type PathKey } from "./pose.ts";

export type { EaseName, PathKey };

export const MOVE_IDS = ["pan", "tilt", "orbit", "push", "truck", "crane", "pedestal", "zoom", "dollyZoom", "dutch"] as const;
export type MoveId = (typeof MOVE_IDS)[number];

export const MOVE_LIMITS: Record<MoveId, { min: number; max: number; step: number; amount: number }> = {
  pan: { min: -360, max: 360, step: 1, amount: 45 },
  tilt: { min: -89, max: 89, step: 1, amount: 20 },
  orbit: { min: -720, max: 720, step: 1, amount: 90 },
  push: { min: -40, max: 40, step: 0.1, amount: 2 },
  truck: { min: -40, max: 40, step: 0.1, amount: 2 },
  crane: { min: -40, max: 40, step: 0.1, amount: 2 },
  pedestal: { min: -40, max: 40, step: 0.1, amount: 1.5 },
  zoom: { min: 8, max: 300, step: 1, amount: 85 },
  dollyZoom: { min: -40, max: 40, step: 0.1, amount: 3 },
  dutch: { min: -180, max: 180, step: 1, amount: 15 },
};

/** Optional rise on an orbit, metres. Default 0. */
export const ORBIT_RISE = { min: -30, max: 30, step: 0.1, amount: 0 };

export const SHOT_MAX = 6;
export const SHOT_SECONDS = 5;
export const TIMELINE_MAX_SECONDS = GUIDE_MAX_SECONDS;
export const TIMELINE_MIN_EXPORT = GUIDE_MIN_SECONDS;

/** How far a level camera's aim sits when the ray never meets the ground. Same stand-off the view uses. */
const LEVEL_AIM = 40;
const AIM_GAP = 0.4;

export interface Shot {
  id: string;
  name: string;
  seconds: number;
  keys: PathKey[];
}

export interface CameraTimeline {
  shots: Shot[];
}

export type TimelineEdit =
  | { ok: true; timeline: CameraTimeline; activeId: string | null }
  | { ok: false; reason: "count" | "length" };

export function easeUnit(ease: EaseName | undefined, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  if (ease === "easeIn") return u * u * u;
  if (ease === "easeOut") return 1 - (1 - u) ** 3;
  if (ease === "easeInOut") return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
  return u;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round(n: number, digits: number): number {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

function wrap(deg: number): number {
  return round(((deg % 360) + 360) % 360, 1);
}

interface Metres { x: number; y: number; z: number }

function direction(heading: number, tilt: number): Metres {
  const head = heading * Math.PI / 180;
  const pitch = clamp(tilt, -89, 89) * Math.PI / 180;
  const x = Math.sin(head) * Math.cos(pitch);
  const y = Math.sin(pitch);
  const z = -Math.cos(head) * Math.cos(pitch);
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

/** Aim in the local frame centred on the camera. y is metres above the camera's ground. */
export function aimMetres(start: CameraKey): Metres {
  const dir = direction(start.heading, start.tilt);
  const t = dir.y < -0.02 ? -Math.max(0, start.height) / dir.y : LEVEL_AIM;
  return { x: dir.x * t, y: start.height + dir.y * t, z: dir.z * t };
}

function rightOf(heading: number): { x: number; z: number } {
  const head = heading * Math.PI / 180;
  return { x: Math.cos(head), z: Math.sin(head) };
}

function poseAt(frame: LocalFrame, eyeX: number, z: number, height: number, aim: Metres, fov: number, roll: number, ease?: EaseName, fallbackHeading = 0): PathKey {
  const ll = frame.toLonLat(eyeX, z);
  const dx = aim.x - eyeX;
  const dz = aim.z - z;
  const dy = aim.y - height;
  const horiz = Math.hypot(dx, dz);
  const heading = horiz < 1e-3 ? fallbackHeading : headingOf(dx, dz);
  const tilt = round(clamp(Math.atan2(dy, Math.max(horiz, 1e-3)) * 180 / Math.PI, -89, 89), 1);
  return finish({
    lat: ll.lat,
    lon: ll.lon,
    heading,
    tilt,
    fov,
    height,
    roll,
  }, ease);
}

function finish(pose: CameraKey & { roll?: number }, ease?: EaseName): PathKey {
  const next: PathKey = {
    lat: round(pose.lat, 6),
    lon: round(pose.lon, 6),
    heading: wrap(pose.heading),
    tilt: round(clamp(pose.tilt, -89, 89), 1),
    fov: round(clamp(pose.fov, 1, 140), 1),
    height: round(Math.max(0, pose.height), 2),
  };
  const roll = pose.roll ?? 0;
  if (Math.abs(roll) > 0.05) next.roll = round(clamp(roll, -180, 180), 1);
  if (ease) next.ease = ease;
  return next;
}

function startKey(start: CameraKey, ease: EaseName): PathKey {
  return finish({ ...start, roll: (start as PathKey).roll ?? 0 }, ease);
}

/**
 * Two keys: the framing now, and the end of the move. `duration` is the shot length the caller stores.
 * A preset eases in-out unless the caller asks for linear.
 */
export function moveKeys(start: CameraKey, preset: MoveId, amount: number, duration: number, ease: EaseName = "easeInOut", rise = 0): PathKey[] {
  if (!(duration > 0)) return [startKey(start, ease)];
  const limits = MOVE_LIMITS[preset];
  const value = clamp(amount, limits.min, limits.max);
  const frame = new LocalFrame(start.lat, start.lon);
  const aim = aimMetres(start);
  const roll0 = (start as PathKey).roll ?? 0;
  const begin = startKey(start, ease);

  if (preset === "pan") return [begin, finish({ ...start, heading: start.heading + value, roll: roll0 })];
  if (preset === "tilt") return [begin, finish({ ...start, tilt: start.tilt + value, roll: roll0 })];
  if (preset === "dutch") return [begin, finish({ ...start, roll: roll0 + value })];
  if (preset === "zoom") return [begin, finish({ ...start, fov: fovFor(clamp(value, 8, 300)), roll: roll0 })];
  if (preset === "pedestal") return [begin, finish({ ...start, height: start.height + value, roll: roll0 })];

  if (preset === "truck") {
    const right = rightOf(start.heading);
    const ll = frame.toLonLat(right.x * value, right.z * value);
    return [begin, finish({ ...start, lat: ll.lat, lon: ll.lon, roll: roll0 })];
  }

  if (preset === "crane") {
    const height = Math.max(0, start.height + value);
    return [begin, poseAt(frame, 0, 0, height, aim, start.fov, roll0, undefined, start.heading)];
  }

  if (preset === "orbit") {
    const lift = clamp(rise, ORBIT_RISE.min, ORBIT_RISE.max);
    const ang = value * Math.PI / 180;
    const dx = -aim.x;
    const dz = -aim.z;
    const eyeX = aim.x + dx * Math.cos(ang) - dz * Math.sin(ang);
    const z = aim.z + dx * Math.sin(ang) + dz * Math.cos(ang);
    return [begin, poseAt(frame, eyeX, z, Math.max(0, start.height + lift), aim, start.fov, roll0, undefined, start.heading)];
  }

  const toward = { x: aim.x, y: aim.y - start.height, z: aim.z };
  const dist = Math.hypot(toward.x, toward.y, toward.z) || 1;
  const step = value >= 0 ? Math.min(value, Math.max(0, dist - AIM_GAP)) : value;
  const scale = step / dist;
  const eyeX = toward.x * scale;
  const z = toward.z * scale;
  const height = Math.max(0, start.height + toward.y * scale);
  if (preset === "push") return [begin, poseAt(frame, eyeX, z, height, aim, start.fov, roll0, undefined, start.heading)];

  const dist1 = Math.max(AIM_GAP, dist - step);
  const focal1 = clamp(Math.max(8, focalFor(start.fov)) * (dist1 / dist), 8, 300);
  return [begin, poseAt(frame, eyeX, z, height, aim, fovFor(focal1), roll0, undefined, start.heading)];
}

function turn(a: number, b: number, t: number): number {
  const delta = ((b - a + 540) % 360) - 180;
  return wrap(a + delta * t);
}

function lerpPose(a: PathKey, b: PathKey, t: number): PathKey {
  const pose: PathKey = {
    lat: a.lat + (b.lat - a.lat) * t,
    lon: a.lon + (b.lon - a.lon) * t,
    heading: turn(a.heading, b.heading, t),
    tilt: a.tilt + (b.tilt - a.tilt) * t,
    fov: a.fov + (b.fov - a.fov) * t,
    height: a.height + (b.height - a.height) * t,
  };
  const roll = (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * t;
  if (Math.abs(roll) > 0.05 || a.roll !== undefined || b.roll !== undefined) pose.roll = roll;
  return pose;
}

function sampleShot(shot: Shot, u: number): PathKey {
  const keys = shot.keys;
  if (keys.length === 1) return { ...keys[0], roll: keys[0].roll ?? 0 };
  const span = Math.max(0, Math.min(1, u)) * (keys.length - 1);
  const index = Math.min(keys.length - 2, Math.floor(span));
  const local = span - index;
  return lerpPose(keys[index], keys[index + 1], easeUnit(keys[index].ease, local));
}

/** Time in seconds from the start of the first shot. Easing and per-shot length, not a flat key index. */
export function sampleTimeline(timeline: CameraTimeline, time: number): PathKey {
  if (timeline.shots.length === 0) throw new Error("empty");
  let cursor = 0;
  let held: PathKey | null = null;
  const t = Math.max(0, time);
  for (let i = 0; i < timeline.shots.length; i += 1) {
    const shot = timeline.shots[i];
    const dur = Math.max(0, shot.seconds);
    const end = cursor + dur;
    const inside = t < end || i === timeline.shots.length - 1;
    if (inside) {
      if (!shot.keys.length) {
        if (!held) throw new Error("empty");
        return held;
      }
      const u = dur <= 0 ? 0 : Math.max(0, Math.min(1, (Math.min(t, end) - cursor) / dur));
      return sampleShot(shot, u);
    }
    if (shot.keys.length) held = shot.keys[shot.keys.length - 1];
    cursor = end;
  }
  if (!held) throw new Error("empty");
  return held;
}

export function timelineSeconds(timeline: CameraTimeline): number {
  return timeline.shots.reduce((sum, shot) => sum + Math.max(0, shot.seconds), 0);
}

export function exportWindow(total: number): { ok: true; seconds: number } | { ok: false; reason: "short" } {
  if (!(total >= TIMELINE_MIN_EXPORT)) return { ok: false, reason: "short" };
  return { ok: true, seconds: Math.min(TIMELINE_MAX_SECONDS, total) };
}

export function shotWindow(timeline: CameraTimeline, shotId: string): { from: number; to: number } | null {
  let cursor = 0;
  for (const shot of timeline.shots) {
    const end = cursor + Math.max(0, shot.seconds);
    if (shot.id === shotId) return { from: cursor, to: end };
    cursor = end;
  }
  return null;
}

function tooLong(total: number): boolean {
  return total > TIMELINE_MAX_SECONDS + 1e-6;
}

export function insertShot(timeline: CameraTimeline, afterId: string | null, shot: Shot): TimelineEdit {
  if (timeline.shots.length >= SHOT_MAX) return { ok: false, reason: "count" };
  if (tooLong(timelineSeconds(timeline) + shot.seconds)) return { ok: false, reason: "length" };
  const index = timeline.shots.findIndex(item => item.id === afterId);
  const at = index < 0 ? timeline.shots.length : index + 1;
  const shots = [...timeline.shots];
  shots.splice(at, 0, shot);
  return { ok: true, timeline: { shots }, activeId: shot.id };
}

export function moveShot(timeline: CameraTimeline, shotId: string, dir: -1 | 1): CameraTimeline {
  const index = timeline.shots.findIndex(shot => shot.id === shotId);
  const next = index + dir;
  if (index < 0 || next < 0 || next >= timeline.shots.length) return timeline;
  const shots = [...timeline.shots];
  const [item] = shots.splice(index, 1);
  shots.splice(next, 0, item);
  return { shots };
}

export function deleteShot(timeline: CameraTimeline, shotId: string): CameraTimeline {
  return { shots: timeline.shots.filter(shot => shot.id !== shotId) };
}

export function clearShot(timeline: CameraTimeline, shotId: string): CameraTimeline {
  return { shots: timeline.shots.map(shot => shot.id === shotId ? { ...shot, keys: [] } : shot) };
}

export function pushShotKey(timeline: CameraTimeline, shotId: string, key: CameraKey): CameraTimeline {
  return { shots: timeline.shots.map(shot => shot.id === shotId ? { ...shot, keys: pushKey(shot.keys, key) } : shot) };
}

export function setShotSeconds(timeline: CameraTimeline, shotId: string, seconds: number): TimelineEdit | { ok: true; timeline: CameraTimeline; activeId: string } {
  const shot = timeline.shots.find(item => item.id === shotId);
  if (!shot) return { ok: true, timeline, activeId: shotId };
  const next = round(Math.max(0.5, seconds), 1);
  if (tooLong(timelineSeconds(timeline) - shot.seconds + next)) return { ok: false, reason: "length" };
  return {
    ok: true,
    activeId: shotId,
    timeline: { shots: timeline.shots.map(item => item.id === shotId ? { ...item, seconds: next } : item) },
  };
}

export function applyPreset(timeline: CameraTimeline, activeId: string | null, shot: Shot): TimelineEdit {
  const existing = activeId ? timeline.shots.find(item => item.id === activeId) : undefined;
  if (!existing) return insertShot(timeline, null, shot);
  if (tooLong(timelineSeconds(timeline) - existing.seconds + shot.seconds)) return { ok: false, reason: "length" };
  return {
    ok: true,
    activeId: existing.id,
    timeline: { shots: timeline.shots.map(item => item.id === existing.id ? { ...item, seconds: shot.seconds, keys: shot.keys } : item) },
  };
}

export type UttuChoice = { kind: "orbit" } | { kind: "push" };

/** One move, from the camera alone. High or steeply down: an orbit. Street level: a push in. No model call. */
export function chooseUttuMove(view: { height: number; tilt: number; keys: number }): UttuChoice {
  if (view.height >= 8) return { kind: "orbit" };
  if (view.tilt <= -12 && view.keys === 0) return { kind: "orbit" };
  return { kind: "push" };
}

export function proposalShots(start: CameraKey, choice: UttuChoice, ids: { first: string; second: string }, names: { first: string; second: string }): Shot[] {
  if (choice.kind === "orbit") {
    const orbit = moveKeys(start, "orbit", MOVE_LIMITS.orbit.amount, 5, "easeInOut", 0);
    const after = orbit[orbit.length - 1];
    const push = moveKeys(after, "push", MOVE_LIMITS.push.amount, 2, "easeInOut");
    return [
      { id: ids.first, name: names.first, seconds: 5, keys: orbit },
      { id: ids.second, name: names.second, seconds: 2, keys: push },
    ];
  }
  return [{ id: ids.first, name: names.first, seconds: SHOT_SECONDS, keys: moveKeys(start, "push", MOVE_LIMITS.push.amount, SHOT_SECONDS, "easeInOut") }];
}

/** Apply writes the whole proposal, or leaves the timeline as it was. Not now returns the same timeline. */
export function uttuDecision(timeline: CameraTimeline, action: "apply" | "later", proposed: readonly Shot[], activeId: string | null): TimelineEdit {
  if (action === "later" || proposed.length === 0) return { ok: true, timeline, activeId };
  const existing = activeId ? timeline.shots.find(shot => shot.id === activeId) : undefined;
  const addedShots = existing ? proposed.length - 1 : proposed.length;
  if (timeline.shots.length + addedShots > SHOT_MAX) return { ok: false, reason: "count" };
  const removed = existing ? existing.seconds : 0;
  const added = proposed.reduce((sum, shot) => sum + Math.max(0, shot.seconds), 0);
  if (tooLong(timelineSeconds(timeline) - removed + added)) return { ok: false, reason: "length" };
  const [first, ...rest] = proposed;
  const placed = applyPreset(timeline, existing ? existing.id : null, first);
  if (!placed.ok) return placed;
  let next = placed.timeline;
  let current = placed.activeId;
  for (const shot of rest) {
    const step = insertShot(next, current, shot);
    if (!step.ok) return step;
    next = step.timeline;
    current = step.activeId;
  }
  return { ok: true, timeline: next, activeId: placed.activeId };
}
