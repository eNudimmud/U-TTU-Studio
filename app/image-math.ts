export function clamp(n: number, max: number) { return Math.max(0, Math.min(n, max)); }

// Store the centre in source pixels, independent of screen density and CSS scaling.
export function cropBox(w: number, h: number, format: string, zoom: number, cx: number, cy: number) {
  const [a, b] = format.split(":").map(Number);
  const scale = Math.min(w / a, h / b) / zoom;
  const width = Math.max(1, Math.round(a * scale)), height = Math.max(1, Math.round(b * scale));
  return { x: clamp(Math.round(cx - width / 2), w - width), y: clamp(Math.round(cy - height / 2), h - height), width, height };
}

// Quantise a small sample and average its original RGB values, excluding transparent pixels.
export function swatches(bytes: Uint8ClampedArray) {
  const bins = new Map<number, number[]>();
  for (let i = 0; i < bytes.length; i += 4) {
    if (bytes[i + 3] < 128) continue;
    const r = bytes[i], g = bytes[i + 1], b = bytes[i + 2];
    const key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0] += r; bin[1] += g; bin[2] += b; bin[3]++;
    bins.set(key, bin);
  }
  const colors = Array.from(bins.values()).sort((a, b) => b[3] - a[3]);
  const result: number[][] = [];
  for (const color of colors) {
    const rgb = color.slice(0, 3).map(n => Math.round(n / color[3]));
    if (result.some(other => Math.hypot(...rgb.map((n, i) => n - other[i])) < 48)) continue;
    result.push(rgb);
    if (result.length === 5) break;
  }
  return result.map(rgb => "#" + rgb.map(n => n.toString(16).padStart(2, "0")).join("").toUpperCase());
}
