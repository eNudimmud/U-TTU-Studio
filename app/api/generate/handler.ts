import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { flux } from "../../../registry/index.ts";
import { estimate } from "../../../registry/selection.ts";

const order = z.strictObject({
  scenario: z.literal("cinema"),
  model: z.literal(flux.id),
  prompt: z.string().trim().min(1).max(4000),
  settings: z.record(z.string(), z.string()),
  confirmedUsdMills: z.int().positive(),
});
const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: noStore });
const uncertain = "Résultat incertain. Vérifie ton historique BFL avant tout nouvel envoi.";

// Neither the prompt nor the browser can choose a remote host. Never forward the key to the CDN.
function safeLink(raw: unknown, job?: string) {
  if (typeof raw !== "string") throw new Error();
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash) throw new Error();
  if (job) {
    if (!/^api(?:\.[a-z0-9-]+)?\.bfl\.ai$/.test(url.hostname) ||
        url.pathname !== "/v1/get_result" || url.searchParams.get("id") !== job) throw new Error();
  } else if (!/^delivery(?:\.[a-z0-9-]+)?\.bfl\.ai$/.test(url.hostname)) throw new Error();
  return url.href;
}

async function readBounded(stream: ReadableStream<Uint8Array> | null, limit: number) {
  if (!stream) throw new Error();
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, size);
}

export async function handle(request: Request, key: string | undefined, send = fetch, interval = 1000) {
  const host = request.headers.get("host");
  const local = host && /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/.test(host);
  if (request.method === "GET") {
    return Response.json({ local: !!local, configured: !!local && !!key }, { headers: noStore });
  }
  const origin = request.headers.get("origin");
  if (!local || (origin !== "http://" + host && origin !== "https://" + host) ||
      (request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") {
    return fail("Lance le studio sur ta machine pour envoyer une demande.", 403);
  }
  if (!key) return fail("Configure ta clé BFL dans .env.local et redémarre le studio.", 503);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail("JSON requis.", 415);
  let parsed;
  try {
    parsed = order.safeParse(JSON.parse((await readBounded(request.body, 32768)).toString()));
  } catch {
    return fail("Requête illisible ou trop longue.", 400);
  }
  if (!parsed.success) return fail("Vérifie le modèle, le prompt et les réglages.", 400);
  const { prompt, settings, confirmedUsdMills } = parsed.data;
  if (estimate(flux, settings) !== confirmedUsdMills) return fail("Options ou tarif modifiés. Vérifie ta sélection.", 409);

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(120_000)]);
  const options: RequestInit = { signal, redirect: "error", cache: "no-store" };
  const auth = { "x-key": key, accept: "application/json" };
  try {
    const submit = await send("https://api.bfl.ai" + flux.adapter.path, {
      ...options, method: "POST", headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ prompt, ...settings, resolution: "1MP", grounding: "off", output_format: "png" }),
    });
    if ([401, 403].includes(submit.status)) return fail("BFL refuse cet accès. Vérifie ta clé et ses droits.", 403);
    if (submit.status === 402) return fail("Solde BFL insuffisant. Vérifie ton compte.", 402);
    if (submit.status === 429) return fail("Limite BFL atteinte. Aucun nouvel envoi automatique.", 429);
    if (!submit.ok) return fail(uncertain, 502);
    const task = await submit.json();
    if (typeof task.id !== "string" || !task.id) throw new Error();
    const poll = safeLink(task.polling_url, task.id);
    for (let n = 0; n < 120; n++) {
      await delay(interval, undefined, { signal });
      const response = await send(poll, { ...options, headers: auth });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.id && result.id !== task.id) throw new Error();
      if (["Pending", "Reasoning", "Generating"].includes(result.status)) continue;
      if (["Request Moderated", "Content Moderated"].includes(result.status)) {
        return fail("Le fournisseur a refusé cette demande. Vérifie ton compte avant de réessayer.", 422);
      }
      if (result.status !== "Ready") throw new Error();
      const image = await send(safeLink(result.result?.sample), options);
      if (!image.ok) throw new Error();
      const png = await readBounded(image.body, 12 * 1024 * 1024);
      if (!png.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) throw new Error();
      return new Response(new Uint8Array(png), { headers: { ...noStore, "Content-Type": "image/png" } });
    }
    return fail(uncertain, 504);
  } catch {
    return fail(uncertain, signal.aborted ? 504 : 502);
  }
}
