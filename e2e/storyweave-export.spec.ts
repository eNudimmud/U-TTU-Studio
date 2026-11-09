import { expect, test } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

// The real encoder, in this browser, with a generated picture and a generated tone.
// No Comfy call. The bytes are inspected after the run.

test("StoryWeave export writes a picture, a tone and a caption", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one browser");
  test.setTimeout(120_000);
  await page.goto("/storyboard?storyboard=sw");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  const bytes = await page.evaluate(async () => {
    const api = (window as unknown as { __uttuStoryweave?: {
      exportMp4: (input: unknown) => Promise<Blob>;
      buildCut: (board: unknown, edit: unknown, media: unknown) => { edit: { audio: unknown[] }; captions: { text: string }[]; missing: string[] };
    } }).__uttuStoryweave;
    if (!api) throw new Error("export hook missing");
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#c4563a";
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("STREET", 24, 96);
    const png = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!), "image/png"));
    const rate = 48_000;
    const samples = rate;
    const pcm = new Int16Array(samples);
    for (let i = 0; i < samples; i += 1) pcm[i] = Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 8000);
    const wav = new ArrayBuffer(44 + pcm.byteLength);
    const view = new DataView(wav);
    const mark = (offset: number, text: string) => { for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i)); };
    mark(0, "RIFF");
    view.setUint32(4, 36 + pcm.byteLength, true);
    mark(8, "WAVE");
    mark(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    mark(36, "data");
    view.setUint32(40, pcm.byteLength, true);
    new Int16Array(wav, 44).set(pcm);
    const picture = URL.createObjectURL(png);
    const tone = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
    const board = {
      id: "probe", titre: "Probe", idee: "", format: "paysage", musique: "tone",
      sequences: [{
        id: "seq", titre: "", resume: "",
        plans: [{
          id: "shot", titre: "Street", action: "Walk", duree: 2, format: "paysage", rendu: "fidele",
          dialogue: { type: "voixoff", qui: null, texte: "Hello there", source: "visiteur", propositions: [] },
          refs: [], son: { ambiance: "" },
        }],
      }],
    };
    const edit = {
      trim: {}, voiceAt: {}, music: null, texts: [], hidden: [], cuts: {},
      sources: { "voice:shot": "Projets/atelier/Assets/tone.wav", music: "Projets/atelier/Assets/bed.wav" },
      bundles: {}, volume: { "voice:shot": 0.4 },
    };
    const built = api.buildCut(board, edit, {
      video: { shot: { url: picture, seconds: 2, kind: "image" } },
      audio: {
        "voice:shot": { url: tone, seconds: 1, kind: "audio" },
        music: { url: tone, seconds: 1, kind: "audio" },
      },
    });
    if (!built.captions.some(item => item.text === "Hello there")) throw new Error("caption missing");
    const blob = await api.exportMp4({
      edit: built.edit, captions: built.captions, urlOf: (source: string) => source, onProgress: () => undefined,
    });
    const raw = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (const byte of raw) binary += String.fromCharCode(byte);
    return { base64: btoa(binary), type: blob.type, captions: built.captions.length, audio: built.edit.audio.length };
  });
  expect(bytes.audio).toBeGreaterThanOrEqual(2);
  expect(bytes.captions).toBeGreaterThan(0);
  const file = Buffer.from(bytes.base64, "base64");
  writeFileSync("/opt/cursor/artifacts/storyweave-export.mp4", file);
  const mediabunny = await import("mediabunny");
  const input = new mediabunny.Input({ source: new mediabunny.BufferSource(file), formats: mediabunny.ALL_FORMATS });
  try {
    const duration = await input.computeDuration();
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    expect(video, "video stream").toBeTruthy();
    expect(audio, "audio stream").toBeTruthy();
    expect(duration).toBeGreaterThan(1.5);
    expect(duration).toBeLessThan(3);
    const audioStart = audio ? await audio.getFirstTimestamp() : 99;
    const videoStart = video ? await video.getFirstTimestamp() : 99;
    expect(audioStart).toBeGreaterThanOrEqual(0);
    expect(audioStart).toBeLessThan(1);
    expect(videoStart).toBeGreaterThanOrEqual(0);
    expect(videoStart).toBeLessThan(1);
    expect(await audio!.computeDuration()).toBeGreaterThan(0.4);
  } finally {
    input.dispose();
  }
  const probed = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,start_time,width,height", "-of", "json", "/opt/cursor/artifacts/storyweave-export.mp4"], { encoding: "utf8" });
  const media = JSON.parse(probed) as { format: { duration: string }; streams: { codec_type: string; codec_name: string; start_time: string; width?: number; height?: number }[] };
  expect(Number(media.format.duration)).toBeGreaterThan(1.5);
  expect(Number(media.format.duration)).toBeLessThan(3);
  expect(media.streams.map(stream => stream.codec_type).sort()).toEqual(["audio", "video"]);
  for (const stream of media.streams) expect(Number(stream.start_time)).toBeLessThan(0.2);
  const loud = spawnSync("ffmpeg", ["-hide_banner", "-i", "/opt/cursor/artifacts/storyweave-export.mp4", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const loudText = `${loud.stdout}\n${loud.stderr}`;
  const mean = /mean_volume:\s*(-?\d+(?:\.\d+)?) dB/.exec(loudText)?.[1];
  expect(Number(mean), loudText).toBeGreaterThan(-40);
  const picture = media.streams.find(stream => stream.codec_type === "video");
  const width = picture?.width ?? 0;
  const height = picture?.height ?? 0;
  const frame = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", "0.4", "-i", "/opt/cursor/artifacts/storyweave-export.mp4", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], { maxBuffer: 8_000_000 });
  expect(frame.length).toBe(width * height * 3);
  let light = 0;
  for (let y = height - 70; y < height - 28; y += 1) {
    for (let x = 16; x < 220; x += 1) {
      const index = (y * width + x) * 3;
      if (frame[index] > 200 && frame[index + 1] > 200 && frame[index + 2] > 200) light += 1;
    }
  }
  expect(light).toBeGreaterThan(12);
});
