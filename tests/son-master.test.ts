// Local voice mastering. ffmpeg only, 0 credits, no Router and no Comfy.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { masterVoice, masterVoiceResponse } from "../src/lib/son/master.ts";

function quietWav(): Uint8Array {
  const sampleRate = 44100;
  const samples = sampleRate;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) {
    const value = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.02;
    data.writeInt16LE(Math.round(value * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return new Uint8Array(Buffer.concat([header, data]));
}

function rms(wav: Uint8Array): { rms: number; peak: number } {
  const data = Buffer.from(wav);
  const at = data.indexOf("data");
  const raw = data.subarray(at + 8);
  let sum = 0;
  let peak = 0;
  let count = 0;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const sample = raw.readInt16LE(i) / 32768;
    sum += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
    count += 1;
  }
  return { rms: Math.sqrt(sum / count), peak };
}

describe("local voice mastering", () => {
  it("raises a quiet voice with loudnorm and keeps the peak under the limiter", async () => {
    const input = quietWav();
    const output = await masterVoice(input, "wav");
    const before = rms(input);
    const after = rms(output);
    assert.ok(after.rms > before.rms * 4, `rms ${before.rms} → ${after.rms}`);
    assert.ok(after.peak < 0.95, `peak ${after.peak}`);
  });

  it("returns the original bytes when ffmpeg cannot read them, and skips other models", async () => {
    const junk = Uint8Array.from([1, 2, 3]);
    assert.deepEqual(await masterVoice(junk, "mp3"), junk);
    const wav = quietWav();
    const skipped = await masterVoiceResponse("elevenlabs/eleven_sfx_v2", new Response(Buffer.from(wav), {
      status: 200,
      headers: { "content-type": "audio/wav", "x-comfy-credits-used": "2.46" },
    }));
    assert.equal(skipped.headers.get("x-comfy-credits-used"), "2.46");
    assert.deepEqual(new Uint8Array(await skipped.arrayBuffer()), wav);
    const failed = await masterVoiceResponse("elevenlabs/eleven_v4", new Response(Buffer.from(junk), {
      status: 200,
      headers: { "content-type": "audio/mpeg", "x-comfy-credits-used": "3.21" },
    }));
    assert.equal(failed.headers.get("x-comfy-credits-used"), "3.21");
    assert.deepEqual(new Uint8Array(await failed.arrayBuffer()), junk);
  });
});
