// Artistic direction inside the one Uttu.
// The language model reads any brief and returns one generic reading
// (an ambiguity, at most one question, the effect on each shot).
// This module keeps the decision book, applies that reading to the cut,
// and refuses to spend a credit. A render still waits for its own quote.

import { STOP, containsPhrase, fold, padded } from "../intention/words.ts";
import { promptDuPlan } from "../storyboard/prompt.ts";
import {
  nouvelId, planVide, storyboardVide, tousLesPlans, type Cadrage, type Format, type PlanSB, type Storyboard,
} from "../storyboard/storyboard.ts";
import {
  directionRequest as buildRequest, parseDirectionReading, visiblePrompt,
  type DirectionOption, type DirectionReading, type ShotImpact,
} from "./direction-schema.ts";
import type { DirectionLocale, DirectionOrigin, DirectionScope, DirectionStatus } from "./direction-types.ts";

export type { DirectionLocale, DirectionOrigin, DirectionScope, DirectionStatus } from "./direction-types.ts";
export { DIRECTION_SYSTEM, parseDirectionReading, visiblePrompt } from "./direction-schema.ts";

export type DirectionConstraint =
  | {
    kind: "staging";
    prompts: Record<string, string>;
    sounds: Record<string, string>;
    withholds: { subject: string; until: number | null } | null;
    gaze: { topic: string; choice: string } | null;
  }
  | { kind: "sound"; draft: string; shotId: string }
  | { kind: "preference"; topic: string; choice: string; prompt: string };

export interface DirectionDecision {
  id: string;
  content: string;
  effect: string;
  status: DirectionStatus;
  origin: DirectionOrigin;
  scope: DirectionScope;
  sceneIds: string[];
  shotIds: string[];
  constraint: DirectionConstraint;
  createdAt: string;
  updatedAt: string;
  replacedBy?: string;
}

export interface DirectionQuestion {
  id: string;
  text: string;
  choices: { id: string; label: string }[];
  topic: "staging" | "preference";
  source: string;
  options: DirectionOption[];
  gazeTopic?: string;
  gazeChoice?: string;
  prompt?: string;
  /** Length named by the brief, kept so the answer uses the same total. */
  targetSeconds?: number | null;
}

export interface DirectionBook {
  schema: 1;
  decisions: DirectionDecision[];
  pending: DirectionQuestion | null;
  /** Gaze topics the director refused to generalise. A refusal is not a preference. */
  declined: string[];
}

export interface DirectionBrief {
  idee: string;
  logline: string;
  scenario: string;
}

export interface DirectionReference {
  id: string;
  name: string;
  kind: "cast" | "place";
}

export interface DirectionInput {
  text: string;
  locale: DirectionLocale;
  brief: DirectionBrief;
  references: readonly DirectionReference[];
  book: DirectionBook;
  board: Storyboard | null;
  now: string;
  suffix: string;
  format?: Format;
  filmedShotIds?: ReadonlySet<string>;
}

export type DirectionOutcome =
  | { kind: "pass" }
  | { kind: "ask"; book: DirectionBook; reply: string; question: DirectionQuestion }
  | { kind: "apply"; book: DirectionBook; board: Storyboard; reply: string; aside?: string }
  | { kind: "contradict"; book: DirectionBook; reply: string };

const PREFERENCE = {
  en: {
    ask: (label: string) => `In the two previous choices, you preferred “${label}”. Should I keep that choice for this film?`,
    yes: "Yes, for this film",
    no: "Not for the whole film",
    kept: "I will keep this choice for this film. You can change it or remove it on the sheet.",
    local: "I keep it for these shots only. Not for the whole film.",
    filmed: (title: string) => `The take already kept for “${title}” stays. It may need another look.`,
    contradict: (subject: string) => `You decided ${subject} stays out of frame. Showing it now would break that. Tell me which shot should change.`,
  },
  fr: {
    ask: (label: string) => `Dans les deux choix précédents, tu as préféré « ${label} ». Tu veux que je privilégie ce choix pour ce film ?`,
    yes: "Oui, pour ce film",
    no: "Pas pour tout le film",
    kept: "Je privilégie ce choix pour ce film. Tu peux le modifier ou le retirer sur la fiche.",
    local: "Je le garde pour ces plans. Pas pour tout le film.",
    filmed: (title: string) => `La prise déjà gardée pour « ${title} » reste. Elle peut demander une révision.`,
    contradict: (subject: string) => `Tu as décidé que ${subject} reste hors champ. Le montrer maintenant contredirait ce choix. Dis-moi quel plan doit changer.`,
  },
  de: {
    ask: (label: string) => `In den beiden letzten Entscheidungen hast du „${label}“ vorgezogen. Soll ich das für diesen Film behalten?`,
    yes: "Ja, für diesen Film",
    no: "Nicht für den ganzen Film",
    kept: "Ich behalte diese Entscheidung für diesen Film. Du kannst sie auf der Karte ändern oder entfernen.",
    local: "Ich behalte es für diese Einstellungen. Nicht für den ganzen Film.",
    filmed: (title: string) => `Die schon behaltene Aufnahme für „${title}“ bleibt. Sie kann eine neue Prüfung brauchen.`,
    contradict: (subject: string) => `Du hast entschieden, dass ${subject} außerhalb des Bildes bleibt. Es jetzt zu zeigen würde das brechen. Sag mir, welche Einstellung sich ändern soll.`,
  },
  es: {
    ask: (label: string) => `En las dos decisiones anteriores preferiste « ${label} ». ¿Quieres que guarde esa elección para esta película?`,
    yes: "Sí, para esta película",
    no: "No para toda la película",
    kept: "Guardo esta elección para esta película. Puedes cambiarla o quitarla en la ficha.",
    local: "Lo dejo en estos planos. No para toda la película.",
    filmed: (title: string) => `La toma ya guardada de « ${title} » se queda. Puede pedir otra revisión.`,
    contradict: (subject: string) => `Decidiste que ${subject} sigue fuera de campo. Mostrarlo ahora rompería esa decisión. Dime qué plano debe cambiar.`,
  },
} as const;

