// Acting direction for Eleven v4. The model follows a small set of English audio tags
// in every language it speaks, so the tag stays English and the visitor's words stay
// as written. Cues are emotion words and punctuation, in French, English, German and
// Spanish. Nothing here names a scene, a character or a plot.

export type DirectionKind = "replique" | "voixoff" | "dialogue";

export interface DirectionInput {
  /** Short emotion word, in any of the four studio languages. Wins over the line. */
  emotion?: string;
  /** Shot action. Used only when the line itself has no cue. Never copied into the line. */
  action?: string;
  kind?: DirectionKind;
  /** When the tagged line would pass this length, the original line is kept. */
  max?: number;
}

export interface DirectionResult {
  text: string;
  tag: string | null;
  cue: string | null;
}

const TAG = /\[[^\[\]\n]{1,80}\]/;

const fold = (text: string): string => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Ordered from the strongest performance to the mildest. The first match wins. */
const CUES: readonly { id: string; tag: string; test: RegExp }[] = [
  { id: "shout", tag: "[shouting]", test: /\b(shout\w*|yell\w*|scream\w*|hurl\w*|cri(?:e|er|ez|ent|s)?|cris|schrei\w*|grit\w*|aull\w*)\b/ },
  { id: "whisper", tag: "[whispers]", test: /\b(whisper\w*|chuchot\w*|murmur\w*|fluester\w*|fluster\w*|susurr\w*)\b/ },
  { id: "laugh", tag: "[laughs]", test: /\b(laugh\w*|lol|lmao|mdr|ptdr|haha+|hehe+|jaja+|jeje+|hihi+|rire|rires|riant|lacht|lachen|riendo)\b|\b(ah ah|ha ha|ja ja)\b/ },
  { id: "sigh", tag: "[sighs]", test: /\b(sigh\w*|soupir\w*|seufz\w*|suspir\w*)\b/ },
  { id: "angry", tag: "[angry]", test: /\b(angry|anger|furious|rage|furieux|furieuse|colere|enrage\w*|wutend|wut|zorn\w*|enojad\w*|furios\w*|rabia)\b/ },
  { id: "sad", tag: "[sad]", test: /\b(sad|sadness|cry|cries|crying|tears|triste\w*|pleur\w*|traurig\w*|wein\w*|llor\w*|lagrima\w*)\b/ },
  { id: "fear", tag: "[nervous]", test: /\b(afraid|scared|fear|peur|angoiss\w*|terrifie\w*|angst|furcht|miedo|asust\w*|terror)\b/ },
  { id: "tender", tag: "[softly]", test: /\b(tender\w*|gentle|softly|douceur|tendresse|zart\w*|tiern\w*|suave|carin\w*)\b/ },
  { id: "urgent", tag: "[urgent]", test: /\b(urgent\w*|hurry|quickly|vite|depech\w*|schnell|sofort|rapido|deprisa)\b/ },
  { id: "excited", tag: "[excited]", test: /\b(excit\w*|enthousias\w*|thrilled|joy|joie|heureux|heureuse|happy|content|contente|begeister\w*|freude|glucklich|emocion\w*|alegria|feliz|genial)\b/ },
];

function lexicon(text: string): { id: string; tag: string } | null {
  const folded = fold(text);
  for (const cue of CUES) if (cue.test.test(folded)) return { id: cue.id, tag: cue.tag };
  return null;
}

function punctuation(text: string): { id: string; tag: string } | null {
  const shouted = /\p{Lu}{3,}/u.test(text) && /!/.test(text);
  if (shouted) return { id: "caps", tag: "[shouting]" };
  if (/!/.test(text)) return { id: "bang", tag: "[excited]" };
  if (/\?/.test(text)) return { id: "ask", tag: "[curious]" };
  if (/\.{3}|…/.test(text)) return { id: "ellipsis", tag: "[hesitant]" };
  return null;
}

const WORDS: Record<"en" | "fr" | "de" | "es", readonly string[]> = {
  en: ["the", "and", "of", "to", "you", "we", "is", "are", "that", "this", "with"],
  // The second-person plural pronoun is a function word, not an address to the visitor.
  fr: ["je", "tu", "nous", "\u0076ous", "est", "suis", "sont", "dans", "pour", "pas", "une", "des", "avec", "qui", "que", "sur", "elle", "moi", "toi"],
  de: ["der", "die", "das", "und", "nicht", "ich", "wir", "ist", "sind", "mit", "auf", "auch", "ein", "eine", "den", "dem", "bin", "bist"],
  es: ["el", "los", "las", "una", "es", "por", "con", "para", "esta", "este", "yo", "del", "al"],
};

/** ISO 639-1 when one language's function words clearly win. Otherwise null: the model detects. */
export function langueSure(text: string, hint?: string): "en" | "fr" | "de" | "es" | null {
  const words = fold(text).split(/[^\p{L}]+/u).filter(word => word.length > 1);
  const codes = ["en", "fr", "de", "es"] as const;
  const scores = codes.map(code => ({ code, count: words.filter(word => WORDS[code].includes(word)).length }));
  scores.sort((a, b) => b.count - a.count);
  const [top, second] = scores;
  if (top.count >= 2 && top.count >= second.count + 2) return top.code;
  const asked = hint?.slice(0, 2);
  const hinted = codes.find(code => code === asked);
  if (hinted && scores.find(row => row.code === hinted)!.count >= 1 && top.code === hinted) return hinted;
  return null;
}

/**
 * The same line, with at most one leading audio tag. An existing `[...]` is left
 * untouched, including its punctuation and capitals.
 */
export function diriger(text: string, input: DirectionInput = {}): DirectionResult {
  if (!text.trim() || TAG.test(text)) return { text, tag: null, cue: null };
  const chosen = (input.emotion ? lexicon(input.emotion) : null) ?? lexicon(text) ?? punctuation(text) ?? (input.action ? lexicon(input.action) : null);
  if (!chosen) return { text, tag: null, cue: null };
  const next = `${chosen.tag} ${text.trim()}`;
  if (input.max && next.length > input.max) return { text, tag: null, cue: null };
  return { text: next, tag: chosen.tag, cue: chosen.id };
}
