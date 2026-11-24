// Local mastering for a delivered voice or dialogue. ffmpeg loudnorm, a light EQ
// and a limiter. 0 credits: nothing here calls Router or Comfy. A failure keeps the
// original bytes, so a bad file never blocks the delivery.

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Mud cut, a little presence, EBU-style loudness, then a ceiling. */
export const MASTER_FILTER = "equalizer=f=250:t=h:w=200:g=-2,equalizer=f=3500:t=q:w=1.2:g=1.5,loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.95";

const VOICE_MODELS = new Set(["elevenlabs/eleven_v4"]);

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (chunk: Buffer) => { err += chunk.toString(); });
    child.on("error", reject);
    child.on("close", code => (code === 0 ? resolve() : reject(new Error(err.slice(0, 400) || `ffmpeg ${code}`))));
  });
}

/** Mastered bytes, or the input when ffmpeg cannot read it. */
export async function masterVoice(bytes: Uint8Array, ext: "mp3" | "wav" = "mp3"): Promise<Uint8Array> {
  if (!bytes.byteLength) return bytes;
  const dir = await mkdtemp(join(tmpdir(), "uttu-master-"));
  const input = join(dir, `in.${ext}`);
  const output = join(dir, `out.${ext}`);
  try {
    await writeFile(input, bytes);
    await runFfmpeg(["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-af", MASTER_FILTER, "-ar", "44100", output]);
    const out = new Uint8Array(await readFile(output));
    return out.byteLength ? out : bytes;
  } catch {
    return bytes;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Voice and dialogue only. Any other model, and any non-audio body, is returned as it arrived. */
export async function masterVoiceResponse(model: string, response: Response): Promise<Response> {
  const type = response.headers.get("content-type") ?? "";
  if (!VOICE_MODELS.has(model) || !type.startsWith("audio/")) return response;
  const bytes = new Uint8Array(await response.arrayBuffer());
  const ext = type.includes("wav") ? "wav" : "mp3";
  const mastered = await masterVoice(bytes, ext);
  const headers = new Headers(response.headers);
  headers.set("content-type", ext === "wav" ? "audio/wav" : "audio/mpeg");
  headers.set("cache-control", "no-store");
  return new Response(Buffer.from(mastered), { status: response.status, headers });
}
