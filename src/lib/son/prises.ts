// How many Eleven v4 calls a dialogue takes, and what they should cost.
// N = 1 keeps today's single dialogue call in either mode.
// N > 1, per line: one call per line, repeated N times, each with its own seed.
// N > 1, whole dialogue: N full dialogue calls, each with its own seed.
// The price is the sum of the per-call quotes, never a second price table.

import { devisCaracteres, round2 } from "./devis.ts";
import type { AppelSon } from "./lot.ts";
import { texteDialogue, toursDialogue, type Tour } from "./voix.ts";

export type { AppelSon } from "./lot.ts";
export type ModePrises = "ligne" | "dialogue";
export type NombrePrises = 1 | 2 | 3;

export interface LigneDevis {
  key: string;
  chars: number;
  credits: number;
}

export interface DevisPrises {
  mode: ModePrises;
  takes: NombrePrises;
  lines: number;
  /** What one pass costs, in the mode that will actually be sent. */
  one: number;
  /** Characters of that one pass, acting tags included. */
  chars: number;
  total: number;
  high: number;
  assembly: 0;
  perLine: LigneDevis[];
}

export function nombrePrises(value: number): NombrePrises {
  return value === 2 || value === 3 ? value : 1;
}

function parLigne(tours: readonly Tour[]): LigneDevis[] {
  return tours.map(tour => ({
    key: tour.key,
    chars: tour.text.length,
    credits: devisCaracteres(tour.text.length),
  }));
}

export function devisPrises(input: { prompt: string; mode: ModePrises; takes: number; voices?: Readonly<Record<string, string>> }): DevisPrises {
  const takes = nombrePrises(input.takes);
  const tours = toursDialogue(input.prompt, 10, input.voices);
  const perLine = parLigne(tours);
  const split = perLine.reduce((sum, row) => round2(sum + row.credits), 0);
  const splitChars = perLine.reduce((sum, row) => sum + row.chars, 0);
  const combined = texteDialogue(input.prompt);
  const combinedCredits = combined ? devisCaracteres(combined.length) : 0;
  // One combined call until the visitor asks for more than one take per line.
  const splitNow = input.mode === "ligne" && takes > 1;
  const one = splitNow ? split : combinedCredits;
  const chars = splitNow ? splitChars : combined.length;
  const total = round2(one * takes);
  return {
    mode: input.mode,
    takes,
    lines: tours.length,
    one,
    chars,
    total,
    high: round2(total * 1.5),
    assembly: 0,
    perLine,
  };
}

/** The calls that match devisPrises. Seeds are used in order, one per call. */
export function planPrises(input: { prompt: string; mode: ModePrises; takes: number; voices?: Readonly<Record<string, string>>; seeds: readonly number[] }): { line: number; take: number; call: AppelSon }[] {
  const takes = nombrePrises(input.takes);
  const voices = input.voices;
  if (takes === 1 || input.mode === "dialogue") {
    const count = takes === 1 ? 1 : takes;
    return Array.from({ length: count }, (_, take) => ({
      line: 0,
      take,
      call: { tool: "son-dialogue" as const, prompt: input.prompt, voices, seed: input.seeds[take] },
    }));
  }
  const tours = toursDialogue(input.prompt, 10, voices);
  const out: { line: number; take: number; call: AppelSon }[] = [];
  let index = 0;
  for (let take = 0; take < takes; take += 1) {
    tours.forEach((tour, line) => {
      out.push({
        line,
        take,
        call: { tool: "son-voix", prompt: tour.text, voiceId: tour.voiceId, seed: input.seeds[index] },
      });
      index += 1;
    });
  }
  return out;
}

/** One extra take of a single line, or of the whole dialogue. */
export function appelDePlus(input: { prompt: string; mode: ModePrises; line: number; voices?: Readonly<Record<string, string>>; seed: number }): AppelSon {
  if (input.mode === "dialogue") {
    return { tool: "son-dialogue", prompt: input.prompt, voices: input.voices, seed: input.seed };
  }
  const tour = toursDialogue(input.prompt, 10, input.voices)[input.line];
  if (!tour) return { tool: "son-dialogue", prompt: input.prompt, voices: input.voices, seed: input.seed };
  return { tool: "son-voix", prompt: tour.text, voiceId: tour.voiceId, seed: input.seed };
}

export function prixDePlus(input: { prompt: string; mode: ModePrises; line: number; voices?: Readonly<Record<string, string>> }): number {
  if (input.mode === "dialogue") {
    const text = texteDialogue(input.prompt);
    return text ? devisCaracteres(text.length) : 0;
  }
  const tour = toursDialogue(input.prompt, 10, input.voices)[input.line];
  return tour ? devisCaracteres(tour.text.length) : 0;
}
