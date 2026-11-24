// Local assembly. ffmpeg only: no model, no credits. A short gap between
// dialogue takes, and a crowd of voices with two beds and one ambience.

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MASTER_FILTER, masterVoice } from "./master.ts";

const GAP = 0.18;

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (chunk: Buffer) => { err += chunk.toString(); });
    child.on("error", reject);
    child.on("close", code => (code === 0 ? resolve() : reject(new Error(err.slice(0, 400) || `ffmpeg ${code}`))));
  });
}

/** One file per take, a short silence between them, then one stream. */
export function filtreConcat(count: number, gap = GAP): string {
  if (count < 2) return "anull[out]";
  const parts: string[] = [];
  const labels: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const pad = i === count - 1 ? "" : `,apad=pad_dur=${gap}`;
    parts.push(`[${i}:a]aresample=44100,aformat=channel_layouts=stereo${pad}[a${i}]`);
    labels.push(`[a${i}]`);
  }
  parts.push(`${labels.join("")}concat=n=${count}:v=0:a=1[out]`);
  return parts.join(";");
}

/**
 * Voices in front, two crowd beds panned and slightly late, ambience under them.
 * Input order: voices, then the two beds, then the ambience.
 */
export function filtreFoule(voices: number): string {
  const count = Math.max(0, Math.round(voices));
  const parts: string[] = [];
  const labels: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const pan = count === 1 ? 0 : (i / (count - 1)) * 1.2 - 0.6;
    const left = (0.85 - pan * 0.25).toFixed(2);
    const right = (0.85 + pan * 0.25).toFixed(2);
    const delay = i * 40;
    parts.push(`[${i}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${delay}|${delay},pan=stereo|c0=${left}*c0|c1=${right}*c0,volume=1[v${i}]`);
    labels.push(`[v${i}]`);
  }
  const bed = count;
  parts.push(`[${bed}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=80|80,pan=stereo|c0=0.9*c0|c1=0.45*c0,volume=0.55[c0]`);
  parts.push(`[${bed + 1}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=140|140,pan=stereo|c0=0.45*c0|c1=0.9*c0,volume=0.55[c1]`);
  parts.push(`[${bed + 2}:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.45[amb]`);
  labels.push("[c0]", "[c1]", "[amb]");
  parts.push(`${labels.join("")}amix=inputs=${labels.length}:duration=longest:dropout_transition=0:normalize=0[out]`);
  return parts.join(";");
}

async function mixer(files: Uint8Array[], filter: string): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), "uttu-mix-"));
  const output = join(dir, "out.mp3");
  try {
    const args = ["-hide_banner", "-loglevel", "error", "-y"];
    for (const [index, bytes] of files.entries()) {
      const wav = bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
      const path = join(dir, `in-${index}.${wav ? "wav" : "mp3"}`);
      await writeFile(path, bytes);
      args.push("-i", path);
    }
    args.push("-filter_complex", filter, "-map", "[out]", "-ar", "44100", output);
    await runFfmpeg(args);
    return new Uint8Array(await readFile(output));
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/** Kept takes, in order, with a short gap, then the local master. */
export async function assemblerAudio(files: Uint8Array[]): Promise<Uint8Array> {
  if (files.length === 0) throw new Error("Rien à assembler.");
  const mixed = files.length === 1 ? files[0] : await mixer(files, filtreConcat(files.length));
  return masterVoice(mixed, "mp3");
}

/** Voices, two crowd beds, one ambience, then the local master. */
export async function mixerFoule(voices: Uint8Array[], beds: [Uint8Array, Uint8Array], ambience: Uint8Array): Promise<Uint8Array> {
  const mixed = await mixer([...voices, beds[0], beds[1], ambience], filtreFoule(voices.length));
  const mastered = await masterVoice(mixed, "mp3");
  if (mastered === mixed) return mastered;
  return mastered;
}

/** Re-export so a caller can see the master is the same 0-credit pass. */
export { MASTER_FILTER };
