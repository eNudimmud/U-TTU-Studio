import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The real encoder, in this browser, with a generated picture and a generated tone.
// No Comfy call. The file is read back twice: its tracks by mediabunny in Node, and its picture and
// sound decoded by the same browser (a <video> frame, decodeAudioData). No system ffmpeg needed.
// The file is kept with the test results (or in SW_CAPTURES when set) for a human to play.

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
    const buffer = await blob.arrayBuffer();
    // Picture: the caption must be burnt into the frame (light text, bottom left), read at 0.4 s.
    const player = document.createElement("video");
    player.muted = true;
    player.playsInline = true;
    player.src = URL.createObjectURL(blob);
    await new Promise<void>((resolve, reject) => {
      player.onloadeddata = () => resolve();
      player.onerror = () => reject(new Error("the browser cannot decode the exported video"));
    });
    await new Promise<void>(resolve => { player.onseeked = () => resolve(); player.currentTime = 0.4; });
    const width = player.videoWidth;
    const height = player.videoHeight;
    const still = document.createElement("canvas");
    still.width = width;
    still.height = height;
    const stillCtx = still.getContext("2d", { willReadFrequently: true });
    if (!stillCtx) throw new Error("canvas");
    stillCtx.drawImage(player, 0, 0, width, height);
    const band = stillCtx.getImageData(16, height - 70, 204, 42).data;
    let light = 0;
    for (let i = 0; i < band.length; i += 4) if (band[i] > 200 && band[i + 1] > 200 && band[i + 2] > 200) light += 1;
    URL.revokeObjectURL(player.src);
    // Sound: decode the AAC/Opus track and measure its mean level (RMS, dBFS), like ffmpeg volumedetect.
    const decoded = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(buffer.slice(0));
    let sum = 0;
    let count = 0;
    for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) {
      const data = decoded.getChannelData(channel);
      for (let i = 0; i < data.length; i += 1) { sum += data[i] * data[i]; count += 1; }
    }
    const meanDb = count ? 20 * Math.log10(Math.sqrt(sum / count) || 1e-9) : -Infinity;
    const raw = new Uint8Array(buffer);
    let binary = "";
    for (const byte of raw) binary += String.fromCharCode(byte);
    return {
      base64: btoa(binary), type: blob.type, captions: built.captions.length, audio: built.edit.audio.length,
      width, height, light, meanDb, soundSeconds: decoded.duration,
    };
  });
  expect(bytes.audio).toBeGreaterThanOrEqual(2);
  expect(bytes.captions).toBeGreaterThan(0);
  const file = Buffer.from(bytes.base64, "base64");
  const dir = process.env.SW_CAPTURES || info.outputDir;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "storyweave-export.mp4"), file);
  const mediabunny = await import("mediabunny");
  const input = new mediabunny.Input({ source: new mediabunny.BufferSource(file), formats: mediabunny.ALL_FORMATS });
  try {
    expect(await input.getMimeType()).toContain("video/mp4");
    const tracks = await input.getTracks();
    expect(tracks.map(track => track.type).sort(), "exactly one picture and one sound").toEqual(["audio", "video"]);
    const duration = await input.computeDuration();
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    expect(video, "video stream").toBeTruthy();
    expect(audio, "audio stream").toBeTruthy();
    expect(video!.codec, "video codec").toBeTruthy();
    expect(audio!.codec, "audio codec").toBeTruthy();
    expect(duration).toBeGreaterThan(1.5);
    expect(duration).toBeLessThan(3);
    expect(video!.displayWidth).toBe(bytes.width);
    expect(video!.displayHeight).toBe(bytes.height);
    expect(bytes.width).toBeGreaterThan(220);
    expect(bytes.height).toBeGreaterThan(70);
    const audioStart = await audio!.getFirstTimestamp();
    const videoStart = await video!.getFirstTimestamp();
    expect(audioStart).toBeGreaterThanOrEqual(0);
    expect(audioStart).toBeLessThan(0.2);
    expect(videoStart).toBeGreaterThanOrEqual(0);
    expect(videoStart).toBeLessThan(0.2);
    expect(await audio!.computeDuration()).toBeGreaterThan(0.4);
  } finally {
    input.dispose();
  }
  expect(bytes.soundSeconds, "decoded sound length").toBeGreaterThan(0.4);
  expect(bytes.meanDb, "mean sound level (dBFS)").toBeGreaterThan(-40);
  expect(bytes.light, "caption pixels burnt into the picture").toBeGreaterThan(12);
});
