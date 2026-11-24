// Browser side of the free local master. The server runs ffmpeg. A failure keeps
// the file the model already returned, and this call never spends a credit.

/** The audio the visitor keeps, after the local loudness pass when the server can run it. */
export async function deliverVoice(blob: Blob): Promise<Blob> {
  try {
    const response = await fetch("/api/son/master", {
      method: "POST",
      headers: { "content-type": blob.type || "audio/mpeg" },
      body: blob,
    });
    if (!response.ok) return blob;
    const out = await response.blob();
    return out.size ? out : blob;
  } catch {
    return blob;
  }
}

async function postAudio(path: string, form: FormData): Promise<Blob> {
  const response = await fetch(path, { method: "POST", body: form });
  if (!response.ok) throw new Error(path);
  const out = await response.blob();
  if (!out.size) throw new Error(path);
  return out;
}

/** Kept takes, concatenated with a short gap, then mastered. 0 credits. */
export async function assemblerPrises(blobs: Blob[]): Promise<Blob> {
  const form = new FormData();
  blobs.forEach((blob, index) => form.append("audio", blob, `prise-${index}.mp3`));
  return postAudio("/api/son/assemble", form);
}

/** Voice takes, two crowd beds and one ambience, mixed locally. 0 credits. */
export async function mixerFoule(voices: Blob[], crowd: [Blob, Blob], ambience: Blob): Promise<Blob> {
  const form = new FormData();
  voices.forEach((blob, index) => form.append("voix", blob, `voix-${index}.mp3`));
  form.append("foule", crowd[0], "foule-0.mp3");
  form.append("foule", crowd[1], "foule-1.mp3");
  form.append("ambiance", ambience, "ambiance.mp3");
  return postAudio("/api/son/foule", form);
}
