// Simulated Comfy text model for tests and the e2e relay.
// It reads the generic JSON request and answers the generic schema.
// It does not know a story by heart: it scores staging dimensions.

import { fold } from "../intention/words.ts";
import type { DirectionLocale } from "./direction-types.ts";
import type { DirectionOption, DirectionReading, ShotImpact } from "./direction-schema.ts";

type Dim = "offscreen" | "gaze" | "knowledge" | "scale" | "rhythm" | "light" | "sound";

const ORDER: readonly Dim[] = ["offscreen", "gaze", "knowledge", "scale", "rhythm", "light", "sound"];

const OPEN: Record<Dim, RegExp> = {
  offscreen: /\b(hors champ|off ?screen|offscreen|ausserhalb|außerhalb|fuera de campo|behind|derriere|hinter|detras|poursuit|poursuiv|chase|verfolg|persecuc|cellar|keller|sotano|cave|celler|quelque part|somewhere|irgendwo|en algun lugar)\b/,
  gaze: /\b(dialogue|dialogues|parle|parlent|se parlent|talk|talks|talking|sprechen|hablan|dispute|disputent|argument|streit|discusion|ecoute|listens|listening|zuhor|escucha|telephone|phone call|telefon|llamada|anruf|se font face|face a face|rivaux|rivalen|rivals|cara a cara|gegenüber|adieu|adios|verabschied|disent adieu|dicen adios|ne repond pas|does not answer|antwortet nicht|no responde)\b/,
  knowledge: /\b(reconnai\w*|recognize\w*|recognise\w*|erkennt\w*|erkennen|reconoce\w*|quelqu un|someone|alguien|jemand|inconnu|stranger|fremder|desconocido|secret|geheim|secreto|mensonge|mentira|lugt|luegt|lie\b|lies\b|not the truth|nicht die wahrheit|wahrheit nicht|souvenir|memory|erinnerung|recuerdo|enfance|childhood|kindheit|infancia|reads|lit|liest|lee)\b/,
  scale: /\b(parfum|perfume|duft|produit|producto|produkt|packshot|flacon|bottle|flasche|frasco|prepara|prepare|prepares|bereitet)\b/,
  rhythm: /\b(rythme|rhythm|rhythmus|ritmo|clip|music video|videoclip|musikvideo|chorus|refrain|dance|danse|dancer|danseur|tanzer|bailarina|song|chanson|lied|cancion|poursuite|chase)\b/,
  light: /\b(clair obscur|chiaroscuro|candlelight|bougie|kerze|vela|neon)\b/,
  sound: /\b(le son|au son|du son|sur le son|the sound|der ton|el sonido|klang)\b/,
};

const CLOSE: Record<Dim, RegExp> = {
  offscreen: /\b(off screen|offscreen|hors champ|ausserhalb|außerhalb|fuera de campo|stays off|reste hors|bleibt ausserhalb|bleibt außerhalb|queda fuera|we only see her|on ne voit qu elle|wir sehen nur)\b/,
  gaze: /\b(personne qui ecoute|personne qui parle|person who listens|person who speaks|stay on the listener|stay on the speaker|we stay on|on reste sur|wir bleiben|nos quedamos|bei der person die zuhor|bei der person die spricht|en quien escucha|en quien habla)\b/,
  knowledge: /\b(en meme temps|at the same time|gleichzeitig|im selben moment|al mismo tiempo|seulement sa reaction|seulement la reaction|only her reaction|only his reaction|only the reaction|nur die reaktion|nur ihre reaktion|solo su reaccion|ne voit que sa reaction|ne voit que la reaction|we only see the reaction|the viewer knows|le spectateur sait|der zuschauer weiss|der zuschauer weiß|el espectador sabe|already knows)\b/,
  scale: /\b(on serre|gros plan|close up|close-up|macro|detail shot|primer plano|plan detalle|nah an das|nahaufnahme)\b/,
  rhythm: /\b(short cuts|coupe court|coupes courtes|cortes cortos|schnelle schnitte|one long shot|un seul plan|plan long|lange einstellung|plano largo|no cut|sans coupe)\b/,
  light: /\b(candlelight|a la bougie|bei kerzen|a la luz de una vela|neon)\b/,
  sound: /\b(le son est|the sound is|der ton ist|el sonido es)\b/,
};