const CLOSE = {
  en: "The two options show almost the same pictures. I decide.",
  fr: "Les deux options montrent presque les mêmes images. Je décide.",
  de: "Die beiden Möglichkeiten zeigen fast dieselben Bilder. Ich entscheide.",
  es: "Las dos opciones muestran casi las mismas imágenes. Decido yo.",
} as const;

function fitSentence(locale: DirectionLocale, target: number | null, durations: number[], before: number, brand: boolean): string {
  const kept = durations.length;
  const seconds = durations[0] ?? 5;
  const uniform = durations.every(item => item === seconds);
  const length = uniform ? `${kept} × ${seconds}` : durations.join(", ");
  if (locale === "fr") {
    if (target && brand) return `${before} plans ne tiennent pas en ${target} secondes, je garde ${length} secondes, dont le plan de la marque.`;
    if (target) return `${before} plans ne tiennent pas en ${target} secondes, je garde ${length} secondes.`;
    return `Ces durées ne sont pas 5, 8 ou 10 secondes, je garde ${length} secondes.`;
  }
  if (locale === "de") {
    if (target && brand) return `${before} Einstellungen passen nicht in ${target} Sekunden, ich behalte ${length} Sekunden, darunter die der Marke.`;
    if (target) return `${before} Einstellungen passen nicht in ${target} Sekunden, ich behalte ${length} Sekunden.`;
    return `Diese Längen sind nicht 5, 8 oder 10 Sekunden, ich behalte ${length} Sekunden.`;
  }
  if (locale === "es") {
    if (target && brand) return `${before} planos no caben en ${target} segundos, dejo ${length} segundos, con el plano de la marca.`;
    if (target) return `${before} planos no caben en ${target} segundos, dejo ${length} segundos.`;
    return `Esas duraciones no son 5, 8 o 10 segundos, dejo ${length} segundos.`;
  }
  if (target && brand) return `${before} shots do not fit in ${target} seconds, so I keep ${length} seconds, including the brand shot.`;
  if (target) return `${before} shots do not fit in ${target} seconds, so I keep ${length} seconds.`;
  return `Those lengths are not 5, 8 or 10 seconds, so I keep ${length} seconds.`;
}

const PICTURE = {
  en: "A shot has no English picture of what is visible. I am not keeping a framing label in its place.",
  fr: "Un plan n'a pas de prompt anglais de ce qui est visible. Je ne garde pas une étiquette de cadrage à la place.",
  de: "Einer Einstellung fehlt das englische Bild dessen, was sichtbar ist. Ich setze keine Kadrierungszeile an diese Stelle.",
  es: "A un plano le falta el prompt en inglés de lo que se ve. No dejo una etiqueta de encuadre en su lugar.",
} as const;

const YES = /\b(oui|yes|ja|si|para esta|for this film|pour ce film|fur diesen film)\b/;
const NO = /\b(pas pour tout|not for the whole|nicht fur den ganzen|no para toda|non|no)\b/;
const SHOT_WORD = /\b(plan|shot|einstellung|plano|prise|frame|cadre|beat)\b/;

export function emptyDirectionBook(): DirectionBook {
  return { schema: 1, decisions: [], pending: null, declined: [] };
}

export function directionPath(boardId: string): string {
  return `.uttu/sw-direction-${boardId}.json`;
}

export function directionJson(book: DirectionBook): string {
  return `${JSON.stringify(book, null, 2)}\n`;
}

function asStatus(value: unknown): DirectionStatus | null {
  return value === "confirmed" || value === "delegated" || value === "proposed" ? value : null;
}

function asScope(value: unknown): DirectionScope | null {
  return value === "shot" || value === "scene" || value === "sequence" || value === "project" ? value : null;
}

function asOrigin(value: unknown): DirectionOrigin | null {
  return value === "creator" || value === "uttu" || value === "script" ? value : null;
}

function record(value: unknown, max: number): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value).slice(0, 12)) {
    if (typeof item === "string" && key.length < 60) out[key.slice(0, 60)] = item.slice(0, max);
  }
  return out;
}

function asGaze(value: unknown): { topic: string; choice: string } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { topic?: unknown; choice?: unknown };
  if (typeof row.topic !== "string" || typeof row.choice !== "string" || !row.topic || !row.choice) return null;
  return { topic: row.topic.slice(0, 40), choice: row.choice.slice(0, 40) };
}

function asWithholds(value: unknown): { subject: string; until: number | null } | null {
  if (!value || typeof value !== "object") return null;
  const subject = (value as { subject?: unknown }).subject;
  if (typeof subject !== "string" || !subject.trim()) return null;
  const until = (value as { until?: unknown }).until;
  const beat = typeof until === "number" && Number.isInteger(until) && until >= 0 && until < 12 ? until : null;
  return { subject: subject.trim().slice(0, 120), until: beat };
}

function readConstraint(value: unknown): DirectionConstraint | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { kind?: unknown; audience?: unknown; on?: unknown; topic?: unknown; who?: unknown; draft?: unknown; shotId?: unknown; prompt?: unknown; choice?: unknown };
  if (row.kind === "staging") {
    return { kind: "staging", prompts: record((value as { prompts?: unknown }).prompts, 600), sounds: record((value as { sounds?: unknown }).sounds, 160), withholds: asWithholds((value as { withholds?: unknown }).withholds), gaze: asGaze((value as { gaze?: unknown }).gaze) };
  }
  if (row.kind === "sound" && typeof row.draft === "string") {
    return { kind: "sound", draft: row.draft.slice(0, 160), shotId: typeof row.shotId === "string" ? row.shotId.slice(0, 60) : "" };
  }
  if (row.kind === "preference" && typeof row.topic === "string") {
    const choice = typeof row.choice === "string" ? row.choice.slice(0, 40) : row.topic === "listener" ? "listener" : "";
    return { kind: "preference", topic: row.topic === "listener" ? "gaze" : row.topic.slice(0, 40), choice: choice || "listener", prompt: typeof row.prompt === "string" ? row.prompt.slice(0, 600) : "" };
  }
  // Books written by the earlier example still open. They become a staging note, without its picture lines.
  if (row.kind === "reveal") {
    const who = typeof row.who === "string" ? row.who.slice(0, 80) : "";
    return { kind: "staging", prompts: {}, sounds: {}, withholds: row.audience === "reaction-only" ? { subject: who || "what stays unseen", until: null } : null, gaze: null };
  }
  if (row.kind === "coverage" && (row.on === "listener" || row.on === "speaker")) {
    return { kind: "staging", prompts: {}, sounds: {}, withholds: null, gaze: { topic: "gaze", choice: row.on } };
  }
  if (row.kind === "sound-scope") return { kind: "staging", prompts: {}, sounds: {}, withholds: null, gaze: null };
  return null;
}

