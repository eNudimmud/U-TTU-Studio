// The 3D view exports its depth as linear values between `near` and `far`, near = white, sky = black
// (capture.ts: « linéaire, proche = blanc »). FLUX's depth LoRA was measured on the 29.10 with an exact
// depth in disparity (1/z, near = white; docs/mesures/decor-3d-2026-10-29.md, scene3.py), where every
// silhouette held (IoU ≥ 0.85). So the décor sends the engine's exact depth, re-encoded as disparity,
// instead of asking Lotus to guess it again from the colour picture.

/** One linear byte (near = 255, far or sky = 0) to one disparity byte, for a capture's near/far. */
export function disparityByte(linear: number, near: number, far: number): number {
  if (!(near > 0) || !(far > near)) throw new Error("near/far invalides");
  if (linear <= 0) return 0;
  const v = Math.min(255, linear) / 255;
  const z = near + (1 - v) * (far - near);
  const d = (1 / z - 1 / far) / (1 / near - 1 / far);
  return Math.round(Math.max(0, Math.min(1, d)) * 255);
}

/** Rewrite RGBA pixels in place: grey linear depth to grey disparity. Alpha stays opaque. */
export function linearToDisparity(rgba: Uint8ClampedArray, near: number, far: number): Uint8ClampedArray {
  const table = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i += 1) table[i] = disparityByte(i, near, far);
  for (let i = 0; i < rgba.length; i += 4) {
    const d = table[rgba[i]!]!;
    rgba[i] = d; rgba[i + 1] = d; rgba[i + 2] = d; rgba[i + 3] = 255;
  }
  return rgba;
}

/** Browser only: the captured depth PNG re-encoded as disparity, or null when the canvas is not available. */
export async function disparityPng(depth: Blob, near: number, far: number): Promise<Blob | null> {
  if (typeof document === "undefined" || typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(depth);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    linearToDisparity(image.data, near, far);
    ctx.putImageData(image, 0, 0);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(blob => resolve(blob), "image/png"));
  } catch {
    return null;
  }
}