const DELEGATE = /\b(decide pour moi|decide for me|you decide|you choose|entscheid du|entscheide du|decide tu|decide por mi|je ne sais pas|not sure|no estoy|no se)\b/;
const SURPRISE = /\b(surprends moi|surprise me|uberrasch mich|sorprendeme)\b/;
const SOUND_ASK = /\b(le son|au son|du son|sur le son|the sound|der ton|el sonido|klang|sound)\b/;
const REJECT = /\b(rejette\w*|reject(?:ing|ed)?(?: the| this)? take|bad face|mauvais visage|visage est mauvais|defaut de rendu|render defect|prise ratee)\b/;
const SKIP = /^(ok|oui|non|yes|no|ja|si|merci|thanks|danke|gracias|bien|bon|d accord)$/;
const SHOW = /\b(montre|montrer|show|zeig\w*|muestra\w*)\b/;
const SHOT_WORD = /\b(plan|shot|einstellung|plano|prise|frame|cadre|beat)\b/;
const REFLECTION = /\b(reflet|reflection|spiegel|reflejo)\b/;
const REVISE = /\b(finalement|plutot|instead|rather|actually|en fait|doch|al final)\b/;

interface Payload {
  locale?: DirectionLocale;
  text?: string;
  brief?: { idee?: string; logline?: string; scenario?: string };
  decisions?: { content?: string; effect?: string; status?: string; origin?: string; scope?: string; gaze?: { topic?: string; choice?: string } | null; withholds?: { subject?: string } | null }[];
  pending?: { text?: string; choices?: { id?: string; label?: string }[] } | null;
  shots?: { action?: string; framing?: string | null; sound?: string }[];
}