function declinedTopic(item: string): string {
  return item === "listener" || item === "speaker" ? "gaze" : item.slice(0, 40);
}

/** Blank is an empty book (an old project). Invalid JSON is corrupt: the caller must not overwrite it. */
export function readDirectionBook(raw: string | null | undefined): DirectionBook | null {
  if (raw == null || raw.trim() === "") return emptyDirectionBook();
  let data: unknown;
  try { data = JSON.parse(raw) as unknown; } catch { return null; }
  if (!data || typeof data !== "object") return null;
  const row = data as Partial<DirectionBook>;
  const decisions: DirectionDecision[] = [];
  for (const item of Array.isArray(row.decisions) ? row.decisions : []) {
    if (!item || typeof item !== "object") continue;
    const decision = item as Partial<DirectionDecision>;
    const constraint = readConstraint(decision.constraint);
    const status = asStatus(decision.status);
    const scope = asScope(decision.scope);
    const origin = asOrigin(decision.origin);
    if (!constraint || !status || !scope || !origin || typeof decision.id !== "string" || typeof decision.content !== "string") continue;
    decisions.push({
      id: decision.id.slice(0, 40),
      content: decision.content.slice(0, 400),
      effect: typeof decision.effect === "string" ? decision.effect.slice(0, 240) : decision.content.slice(0, 240),
      status, origin, scope, constraint,
      sceneIds: Array.isArray(decision.sceneIds) ? decision.sceneIds.filter((id): id is string => typeof id === "string").slice(0, 12) : [],
      shotIds: Array.isArray(decision.shotIds) ? decision.shotIds.filter((id): id is string => typeof id === "string").slice(0, 24) : [],
      createdAt: typeof decision.createdAt === "string" ? decision.createdAt : "",
      updatedAt: typeof decision.updatedAt === "string" ? decision.updatedAt : "",
      ...(typeof decision.replacedBy === "string" && decision.replacedBy ? { replacedBy: decision.replacedBy.slice(0, 40) } : {}),
    });
  }
  let pending: DirectionQuestion | null = null;
  if (row.pending && typeof row.pending === "object" && typeof row.pending.text === "string") {
    const topic = row.pending.topic === "preference" ? "preference" : row.pending.topic === "staging" || row.pending.topic === "reveal" || row.pending.topic === "coverage" ? "staging" : null;
    if (topic) {
      const choices = Array.isArray(row.pending.choices) ? row.pending.choices.flatMap(choice => {
        if (!choice || typeof choice !== "object" || typeof choice.id !== "string" || typeof choice.label !== "string") return [];
        return [{ id: choice.id.slice(0, 40), label: choice.label.slice(0, 120) }];
      }).slice(0, 2) : [];
      const options = Array.isArray(row.pending.options) ? row.pending.options.flatMap(option => {
        const parsed = parseDirectionReading(JSON.stringify({ stance: "decide", decision: option }));
        return parsed?.decision ? [parsed.decision] : [];
      }).slice(0, 2) : [];
      pending = {
        id: String(row.pending.id ?? "q").slice(0, 40),
        text: row.pending.text.slice(0, 400),
        choices: choices.length ? choices : options.map(option => ({ id: option.id, label: option.label })),
        topic,
        source: typeof row.pending.source === "string" ? row.pending.source.slice(0, 4000) : "",
        options,
        ...(typeof row.pending.gazeTopic === "string" ? { gazeTopic: row.pending.gazeTopic.slice(0, 40) } : {}),
        ...(typeof row.pending.gazeChoice === "string" ? { gazeChoice: row.pending.gazeChoice.slice(0, 40) } : {}),
        ...(typeof row.pending.prompt === "string" ? { prompt: row.pending.prompt.slice(0, 600) } : {}),
        ...(statedSeconds(row.pending.targetSeconds) ? { targetSeconds: statedSeconds(row.pending.targetSeconds) } : {}),
      };
    }
  }
  const declined = Array.isArray(row.declined) ? [...new Set(row.declined.filter((item): item is string => typeof item === "string").map(declinedTopic))].slice(0, 8) : [];
  return { schema: 1, decisions, pending, declined };
}

export function activeDecisions(book: DirectionBook): DirectionDecision[] {
  return book.decisions.filter(decision => !decision.replacedBy);
}

