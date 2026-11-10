// A short silent MP4 of the 3D view. Loaded only when a guide is kept.
// The paid render never starts here.

export const GUIDE_W = 640;
export const GUIDE_H = 360;
export const GUIDE_FPS = 8;
export const GUIDE_SECONDS = 5;

export async function encodeGuide(input: {
  canvas: HTMLCanvasElement;
  frames: number;
  fps: number;
  draw(index: number): Promise<void>;
}): Promise<Blob> {
  const mediabunny = await import("mediabunny");
  const { width, height } = input.canvas;
  const codec = await mediabunny.getFirstEncodableVideoCodec(["avc", "vp9", "av1"], { width, height, quality: mediabunny.QUALITY_LOW }).catch(() => null);
  if (!codec) throw new Error("guide-unencodable");
  const target = new mediabunny.BufferTarget();
  const output = new mediabunny.Output({ format: new mediabunny.Mp4OutputFormat(), target });
  const picture = new mediabunny.CanvasSource(input.canvas, { codec, quality: mediabunny.QUALITY_LOW });
  output.addVideoTrack(picture);
  await output.start();
  const frameDuration = 1 / input.fps;
  for (let index = 0; index < input.frames; index += 1) {
    await input.draw(index);
    await picture.add(index * frameDuration, frameDuration);
  }
  await output.finalize();
  if (!target.buffer) throw new Error("guide-empty");
  return new Blob([target.buffer], { type: "video/mp4" });
}
