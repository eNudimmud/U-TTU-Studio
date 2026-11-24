// Free local master for a voice the GPU path already downloaded. Credits path is
// mastered in the Router relay. This route does not call a model.

import { masterVoice } from "@/lib/son/master";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 8_000_000;

function sameOrigin(request: Request): boolean {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  return !(origin && origin !== url.origin) && request.headers.get("sec-fetch-site") !== "cross-site";
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return new Response("Origine refusée.", { status: 403, headers: { "cache-control": "no-store" } });
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!type.startsWith("audio/")) return new Response("Fichier refusé.", { status: 415, headers: { "cache-control": "no-store" } });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) return new Response("Fichier refusé.", { status: 413, headers: { "cache-control": "no-store" } });
  const ext = type.includes("wav") ? "wav" : "mp3";
  const out = await masterVoice(bytes, ext);
  return new Response(Buffer.from(out), {
    status: 200,
    headers: { "content-type": ext === "wav" ? "audio/wav" : "audio/mpeg", "cache-control": "no-store" },
  });
}