function tidy(prefix: string, suffix: string): string {
  return `${prefix}${suffix}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || prefix;
}

function shotList(board: Storyboard | null): PlanSB[] {
  return board ? tousLesPlans(board) : [];
}

export function directionRequest(input: DirectionInput) {
  const decisions = activeDecisions(input.book).map(decision => ({
    content: decision.content,
    effect: decision.effect,
    status: decision.status,
    origin: decision.origin,
    scope: decision.scope,
    gaze: decision.constraint.kind === "staging" ? decision.constraint.gaze : decision.constraint.kind === "preference" ? { topic: decision.constraint.topic, choice: decision.constraint.choice } : null,
    withholds: decision.constraint.kind === "staging" ? decision.constraint.withholds : null,
  }));
  return buildRequest({
    locale: input.locale,
    text: input.text,
    brief: input.brief,
    decisions,
    pending: input.book.pending ? { text: input.book.pending.text, choices: input.book.pending.choices } : null,
    shots: shotList(input.board).map((plan, index) => ({
      index,
      action: plan.action,
      framing: plan.cadrage,
      duration: plan.duree,
      sound: plan.son.ambiance,
      prompt: plan.promptManuel ?? "",
    })),
    targetSeconds: targetSecondsOf([input.text, input.brief.idee, input.brief.logline, input.brief.scenario].join("\n")),
  });
}

function statedSeconds(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isInteger(n) && n > 0 && n <= 600 ? n : null;
}

/** The length the brief names, in French, English, German or Spanish, or as 15 s, 15" or 0:15. */
function targetSecondsOf(text: string): number | null {
  const named = fold(text).match(/\b(\d{1,3})\s*(?:secondes?|seconds?|sekunden?|segundos?)\b/);
  if (named?.[1]) return statedSeconds(Number(named[1]));
  const quoted = text.match(/\b(\d{1,3})\s*["″”]/);
  if (quoted?.[1]) return statedSeconds(Number(quoted[1]));
  const clock = /\b(\d{1,2}):(\d{2})\b/g;
  let mark: RegExpExecArray | null;
  while ((mark = clock.exec(text))) {
    const after = text.slice(mark.index + mark[0].length, mark.index + mark[0].length + 8);
    if (/^\s*[ap]\.?\s*m\.?/i.test(after)) continue;
    const seconds = Number(mark[1]) * 60 + Number(mark[2]);
    if (Number(mark[2]) < 60) return statedSeconds(seconds);
  }
  const short = fold(text).match(/\b(\d{1,3})\s*s\b/);
  return short?.[1] ? statedSeconds(Number(short[1])) : null;
}

/** The brief's own number wins when the model names a different one. */
function verifiedTarget(text: string, stated: number | null): number | null {
  return targetSecondsOf(text) ?? (stated && stated > 0 && stated <= 600 ? stated : null);
}

function isMeta(action: string): boolean {
  const line = action.trim();
  if (!line) return false;
  if (/^(seul son|only sound|nur ton|solo sonido)\s*:/i.test(line)) return true;
  if (/^(vidéo|video)\s+de\s+\d+\s*secondes?\.?$/i.test(line)) return true;
  if (/^(a\s+)?\d+\s*-?\s*seconds?\s+(video|spot|film)\.?$/i.test(line)) return true;
  return false;
}

function dialoguePair(text: string): boolean {
  const folded = fold(text);
  const speaks = /\b(parle|parlent|parler|speak|speaks|speaking|speaker|spricht|sprechen|habla|hablan|dialogue|dialog|dispute|argument|streit)\b/.test(folded);
  const listens = /\b(ecoute|ecoutent|ecouter|listen|listens|listening|listener|zuhor|zuhort|escucha|escuchan)\b/.test(folded);
  return speaks && listens;
}

function mentions(text: string, subject: string): boolean {
  return subject.trim().length > 2 && containsPhrase(padded(text), subject);
}

function splitSentences(text: string): string[] {
  const masked = text.replace(/\b(\d{1,2})\s*([ap])\.m\./gi, "$1 $2\u0000m\u0000");
  return masked.split(/(?<=[.!?…])\s+/).map(part => part.replace(/\u0000m\u0000/g, ".m.").trim()).filter(Boolean);
}

function withoutSubject(text: string, subject: string): string {
  return splitSentences(text).filter(part => !mentions(part, subject)).join(" ").trim();
}

function matches(text: string, choice: { id: string; label: string }): boolean {
  const folded = fold(text);
  const label = fold(choice.label);
  if (!folded || !label) return false;
  return folded === label || folded.includes(label) || (label.includes(folded) && folded.length >= 8);
}

function preferenceAnswer(text: string, question: DirectionQuestion): "yes" | "no" | null {
  const hit = question.choices.find(choice => matches(text, choice));
  if (hit?.id === "yes" || hit?.id === "no") return hit.id;
  const folded = fold(text);
  if (NO.test(folded) && !YES.test(folded)) return "no";
  if (YES.test(folded) && !NO.test(folded)) return "yes";
  return null;
}

function namesShot(text: string): boolean {
  return SHOT_WORD.test(fold(text));
}

function withheldSubject(book: DirectionBook): string {
  for (const decision of activeDecisions(book)) {
    if (decision.constraint.kind === "staging" && decision.constraint.withholds?.subject) return decision.constraint.withholds.subject;
  }
  return "";
}

function makeShot(id: string, format: Format, title: string, action: string, framing: Cadrage | null, sound = "", duration: 5 | 8 | 10 | null = null): PlanSB {
  const plan = planVide(id, format);
  return {
    ...plan,
    titre: title.slice(0, 80),
    action: action.slice(0, 240),
    cadrage: framing,
    camera: null,
    duree: duration ?? plan.duree,
    raccord: false,
    son: { musique: "", ambiance: sound.slice(0, 160) },
  };
}

function writeShot(board: Storyboard, beat: number, shot: PlanSB, sceneTitle: string, duration: 5 | 8 | 10 | null): { board: Storyboard; id: string } {
  const plans = tousLesPlans(board);
  const existing = beat >= 0 ? plans[beat] : undefined;
  const id = existing?.id ?? shot.id;
  const nextShot: PlanSB = existing
    ? {
      ...existing,
      titre: shot.titre || existing.titre,
      action: shot.action || existing.action,
      cadrage: shot.cadrage ?? existing.cadrage,
      duree: duration ?? existing.duree,
      son: { ...existing.son, ambiance: shot.son.ambiance || existing.son.ambiance },
      promptManuel: shot.promptManuel || existing.promptManuel,
    }
    : { ...shot, id, duree: duration ?? shot.duree };
  if (existing) {
    return {
      id,
      board: {
        ...board,
        sequences: board.sequences.map(seq => ({
          ...seq,
          plans: seq.plans.map(plan => plan.id === id ? nextShot : plan),
        })),
      },
    };
  }
  const sequences = board.sequences.length ? board.sequences.map(seq => ({ ...seq, plans: [...seq.plans] })) : [{ id: "s1", titre: sceneTitle.slice(0, 80), resume: nextShot.action.slice(0, 240), plans: [] as PlanSB[] }];
  sequences[0]!.plans.push(nextShot);
  return { id, board: { ...board, sequences } };
}

function paint(board: Storyboard, book: DirectionBook): Storyboard {
  const prompts = new Map<string, string>();
  const sounds = new Map<string, string>();
  const gazeOf = new Map<string, { topic: string; choice: string }>();
  let preference: { topic: string; choice: string; prompt: string } | null = null;
  for (const decision of activeDecisions(book)) {
    if (decision.constraint.kind === "staging") {
      for (const [id, prompt] of Object.entries(decision.constraint.prompts)) if (prompt) prompts.set(id, prompt);
      for (const [id, sound] of Object.entries(decision.constraint.sounds)) if (sound) sounds.set(id, sound);
      if (decision.constraint.gaze) for (const id of decision.shotIds) gazeOf.set(id, decision.constraint.gaze);
    }
    if (decision.constraint.kind === "sound" && decision.constraint.shotId && decision.constraint.draft) sounds.set(decision.constraint.shotId, decision.constraint.draft);
    if (decision.constraint.kind === "preference" && decision.constraint.prompt) preference = decision.constraint;
  }
  const retiredSounds = new Set(book.decisions.filter(decision => decision.replacedBy && decision.constraint.kind === "sound").map(decision => decision.constraint.kind === "sound" ? decision.constraint.draft : ""));
  return {
    ...board,
    sequences: board.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => {
        const staged = prompts.get(plan.id);
        const sound = sounds.get(plan.id);
        const gaze = gazeOf.get(plan.id);
        const extra = preference && gaze && gaze.topic === preference.topic && gaze.choice === preference.choice ? preference.prompt : "";
        const prompt = visiblePrompt([staged, extra].filter(Boolean).join(" "), plan.cadrage);
        const ambiance = sound ?? (retiredSounds.has(plan.son.ambiance) ? "" : plan.son.ambiance);
        if (!staged && sound === undefined && ambiance === plan.son.ambiance) return plan;
        return { ...plan, son: { ...plan.son, ambiance: ambiance.slice(0, 160) }, promptManuel: staged ? prompt : plan.promptManuel };
      }),
    })),
  };
}

function filmedNote(board: Storyboard, input: DirectionInput): string {
  const copy = PREFERENCE[input.locale];
  const names = tousLesPlans(board).filter(plan => plan.etat === "tourne" || Boolean(plan.planFilmId) || input.filmedShotIds?.has(plan.id)).map(plan => plan.titre || plan.id);
  return names.map(name => copy.filmed(name)).join(" ");
}

function gazeCount(book: DirectionBook, topic: string, choice: string): number {
  return activeDecisions(book).filter(decision => decision.origin === "creator" && decision.status === "confirmed" && decision.constraint.kind === "staging" && decision.constraint.gaze?.topic === topic && decision.constraint.gaze.choice === choice).length;
}

function projectPreference(book: DirectionBook, topic: string): DirectionDecision | null {
  return activeDecisions(book).find(decision => decision.constraint.kind === "preference" && decision.constraint.topic === topic) ?? null;
}

function preferenceQuestion(input: DirectionInput, label: string, topic: string, choice: string, prompt: string): DirectionQuestion {
  const copy = PREFERENCE[input.locale];
  return {
    id: tidy("p", input.suffix),
    text: copy.ask(label),
    choices: [{ id: "yes", label: copy.yes }, { id: "no", label: copy.no }],
    topic: "preference",
    source: input.text,
    options: [],
    gazeTopic: topic,
    gazeChoice: choice,
    prompt,
  };
}

function pictureImpacts(impacts: ShotImpact[]): ShotImpact[] {
  return impacts.filter(impact => !isMeta(impact.action));
}

function usableCut(option: DirectionOption): boolean {
  const shots = pictureImpacts(option.impacts);
  if (!shots.length || shots.some(impact => impact.rejectedDuration)) return false;
  return shots.every(impact => impact.action.trim() && visiblePrompt(impact.prompt, impact.framing));
}

function filmKey(option: DirectionOption): string {
  return pictureImpacts(option.impacts).map(impact => [impact.action, impact.framing ?? "", impact.duration ?? "", impact.prompt].join("~")).join("\n");
}

function differentFilms(left: DirectionOption, right: DirectionOption): boolean {
  const a = filmKey(left);
  const b = filmKey(right);
  return a !== "" && b !== "" && a !== b;
}

function pictureTokens(text: string): Set<string> {
  return new Set(fold(text).split(/\s+/).filter(word => word.length > 2));
}

/** Same framing, same length, and almost the same picture. A question would ask the same film twice. */
function closeFilms(left: DirectionOption, right: DirectionOption): boolean {
  const a = pictureImpacts(left.impacts);
  const b = pictureImpacts(right.impacts);
  if (!a.length || a.length !== b.length) return false;
  return a.every((shot, index) => {
    const other = b[index];
    if (!other || (shot.framing ?? "") !== (other.framing ?? "") || (shot.duration ?? 0) !== (other.duration ?? 0)) return false;
    const leftWords = pictureTokens(`${shot.action} ${shot.prompt}`);
    const rightWords = pictureTokens(`${other.action} ${other.prompt}`);
    if (!leftWords.size || !rightWords.size) return false;
    let shared = 0;
    for (const word of leftWords) if (rightWords.has(word)) shared += 1;
    return shared / Math.min(leftWords.size, rightWords.size) >= 0.8;
  });
}

const ALLOWED_SECONDS = [5, 8, 10] as const;

function nearestAllowed(seconds: number): 5 | 8 | 10 {
  let best: 5 | 8 | 10 = 5;
  let gap = Infinity;
  for (const allowed of ALLOWED_SECONDS) {
    const next = Math.abs(allowed - seconds);
    if (next < gap) { gap = next; best = allowed; }
  }
  return best;
}

/** The longest cut of 5, 8 and 10 that adds up to the spot, or the closest one that does not run past it. */
function bestDurations(count: number, target: number): (5 | 8 | 10)[] {
  const cap = Math.min(Math.max(count, 1), 6);
  let exact: (5 | 8 | 10)[] | null = null;
  let under: (5 | 8 | 10)[] | null = null;
  let underSum = -1;
  const walk = (acc: (5 | 8 | 10)[]) => {
    const sum = acc.reduce((total, item) => total + item, 0);
    if (acc.length && sum === target && (!exact || acc.length > exact.length)) exact = [...acc];
    if (acc.length && sum <= target && (sum > underSum || (sum === underSum && under && acc.length > under.length))) {
      under = [...acc];
      underSum = sum;
    }
    if (acc.length >= cap || sum >= target) return;
    for (const allowed of ALLOWED_SECONDS) walk([...acc, allowed]);
  };
  walk([]);
  return exact ?? under ?? [nearestAllowed(target)];
}

function isBrand(shot: ShotImpact): boolean {
  return /\b(logo\w*|label|etiquette|etiqueta|marque|marke|brand\w*|packshot|pack shot)\b/.test(fold(`${shot.title} ${shot.action} ${shot.prompt}`));
}

function takeShots(shots: ShotImpact[], count: number): ShotImpact[] {
  if (count >= shots.length) return shots;
  const branded = shots.filter(isBrand);
  const plain = shots.filter(shot => !isBrand(shot));
  const picked = new Set([...branded, ...plain].slice(0, count));
  return shots.filter(shot => picked.has(shot));
}

function fitCut(shots: ShotImpact[], target: number | null, locale: DirectionLocale): { shots: ShotImpact[]; note: string } {
  if (!shots.length) return { shots, note: "" };
  if (!target) {
    if (!shots.some(shot => shot.rejectedDuration)) return { shots, note: "" };
    const next = shots.map(shot => shot.rejectedDuration ? { ...shot, duration: nearestAllowed(shot.rejectedDuration), rejectedDuration: null } : shot);
    return { shots: next, note: fitSentence(locale, null, next.map(shot => shot.duration ?? 5), shots.length, next.some(isBrand)) };
  }
  const legal = shots.every(shot => shot.duration && !shot.rejectedDuration);
  const sum = shots.reduce((total, shot) => total + (shot.duration ?? 0), 0);
  if (legal && sum === target) return { shots, note: "" };
  const durations = bestDurations(shots.length, target);
  const picked = takeShots(shots, durations.length);
  const next = picked.map((shot, index) => ({ ...shot, duration: durations[index] ?? 5, rejectedDuration: null }));
  return { shots: next, note: fitSentence(locale, target, durations, shots.length, next.some(isBrand)) };
}

function emptyBoard(input: DirectionInput, title: string, format: Format): Storyboard {
  const sb = storyboardVide({ id: nouvelId(title || "story", input.suffix), titre: title || "Storyboard", idee: input.text.slice(0, 600), format, now: input.now });
  return { ...sb, scenario: (input.brief.scenario || input.text).slice(0, 8000), logline: title.slice(0, 240), sequences: [{ id: "s1", titre: title.slice(0, 80), resume: title.slice(0, 240), plans: [] }] };
}

function contentWords(text: string): string[] {
  return fold(text).split(/\s+/).filter(word => word.length > 3 && !STOP.has(word));
}

/** The same thing in other words still counts. "madre" is "la madre". */
function showsSubject(text: string, subject: string): boolean {
  const words = contentWords(subject);
  if (!words.length) return mentions(text, subject);
  const hay = padded(text);
  return words.some(word => hay.includes(` ${word} `));
}

function withoutShown(text: string, subject: string): string {
  return splitSentences(text).filter(part => !showsSubject(part, subject)).join(" ").trim();
}

function concealBoard(board: Storyboard, withhold: { subject: string; until: number | null }): { board: Storyboard; leaked: boolean } {
  let leaked = false;
  let beat = 0;
  const sequences = board.sequences.map(seq => ({
    ...seq,
    plans: seq.plans.flatMap(plan => {
      const index = beat;
      beat += 1;
      if (withhold.until !== null && index >= withhold.until) return [plan];
      const action = withoutShown(plan.action, withhold.subject);
      const prompt = withoutShown(plan.promptManuel ?? "", withhold.subject);
      const title = withoutShown(plan.titre, withhold.subject);
      if (showsSubject(action, withhold.subject) || showsSubject(prompt, withhold.subject) || showsSubject(title, withhold.subject)) leaked = true;
      if (!action.trim() && !prompt.trim()) return [];
      return [{ ...plan, titre: title || action.slice(0, 80), action, promptManuel: prompt || null }];
    }),
  }));
  return { board: { ...board, sequences }, leaked };
}

function applyOption(input: DirectionInput, option: DirectionOption, soundOnly: boolean, stated: number | null = null): DirectionOutcome {
  const format = input.format ?? input.board?.format ?? "paysage";
  const source = (input.book.pending?.topic === "staging" ? input.book.pending.source : "") || input.text.trim() || input.brief.scenario || input.brief.idee;
  const corpus = [source, input.text, input.brief.idee, input.brief.logline, input.brief.scenario, ...option.impacts.map(impact => impact.action)].join("\n");
  const target = verifiedTarget(corpus, stated ?? input.book.pending?.targetSeconds ?? null);
  const fitted = soundOnly ? { shots: pictureImpacts(option.impacts), note: "" } : fitCut(pictureImpacts(option.impacts), target, input.locale);
  const shots = fitted.shots;
  if (!soundOnly && (shots.length === 0 || shots.some(impact => !impact.action.trim() || !visiblePrompt(impact.prompt, impact.framing)))) {
    return { kind: "contradict", book: input.book, reply: PICTURE[input.locale] };
  }
  const fresh = !input.board;
  const sceneTitle = (option.impacts.find(impact => impact.action && !isMeta(impact.action))?.action || option.label || "Scene").slice(0, 80);
  let board = input.board ?? emptyBoard(input, sceneTitle, format);
  const ordered = fresh ? [...shots].sort((a, b) => a.beat - b.beat) : shots;
  const prompts: Record<string, string> = {};
  const sounds: Record<string, string> = {};
  const shotIds: string[] = [];
  for (const impact of ordered) {
    const prompt = visiblePrompt(impact.prompt, impact.framing);
    if (!soundOnly && !prompt) continue;
    const existingCount = tousLesPlans(board).length;
    if (!fresh && impact.beat >= existingCount) continue;
    const id = tidy("p", `${input.suffix}${shotIds.length}`);
    const shot = makeShot(id, format, impact.title || (soundOnly ? "" : impact.action.slice(0, 80)), impact.action, impact.framing, impact.sound, impact.duration);
    shot.promptManuel = prompt || null;
    const written = writeShot(board, fresh ? -1 : impact.beat, shot, sceneTitle, impact.duration);
    board = written.board;
    shotIds.push(written.id);
    if (prompt) prompts[written.id] = prompt;
    if (impact.sound) sounds[written.id] = impact.sound;
  }
  if (!shotIds.length && !soundOnly) return { kind: "contradict", book: input.book, reply: PICTURE[input.locale] };
  const withhold = soundOnly ? null : option.withholds;
  if (withhold?.subject) {
    const cleaned = concealBoard(board, withhold);
    const left = tousLesPlans(cleaned.board);
    if (cleaned.leaked || left.length === 0) return { kind: "contradict", book: input.book, reply: PREFERENCE[input.locale].contradict(withhold.subject) };
    board = cleaned.board;
    const still = new Set(left.map(plan => plan.id));
    for (let index = shotIds.length - 1; index >= 0; index -= 1) {
      const shotId = shotIds[index];
      if (!shotId || still.has(shotId)) continue;
      shotIds.splice(index, 1);
      delete prompts[shotId];
      delete sounds[shotId];
    }
    for (const plan of left) if (shotIds.includes(plan.id) && plan.promptManuel) prompts[plan.id] = plan.promptManuel;
  }
  if (!shotIds.length && soundOnly) {
    const first = tousLesPlans(board)[0];
    if (first) shotIds.push(first.id);
  }
  let book = input.book.pending?.topic === "staging" ? { ...input.book, pending: null } : input.book;
  const id = tidy("d", input.suffix);
  const touched = new Set(shotIds);
  if (!soundOnly) {
    book = {
      ...book,
      decisions: book.decisions.map(decision => decision.constraint.kind === "staging" && !decision.replacedBy && decision.shotIds.some(shotId => touched.has(shotId))
        ? { ...decision, replacedBy: id }
        : decision),
    };
  }
  const sceneIds = [...new Set(board.sequences.filter(seq => seq.plans.some(plan => shotIds.includes(plan.id))).map(seq => seq.id))];
  if (soundOnly) {
    const soundId = tidy("s", input.suffix);
    const shotId = shotIds[0] ?? "";
    const draft = option.impacts.find(impact => impact.sound)?.sound || option.content;
    book = {
      ...book,
      decisions: [...book.decisions.map(decision => decision.constraint.kind === "sound" && !decision.replacedBy ? { ...decision, replacedBy: soundId } : decision), decisionRow({
        id: soundId, content: option.content, effect: option.effect, status: "proposed", origin: "uttu", scope: "scene",
        sceneIds, shotIds: shotId ? [shotId] : [], constraint: { kind: "sound", draft: draft.slice(0, 160), shotId }, now: input.now,
      })],
    };
  } else {
    book = {
      ...book,
      decisions: [...book.decisions, decisionRow({
        id, content: option.content, effect: option.effect, status: option.status, origin: option.origin, scope: option.scope,
        sceneIds, shotIds, constraint: { kind: "staging", prompts, sounds, withholds: option.withholds, gaze: dialoguePair(corpus) ? option.gaze : null }, now: input.now,
      })],
    };
  }
  const gaze = !soundOnly && option.origin === "creator" && option.status === "confirmed" && dialoguePair(corpus) ? option.gaze : null;
  let pending: DirectionQuestion | null = null;
  if (gaze && !projectPreference(book, gaze.topic) && !book.declined.includes(gaze.topic) && gazeCount(book, gaze.topic, gaze.choice) >= 2) {
    const prompt = Object.values(prompts)[0] ?? "";
    pending = preferenceQuestion(input, option.label, gaze.topic, gaze.choice, prompt);
  }
  if (pending) book = { ...book, pending };
  board = paint(board, book);
  const filmed = filmedNote(board, input);
  const reply = fitted.note
    ? fitted.note
    : [option.effect && option.effect !== option.content ? option.effect : "", pending?.text ?? "", filmed].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  return { kind: "apply", book, board, reply: reply || option.content, ...(fitted.note ? { aside: fitted.note } : {}) };
}

function decisionRow(partial: Omit<DirectionDecision, "createdAt" | "updatedAt"> & { now: string }): DirectionDecision {
  const { now, ...rest } = partial;
  return { ...rest, createdAt: now, updatedAt: now };
}

function confirmPreference(input: DirectionInput): DirectionOutcome {
  const copy = PREFERENCE[input.locale];
  const pending = input.book.pending;
  const topic = pending?.gazeTopic || "gaze";
  const choice = pending?.gazeChoice || "";
  const prompt = visiblePrompt(pending?.prompt ?? "", null);
  const row = decisionRow({
    id: tidy("g", input.suffix),
    content: copy.kept,
    effect: copy.kept,
    status: "confirmed",
    origin: "creator",
    scope: "project",
    sceneIds: [],
    shotIds: [],
    constraint: { kind: "preference", topic, choice, prompt },
    now: input.now,
  });
  const book: DirectionBook = { ...input.book, pending: null, decisions: [...input.book.decisions, row] };
  if (!input.board) return { kind: "contradict", book, reply: copy.kept };
  return { kind: "apply", book, board: paint(input.board, book), reply: copy.kept };
}

function declinePreference(input: DirectionInput): DirectionOutcome {
  const copy = PREFERENCE[input.locale];
  const topic = input.book.pending?.gazeTopic || "gaze";
  const book: DirectionBook = { ...input.book, pending: null, declined: [...new Set([...input.book.declined, topic])] };
  if (!input.board) return { kind: "contradict", book, reply: copy.local };
  return { kind: "apply", book, board: input.board, reply: copy.local };
}

/** A stored answer (a chip, a yes, a no) needs no second model call. */
export function settleLocal(input: DirectionInput): DirectionOutcome | null {
  const pending = input.book.pending;
  if (!pending) return null;
  if (pending.topic === "preference") {
    const answer = preferenceAnswer(input.text, pending);
    if (answer === "yes") return confirmPreference(input);
    if (answer === "no") return declinePreference(input);
    return null;
  }
  const option = pending.options.find(item => pending.choices.some(choice => choice.id === item.id) && (matches(input.text, item) || pending.choices.some(choice => choice.id === item.id && matches(input.text, choice))));
  if (!option || !usableCut(option)) return null;
  return applyOption(input, option, false, pending.targetSeconds ?? null);
}

function guard(input: DirectionInput, reading: DirectionReading): DirectionOutcome | null {
  const subject = withheldSubject(input.book);
  if (!subject || !reading.clearsWithhold || namesShot(input.text)) return null;
  const reply = reading.contradiction || PREFERENCE[input.locale].contradict(subject);
  return { kind: "contradict", book: input.book, reply };
}

function applyReading(input: DirectionInput, reading: DirectionReading): DirectionOutcome {
  const blocked = guard(input, reading);
  if (blocked) return blocked;
  if (reading.stance === "pass") return { kind: "pass" };
  if (reading.stance === "contradict") {
    const reply = reading.contradiction || reading.reply || PREFERENCE[input.locale].contradict(withheldSubject(input.book) || reading.ambiguity || "");
    return { kind: "contradict", book: input.book, reply };
  }
  if (reading.stance === "ask") {
    const options = reading.options.slice(0, 2);
    const left = options[0];
    const right = options[1];
    const almost = Boolean(left && right && differentFilms(left, right) && closeFilms(left, right));
    if (!reading.question || !left || !right || !differentFilms(left, right) || almost) {
      const chosen = reading.decision ?? (left && usableCut(left) ? left : null);
      if (!chosen) return { kind: "pass" };
      const applied = applyOption(input, chosen, reading.soundOnly, reading.targetSeconds);
      if (applied.kind === "apply" && almost) {
        return { ...applied, reply: [CLOSE[input.locale], applied.reply].filter(Boolean).join(" ").replace(/\s+/g, " ").trim() };
      }
      return applied;
    }
    const question: DirectionQuestion = {
      id: tidy("q", input.suffix),
      text: reading.question,
      choices: options.map(option => ({ id: option.id, label: option.label })),
      topic: "staging",
      source: input.text,
      options,
      ...(reading.targetSeconds ? { targetSeconds: reading.targetSeconds } : {}),
    };
    return { kind: "ask", book: { ...input.book, pending: question }, reply: reading.reply || reading.question, question };
  }
  if (!reading.decision) return { kind: "pass" };
  const applied = applyOption(input, reading.decision, reading.soundOnly, reading.targetSeconds);
  if (applied.kind !== "apply") return applied;
  if (applied.aside) return applied;
  const reply = [reading.reply, applied.book.pending?.text ?? "", filmedNote(applied.board, input)].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  return { ...applied, reply: reply || applied.reply };
}

/**
 * One turn. `modelText` is the intent model's JSON. `pass` means this message is not
 * a staging choice: the existing Uttu path continues, including its quote when a render is needed.
 */
export function consultDirection(input: DirectionInput, modelText?: string | null): DirectionOutcome {
  const text = input.text.trim();
  if (!text) return { kind: "pass" };
  const local = settleLocal(input);
  if (local) return local;
  const reading = parseDirectionReading(modelText);
  if (!reading) return { kind: "pass" };
  return applyReading(input, reading);
}

export function cutSummary(board: Storyboard): string {
  return tousLesPlans(board).map((plan, index) => {
    const prompt = plan.promptManuel?.trim() || promptDuPlan(plan);
    return `${index + 1}. [${plan.cadrage ?? "—"}] ${plan.action} | sound: ${plan.son.ambiance || "—"} | prompt: ${prompt}`;
  }).join("\n");
}

export function decisionsForShot(book: DirectionBook, shotId: string, sceneId: string | null): DirectionDecision[] {
  return activeDecisions(book).filter(decision => decision.scope === "project" || decision.shotIds.includes(shotId) || (sceneId !== null && decision.sceneIds.includes(sceneId)));
}

export function editDecision(book: DirectionBook, id: string, content: string, now: string): DirectionBook {
  const next = content.trim().slice(0, 400);
  if (!next) return book;
  return {
    ...book,
    decisions: book.decisions.map(decision => {
      if (decision.id !== id) return decision;
      const constraint = decision.constraint.kind === "sound" ? { ...decision.constraint, draft: next.slice(0, 160) } : decision.constraint;
      return { ...decision, content: next, effect: next, constraint, updatedAt: now };
    }),
  };
}

export function removeDecision(book: DirectionBook, id: string, now: string): DirectionBook {
  return { ...book, decisions: book.decisions.map(decision => decision.id === id ? { ...decision, replacedBy: "removed", updatedAt: now } : decision) };
}

/** Rewrites prepared prompts from the decisions. A shot the decisions no longer cover loses only a prompt Uttu wrote. */
export function rebakeBoard(board: Storyboard, book: DirectionBook): Storyboard {
  const painted = paint(board, book);
  const known = new Set<string>();
  for (const decision of book.decisions) {
    if (decision.constraint.kind === "staging") for (const prompt of Object.values(decision.constraint.prompts)) if (prompt) known.add(prompt);
    if (decision.constraint.kind === "preference" && decision.constraint.prompt) known.add(decision.constraint.prompt);
  }
  const activePrompts = new Set<string>();
  for (const decision of activeDecisions(book)) {
    if (decision.constraint.kind === "staging") for (const prompt of Object.values(decision.constraint.prompts)) if (prompt) activePrompts.add(prompt);
  }
  return {
    ...painted,
    sequences: painted.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => {
        if (activeDecisions(book).some(decision => decision.shotIds.includes(plan.id) || decision.scope === "project")) return plan;
        const promptManuel = plan.promptManuel && known.has(plan.promptManuel) && !activePrompts.has(plan.promptManuel) ? null : plan.promptManuel;
        return { ...plan, promptManuel };
      }),
    })),
  };
}

export function sceneIdOf(board: Storyboard, shotId: string): string | null {
  return board.sequences.find(seq => seq.plans.some(plan => plan.id === shotId))?.id ?? null;
}

export function promptWithDirection(board: Storyboard, plan: PlanSB, book: DirectionBook | null | undefined, base?: string): string {
  const plain = (base ?? promptDuPlan(plan)).trim();
  if (!book) return plain.slice(0, 600);
  const painted = paint(board, book);
  const shot = tousLesPlans(painted).find(item => item.id === plan.id);
  const directed = shot?.promptManuel?.trim();
  if (!directed) return plain.slice(0, 600);
  return visiblePrompt(directed, plan.cadrage).slice(0, 600) || plain.slice(0, 600);
}
