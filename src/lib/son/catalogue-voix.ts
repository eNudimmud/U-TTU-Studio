// The 21 premade voices ElevenLabs exposes on the Comfy node
// (comfy_api_nodes/nodes_elevenlabs.py, ELEVENLABS_VOICES). Names, genders,
// accents and ids come from that list. The short character words are the
// public library labels, written in the four studio languages.
// Nothing here names a scene, a character from a story, or a line of dialogue.
//
// Preview files are static and optional. The studio never generates them.
// Drop each file at the path in FICHIERS_APERCU. A missing file hides the play button.

export type GenreVoix = "female" | "male" | "neutral";
export type AccentVoix = "american" | "british" | "australian";
export type LangueVoix = "en" | "fr" | "de" | "es";

export interface Voix {
  id: string;
  name: string;
  gender: GenreVoix;
  accent: AccentVoix;
  /** Two or three words, never a sentence about a scene. */
  character: Record<LangueVoix, string>;
}

const mot = (en: string, fr: string, de: string, es: string): Record<LangueVoix, string> => ({ en, fr, de, es });

export const CATALOGUE_VOIX: readonly Voix[] = [
  { id: "CwhRBWXzGAHq8TQ4Fs17", name: "Roger", gender: "male", accent: "american", character: mot("Laid-back, easy", "Posé, décontracté", "Gelassen, locker", "Sereno, relajado") },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "female", accent: "american", character: mot("Mature, reassuring", "Mûre, rassurante", "Reif, beruhigend", "Madura, tranquilizadora") },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", gender: "female", accent: "american", character: mot("Upbeat, quirky", "Enjouée, fantasque", "Beschwingt, verspielt", "Animada, fantasiosa") },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "male", accent: "australian", character: mot("Deep, assured", "Grave, assuré", "Tief, sicher", "Grave, seguro") },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "male", accent: "british", character: mot("Warm storyteller", "Conteur chaleureux", "Warmer Erzähler", "Narrador cálido") },
  { id: "N2lVS1w4EtoT3dr4eOWO", name: "Callum", gender: "male", accent: "american", character: mot("Hoarse, mischievous", "Rauque, malicieux", "Heiser, schelmisch", "Ronca, pícaro") },
  { id: "SAz9YHcvj6GT2YYXdXww", name: "River", gender: "neutral", accent: "american", character: mot("Relaxed, neutral", "Détendu, neutre", "Entspannt, neutral", "Relajado, neutro") },
  { id: "SOYHLrjzK2X1ezoPC6cr", name: "Harry", gender: "male", accent: "american", character: mot("Fierce warrior", "Guerrier farouche", "Wilder Krieger", "Guerrero fiero") },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "male", accent: "american", character: mot("Energetic creator", "Créateur énergique", "Energiegeladener Macher", "Creador enérgico") },
  { id: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", gender: "female", accent: "british", character: mot("Clear educator", "Éducatrice claire", "Klare Erklärerin", "Educadora clara") },
  { id: "XrExE9yKIg1WjnnlVkGX", name: "Matilda", gender: "female", accent: "american", character: mot("Knowledgeable, calm", "Savante, posée", "Kundig, ruhig", "Sabia, serena") },
  { id: "bIHbv24MWmeRgasZH58o", name: "Will", gender: "male", accent: "american", character: mot("Relaxed optimist", "Optimiste détendu", "Entspannter Optimist", "Optimista relajado") },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "female", accent: "american", character: mot("Playful, bright", "Espiègle, lumineuse", "Verspielt, hell", "Pícara, luminosa") },
  { id: "cjVigY5qzO86Huf0OWal", name: "Eric", gender: "male", accent: "american", character: mot("Smooth, trustworthy", "Posé, fiable", "Geschmeidig, vertrauenswürdig", "Suave, fiable") },
  { id: "hpp4J3VqNfWAUOO0d1Us", name: "Bella", gender: "female", accent: "american", character: mot("Professional, bright", "Pro, lumineuse", "Professionell, hell", "Profesional, luminosa") },
  { id: "iP95p4xoKVk53GoZ742B", name: "Chris", gender: "male", accent: "american", character: mot("Charming, plain", "Charmant, simple", "Charmant, bodenständig", "Encantador, llano") },
  { id: "nPczCjzI2devNBz1zQrb", name: "Brian", gender: "male", accent: "american", character: mot("Deep, comforting", "Grave, réconfortant", "Tief, tröstend", "Grave, reconfortante") },
  { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel", gender: "male", accent: "british", character: mot("Steady broadcaster", "Présentateur posé", "Ruhiger Sprecher", "Locutor sereno") },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "female", accent: "british", character: mot("Velvety actress", "Actrice veloutée", "Samtige Schauspielerin", "Actriz aterciopelada") },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam", gender: "male", accent: "american", character: mot("Firm, deep", "Ferme, grave", "Fest, tief", "Firme, grave") },
  { id: "pqHfZKP75CvOlQylNhV4", name: "Bill", gender: "male", accent: "american", character: mot("Wise, mature", "Sage, mûr", "Weise, reif", "Sabio, maduro") },
];

const PAR_ID = new Map(CATALOGUE_VOIX.map(voix => [voix.id, voix]));

export function voixParId(id: string | undefined | null): Voix | null {
  if (!id) return null;
  return PAR_ID.get(id) ?? null;
}

/** "Sarah (female, american)": the string the GPU voice selector expects. */
export function selecteurVoix(voix: Voix): string {
  return `${voix.name} (${voix.gender}, ${voix.accent})`;
}

export function langueVoix(locale: string): LangueVoix {
  const code = locale.slice(0, 2);
  return code === "fr" || code === "de" || code === "es" ? code : "en";
}

const ACCENT: Record<AccentVoix, Record<GenreVoix, Record<LangueVoix, string>>> = {
  american: {
    female: { en: "American", fr: "américaine", de: "amerikanisch", es: "americana" },
    male: { en: "American", fr: "américain", de: "amerikanisch", es: "americano" },
    neutral: { en: "American", fr: "américain", de: "amerikanisch", es: "americano" },
  },
  british: {
    female: { en: "British", fr: "britannique", de: "britisch", es: "británica" },
    male: { en: "British", fr: "britannique", de: "britisch", es: "británico" },
    neutral: { en: "British", fr: "britannique", de: "britisch", es: "británico" },
  },
  australian: {
    female: { en: "Australian", fr: "australienne", de: "australisch", es: "australiana" },
    male: { en: "Australian", fr: "australien", de: "australisch", es: "australiano" },
    neutral: { en: "Australian", fr: "australien", de: "australisch", es: "australiano" },
  },
};

/** "Espiègle, lumineuse · américaine". */
export function ligneVoix(voix: Voix, locale: string): string {
  const lang = langueVoix(locale);
  return `${voix.character[lang]} · ${ACCENT[voix.accent][voix.gender][lang]}`;
}

/** URL the play button requests. A 404 hides the button. */
export function apercuVoix(id: string): string {
  return `/voix/${id}.mp3`;
}

/** Exact files a preview needs. The studio does not generate them. */
export const FICHIERS_APERCU: readonly string[] = CATALOGUE_VOIX.map(voix => `public/voix/${voix.id}.mp3`);