const COPY = {
  en: {
    gazeQ: "Do we stay on the person who speaks, or on the person who listens?",
    gazeA: ["On the person who speaks", "On the person who listens"],
    knowQ: "Does the viewer learn it at the same time, or do we only see the reaction?",
    knowA: ["At the same time", "Only the reaction"],
    offQ: "Do we see the source in the frame, or does it stay outside the frame?",
    offA: ["In the frame", "Outside the frame"],
    rhythmQ: "Do we cut short and often, or hold one long shot?",
    rhythmA: ["Short cuts", "One long shot"],
    scaleQ: "Do we go close on the object, or show it with the person in the place?",
    scaleA: ["Close on the object", "With the person"],
    lightQ: "Do we keep the light low and narrow, or open the room?",
    lightA: ["Low and narrow", "Open the room"],
    soundQ: "Do we hear the room, or keep this shot quiet?",
    soundA: ["Hear the room", "Keep it quiet"],
    decided: "I decide this myself. You can change it on the sheet.",
    delegated: "You left this to me. I decide it for this scene, and I say so.",
    sound: "For the sound, I suggest a room tone that belongs only to this scene. You can change it. It is not a preference for the whole film.",
    soundDraft: "A glass set down, then the room goes quiet.",
    contradict: (subject: string) => `You decided ${subject} stays out of frame. Showing it now would break that. Tell me which shot should change.`,
    plain: "I decide a medium shot, and I am not asking. You can change it on the sheet.",
    reflect: "I show it in the reflection of this shot. Both faces are in the frame.",
  },
  fr: {
    gazeQ: "On reste sur la personne qui parle, ou sur la personne qui écoute ?",
    gazeA: ["Sur la personne qui parle", "Sur la personne qui écoute"],
    knowQ: "Le spectateur l’apprend-il en même temps, ou ne voit-il que la réaction ?",
    knowA: ["En même temps", "Seulement la réaction"],
    offQ: "Est-ce qu’on voit la source dans le cadre, ou est-ce qu’elle reste hors champ ?",
    offA: ["Dans le cadre", "Hors champ"],
    rhythmQ: "On coupe court et souvent, ou on tient un seul plan long ?",
    rhythmA: ["Coupes courtes", "Un seul plan long"],
    scaleQ: "On serre sur l’objet, ou on le montre avec la personne dans le lieu ?",
    scaleA: ["Serré sur l’objet", "Avec la personne"],
    lightQ: "On garde une lumière basse et étroite, ou on ouvre la pièce ?",
    lightA: ["Lumière basse", "On ouvre la pièce"],
    soundQ: "On entend le lieu, ou ce plan reste silencieux ?",
    soundA: ["On entend le lieu", "Le plan reste silencieux"],
    decided: "Je décide ceci. Tu peux le changer sur la fiche.",
    delegated: "Tu me laisses décider. Je le fais pour cette scène, et je le dis.",
    sound: "Pour le son, je propose une ambiance qui reste dans cette scène. Tu peux la changer. Ce n’est pas une préférence pour tout le film.",
    soundDraft: "Un verre qu’on pose, puis le silence de la salle.",
    contradict: (subject: string) => `Tu as décidé que ${subject} reste hors champ. Le montrer maintenant contredirait ce choix. Dis-moi quel plan doit changer.`,
    plain: "Je décide un plan moyen, sans question. Tu peux le changer sur la fiche.",
    reflect: "Je le montre dans le reflet de ce plan. Les deux visages sont dans le cadre.",
  },
  de: {
    gazeQ: "Bleiben wir bei der Person, die spricht, oder bei der Person, die zuhört?",
    gazeA: ["Bei der Person, die spricht", "Bei der Person, die zuhört"],
    knowQ: "Erfährt der Zuschauer es im selben Moment, oder sehen wir nur die Reaktion?",
    knowA: ["Im selben Moment", "Nur die Reaktion"],
    offQ: "Sehen wir die Quelle im Bild, oder bleibt sie außerhalb des Bildes?",
    offA: ["Im Bild", "Außerhalb des Bildes"],
    rhythmQ: "Schneiden wir kurz und oft, oder halten wir eine lange Einstellung?",
    rhythmA: ["Kurze Schnitte", "Eine lange Einstellung"],
    scaleQ: "Gehen wir nah an das Objekt, oder zeigen wir es mit der Person am Ort?",
    scaleA: ["Nah am Objekt", "Mit der Person"],
    lightQ: "Bleibt das Licht niedrig und eng, oder öffnen wir den Raum?",
    lightA: ["Niedrig und eng", "Den Raum öffnen"],
    soundQ: "Hören wir den Ort, oder bleibt diese Einstellung still?",
    soundA: ["Den Ort hören", "Die Einstellung still"],
    decided: "Ich entscheide das. Du kannst es auf der Karte ändern.",
    delegated: "Du überlässt es mir. Ich entscheide es für diese Szene und sage es.",
    sound: "Beim Ton schlage ich eine Atmosphäre nur für diese Szene vor. Du kannst sie ändern. Sie ist keine Vorliebe für den ganzen Film.",
    soundDraft: "Ein Glas wird abgestellt, dann wird der Raum still.",
    contradict: (subject: string) => `Du hast entschieden, dass ${subject} außerhalb des Bildes bleibt. Es jetzt zu zeigen würde das brechen. Sag mir, welche Einstellung sich ändern soll.`,
    plain: "Ich entscheide eine mittlere Einstellung, ohne Frage. Du kannst sie auf der Karte ändern.",
    reflect: "Ich zeige es in der Spiegelung dieser Einstellung. Beide Gesichter sind im Bild.",
  },
  es: {
    gazeQ: "¿Nos quedamos en la persona que habla, o en la persona que escucha?",
    gazeA: ["En quien habla", "En quien escucha"],
    knowQ: "¿El espectador lo aprende al mismo tiempo, o solo vemos la reacción?",
    knowA: ["Al mismo tiempo", "Solo la reacción"],
    offQ: "¿Vemos la fuente en el cuadro, o se queda fuera de campo?",
    offA: ["En el cuadro", "Fuera de campo"],
    rhythmQ: "¿Cortamos corto y a menudo, o sostenemos un solo plano largo?",
    rhythmA: ["Cortes cortos", "Un solo plano largo"],
    scaleQ: "¿Nos acercamos al objeto, o lo mostramos con la persona en el lugar?",
    scaleA: ["Cerca del objeto", "Con la persona"],
    lightQ: "¿Dejamos la luz baja y estrecha, o abrimos la habitación?",
    lightA: ["Luz baja", "Abrir la habitación"],
    soundQ: "¿Oímos el lugar, o este plano se queda en silencio?",
    soundA: ["Oímos el lugar", "El plano en silencio"],
    decided: "Lo decido yo. Puedes cambiarlo en la ficha.",
    delegated: "Me dejas decidir. Lo hago para esta escena y lo digo.",
    sound: "Para el sonido propongo un ambiente solo para esta escena. Puedes cambiarlo. No es una preferencia para toda la película.",
    soundDraft: "Un vaso que se deja, y luego el silencio de la sala.",
    contradict: (subject: string) => `Decidiste que ${subject} sigue fuera de campo. Mostrarlo ahora rompería esa decisión. Dime qué plano debe cambiar.`,
    plain: "Decido un plano medio, sin pregunta. Puedes cambiarlo en la ficha.",
    reflect: "Lo muestro en el reflejo de este plano. Las dos caras están en el cuadro.",
  },
} as const;

