// Text only. The reply is a volume list, checked with Zod, or a plain refusal.
// Nothing here is billed, and the response never names a model.

import { revise } from "./edit.ts";
import { interpret } from "./interpret.ts";
import { acceptScene, sceneSchema, VOLUME_STEP_BILLED } from "./schema.ts";

function refuse() {
  return Response.json({ ok: false, change: { type: "invalid" }, billed: VOLUME_STEP_BILLED });
}

export async function handleVolumes(request: Request): Promise<Response> {
  let body: { text?: unknown; scene?: unknown };
  try {
    body = await request.json() as { text?: unknown; scene?: unknown };
  } catch {
    return refuse();
  }
  const text = typeof body.text === "string" ? body.text : "";
  if (body.scene !== undefined) {
    const current = sceneSchema.safeParse(body.scene);
    if (!current.success) return refuse();
    const revised = revise(current.data, text);
    const accepted = acceptScene(JSON.stringify(revised.scene));
    if (!accepted.ok) return refuse();
    return Response.json({ ok: true, scene: accepted.scene, change: revised.change, billed: VOLUME_STEP_BILLED });
  }
  if (text.trim().length < 2) return refuse();
  const accepted = acceptScene(JSON.stringify(interpret(text)));
  if (!accepted.ok) return refuse();
  return Response.json({ ok: true, scene: accepted.scene, billed: VOLUME_STEP_BILLED });
}
