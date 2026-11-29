// Articles for the four studio languages. The sentence frames live in the message catalogues.

import type { Locale } from "../i18n/config.ts";

type Gender = "m" | "f" | "n";

const GENDER: Record<string, Record<Locale, Gender>> = {
  person: { fr: "m", en: "n", de: "f", es: "m" },
  table: { fr: "f", en: "n", de: "m", es: "f" },
  chair: { fr: "f", en: "n", de: "m", es: "f" },
  fridge: { fr: "m", en: "n", de: "m", es: "f" },
  sink: { fr: "m", en: "n", de: "f", es: "m" },
  plant: { fr: "f", en: "n", de: "f", es: "f" },
  lamp: { fr: "m", en: "n", de: "f", es: "f" },
  oven: { fr: "m", en: "n", de: "m", es: "m" },
  cat: { fr: "m", en: "n", de: "f", es: "m" },
  car: { fr: "f", en: "n", de: "n", es: "m" },
  sofa: { fr: "m", en: "n", de: "n", es: "m" },
  tree: { fr: "m", en: "n", de: "m", es: "m" },
  box: { fr: "f", en: "n", de: "f", es: "f" },
  wall: { fr: "m", en: "n", de: "f", es: "m" },
  bed: { fr: "m", en: "n", de: "n", es: "f" },
  window: { fr: "f", en: "n", de: "n", es: "f" },
  bench: { fr: "m", en: "n", de: "f", es: "m" },
  door: { fr: "f", en: "n", de: "f", es: "f" },
  train: { fr: "m", en: "n", de: "m", es: "m" },
  rock: { fr: "m", en: "n", de: "m", es: "f" },
  building: { fr: "m", en: "n", de: "n", es: "m" },
  counter: { fr: "m", en: "n", de: "f", es: "f" },
  canopy: { fr: "m", en: "n", de: "m", es: "f" },
};

function gender(kind: string, locale: Locale): Gender {
  return GENDER[kind]?.[locale] ?? "m";
}

function lower(label: string): string {
  return label.charAt(0).toLocaleLowerCase("fr") + label.slice(1);
}

/** German nouns stay capital. The other three languages lower the label inside an article. */
function nameOf(label: string, locale: Locale): string {
  return locale === "de" ? label : lower(label);
}

function vowel(label: string): boolean {
  return /^[aeiouyàâäéèêëîïôöùûüh]/i.test(lower(label));
}

function deArt(g: Gender, gram: "nom" | "acc" | "dat", indef: boolean): string {
  if (indef) {
    if (gram === "dat") return g === "f" ? "einer" : "einem";
    if (gram === "acc") return g === "m" ? "einen" : g === "f" ? "eine" : "ein";
    return g === "m" ? "ein" : g === "f" ? "eine" : "ein";
  }
  if (gram === "dat") return g === "f" ? "der" : "dem";
  if (gram === "acc") return g === "m" ? "den" : g === "f" ? "die" : "das";
  return g === "m" ? "der" : g === "f" ? "die" : "das";
}

export function withIndex(label: string, index: number): string {
  return index > 1 ? `${label} ${index}` : label;
}

/** "the table" / "la table" / "den Tisch" / "la mesa" */
export function definite(label: string, kind: string, locale: Locale, gram: "nom" | "acc" | "dat" = "acc"): string {
  const name = nameOf(label, locale);
  const g = gender(kind, locale);
  if (locale === "en") return `the ${name}`;
  if (locale === "de") return `${deArt(g, gram, false)} ${name}`;
  if (locale === "es") return `${g === "f" ? "la" : "el"} ${name}`;
  if (vowel(name)) return `l'${name}`;
  return `${g === "f" ? "la" : "le"} ${name}`;
}

export function indefinite(label: string, kind: string, locale: Locale): string {
  const name = nameOf(label, locale);
  const g = gender(kind, locale);
  if (locale === "en") return `${vowel(name) ? "an" : "a"} ${name}`;
  if (locale === "de") return `${deArt(g, "acc", true)} ${name}`;
  if (locale === "es") return `${g === "f" ? "una" : "un"} ${name}`;
  return `${g === "f" ? "une" : "un"} ${name}`;
}

/** The bit that follows "près" / "by" / "neben" / "junto". */
export function nearPhrase(label: string, kind: string, locale: Locale): string {
  const name = nameOf(label, locale);
  const g = gender(kind, locale);
  if (locale === "en") return `the ${name}`;
  if (locale === "de") return `${deArt(g, "dat", false)} ${name}`;
  if (locale === "es") return g === "f" ? `a la ${name}` : `al ${name}`;
  if (vowel(name)) return `de l'${name}`;
  if (g === "f") return `de la ${name}`;
  return `du ${name}`;
}

/** Fits the resize sentence of each language. */
export function ofPhrase(label: string, kind: string, locale: Locale): string {
  const name = nameOf(label, locale);
  const g = gender(kind, locale);
  if (locale === "en") return `the ${name}`;
  if (locale === "de") return `${deArt(g, "dat", false)} ${name}`;
  if (locale === "es") return g === "f" ? `de la ${name}` : `del ${name}`;
  if (vowel(name)) return `de l'${name}`;
  if (g === "f") return `de la ${name}`;
  return `du ${name}`;
}