const PROMPT: Record<Dim, [string, string]> = {
  gaze: [
    "Medium shot of the person speaking, mouth open, one hand raised.",
    "Close-up of the person listening, face still, eyes lowered.",
  ],
  knowledge: [
    "Medium shot. Both people are in the frame together as the moment lands.",
    "Close-up of a face as the feeling arrives. The eyes hold still.",
  ],
  offscreen: [
    "Wide shot. The person and what they face are both in the frame.",
    "Close-up of one person, eyes turned toward the side of the frame.",
  ],
  scale: [
    "Detail of the object filling the frame, the surface sharp.",
    "Wide shot. The person and the object share the place.",
  ],
  rhythm: [
    "Several short views, bodies and the ground, the movement broken into beats.",
    "One long wide view. The movement crosses the frame in a single hold.",
  ],
  light: [
    "The room is a narrow pool of dim light on a face and the hands.",
    "The room is bright and open, faces and walls easy to read.",
  ],
  sound: [
    "Medium shot of the place, people where the brief puts them.",
    "Medium shot of the place, people where the brief puts them.",
  ],
};

const FRAMING: Record<Dim, ["large" | "moyen" | "serre" | "detail", "large" | "moyen" | "serre" | "detail"]> = {
  gaze: ["moyen", "serre"],
  knowledge: ["moyen", "serre"],
  offscreen: ["large", "serre"],
  scale: ["detail", "large"],
  rhythm: ["serre", "large"],
  light: ["serre", "large"],
  sound: ["moyen", "moyen"],
};

const DURATION: Record<Dim, [5 | 8 | 10, 5 | 8 | 10]> = {
  gaze: [5, 8],
  knowledge: [5, 8],
  offscreen: [8, 5],
  scale: [5, 8],
  rhythm: [5, 10],
  light: [8, 8],
  sound: [5, 5],
};

const CHOICE_ID: Record<Dim, [string, string]> = {
  gaze: ["speaker", "listener"],
  knowledge: ["together", "later"],
  offscreen: ["inside", "outside"],
  scale: ["macro", "wide"],
  rhythm: ["burst", "hold"],
  light: ["low", "open"],
  sound: ["room", "quiet"],
};

const GAZE_TOPIC = "gaze";

function localeOf(value: unknown): DirectionLocale {
  return value === "fr" || value === "de" || value === "es" ? value : "en";
}

function corpus(payload: Payload): string {
  const brief = payload.brief ?? {};
  return fold([payload.text ?? "", brief.idee ?? "", brief.logline ?? "", brief.scenario ?? ""].join(" \n "));
}

function ownText(payload: Payload): string {
  return fold(payload.text ?? "");
}

function score(dim: Dim, text: string): number {
  return (OPEN[dim].test(text) ? 2 : 0) + (CLOSE[dim].test(text) ? -5 : 0);
}

function pick(text: string): { dim: Dim; open: boolean } | null {
  let best: { dim: Dim; score: number } | null = null;
  for (const dim of ORDER) {
    const value = score(dim, text);
    if (!best || value > best.score) best = { dim, score: value };
  }
  if (best && best.score > 0) return { dim: best.dim, open: true };
  const closed = ORDER.find(dim => CLOSE[dim].test(text));
  return closed ? { dim: closed, open: false } : null;
}

function whichSide(dim: Dim, text: string): 0 | 1 {
  const close = CLOSE[dim];
  if (!close.test(text)) return dim === "gaze" || dim === "knowledge" || dim === "offscreen" ? 1 : 0;
  const folded = text;
  if (dim === "gaze") return /ecoute|listens|zuhor|escucha|listener/.test(folded) ? 1 : 0;
  if (dim === "knowledge") return /reaction|reaktion|reaccion|only see|ne voit que|sehen nur/.test(folded) ? 1 : 0;
  if (dim === "offscreen") return /off|hors|ausserhalb|außerhalb|fuera|outside|sehen nur|only see|ne voit que|solo vemos/.test(folded) ? 1 : 0;
  if (dim === "scale") return /serre|gros plan|close|macro|primer|nah|detail/.test(folded) ? 0 : 1;
  if (dim === "rhythm") return /long|largo|lange|seul plan|no cut|sans coupe/.test(folded) ? 1 : 0;
  if (dim === "light") return /open|ouvre|offnen|abrir|bright/.test(folded) ? 1 : 0;
  return 0;
}

