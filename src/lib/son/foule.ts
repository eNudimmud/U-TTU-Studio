// Crowd: several distinct voices say one short line, then two crowd beds and one
// ambience. The mix is local and costs nothing. Prices use devisCaracteres and devisSfx.

import { CATALOGUE_VOIX } from "./catalogue-voix.ts";
import { devisCaracteres, devisSfx, round2 } from "./devis.ts";
import type { AppelSon } from "./lot.ts";
import { VOIX_ID } from "./voix.ts";

export const FOULE_MAX = 60;
export const FOULE_VOIX_MIN = 3;
export const FOULE_VOIX_MAX = 5;

/** Mixed genders, in a fixed order, so the quote does not change between visits. */
const ROTATION = [VOIX_ID.sarah, VOIX_ID.roger, VOIX_ID.laura, "IKne3meq5aSn9XLyUdCD", "SAz9YHcvj6GT2YYXdXww"];

/** Cycle chosen so a 12-character shout bills 23, 22, 21, 23… characters. */
const TAGS = ["[shouting]", "[excited]", "[laughs]"];

const MUR = [
  "A dense crowd, many voices together, no single speaker.",
  "A wall of crowd voices, overlapping, no one voice in front.",
];

export interface CoucheVoix {
  voiceId: string;
  text: string;
  chars: number;
  credits: number;
}

export interface CoucheSfx {
  text: string;
  seconds: number;
  credits: number;
}

export interface DevisFoule {
  shout: string;
  voices: CoucheVoix[];
  crowd: [CoucheSfx, CoucheSfx];
  ambience: CoucheSfx;
  /** Mean of the voice layers. 0 when the shout is empty. */
  each: number;
  voiceCredits: number;
  total: number;
  high: number;
  seconds: 5 | 10;
  mix: 0;
}

export function nombreVoixFoule(value: number): number {
  const n = Math.round(value);
  if (n <= FOULE_VOIX_MIN) return FOULE_VOIX_MIN;
  if (n >= FOULE_VOIX_MAX) return FOULE_VOIX_MAX;
  return n;
}

export function secondesFoule(value: number | undefined): 5 | 10 {
  return value === 10 ? 10 : 5;
}

export function criFoule(shout: string): string {
  return shout.replace(/\s+/g, " ").trim().slice(0, FOULE_MAX);
}

function coucheSfx(text: string, seconds: 5 | 10): CoucheSfx {
  return { text, seconds, credits: devisSfx(seconds) };
}

function avecLieu(base: string, ambience: string): string {
  const place = ambience.replace(/\s+/g, " ").trim();
  return place ? `${base} ${place}` : base;
}

export function devisFoule(input: { shout?: string; voices?: number; seconds?: number; ambience?: string }): DevisFoule {
  const shout = criFoule(input.shout ?? "");
  const count = nombreVoixFoule(input.voices ?? 4);
  const seconds = secondesFoule(input.seconds);
  const place = input.ambience ?? "";
  const voices: CoucheVoix[] = shout
    ? ROTATION.slice(0, count).map((voiceId, index) => {
      const text = `${TAGS[index % TAGS.length]} ${shout}`;
      return { voiceId, text, chars: text.length, credits: devisCaracteres(text.length) };
    })
    : [];
  const voiceCredits = voices.reduce((sum, row) => round2(sum + row.credits), 0);
  const crowd: [CoucheSfx, CoucheSfx] = [
    coucheSfx(avecLieu(MUR[0], place), seconds),
    coucheSfx(avecLieu(MUR[1], place), seconds),
  ];
  const ambience = coucheSfx(avecLieu("Ambience only, no voices.", place), seconds);
  const total = round2(voiceCredits + crowd[0].credits + crowd[1].credits + ambience.credits);
  const each = voices.length ? round2(voiceCredits / voices.length) : 0;
  return { shout, voices, crowd, ambience, each, voiceCredits, total, high: round2(total * 1.5), seconds, mix: 0 };
}

export function planFoule(input: { shout?: string; voices?: number; seconds?: number; ambience?: string; seeds: readonly number[] }): AppelSon[] {
  const devis = devisFoule(input);
  const voices: AppelSon[] = devis.voices.map((row, index) => ({
    tool: "son-voix",
    prompt: row.text,
    voiceId: row.voiceId,
    seed: input.seeds[index],
  }));
  const beds: AppelSon[] = [devis.crowd[0], devis.crowd[1], devis.ambience].map((row, index) => ({
    tool: "son-bruitage" as const,
    prompt: row.text,
    seconds: row.seconds,
    seed: input.seeds[voices.length + index],
  }));
  return [...voices, ...beds];
}

/** The rotation ids are real catalogue voices. */
export function voixFouleConnues(): boolean {
  return ROTATION.every(id => CATALOGUE_VOIX.some(voix => voix.id === id));
}
