// Turn a visitor file into the base64 forms Router schemas document, and find the
// media URL or data URI in a Router result. No network.

const STEP = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += STEP) {
    binary += String.fromCharCode(...bytes.subarray(i, i + STEP));
  }
  return btoa(binary);
}

export interface EncodedFile {
  dataUrl: string;
  base64: string;
  mime: string;
}

/** Image or video bytes for a Router body. Rejects an empty file and anything past `maxBytes`. */
export async function encodeFile(file: Blob, kind: "image" | "video" | "audio", maxBytes: number): Promise<EncodedFile> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.byteLength) throw new Error("empty");
  if (bytes.byteLength > maxBytes) throw new Error("large");
  const mime = file.type && file.type.startsWith(`${kind}/`) ? file.type : kind === "image" ? "image/png" : kind === "video" ? "video/mp4" : "audio/mpeg";
  const base64 = bytesToBase64(bytes);
  return { dataUrl: `data:${mime};base64,${base64}`, base64, mime };
}

const MEDIA_KEY = /^(image|images|url|video_url|audio_url|image_url|img_url|b64_json|video|audio|output|outputs|outputUrl|output_url|model)$/i;

/** The finished file, never an echoed input. `outputUrl` and `output[].url` win over `input`. */
function outputMedia(value: unknown, depth = 0): string | null {
  if (depth > 8 || !value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = outputMedia(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const row = value as Record<string, unknown>;
  for (const key of ["outputUrl", "output_url"]) {
    const item = row[key];
    if (typeof item === "string" && (item.startsWith("https://") || item.startsWith("data:"))) return item.trim();
  }
  if ("output" in row || "outputs" in row) {
    const found = firstMedia(row.output ?? row.outputs, depth + 1, true);
    if (found) return found;
  }
  return null;
}

/** Gemini `inlineData.data` and Veo `bytesBase64Encoded`, with the sibling mime. */
function inlinePayload(row: Record<string, unknown>): string | null {
  const inline = row.inlineData && typeof row.inlineData === "object" && !Array.isArray(row.inlineData)
    ? row.inlineData as Record<string, unknown> : null;
  const source = inline ?? row;
  const raw = typeof source.bytesBase64Encoded === "string" ? source.bytesBase64Encoded
    : typeof source.data === "string" && (typeof source.mimeType === "string" || inline) ? source.data
    : null;
  if (!raw || raw.trim().length < 40) return null;
  const text = raw.trim();
  if (text.startsWith("https://") || text.startsWith("data:")) return text;
  const mime = typeof source.mimeType === "string" && source.mimeType.includes("/") ? source.mimeType : "application/octet-stream";
  return `data:${mime};base64,${text.replace(/\s/g, "")}`;
}

/** First https URL or data URI in a Router JSON result. Base64 fields become a data URI. */
export function firstMedia(value: unknown, depth = 0, nested = false): string | null {
  if (!nested) {
    const out = outputMedia(value, depth);
    if (out) return out;
  }
  if (depth > 8) return null;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.startsWith("https://") || text.startsWith("data:")) return text;
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstMedia(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const inline = inlinePayload(row);
  if (inline) return inline;
  for (const [key, item] of Object.entries(row)) {
    if (!MEDIA_KEY.test(key)) continue;
    if (typeof item === "string" && item.length > 80 && !item.startsWith("http") && !item.startsWith("data:")) {
      const mime = key.toLowerCase() === "b64_json" ? "image/png" : "application/octet-stream";
      return `data:${mime};base64,${item.replace(/\s/g, "")}`;
    }
    const found = firstMedia(item, depth + 1);
    if (found) return found;
  }
  for (const item of Object.values(row)) {
    const found = firstMedia(item, depth + 1);
    if (found) return found;
  }
  return null;
}

export function dataUriToBytes(uri: string): { bytes: Uint8Array; mime: string } | null {
  const match = /^data:([^;,]+)?;base64,([A-Za-z0-9+/=\s]+)$/.exec(uri);
  if (!match) return null;
  const binary = atob(match[2].replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, mime: match[1] || "application/octet-stream" };
}