function originFor(payload: Payload, dim: Dim): "creator" | "script" {
  const text = ownText(payload);
  const brief = fold([payload.brief?.idee ?? "", payload.brief?.logline ?? "", payload.brief?.scenario ?? ""].join(" "));
  if (!CLOSE[dim].test(text) && CLOSE[dim].test(brief)) return "script";
  return "creator";
}

function sentence(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  const first = clean.split(/(?<=[.!?…])\s+/)[0] ?? clean;
  return first.slice(0, 180);
}

function englishPicture(staging: string, text: string): string {
  const line = sentence(text);
  if (!line || /[éèêëàâäùûüôöîïçœß¿¡«»]/.test(line)) return staging;
  const words = fold(line);
  if (/\b(elle|dans|une|und|der|die|das|los|las|una|que)\b/.test(words) && !/\b(the|a|of|shot)\b/.test(words)) return staging;
  return `${staging} ${line}`.slice(0, 500);
}

function option(locale: DirectionLocale, dim: Dim, side: 0 | 1, text: string, origin: DirectionOption["origin"], status: DirectionOption["status"], beat: number): DirectionOption {
  const copy = COPY[locale];
  const labels = dim === "gaze" ? copy.gazeA : dim === "knowledge" ? copy.knowA : dim === "offscreen" ? copy.offA : dim === "rhythm" ? copy.rhythmA : dim === "scale" ? copy.scaleA : dim === "light" ? copy.lightA : copy.soundA;
  const id = CHOICE_ID[dim][side];
  const action = `${sentence(text)} ${labels[side]}`.trim().slice(0, 240);
  const framing = FRAMING[dim][side];
  const prompt = englishPicture(PROMPT[dim][side], text);
  const gaze = dim === "gaze" ? { topic: GAZE_TOPIC, choice: id } : null;
  const withholds = dim === "knowledge" && side === 1 ? { subject: labels[1], until: null } : dim === "offscreen" && side === 1 ? { subject: labels[1], until: null } : null;
  const impact: ShotImpact = { beat, title: labels[side].slice(0, 80), action, framing, duration: DURATION[dim][side], sound: "", prompt };
  return {
    id, label: labels[side], content: action, effect: labels[side], status, origin, scope: "scene",
    gaze, withholds, impacts: [impact],
  };
}

function reading(partial: Partial<DirectionReading> & Pick<DirectionReading, "stance">): DirectionReading {
  return {
    ambiguity: "",
    question: "",
    options: [],
    decision: null,
    contradiction: "",
    reply: "",
    soundOnly: false,
    clearsWithhold: false,
    ...partial,
    targetSeconds: partial.targetSeconds ?? null,
  };
}

function withheld(payload: Payload): string {
  for (const decision of payload.decisions ?? []) {
    const subject = decision.withholds?.subject?.trim();
    if (subject) return subject;
  }
  return "";
}

function preferenceChoice(payload: Payload): string {
  for (const decision of payload.decisions ?? []) {
    if (decision.scope === "project" && decision.gaze?.topic === GAZE_TOPIC && decision.gaze.choice) return decision.gaze.choice;
  }
  return "";
}

function questions(locale: DirectionLocale, dim: Dim): string {
  const copy = COPY[locale];
  if (dim === "gaze") return copy.gazeQ;
  if (dim === "knowledge") return copy.knowQ;
  if (dim === "offscreen") return copy.offQ;
  if (dim === "rhythm") return copy.rhythmQ;
  if (dim === "scale") return copy.scaleQ;
  if (dim === "light") return copy.lightQ;
  return copy.soundQ;
}

function beatFor(payload: Payload, text: string): number {
  const count = payload.shots?.length ?? 0;
  if (!count) return 0;
  if (REFLECTION.test(text) || REVISE.test(text) || SHOT_WORD.test(text)) return 0;
  return -1;
}

