// Is the camera in open air? A street preset that stands under a station roof is not.

export const CLEARANCE_BODY = 1.2;
/** A roof this close overhead means the eye is under a building, not in the street. */
export const CLEARANCE_OVERHEAD = 60;

export type ClearanceReason = "clear" | "ground" | "inside" | "close" | "overhead";

export interface Clearance {
  ok: boolean;
  reason: ClearanceReason;
}

export class BlockedCamera extends Error {
  readonly reason: ClearanceReason;
  constructor(reason: ClearanceReason) {
    super(reason);
    this.name = "BlockedCamera";
    this.reason = reason;
  }
}

export function judgeClearance(input: {
  aboveGround: number;
  /** Metres to the first solid straight up, down, and to the four sides. Infinity if the ray misses. */
  up: number;
  down: number;
  sides: readonly number[];
}): Clearance {
  if (!(input.aboveGround >= CLEARANCE_BODY)) return { ok: false, reason: "ground" };
  const near = [input.up, input.down, ...input.sides].filter(distance => distance < CLEARANCE_BODY).length;
  if (near >= 4) return { ok: false, reason: "inside" };
  if (input.sides.some(distance => distance < CLEARANCE_BODY)) return { ok: false, reason: "close" };
  if (input.up < CLEARANCE_OVERHEAD) return { ok: false, reason: "overhead" };
  return { ok: true, reason: "clear" };
}

/**
 * First open spot on the street, then a step to the side. The asked point wins when it is already open.
 * Null when the whole reach stays inside a volume (the caller warns and refuses the capture).
 */
export function clearStreetSpot(
  origin: { x: number; z: number },
  headingDeg: number,
  blocked: (x: number, z: number) => boolean,
  step = 8,
  reach = 120,
): { x: number; z: number } | null {
  if (!blocked(origin.x, origin.z)) return { x: origin.x, z: origin.z };
  const h = headingDeg * Math.PI / 180;
  const forwardX = Math.sin(h);
  const forwardZ = -Math.cos(h);
  const acrossX = Math.cos(h);
  const acrossZ = Math.sin(h);
  for (let distance = step; distance <= reach; distance += step) {
    for (const sign of [1, -1]) {
      const x = origin.x + forwardX * distance * sign;
      const z = origin.z + forwardZ * distance * sign;
      const candidates = [
        { x, z },
        { x: x + acrossX * 8, z: z + acrossZ * 8 },
        { x: x - acrossX * 8, z: z - acrossZ * 8 },
        { x: x + acrossX * 16, z: z + acrossZ * 16 },
        { x: x - acrossX * 16, z: z - acrossZ * 16 },
      ];
      for (const spot of candidates) if (!blocked(spot.x, spot.z)) return spot;
    }
  }
  return null;
}
