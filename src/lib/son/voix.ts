// Voices already named on the GPU graphs (Sarah for a voice-over, Roger and Laura
// taking turns). The ids are the public ElevenLabs premade voices. Router Text-to-Dialogue
// takes those ids; the GPU graph keeps the selector nodes 211 (Roger) and 219 (Laura).

import { voixParId } from "./catalogue-voix.ts";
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
  /** Sent text, acting tag included when the studio added one. */
  text: string;
  /** The line without a leading tag, for the screen. */
  plain: string;
  /** Cue id when the studio added the tag. Null when the visitor already wrote one. */
  cue: string | null;
  voiceId: string;
  /**
   * GPU selector: 211 is Roger, 219 is Laura. The dialogue graph only has those
   * two nodes, so any other catalogue voice stays on the slot's selector.
   * Router sends the real id.
   */
  node: "211" | "219";
  /** 0 is the first speaker (Roger unless the visitor picked someone else). */
  slot: 0 | 1;
  speaker: string | null;
  /** Stable key for the voice map: a folded name, or the anonymous slot. */
  key: string;
}

export interface Personnage {
  key: string;
  name: string | null;
  slot: 0 | 1;
  voiceId: string;
  lines: number;
  /** True when the visitor has not picked a voice for this speaker. */
  fallback: boolean;
}

function parseLine(line: string): { speaker: string | null; text: string } {
  const match = line.match(NAME);
  if (!match) return { speaker: null, text: line };
  const speaker = match[1].trim();
  const folded = speaker.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  if (NOT_A_NAME.has(folded)) return { speaker: null, text: line };
  return { speaker, text: match[2].trim() };
}

function foldName(name: string): string {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Drop one leading audio tag so the screen never shows the raw English tag. */
export function sansTag(text: string): string {
  return text.replace(/^\[[^\[\]\n]{1,80}\]\s*/, "").trim();
}

/**
 * A catalogue id, or the slot default. The GPU node follows Laura and Roger only:
 * Jessica on slot 0 still wires node 211, and Router gets Jessica's id.
 */
export function voixDuSlot(slot: 0 | 1, key: string, voices?: Readonly<Record<string, string>>): { voiceId: string; node: "211" | "219"; fallback: boolean } {
  const fallbackId = slot === 0 ? VOIX_ID.roger : VOIX_ID.laura;
  const asked = voixParId(voices?.[key]);
  const voiceId = asked?.id ?? fallbackId;
  const node: "211" | "219" = voiceId === VOIX_ID.laura ? "219" : voiceId === VOIX_ID.roger ? "211" : (slot === 0 ? "211" : "219");
  return { voiceId, node, fallback: !asked };
}

/** One non-empty line is one turn. The same speaker keeps the same voice. */
export function toursDialogue(prompt: string, maxTurns = MAX_TURNS, voices?: Readonly<Record<string, string>>): Tour[] {
  const lines = prompt.split(/\n+/).map(line => line.trim()).filter(Boolean).slice(0, maxTurns);
  const speakers = new Map<string, 0 | 1>();
  const tours: Tour[] = [];
  let chars = 0;
  let anon = 0;
  for (const line of lines) {
    const parsed = parseLine(line);
    const directed = diriger(parsed.text, { kind: "replique" });
    let text = directed.text;
    if (!text) continue;
    if (chars >= MAX_CHARS) break;
    if (chars + text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS - chars);
    const named = parsed.speaker ? foldName(parsed.speaker) : "";
    let slot: 0 | 1;
    let key: string;
    if (named) {
      if (!speakers.has(named)) speakers.set(named, (speakers.size % 2) as 0 | 1);
      slot = speakers.get(named)!;
      key = named;
    } else {
      slot = (anon % 2) as 0 | 1;
      anon += 1;
      key = `slot-${slot}`;
    }
    chars += text.length;
    const voice = voixDuSlot(slot, key, voices);
    tours.push({
      text,
      plain: sansTag(text),
      cue: directed.cue,
      voiceId: voice.voiceId,
      node: voice.node,
      slot,
      speaker: parsed.speaker,
      key,
    });
  }
  return tours;
}

/** Speakers in the order they appear. Anonymous lines share a card per slot. */
export function personnagesDialogue(prompt: string, voices?: Readonly<Record<string, string>>): Personnage[] {
  const order: Personnage[] = [];
  const by = new Map<string, Personnage>();
  for (const tour of toursDialogue(prompt, MAX_TURNS, voices)) {
    const found = by.get(tour.key);
    if (found) {
      found.lines += 1;
      continue;
    }
    const row: Personnage = {
      key: tour.key,
      name: tour.speaker,
      slot: tour.slot,
      voiceId: tour.voiceId,
      lines: 1,
      fallback: voixDuSlot(tour.slot, tour.key, voices).fallback,
    };
    by.set(tour.key, row);
    order.push(row);
  }
  return order;
}

export function texteVoix(prompt: string): string {
  const trimmed = prompt.trim();
  if (!trimmed) return "";
  return diriger(trimmed, { kind: "voixoff" }).text.slice(0, VOICE_CHARS);
}

export function texteDialogue(prompt: string): string {
  return toursDialogue(prompt).map(tour => tour.text).join("");
}

function graine(seed: number | undefined): number | undefined {
  if (seed === undefined || !Number.isSafeInteger(seed) || seed < 0) return undefined;
  return seed % 4294967296;
}

/** One Text-to-Dialogue turn. Sarah matches the GPU voice-over graph. */
export function corpsVoix(prompt: string, options?: { voiceId?: string; seed?: number }): Record<string, unknown> {
  const text = texteVoix(prompt);
  const code = langueSure(text);
  const voiceId = voixParId(options?.voiceId)?.id ?? VOIX_ID.sarah;
  const seed = graine(options?.seed);
  return {
    inputs: [{ text, voice_id: voiceId }],
    settings: { stability: VOICE_STABILITY },
    ...(code ? { language_code: code } : {}),
    ...(seed !== undefined ? { seed } : {}),
  };
}

/** One line, one turn. Defaults stay Roger then Laura. Never one block on a single voice. */
export function corpsDialogue(prompt: string, options?: { voices?: Readonly<Record<string, string>>; seed?: number }): Record<string, unknown> {
  const tours = toursDialogue(prompt, MAX_TURNS, options?.voices);
  const code = langueSure(tours.map(tour => tour.text).join(" "));
  const seed = graine(options?.seed);
  return {
    inputs: tours.map(tour => ({ text: tour.text, voice_id: tour.voiceId })),
    settings: { stability: VOICE_STABILITY },
    ...(code ? { language_code: code } : {}),
    ...(seed !== undefined ? { seed } : {}),
  };
}
