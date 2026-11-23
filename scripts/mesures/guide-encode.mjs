// Headless timing of the guide encoder (H.264, 1280×720, 24 fps, 5 s).
// No network, no Comfy. Uses the system Chrome through Playwright.
// Run: node scripts/mesures/guide-encode.mjs

import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const bundle = readFileSync(new URL("../../node_modules/mediabunny/dist/bundles/mediabunny.min.mjs", import.meta.url));
const page = `<!doctype html><script type="module">
import * as mb from "./mediabunny.min.mjs";
const paint = (ctx, w, h, index, detailed) => {
  ctx.fillStyle = "#d7d4cc";
  ctx.fillRect(0, 0, w, h);
  const n = 18;
  for (let i = 0; i < n; i += 1) {
    const x = ((i * 97 + index * 3) % (w + 80)) - 40;
    const y = 40 + (i * 53) % (h - 80);
    const bw = 36 + (i % 5) * 14;
    const bh = 28 + (i % 7) * 18;
    ctx.fillStyle = ["#c4b4a4", "#8d9aa3", "#b7c3b0", "#e4d2b8", "#9a8f88"][i % 5];
    ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = "#6e625c";
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + bw / 2, y - 16);
    ctx.lineTo(x + bw + 4, y);
    ctx.fill();
  }
  if (!detailed) return;
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  for (let p = 0; p < data.length; p += 16) {
    const j = (p * 13 + index * 17) & 255;
    data[p] = (data[p] + j) & 255;
    data[p + 1] = (data[p + 1] + (j >> 1)) & 255;
  }
  ctx.putImageData(image, 0, 0);
};
window.encodeGuide = async (mode) => {
  const detailed = mode === "photo";
  const readback = mode === "readback";
  const w = 1280, h = 720, fps = 24, frames = fps * 5;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const pixels = readback ? new Uint8ClampedArray(w * h * 4) : null;
  if (pixels) for (let i = 0; i < pixels.length; i += 4) { pixels[i] = 180; pixels[i + 1] = 176; pixels[i + 2] = 168; pixels[i + 3] = 255; }
  const codec = await mb.getFirstEncodableVideoCodec(["avc"], { width: w, height: h });
  if (!codec) throw new Error("guide-unencodable");
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat(), target });
  const picture = new mb.CanvasSource(canvas, { codec, quality: mb.QUALITY_MEDIUM });
  output.addVideoTrack(picture);
  await output.start();
  const step = 1 / fps;
  let drawMs = 0;
  let encodeMs = 0;
  const started = performance.now();
  for (let index = 0; index < frames; index += 1) {
    const a = performance.now();
    if (pixels) {
      pixels[(index * 17) % (pixels.length - 4)] = index & 255;
      const image = new ImageData(pixels, w, h);
      ctx.putImageData(image, 0, 0);
    } else paint(ctx, w, h, index, detailed);
    const b = performance.now();
    await picture.add(index * step, step);
    const c = performance.now();
    drawMs += b - a;
    encodeMs += c - b;
  }
  await output.finalize();
  const totalMs = performance.now() - started;
  return { codec, bytes: target.buffer.byteLength, frames, fps, width: w, height: h, drawMs, encodeMs, totalMs, mode };
};
</script>`;

const server = createServer((req, res) => {
  if (req.url?.startsWith("/mediabunny.min.mjs")) {
    res.setHeader("content-type", "text/javascript");
    res.end(bundle);
    return;
  }
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(page);
});

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const tab = await browser.newPage();
  await tab.goto(`http://127.0.0.1:${port}/`);
  await tab.waitForFunction(() => typeof window.encodeGuide === "function");
  const flat = await tab.evaluate(() => window.encodeGuide("flat"));
  const readback = await tab.evaluate(() => window.encodeGuide("readback"));
  const photo = await tab.evaluate(() => window.encodeGuide("photo"));
  const round = row => ({
    ...row,
    drawMs: Math.round(row.drawMs),
    encodeMs: Math.round(row.encodeMs),
    totalMs: Math.round(row.totalMs),
    kib: Math.round(row.bytes / 1024),
  });
  console.log(JSON.stringify({ flat: round(flat), readback: round(readback), photo: round(photo) }, null, 2));
} finally {
  await browser.close();
  server.close();
}
