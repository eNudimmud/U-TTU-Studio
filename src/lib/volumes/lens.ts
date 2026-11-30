// Lens maths for an invented scene. Horizontal field of view, from the sensor width the aspect actually uses.

export const SENSORS = {
  s35: { w: 24.89, h: 18.66 },
  ff: { w: 36, h: 24 },
  m43: { w: 17.3, h: 13 },
  phone: { w: 9.8, h: 7.3 },
} as const;

export type SensorId = keyof typeof SENSORS;

export const ASPECTS = ["16:9", "1.85", "2.39", "4:3", "9:16", "1:1"] as const;
export type AspectId = (typeof ASPECTS)[number];

export const ASPECT_RATIO: Record<AspectId, number> = {
  "16:9": 16 / 9,
  "1.85": 1.85,
  "2.39": 2.39,
  "4:3": 4 / 3,
  "9:16": 9 / 16,
  "1:1": 1,
};

export const PRIMES = [18, 24, 35, 50, 85, 135] as const;

const FOCAL_MIN = 12;
const FOCAL_MAX = 300;

export function clampFocal(focalMm: number): number {
  if (!Number.isFinite(focalMm)) return 35;
  return Math.min(FOCAL_MAX, Math.max(FOCAL_MIN, Math.round(focalMm)));
}

/** Sensor width left after the aspect crop, in millimetres. A wider frame uses the full width. */
export function sensorWidth(sensor: SensorId, aspect: AspectId): number {
  const gate = SENSORS[sensor];
  const ratio = ASPECT_RATIO[aspect];
  return ratio >= gate.w / gate.h ? gate.w : gate.h * ratio;
}

/** Horizontal field of view in degrees. */
export function fovFor(focalMm: number, sensor: SensorId, aspect: AspectId): number {
  const focal = clampFocal(focalMm);
  return 2 * Math.atan(sensorWidth(sensor, aspect) / (2 * focal)) * (180 / Math.PI);
}

/** Vertical field of view in degrees, for a camera whose fov is the vertical one. */
export function verticalFov(horizontal: number, aspect: AspectId): number {
  const ratio = ASPECT_RATIO[aspect];
  return 2 * Math.atan(Math.tan((horizontal * Math.PI) / 360) / ratio) * (180 / Math.PI);
}

function snap8(value: number): number {
  return Math.max(8, Math.round(value / 8) * 8);
}

/** Long edge 1536, both sides multiples of 8. 16:9 stays 1536×864. */
export function captureSize(aspect: AspectId, longEdge = 1536): { width: number; height: number } {
  const ratio = ASPECT_RATIO[aspect];
  if (ratio >= 1) return { width: snap8(longEdge), height: snap8(longEdge / ratio) };
  return { width: snap8(longEdge * ratio), height: snap8(longEdge) };
}
