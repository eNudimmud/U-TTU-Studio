import type { Edit } from "../montage/edit.ts";

/** Keep the imported shot; discard the generated seed and append only the new frames. */
export function continuationEdit(sourceSeconds: number, seedSeconds: number, extendedSeconds: number): Edit {
  if (![sourceSeconds, seedSeconds, extendedSeconds].every(value => Number.isFinite(value) && value > 0)
    || extendedSeconds <= seedSeconds) throw new Error("La durée de la prolongation est illisible. Le plan original est conservé.");
  return {
    id: "continuation", name: "Continuation", audio: [],
    video: [
      { id: "source", source: "source", kind: "video", label: "Source", media: sourceSeconds, start: 0, end: sourceSeconds, takeId: null },
      { id: "tail", source: "extended", kind: "video", label: "Continuation", media: extendedSeconds, start: seedSeconds, end: extendedSeconds, takeId: null },
    ],
  };
}

/** Local assembly. The caller saves the paid raw result before attempting it. */
export async function joinContinuation(source: Blob, seed: Blob, extended: Blob): Promise<Blob> {
  const [{ exportMp4 }, { videoFacts }] = await Promise.all([import("../montage/encode.ts"), import("../render/prepare-upload.ts")]);
  const [original, start, result] = await Promise.all([source, seed, extended].map(video => videoFacts(video)));
  if (!original?.seconds || !original.width || !original.height || !start?.seconds || !result?.seconds) {
    throw new Error("La prolongation est enregistrée, mais l’assemblage local ne peut pas lire les vidéos. Le plan original est conservé.");
  }
  const edit = continuationEdit(original.seconds, start.seconds, result.seconds);
  const urls = { source: URL.createObjectURL(source), extended: URL.createObjectURL(extended) };
  try {
    return await exportMp4({
      edit, urlOf: name => urls[name as keyof typeof urls] ?? "", onProgress: () => {},
      onWarning: message => { throw new Error(message); },
      size: { width: Math.max(2, Math.round(original.width / 2) * 2), height: Math.max(2, Math.round(original.height / 2) * 2), fps: original.fps ?? 24, quality: "high" },
    });
  } finally {
    URL.revokeObjectURL(urls.source);
    URL.revokeObjectURL(urls.extended);
  }
}
