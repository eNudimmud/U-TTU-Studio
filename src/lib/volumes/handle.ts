// The text client returns a scene JSON. Zod accepts it, or Uttu says so
// and the scene already on screen stays. The response never names a model.

import { acceptScene, sceneSchema, type Volume, type VolumeChange, type VolumeScene } from "./schema.ts";
import { askVolumeModel, type VolumeAskDeps } from "./text.ts";

function refuse(reason: "auth" | "closed" | "invalid" | "failed" = "invalid") {
  return Response.json({ ok: false, reason, change: { type: "invalid" } satisfies VolumeChange });
}

function indexOf(volumes: readonly Volume[], volume: Volume): number {
  return volumes.filter(item => item.kind === volume.kind).findIndex(item => item.id === volume.id) + 1;
}

/** What changed between two accepted scenes, so the sentence stays in the studio copy. */
export function changeBetween(before: VolumeScene, after: VolumeScene): VolumeChange {
  const previous = new Map(before.volumes.map(volume => [volume.id, volume]));
  const next = new Map(after.volumes.map(volume => [volume.id, volume]));
  for (const volume of after.volumes) {
    if (!previous.has(volume.id)) return { type: "add", kind: volume.kind, index: indexOf(after.volumes, volume) };
  }
  for (const volume of before.volumes) {
    if (!next.has(volume.id)) return { type: "remove", kind: volume.kind, index: indexOf(before.volumes, volume) };
  }
  for (const volume of after.volumes) {
    const was = previous.get(volume.id);
    if (!was) continue;
    const dx = volume.pos[0] - was.pos[0];
    const dz = volume.pos[2] - was.pos[2];
    if (Math.hypot(dx, dz) > 0.04) {
      const dir = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? "left" : "right") : (dz < 0 ? "closer" : "farther");
      return { type: "move", kind: volume.kind, index: indexOf(after.volumes, volume), dir };
    }
    const grew = volume.size[0] * volume.size[1] * volume.size[2] > was.size[0] * was.size[1] * was.size[2] + 0.02;
    const shrank = volume.size[0] * volume.size[1] * volume.size[2] < was.size[0] * was.size[1] * was.size[2] - 0.02;
    if (grew || shrank) return { type: "resize", kind: volume.kind, index: indexOf(after.volumes, volume), dir: grew ? "bigger" : "smaller" };
  }
  return { type: "none" };
}

export async function handleVolumes(request: Request, deps: VolumeAskDeps = {}): Promise<Response> {
  let body: { text?: unknown; scene?: unknown };
  try {
    body = await request.json() as { text?: unknown; scene?: unknown };
  } catch {
    return refuse();
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < 2) return refuse();
  const current = body.scene === undefined ? null : sceneSchema.safeParse(body.scene);
  if (current && !current.success) return refuse();
  const asked = await askVolumeModel(request, text, current ? current.data : null, deps);
  if (!asked.ok) return refuse(asked.reason);
  const accepted = acceptScene(asked.text);
  if (!accepted.ok) return refuse("invalid");
  const change = current ? changeBetween(current.data, accepted.scene) : { type: "add" as const, kind: "ground", index: 1 };
  return Response.json({ ok: true, scene: accepted.scene, change });
}
