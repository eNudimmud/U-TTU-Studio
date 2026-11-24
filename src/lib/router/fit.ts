// A Router body goes through the Vercel function, which refuses anything past about
// 4.5 MB. Base64 adds a third, so the raw file has to stay near 3.2 MB. A larger
// studio clip is re-encoded first; an https URL skips the inline body entirely.

import { RenderError } from "../render/client.ts";
import { prepareUpload } from "../render/prepare-upload.ts";
import { FILE_TOO_LARGE, ROUTER_AUDIO_MAX, ROUTER_INLINE_MAX } from "./run.ts";

export async function fitRouterFile(file: Blob, kind: "image" | "video" | "audio"): Promise<Blob> {
  const cap = kind === "audio" ? ROUTER_AUDIO_MAX : ROUTER_INLINE_MAX;
  if (file.size <= cap) return file;
  if (kind === "audio") throw new RenderError("invalid", FILE_TOO_LARGE);
  try {
    const name = kind === "video" ? "clip.mp4" : "photo.jpg";
    const fitted = await prepareUpload(file, name, { kind }, "relay", ROUTER_INLINE_MAX);
    if (fitted.size <= ROUTER_INLINE_MAX) return fitted;
  } catch (error) {
    if (error instanceof RenderError) throw error;
  }
  throw new RenderError("invalid", FILE_TOO_LARGE);
}
