// Shared, local data contract. The producing adapter supplies actual bytes and
// measured timing, never the provider's temporary delivery URL or job record.
export type VideoTake = Readonly<{ takeId: string; durationMs: number; clip: Blob }>;
export type Keyframe = Readonly<{ takeId: string; atMs: number; image: Blob }>;
export type TakeReference = Readonly<Pick<VideoTake, "takeId" | "durationMs"> & (
  | { kind: "clip"; clip: Blob }
  | { kind: "frames"; frames: readonly Keyframe[] }
)>;

// An adapter must opt in. Raw video support cannot be inferred from image support.
export type ReferenceInputs = Readonly<{ clip?: true; frames?: { max: number } }>;

const videos: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const images: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function media(blob: Blob, formats: Record<string, string>) {
  if (!(blob instanceof Blob) || !blob.size || !Object.hasOwn(formats, blob.type)) {
    throw new Error("Média absent ou format incompatible.");
  }
  // Strip File.name and any private fields while preserving the underlying bytes.
  return blob.slice(0, blob.size, blob.type);
}

function checked(input: TakeReference): TakeReference {
  const { takeId, durationMs } = input;
  if (typeof takeId !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(takeId) ||
      !Number.isSafeInteger(durationMs) || durationMs <= 0) throw new Error("Prise invalide.");
  if (input.kind === "clip") return { takeId, durationMs, kind: "clip", clip: media(input.clip, videos) };
  if (input.kind !== "frames" || !input.frames.length) throw new Error("Sélectionne des images clés.");
  let previous = -1;
  const frames = Array.from(input.frames, frame => {
    if (frame.takeId !== takeId || !Number.isSafeInteger(frame.atMs) ||
        frame.atMs <= previous || frame.atMs >= durationMs) throw new Error("Image hors prise ou ordre incorrect.");
    previous = frame.atMs;
    return { takeId, atMs: frame.atMs, image: media(frame.image, images) };
  });
  return { takeId, durationMs, kind: "frames", frames };
}

/** Explicit frames never fall back to the full clip, even with an empty selection. */
export function takeReference(take: VideoTake, frames?: readonly Keyframe[]): TakeReference {
  const { takeId, durationMs } = take;
  return checked(frames === undefined
    ? { takeId, durationMs, kind: "clip", clip: take.clip }
    : { takeId, durationMs, kind: "frames", frames });
}

export function adapterReference(input: TakeReference, accepts?: ReferenceInputs): TakeReference {
  const ref = checked(input);
  if (ref.kind === "clip" && accepts?.clip === true) return ref;
  const max = accepts?.frames?.max;
  if (ref.kind === "frames" && max && Number.isSafeInteger(max) && ref.frames.length <= max) return ref;
  throw new Error("Cette sélection est incompatible avec les entrées de l’adaptateur.");
}

/** Portable relative files for a local agent. No IO, network or implicit attachments. */
export function referenceFiles(input: TakeReference): ReadonlyMap<string, Blob> {
  const ref = checked(input);
  const files = new Map<string, Blob>();
  function add(stem: string, media: Blob, extension: string, atMs: number) {
    const path = stem + "." + extension;
    files.set(path, media);
    return { path, mime: media.type, atMs };
  }
  const entries = ref.kind === "clip"
    ? [add("clip", ref.clip, videos[ref.clip.type], 0)]
    : ref.frames.map(f => add("frame-" + f.atMs, f.image, images[f.image.type], f.atMs));
  const manifest = { schema: "uttu/take-reference/1", takeId: ref.takeId, durationMs: ref.durationMs, kind: ref.kind, entries };
  files.set("reference.json", new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" }));
  return files;
}