/** The simulated model's JSON, given the exact user payload `directionRequest` builds. */
export function simulateDirection(user: string): string {
  let payload: Payload = {};
  try { payload = JSON.parse(user) as Payload; } catch { payload = {}; }
  const locale = localeOf(payload.locale);
  const copy = COPY[locale];
  const text = ownText(payload);
  const full = corpus(payload);
  if (!text || SKIP.test(text) || REJECT.test(text)) return JSON.stringify(reading({ stance: "pass" }));

  const held = withheld(payload);
  if (held && SHOW.test(text) && !SHOT_WORD.test(text) && !REFLECTION.test(text)) {
    return JSON.stringify(reading({ stance: "contradict", contradiction: copy.contradict(held), reply: copy.contradict(held) }));
  }
  if (held && REFLECTION.test(text) && (SHOT_WORD.test(text) || REVISE.test(text))) {
    const action = `${sentence(payload.text ?? "")} ${copy.reflect}`.slice(0, 240);
    const decision = option(locale, "knowledge", 0, payload.text ?? "", "creator", "confirmed", 0);
    decision.id = "reflect";
    decision.label = copy.reflect.slice(0, 80);
    decision.content = action;
    decision.effect = copy.reflect;
    decision.withholds = null;
    decision.impacts = [{ beat: 0, title: "Reflection", action, framing: "serre", duration: 5, sound: "", prompt: "Close-up. A face, and a second face visible in the glass." }];
    return JSON.stringify(reading({ stance: "decide", decision, reply: copy.reflect, clearsWithhold: true }));
  }

  if (SURPRISE.test(text) && SOUND_ASK.test(text)) {
    const beat = (payload.shots?.length ?? 0) > 0 ? 0 : 0;
    const decision: DirectionOption = {
      id: "sound",
      label: copy.soundDraft.slice(0, 80),
      content: copy.soundDraft,
      effect: copy.sound,
      status: "proposed",
      origin: "uttu",
      scope: "scene",
      gaze: null,
      withholds: null,
      impacts: [{ beat, title: "", action: "", framing: null, duration: null, sound: copy.soundDraft, prompt: "" }],
    };
    return JSON.stringify(reading({ stance: "decide", decision, reply: `${copy.sound} ${copy.soundDraft}`, soundOnly: true }));
  }

  const found = pick(full);
  const preferred = preferenceChoice(payload);
  if (found?.dim === "gaze" && preferred) {
    const side: 0 | 1 = preferred === "listener" ? 1 : 0;
    const decision = option(locale, "gaze", side, payload.text ?? "", "creator", "confirmed", beatFor(payload, text));
    decision.origin = "uttu";
    return JSON.stringify(reading({ stance: "decide", decision, reply: `${copy.decided} ${decision.label}` }));
  }

  if (found?.open) {
    const delegate = DELEGATE.test(text);
    if (delegate) {
      const side = whichSide(found.dim, full);
      const decision = option(locale, found.dim, side, payload.text ?? "", "uttu", "delegated", beatFor(payload, text));
      return JSON.stringify(reading({ stance: "decide", ambiguity: questions(locale, found.dim), decision, reply: `${copy.delegated} ${decision.label}` }));
    }
    const beat = beatFor(payload, text);
    const left = option(locale, found.dim, 0, payload.text ?? "", "creator", "confirmed", beat);
    const right = option(locale, found.dim, 1, payload.text ?? "", "creator", "confirmed", beat);
    const question = questions(locale, found.dim);
    return JSON.stringify(reading({
      stance: "ask",
      ambiguity: question,
      question,
      options: [left, right],
      reply: question,
    }));
  }

  if (found && !found.open) {
    const side = whichSide(found.dim, full);
    const decision = option(locale, found.dim, side, payload.text ?? "", originFor(payload, found.dim), "confirmed", beatFor(payload, text));
    return JSON.stringify(reading({ stance: "decide", decision, reply: `${copy.decided} ${decision.label}` }));
  }

  if (text.length < 24) return JSON.stringify(reading({ stance: "pass" }));
  const action = sentence(payload.text ?? "").slice(0, 240);
  const prompt = englishPicture("Medium shot of the moment the words describe.", payload.text ?? "");
  const decision: DirectionOption = {
    id: "plain",
    label: copy.plain.slice(0, 80),
    content: action || copy.plain,
    effect: copy.plain,
    status: "delegated",
    origin: "uttu",
    scope: "scene",
    gaze: null,
    withholds: null,
    impacts: [{ beat: beatFor(payload, text), title: action.slice(0, 48), action, framing: "moyen", duration: 5, sound: "", prompt }],
  };
  return JSON.stringify(reading({ stance: "decide", decision, reply: copy.plain }));
}
