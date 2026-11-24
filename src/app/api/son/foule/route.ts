// Free local mix of a crowd: the voice takes, two crowd beds, one ambience.
// ffmpeg on this machine, then the same master. No model is called.

import { mixerFoule } from "@/lib/son/mix";
import { origineAcceptee } from "@/lib/son/origine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 8_000_000;

async function read(file: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(file instanceof File)) return null;
  if (file.type && !file.type.startsWith("audio/")) return null;
  const data = new Uint8Array(await file.arrayBuffer());
  if (!data.byteLength || data.byteLength > MAX_BYTES) return null;
  return data;
}

export async function POST(request: Request): Promise<Response> {
  if (!origineAcceptee(request)) return new Response("Origine refusée.", { status: 403, headers: { "cache-control": "no-store" } });
  const form = await request.formData();
  const voices: Uint8Array[] = [];
  for (const item of form.getAll("voix")) {
    const data = await read(item);
    if (!data) return new Response("Fichier refusé.", { status: 400, headers: { "cache-control": "no-store" } });
    voices.push(data);
  }
  if (voices.length > 5) return new Response("Fichier refusé.", { status: 400, headers: { "cache-control": "no-store" } });
  const beds = await Promise.all([read(form.getAll("foule")[0] ?? null), read(form.getAll("foule")[1] ?? null)]);
  const ambience = await read(form.get("ambiance"));
  if (!beds[0] || !beds[1] || !ambience) return new Response("Fichier refusé.", { status: 400, headers: { "cache-control": "no-store" } });
  try {
    const out = await mixerFoule(voices, [beds[0], beds[1]], ambience);
    return new Response(Buffer.from(out), { status: 200, headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
  } catch {
    return new Response("Mélange impossible.", { status: 500, headers: { "cache-control": "no-store" } });
  }
}
