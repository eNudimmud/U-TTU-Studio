import { crc32, deflateSync } from "node:zlib";
import { z } from "zod";
import { validSize, type EditPixels } from "../../../registry/edit.ts";

const raster = { width: z.int().positive(), height: z.int().positive(), rgba: z.string() };
export const editSchema = z.discriminatedUnion("area", [
  z.strictObject({ ...raster, area: z.literal("whole") }),
  z.strictObject({ ...raster, area: z.literal("painted"), mask: z.string() }),
]);

function decode(value: string, length: number) {
  if (value.length !== Math.ceil(length / 3) * 4) throw new Error();
  const bytes = Buffer.from(value, "base64");
  if (bytes.length !== length || bytes.toString("base64") !== value) throw new Error();
  return bytes;
}

// Encode only the expected samples. No original file, EXIF, name or arbitrary URL
// crosses the provider boundary. PNG uses filter 0 and either RGBA or grayscale.
function chunk(type: string, data: Buffer) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4, 4, "ascii");
  data.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

function png(width: number, height: number, pixels: Buffer, channels: 1 | 4) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 4 ? 6 : 0;
  const stride = width * channels;
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    pixels.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 1 })), chunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

export function providerInputs(edit: EditPixels) {
  const { width, height } = edit;
  if (!validSize(width, height)) throw new Error();
  const count = width * height;
  const pixels = decode(edit.rgba, count * 4);
  const mask = edit.area === "painted" ? decode(edit.mask, count) : undefined;
  if (mask && (!mask.includes(255) || !mask.includes(0) || mask.some(value => value !== 0 && value !== 255))) {
    throw new Error();
  }
  return {
    images: [png(width, height, pixels, 4)],
    ...(mask && { mask: png(width, height, mask, 1) }),
  };
}
