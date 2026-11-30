// A person is a mannequin. Height comes from size, facing from rotY, and the pose is optional.

import type { Volume, VolumeScene } from "./schema.ts";

export type Pose = "stand" | "sit" | "walk" | "point";

export const POSES: readonly Pose[] = ["stand", "sit", "walk", "point"];
export const PERSON_HEIGHTS = [1.8, 1.65, 1.2] as const;
const CHAIR_REACH = 0.8;

export function poseOf(volume: { pose?: string }): Pose {
  if (volume.pose === "sit" || volume.pose === "walk" || volume.pose === "point") return volume.pose;
  return "stand";
}

/** Standing eyes sit at 0.93 of the height. A 1.80 m person sits with eyes at 1.20 m. */
export function eyeHeight(height: number, pose: Pose): number {
  if (!Number.isFinite(height) || height <= 0) return 0;
  if (pose === "sit") return height * (1.2 / 1.8);
  return height * 0.93;
}

function distance(a: Volume, b: Volume): number {
  return Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
}

/** Sitting within 0.8 m of a chair moves onto that chair and faces the way it faces. */
export function sitNearChair(person: Volume, volumes: readonly Volume[]): Volume {
  let chair: Volume | null = null;
  let best = CHAIR_REACH;
  for (const volume of volumes) {
    if (volume.kind !== "chair" || volume.id === person.id) continue;
    const gap = distance(person, volume);
    if (gap <= best) {
      chair = volume;
      best = gap;
    }
  }
  const next: Volume = { ...person, pose: "sit", pos: [...person.pos] as Volume["pos"] };
  if (!chair) return next;
  next.pos = [chair.pos[0], 0, chair.pos[2]];
  next.rotY = chair.rotY;
  return next;
}

export function withPose(scene: VolumeScene, id: string, pose: Pose): VolumeScene {
  return {
    ...scene,
    volumes: scene.volumes.map(volume => {
      if (volume.id !== id || volume.kind !== "person") return volume;
      if (pose === "sit") return sitNearChair({ ...volume, pose }, scene.volumes);
      return { ...volume, pose };
    }),
  };
}
