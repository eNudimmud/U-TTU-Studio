// The editor works on ONE raster, never on a URL or a file from the example library.
export const minPixels = 262_144;
export const maxPixels = 1_000_000;
export const maxBytes = 20_000_000;
export const sourceRatio = "match_first_image";

export type EditPixels = { width: number; height: number; rgba: string } & (
  | { area: "whole" }
  | { area: "painted"; mask: string }
);

export function validSize(w: number, h: number) {
  return Number.isSafeInteger(w) && Number.isSafeInteger(h) &&
    Math.min(w, h) >= 177 && Math.max(w, h) <= 8 * Math.min(w, h) &&
    w * h >= minPixels && w * h <= maxPixels;
}

// Keep the input proportions within one pixel of the original, including portrait images.
export function workingSize(w: number, h: number) {
  if (validSize(w, h)) return { width: w, height: h };
  if (!(w > 0 && h > 0) || Math.max(w, h) > 8 * Math.min(w, h)) return;
  const upscale = w * h < minPixels;
  const factor = Math.sqrt((upscale ? minPixels : maxPixels) / (w * h));
  const round = upscale ? Math.ceil : Math.floor;
  const small = round(Math.min(w, h) * factor);
  const large = Math.min(8 * small, round(Math.max(w, h) * factor));
  if (!validSize(small, large)) return;
  return w < h ? { width: small, height: large } : { width: large, height: small };
}
