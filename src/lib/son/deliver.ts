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
