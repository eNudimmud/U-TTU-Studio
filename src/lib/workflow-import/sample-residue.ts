// An imported graph must run the visitor's work. A prompt, caption or media file
// left over from the template is residue unless a slot overwrites it on submit.

import type { ApiGraph } from "../render/take-graph.ts";

const CREATIVE = new Set(["prompt", "model.prompt", "text", "string", "string_a", "string_b", "replace"]);
const MEDIA_INPUT = new Set(["image", "audio", "video", "file"]);
const LOADER = /^Load(Image|Audio|Video)$/;
const MEDIA_FILE = /\.(png|jpe?g|webp|gif|mp3|wav|ogg|flac|mp4|webm|mov)$/i;

/** The line only tells the model how to use the visitor's own picture, shot or note. */
export function isMethodLine(text: string): boolean {
  const lower = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!lower) return true;
  if (lower === "human") return true;
  if (lower.startsWith("(?:") || lower.includes("(?!") || lower.startsWith("^")) return true;
  const namesSomeone = /\b(a|an|the) (young )?(woman|man|girl|boy|robot|ninja|spy|lamp)\b/.test(lower);
  if (namesSomeone) return false;
  if (/\b(this image|this picture|this character|this person|the subject|the provided|image \d|input image|both images|the input|the video|the picture|the person in|the character in|from image|provided picture|provided image|written scene)\b/.test(lower) || /@image\d*/.test(lower)) {
    return true;
  }
  return /\b(grids?|chromakey|backgrounds?|borders?|outpaint|exploded|components?|orthographic|turnaround|preserve|restyle|outline|cameras?|frames?|quadrants?)\b/.test(lower)
    || /^(color this image|remove the background|edit image according to the caption)$/.test(lower);
}

export interface SampleHit {
  id: string;
  node: string;
  input: string;
  value: string;
}

/** Creative text and loader files that submit would send unchanged. */
export function sampleResidue(graph: ApiGraph, slots: readonly { node: string; input: string }[] = []): SampleHit[] {
  const bound = new Set(slots.map(slot => `${slot.node}.${slot.input}`));
  const hits: SampleHit[] = [];
  for (const [nodeId, node] of Object.entries(graph)) {
    const inputs = node?.inputs;
    if (!inputs) continue;
    for (const [input, value] of Object.entries(inputs)) {
      if (typeof value !== "string" || !value.trim()) continue;
      if (bound.has(`${nodeId}.${input}`)) continue;
      const media = LOADER.test(node.class_type) && MEDIA_INPUT.has(input) && MEDIA_FILE.test(value.trim());
      const creative = CREATIVE.has(input) && !isMethodLine(value);
      if (!media && !creative) continue;
      hits.push({ id: "", node: nodeId, input, value: value.trim() });
    }
  }
  return hits;
}
