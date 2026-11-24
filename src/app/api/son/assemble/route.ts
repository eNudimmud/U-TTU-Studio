// Free local assembly of dialogue takes. ffmpeg on this machine, then the
// same master as /api/son/master. No model is called and nothing is billed.

import { assemblerAudio } from "@/lib/son/mix";
import { origineAcceptee } from "@/lib/son/origine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 8_000_000;
const MAX_FILES = 10;

export async function POST(request: Request): Promise<Response> {
  if (!origineAcceptee(request)) return new Response("Origine refusée.", { status: 403, headers: { "cache-control": "no-store" } });
  const form = await request.formData();
  const files = form.getAll("audio").filter((item): item is File => item instanceof File);
  if (!files.length || files.length > MAX_FILES) return new Response("Fichier refusé.", { status: 400, headers: { "cache-control": "no-store" } });
  const bytes: Uint8Array[] = [];
  for (const file of files) {
    if (!file.type.startsWith("audio/") && file.type) return new Response("Fichier refusé.", { status: 415, headers: { "cache-control": "no-store" } });
    const data = new Uint8Array(await file.arrayBuffer());
    if (!data.byteLength || data.byteLength > MAX_BYTES) return new Response("Fichier refusé.", { status: 413, headers: { "cache-control": "no-store" } });
    bytes.push(data);
  }
  try {
    const out = await assemblerAudio(bytes);
    return new Response(Buffer.from(out), { status: 200, headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
  } catch {
    return new Response("Assemblage impossible.", { status: 500, headers: { "cache-control": "no-store" } });
  }
}
