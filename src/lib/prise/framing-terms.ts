// PRISE shot and camera labels come from the Framing · shots cards, so the shoot step and the prompt
// library never drift apart. Only the words the visitor reads; the text sent to the model is in prompt.ts.
import { FRAMING_CARDS, type FramingCard, type FramingTerms } from "../sections/framing.ts";
import type { Locale } from "../i18n/config.ts";
import type { Cadrage, CameraMove } from "./copy.ts";
import type { Camera } from "../film/registre.ts";
import type { Cadrage as StoryboardCadrage } from "../storyboard/storyboard.ts";

type Source = { card: string; alias?: string };

/** Each PRISE framing points at the card that draws the same picture. `moyen` is waist up: Medium shot. */
export const CADRAGE_FRAMING: Record<Cadrage, Source> = {
  large: { card: "wide-shot" },
  moyen: { card: "medium-shot" },
  rapproche: { card: "medium-close-up" },
  americain: { card: "cowboy-shot" },
  gros: { card: "close-up" },
  tgp: { card: "extreme-close-up" },
  plongee: { card: "high-angle" },
  contre: { card: "low-angle" },
  epaule: { card: "over-the-shoulder" },
};

export const CAMERA_FRAMING: Record<CameraMove, Source> = {
  fixe: { card: "eye-level", alias: "static" },
  "travelling-avant": { card: "push-in" },
  "travelling-arriere": { card: "push-in", alias: "pull-back" },
  panoramique: { card: "pan" },
  dolly: { card: "tracking" },
  suivi: { card: "tracking", alias: "follow" },
  orbite: { card: "arc" },
  epaule: { card: "handheld" },
};

/** The four plain-language moves of « Réglages du plan ». */
export const FILM_CAMERA_FRAMING: Record<Camera, Source> = {
  fixe: { card: "eye-level", alias: "static" },
  suit: { card: "tracking", alias: "follow" },
  approche: { card: "push-in" },
  autour: { card: "arc" },
};

const byId = new Map<string, FramingCard>(FRAMING_CARDS.map(card => [card.id, card]));

function termsOf(source: Source): FramingTerms {
  const card = byId.get(source.card);
  if (!card) throw new Error(`Unknown framing card: ${source.card}`);
  if (!source.alias) return card.terms;
  const alias = card.aliases.find(item => item.id === source.alias);
  if (!alias) throw new Error(`Unknown alias ${source.alias} on ${source.card}`);
  return alias.terms;
}

/** The first name of a term, without its abbreviation: « Medium shot (MS) » → « Medium shot ». */
export function shortTerm(term: string): string {
  return term.replace(/\s*\([^)]*\)/g, "").split(" · ")[0]!.trim();
}

export function cadrageLabel(cadrage: Cadrage, locale: Locale): string {
  return shortTerm(termsOf(CADRAGE_FRAMING[cadrage])[locale]);
}

export function cameraMoveLabel(move: CameraMove, locale: Locale): string {
  return shortTerm(termsOf(CAMERA_FRAMING[move])[locale]);
}

export function filmCameraTerm(camera: Camera, locale: Locale): string {
  return shortTerm(termsOf(FILM_CAMERA_FRAMING[camera])[locale]);
}

/** One name of a term by position (« Insert · detail shot », 1 → « Detail shot »), capitalised. */
function namePart(term: string, index: number): string {
  const parts = term.replace(/\s*\([^)]*\)/g, "").split(" · ").map(part => part.trim()).filter(Boolean);
  const name = parts[index] ?? parts[0]!;
  return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}

/**
 * The storyboard's four shot chips, read from the same cards. The model still receives
 * storyboard/prompt.ts (« Wide shot. », « Medium shot. », « Close-up. », « Detail shot. »).
 * `detail` is an Insert card; its chip uses the card's « detail shot » name where the language has one.
 */
export const STORYBOARD_FRAMING: Record<StoryboardCadrage, Source & { part?: Partial<Record<Locale, number>> }> = {
  large: { card: "wide-shot" },
  moyen: { card: "medium-shot" },
  serre: { card: "close-up" },
  detail: { card: "insert", part: { en: 1, fr: 1, de: 1 } },
};

export function storyboardCadrageLabel(cadrage: StoryboardCadrage, locale: Locale): string {
  const source = STORYBOARD_FRAMING[cadrage];
  return namePart(termsOf(source)[locale], source.part?.[locale] ?? 0);
}
