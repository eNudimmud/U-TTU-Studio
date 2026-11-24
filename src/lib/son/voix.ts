// Voices already named on the GPU graphs (Sarah for a voice-over, Roger and Laura
// taking turns). The ids are the public ElevenLabs premade voices. Router Text-to-Dialogue
// takes those ids; the GPU graph keeps the selector nodes 211 (Roger) and 219 (Laura).

import { diriger, langueSure } from "./direction.ts";

/** Lower than the old 0.5, which read every line in the middle of the range. */
export const VOICE_STABILITY = 0.35;

export const VOIX_ID = {
  sarah: "EXAVITQu4vr4xnSDxMaL",
  roger: "CwhRBWXzGAHq8TQ4Fs17",
  laura: "FGY2WhTYpPnrIDTdsKH5",
} as const;

const MAX_TURNS = 10;
const MAX_CHARS = 2000;
const VOICE_CHARS = 5000;

/** A colon after these words is a sentence, not « Name: line ». */
const NOT_A_NAME = new Set(["wait", "stop", "yes", "no", "oh", "ah", "hey", "attention", "attends", "warte", "espera", "non", "oui", "ja", "si"]);

const NAME = /^([\p{L}][\p{L}\p{M}'.’-]{0,24}(?:\s+[\p{L}][\p{L}\p{M}'.’-]{0,24}){0,2})\s*[:：]\s+(\S[\s\S]*)$/u;

export interface Tour {
  text: string;
  voiceId: string;
  /** GPU selector: 211 is Roger, 219 is Laura. */
  node: "211" | "219";
  speaker: string | null;
}

function parseLine(line: string): { speaker: string | null; text: string } {
  const match = line.match(NAME);
  if (!match) return { speaker: null, text: line };
  const speaker = match[1].trim();
  const folded = speaker.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  if (NOT_A_NAME.has(folded)) return { speaker: null, text: line };
  return { speaker, text: match[2].trim() };
}

/** One non-empty line is one turn. The same speaker keeps the same voice. */
export function toursDialogue(prompt: string, maxTurns = MAX_TURNS): Tour[] {
  const lines = prompt.split(/\n+/).map(line => line.trim()).filter(Boolean).slice(0, maxTurns);
  const speakers = new Map<string, 0 | 1>();
  const tours: Tour[] = [];
  let chars = 0;
  let anon = 0;
  for (const line of lines) {
    const parsed = parseLine(line);
    let text = diriger(parsed.text, { kind: "replique" }).text;
    if (!text) continue;
    if (chars >= MAX_CHARS) break;
    if (chars + text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS - chars);
    const key = parsed.speaker ? parsed.speaker.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase() : "";
    let slot: 0 | 1;
    if (key) {
      if (!speakers.has(key)) speakers.set(key, (speakers.size % 2) as 0 | 1);
      slot = speakers.get(key)!;
    } else {
      slot = (anon % 2) as 0 | 1;
      anon += 1;
    }
    chars += text.length;
    tours.push({
      text,
      voiceId: slot === 0 ? VOIX_ID.roger : VOIX_ID.laura,
      node: slot === 0 ? "211" : "219",
      speaker: parsed.speaker,
    });
  }
  return tours;
}

export function texteVoix(prompt: string): string {
  const trimmed = prompt.trim();
  if (!trimmed) return "";
  return diriger(trimmed, { kind: "voixoff" }).text.slice(0, VOICE_CHARS);
}

export function texteDialogue(prompt: string): string {
  return toursDialogue(prompt).map(tour => tour.text).join("");
}

/** One Text-to-Dialogue turn. Sarah matches the GPU voice-over graph. */
export function corpsVoix(prompt: string): Record<string, unknown> {
  const text = texteVoix(prompt);
  const code = langueSure(text);
  return {
    inputs: [{ text, voice_id: VOIX_ID.sarah }],
    settings: { stability: VOICE_STABILITY },
    ...(code ? { language_code: code } : {}),
  };
}

/** One line, one turn, Roger and Laura. Never one block on a single voice. */
export function corpsDialogue(prompt: string): Record<string, unknown> {
  const tours = toursDialogue(prompt);
  const code = langueSure(tours.map(tour => tour.text).join(" "));
  return {
    inputs: tours.map(tour => ({ text: tour.text, voice_id: tour.voiceId })),
    settings: { stability: VOICE_STABILITY },
    ...(code ? { language_code: code } : {}),
  };
}
