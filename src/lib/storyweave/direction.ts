// Artistic direction inside the one Uttu. Before a storyboard is written or a shot is
// prepared, Uttu reads the brief, the validated references, the script and the decisions
// already kept with the project. An important ambiguity becomes one short question.
// The answer is stored with its origin and its reach, then it changes the cut and the
// prompt. A question that only says "noted" is not this module.
//
// Nothing here calls a model or spends credits. A render still waits for its own quote.

import { fold } from "../intention/words.ts";
import { CADRAGE_EN, promptCalcule, promptDuPlan, RACCORD_EN } from "../storyboard/prompt.ts";
import {
  nouvelId, planVide, storyboardVide, tousLesPlans, type Format, type PlanSB, type Storyboard,
} from "../storyboard/storyboard.ts";

export type DirectionLocale = "en" | "fr" | "de" | "es";
export type DirectionStatus = "confirmed" | "delegated" | "proposed";
export type DirectionScope = "shot" | "scene" | "sequence" | "project";
export type DirectionOrigin = "creator" | "uttu" | "script";

export type DirectionConstraint =
  | {
    kind: "reveal";
    audience: "reaction-only" | "with-her";
    /** Who is hidden or shown, in the creator's words. Empty until they name them. */
    who: string;
    /** Where the audience first meets them, in the creator's words. Empty if unstated. */
    revealAt: string;
    glimpse: "none" | "reflection" | "back";
    holdShotId: string;
    revealShotId: string;
  }
  | { kind: "sound-scope"; shotId: string; place: string }
  | { kind: "sound"; draft: string; shotId: string }
  | { kind: "coverage"; on: "listener" | "speaker"; shotId: string }
  | { kind: "preference"; topic: "listener" };

export interface DirectionDecision {
  id: string;
  content: string;
  /** One sentence: what this does on screen. */
  effect: string;
  status: DirectionStatus;
  origin: DirectionOrigin;
  scope: DirectionScope;
  sceneIds: string[];
  shotIds: string[];
  constraint: DirectionConstraint;
  createdAt: string;
  updatedAt: string;
  /** Set when a later decision replaces this one. The row stays in the file. */
  replacedBy?: string;
}

export interface DirectionQuestion {
  id: string;
  text: string;
  choices: { id: string; label: string }[];
  topic: "reveal" | "coverage" | "preference";
  /** The words that raised the question. The answer is applied to this beat. */
  source: string;
  place: "train" | "other";
}

export interface DirectionBook {
  schema: 1;
  decisions: DirectionDecision[];
  pending: DirectionQuestion | null;
  /** Preference topics the creator refused. A refusal is not a preference. */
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
  | { kind: "apply"; book: DirectionBook; board: Storyboard; reply: string }
  | { kind: "contradict"; book: DirectionBook; reply: string };

const COPY = {
  en: {
    question: "Does the viewer recognize this person at the same time as she does, or do we only see her reaction?",
    together: "We see them too",
    reaction: "Only her reaction",
    holdTitle: "In the carriage",
    holdAction: "She stays in frame in the carriage. She recognizes someone and freezes. No reverse shot.",
    reverseTitle: "Reverse",
    reverseAction: "We see the person she recognizes, at the same time as she does.",
    stationTitle: "At the station",
    stationAction: (who: string) => `At the station, the audience sees ${who || "them"} for the first time.`,
    stationAfter: (who: string) => `At the station she meets ${who || "them"} face to face. The reflection on the train already showed ${who || "them"}.`,
    reflectAction: (who: string) => `She stays in frame. ${who || "The person she recognizes"} appears in the window reflection. No reverse shot.`,
    backAction: "She stays in frame. We may see his back. His face stays hidden. No reverse shot.",
    soundDraft: "The next-stop announcement covers the start of her breathing.",
    recommend: "I would stay on her. The viewer only sees her reaction, so who it is can land later.",
    contradict: (who: string, where: string) => `You decided ${who || "this person"} stays hidden until ${where || "later"}. Showing ${who || "them"} now would give that away. Tell me which shot should change.`,
    filmed: (title: string) => `The take already kept for “${title}” stays. It may need another look.`,
    replyHold: (who: string, where: string) => where
      ? `I stay on her in the carriage. ${who || "Who it is"} stays hidden until ${where}.`
      : "I stay on her in the carriage. The viewer only sees her reaction. No reverse shot.",
    replyWith: "We see them at the same time as she does. The next shot is the reverse.",
    replySound: "For the sound, I suggest the next-stop announcement covers the start of her breathing. It stays in this sequence’s sound draft. You can change it. It is not a preference for the whole film.",
    replyStation: (who: string) => `At the station, we see ${who || "them"} for the first time.`,
    replyReflect: (who: string) => `I show ${who || "them"} in the reflection of this shot. The station is no longer the first time we see ${who || "them"}.`,
    replyFull: (who: string) => `I stay on her in the carriage. I suggest the next-stop announcement covers the start of her breathing. At the station, we see ${who || "them"} for the first time.`,
    effectHide: (who: string, where: string) => where ? `${who || "Who it is"} stays hidden until ${where}.` : "The viewer only sees her reaction.",
    effectSound: "A sound idea for this sequence only.",
    effectScope: "Uttu may propose the sound of this sequence.",
    train: "the train",
    station: "the station",
    brother: "her brother",
    sister: "her sister",
    mother: "her mother",
    father: "her father",
    coverageQuestion: "Do we stay on the person who listens, or on the person who speaks?",
    listener: "On the person who listens",
    speaker: "On the person who speaks",
    listenAction: "We stay on the person who listens. We do not cut to the person who speaks.",
    speakAction: "We stay on the person who speaks.",
    preferenceAsk: "In the two previous dialogues, you preferred to stay on the person who listens. Do you want me to favour that choice for the dialogues in this film?",
    preferenceYes: "Yes, for this film",
    preferenceNo: "Not for the whole film",
    preferenceKept: "I will favour this for the dialogues in this film. You can change it or remove it on the shot sheet.",
    preferenceLocal: "I will keep it for these two dialogues only.",
    preferenceEffect: "In the dialogues of this film, stay on the person who listens.",
    recommendListen: "I would stay on the person who listens: we hear both, and we read what it does to them.",
    listenTitle: "Who listens",
  },
  fr: {
    question: "Est-ce que le spectateur reconnaît cette personne en même temps qu’elle, ou est-ce qu’on découvre seulement sa réaction ?",
    together: "En même temps qu’elle",
    reaction: "Seulement sa réaction",
    holdTitle: "Dans le wagon",
    holdAction: "Elle reste dans le cadre, dans le wagon. Elle reconnaît quelqu’un et se fige. Pas de contrechamp.",
    reverseTitle: "Contrechamp",
    reverseAction: "On voit la personne qu’elle reconnaît, en même temps qu’elle.",
    stationTitle: "À la gare",
    stationAction: (who: string) => `À la gare, on voit ${who || "cette personne"} pour la première fois.`,
    stationAfter: (who: string) => `À la gare, on voit ${who || "cette personne"} face à face. Le reflet du train l’a déjà montré.`,
    reflectAction: (who: string) => `Elle reste dans le cadre. ${cap(who || "La personne")} apparaît dans le reflet de la vitre. Pas de contrechamp.`,
    backAction: "Elle reste dans le cadre. On peut voir son dos. Son visage reste caché. Pas de contrechamp.",
    soundDraft: "L’annonce du prochain arrêt couvre le début de sa respiration.",
    recommend: "Je resterais sur elle. Le spectateur ne voit que sa réaction, et on pourra découvrir qui c’est plus tard.",
    contradict: (who: string, where: string) => `Tu as décidé que ${who || "cette personne"} reste caché jusqu’à ${where || "plus tard"}. Le montrer maintenant révèlerait son identité. Dis-moi quel plan doit changer.`,
    filmed: (title: string) => `La prise déjà gardée pour « ${title} » reste. Elle peut demander une révision.`,
    replyHold: (who: string, where: string) => where
      ? `Je reste sur elle dans le wagon. ${cap(who || "Son identité")} reste caché jusqu’à ${where}.`
      : "Je reste sur elle dans le wagon. On ne voit que sa réaction. Pas de contrechamp.",
    replyWith: "On le voit en même temps qu’elle. Le plan suivant est le contrechamp.",
    replySound: "Pour le son, je propose que l’annonce du prochain arrêt couvre le début de sa respiration. Ça reste dans le brouillon sonore de cette scène. Tu peux le changer. Ce n’est pas une préférence pour tout le film.",
    replyStation: (who: string) => `À la gare, on verra ${who || "cette personne"} pour la première fois.`,
    replyReflect: (who: string) => `Je montre ${who || "cette personne"} dans le reflet de ce plan. À la gare, ce n’est plus la première fois qu’on le voit.`,
    replyFull: (who: string) => `Je reste sur elle dans le wagon. Je propose que l’annonce du prochain arrêt couvre le début de sa respiration. À la gare, on verra ${who || "cette personne"} pour la première fois.`,
    effectHide: (who: string, where: string) => where ? `${cap(who || "Son identité")} reste caché jusqu’à ${where}.` : "On ne voit que sa réaction.",
    effectSound: "Une idée de son pour cette scène seulement.",
    effectScope: "Uttu peut proposer le son de cette scène.",
    train: "le train",
    station: "la gare",
    brother: "son frère",
    sister: "sa sœur",
    mother: "sa mère",
    father: "son père",
    coverageQuestion: "On reste sur la personne qui écoute, ou sur la personne qui parle ?",
    listener: "Sur celle qui écoute",
    speaker: "Sur celle qui parle",
    listenAction: "On reste sur la personne qui écoute. On ne coupe pas sur celle qui parle.",
    speakAction: "On reste sur la personne qui parle.",
    preferenceAsk: "Dans les deux dialogues précédents, tu as préféré rester sur la personne qui écoute. Tu veux que je privilégie ce choix pour les dialogues de ce film ?",
    preferenceYes: "Oui, pour ce film",
    preferenceNo: "Pas pour tout le film",
    preferenceKept: "Je privilégie ce choix pour les dialogues de ce film. Tu peux le modifier ou le retirer sur la fiche.",
    preferenceLocal: "Je le garde pour ces deux dialogues. Pas pour tout le film.",
    preferenceEffect: "Dans les dialogues de ce film, rester sur la personne qui écoute.",
    recommendListen: "Je resterais sur celle qui écoute : on entend les deux, et on lit ce que ça lui fait.",
    listenTitle: "Celle qui écoute",
  },
  de: {
    question: "Erkennt der Zuschauer diese Person gleichzeitig mit ihr, oder sehen wir nur ihre Reaktion?",
    together: "Wir sehen sie auch",
    reaction: "Nur ihre Reaktion",
    holdTitle: "Im Wagen",
    holdAction: "Sie bleibt im Bild, im Wagen. Sie erkennt jemanden und erstarrt. Keine Gegeneinstellung.",
    reverseTitle: "Gegeneinstellung",
    reverseAction: "Wir sehen die Person, die sie erkennt, gleichzeitig mit ihr.",
    stationTitle: "Am Bahnhof",
    stationAction: (who: string) => `Am Bahnhof sieht das Publikum ${who || "diese Person"} zum ersten Mal.`,
    stationAfter: (who: string) => `Am Bahnhof trifft sie ${who || "diese Person"} von Angesicht zu Angesicht. Die Spiegelung im Zug hat ${who || "sie"} schon gezeigt.`,
    reflectAction: (who: string) => `Sie bleibt im Bild. ${cap(who || "Die Person")} erscheint in der Fensterspiegelung. Keine Gegeneinstellung.`,
    backAction: "Sie bleibt im Bild. Wir können seinen Rücken sehen. Sein Gesicht bleibt verborgen. Keine Gegeneinstellung.",
    soundDraft: "Die Ansage der nächsten Haltestelle deckt den Anfang ihres Atems.",
    recommend: "Ich würde bei ihr bleiben. Der Zuschauer sieht nur ihre Reaktion, damit man später erfährt, wer es ist.",
    contradict: (who: string, where: string) => `Du hast entschieden, dass ${who || "diese Person"} bis ${where || "später"} verborgen bleibt. Sie jetzt zu zeigen würde das verraten. Sag mir, welche Einstellung sich ändern soll.`,
    filmed: (title: string) => `Die schon behaltene Aufnahme für „${title}“ bleibt. Sie kann eine neue Prüfung brauchen.`,
    replyHold: (who: string, where: string) => where
      ? `Ich bleibe bei ihr im Wagen. ${cap(who || "Wer es ist")} bleibt bis ${where} verborgen.`
      : "Ich bleibe bei ihr im Wagen. Wir sehen nur ihre Reaktion. Keine Gegeneinstellung.",
    replyWith: "Wir sehen die Person gleichzeitig mit ihr. Die nächste Einstellung ist die Gegeneinstellung.",
    replySound: "Beim Ton schlage ich vor, dass die Ansage der nächsten Haltestelle den Anfang ihres Atems deckt. Das bleibt im Tonentwurf dieser Szene. Du kannst es ändern. Es ist keine Vorliebe für den ganzen Film.",
    replyStation: (who: string) => `Am Bahnhof sehen wir ${who || "diese Person"} zum ersten Mal.`,
    replyReflect: (who: string) => `Ich zeige ${who || "diese Person"} in der Spiegelung dieser Einstellung. Der Bahnhof ist nicht mehr das erste Mal.`,
    replyFull: (who: string) => `Ich bleibe bei ihr im Wagen. Ich schlage vor, dass die Ansage der nächsten Haltestelle den Anfang ihres Atems deckt. Am Bahnhof sehen wir ${who || "diese Person"} zum ersten Mal.`,
    effectHide: (who: string, where: string) => where ? `${cap(who || "Wer es ist")} bleibt bis ${where} verborgen.` : "Wir sehen nur ihre Reaktion.",
    effectSound: "Eine Tonidee nur für diese Szene.",
    effectScope: "Uttu darf den Ton dieser Szene vorschlagen.",
    train: "der Zug",
    station: "der Bahnhof",
    brother: "ihr Bruder",
    sister: "ihre Schwester",
    mother: "ihre Mutter",
    father: "ihr Vater",
    coverageQuestion: "Bleiben wir bei der Person, die zuhört, oder bei der Person, die spricht?",
    listener: "Bei der Person, die zuhört",
    speaker: "Bei der Person, die spricht",
    listenAction: "Wir bleiben bei der Person, die zuhört. Wir schneiden nicht auf die Person, die spricht.",
    speakAction: "Wir bleiben bei der Person, die spricht.",
    preferenceAsk: "In den beiden letzten Dialogen bist du bei der Person geblieben, die zuhört. Soll ich das für die Dialoge dieses Films bevorzugen?",
    preferenceYes: "Ja, für diesen Film",
    preferenceNo: "Nicht für den ganzen Film",
    preferenceKept: "Ich bevorzuge das für die Dialoge dieses Films. Du kannst es auf der Karte ändern oder entfernen.",
    preferenceLocal: "Ich behalte es für diese beiden Dialoge. Nicht für den ganzen Film.",
    preferenceEffect: "In den Dialogen dieses Films bei der Person bleiben, die zuhört.",
    recommendListen: "Ich würde bei der Person bleiben, die zuhört: man hört beide, und man liest, was es mit ihr macht.",
    listenTitle: "Wer zuhört",
  },
  es: {
    question: "¿El espectador reconoce a esta persona al mismo tiempo que ella, o solo vemos su reacción?",
    together: "Lo vemos también",
    reaction: "Solo su reacción",
    holdTitle: "En el vagón",
    holdAction: "Ella sigue en cuadro, en el vagón. Reconoce a alguien y se queda helada. Sin contraplano.",
    reverseTitle: "Contraplano",
    reverseAction: "Vemos a la persona que ella reconoce, al mismo tiempo que ella.",
    stationTitle: "En la estación",
    stationAction: (who: string) => `En la estación, el público ve a ${who || "esta persona"} por primera vez.`,
    stationAfter: (who: string) => `En la estación lo ve de frente. El reflejo del tren ya mostró a ${who || "esta persona"}.`,
    reflectAction: (who: string) => `Ella sigue en cuadro. ${cap(who || "La persona")} aparece en el reflejo del cristal. Sin contraplano.`,
    backAction: "Ella sigue en cuadro. Podemos ver su espalda. Su cara sigue oculta. Sin contraplano.",
    soundDraft: "El anuncio de la próxima parada cubre el inicio de su respiración.",
    recommend: "Yo me quedaría en ella. El espectador solo ve su reacción, y así se puede descubrir quién es más tarde.",
    contradict: (who: string, where: string) => `Decidiste que ${who || "esta persona"} sigue oculto hasta ${where || "más tarde"}. Mostrarlo ahora revelaría quién es. Dime qué plano debe cambiar.`,
    filmed: (title: string) => `La toma ya guardada de « ${title} » se queda. Puede pedir otra revisión.`,
    replyHold: (who: string, where: string) => where
      ? `Me quedo en ella en el vagón. ${cap(who || "Quién es")} sigue oculto hasta ${where}.`
      : "Me quedo en ella en el vagón. Solo vemos su reacción. Sin contraplano.",
    replyWith: "Lo vemos al mismo tiempo que ella. El plano siguiente es el contraplano.",
    replySound: "Para el sonido, propongo que el anuncio de la próxima parada cubra el inicio de su respiración. Queda en el borrador de sonido de esta escena. Puedes cambiarlo. No es una preferencia para toda la película.",
    replyStation: (who: string) => `En la estación veremos a ${who || "esta persona"} por primera vez.`,
    replyReflect: (who: string) => `Muestro a ${who || "esta persona"} en el reflejo de este plano. La estación ya no es la primera vez que lo vemos.`,
    replyFull: (who: string) => `Me quedo en ella en el vagón. Propongo que el anuncio de la próxima parada cubra el inicio de su respiración. En la estación veremos a ${who || "esta persona"} por primera vez.`,
    effectHide: (who: string, where: string) => where ? `${cap(who || "Quién es")} sigue oculto hasta ${where}.` : "Solo vemos su reacción.",
    effectSound: "Una idea de sonido solo para esta escena.",
    effectScope: "Uttu puede proponer el sonido de esta escena.",
    train: "el tren",
    station: "la estación",
    brother: "su hermano",
    sister: "su hermana",
    mother: "su madre",
    father: "su padre",
    coverageQuestion: "¿Nos quedamos en la persona que escucha, o en la persona que habla?",
    listener: "En quien escucha",
    speaker: "En quien habla",
    listenAction: "Nos quedamos en la persona que escucha. No cortamos a la persona que habla.",
    speakAction: "Nos quedamos en la persona que habla.",
    preferenceAsk: "En los dos diálogos anteriores preferiste quedarte en la persona que escucha. ¿Quieres que privilegie esa elección para los diálogos de esta película?",
    preferenceYes: "Sí, para esta película",
    preferenceNo: "No para toda la película",
    preferenceKept: "Privilegio esta elección para los diálogos de esta película. Puedes cambiarla o quitarla en la ficha.",
    preferenceLocal: "Lo dejo en estos dos diálogos. No para toda la película.",
    preferenceEffect: "En los diálogos de esta película, quedarse en la persona que escucha.",
    recommendListen: "Yo me quedaría en la persona que escucha: se oye a los dos, y se lee lo que le hace.",
    listenTitle: "Quien escucha",
  },
} as const;

type Copy = (typeof COPY)[DirectionLocale];

function cap(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

const RECOGNIZE = /\b(reconnai\w*|recognize\w*|recognise\w*|erkennt\w*|erkennen|reconoce\w*|reconoc\w*)\b/;
const FREEZE = /\b(se fige|fige|freezes|freeze|erstarrt\w*|paraliz\w*|queda helad\w*|se queda helad\w*)\b/;
const SOMEONE = /\b(quelqu un|someone|somebody|jemanden|jemand|alguien|une personne|a person|a stranger|un inconnu|une inconnue|ein fremder)\b/;
const KIN = /\b(frere|brother|bruder|hermano|soeur|sister|schwester|hermana|mere|mother|mutter|madre|pere|father|vater|padre)\b/;
const REACTION_ONLY = /\b(seulement sa reaction|seulement la reaction|only her reaction|only the reaction|only his reaction|nur ihre reaktion|nur die reaktion|solo su reaccion|solo la reaccion|on ne voit que|we only see|only see her|sans montrer qui|without showing who|identite cachee|identity stays hidden|reste cache|stays hidden|pas de contrechamp|no reverse|keine gegeneinstellung|sin contraplano)\b/;
const SEES_TOO = /\b(en meme temps|at the same time|gleichzeitig|al mismo tiempo|on le voit|on la voit|we see them|we see him|we see her|the viewer sees|le spectateur voit|contrechamp|reverse shot|gegeneinstellung|contraplano)\b/;
const LATER = /\b(on decouvre|decouvrira|decouvrir|we discover|we ll discover|we find out|only later|plus tard|man erfahrt|erst am|erst im|se descubre|descubriremos|hasta la|jusqu a|until the|bis zum|bis zur)\b/;
const SURPRISE = /\b(surprends moi|surprise me|uberrasch mich|sorprendeme|decide pour moi|decide for me|you decide|you choose|entscheid du|entscheide du|decide tu|decide por mi|je ne sais pas|j hesite|not sure|no se|no estoy segur)\b/;
const HESITATE = /\b(decide pour moi|decide for me|you decide|you choose|entscheid du|entscheide du|decide tu|decide por mi|je ne sais pas|j hesite|not sure|no estoy segur|no se)\b/;
const SOUND = /\b(son|sons|sound|audio|ton|klang|sonido|bruit)\b/;
const REFLECTION = /\b(reflet|reflection|spiegel|reflejo)\b/;
const BACK = /\b(de dos|from behind|von hinten|de espaldas)\b/;
const SHOW = /\b(montre|montrer|show|zeig\w*|muestra\w*)\b/;
const EXPLICIT = /\b(finalement|plutot|instead|rather|actually|en fait|doch|al final|maintenant|change)\b/;
const TRAIN = /\b(train|wagon|voiture|carriage|compartment|zug|waggon|wagen|tren|vagon)\b/;
const STATION = /\b(gare|station|bahnhof|estacion)\b/;
const SKIP = /^(ok|oui|non|yes|no|merci|thanks|danke|gracias|bien|bon|d accord)$/;
const DIALOGUE = /\b(dialogue|dialogues|se parlent|they talk|conversation|sie sprechen|hablan|conversacion)\b/;
const LISTENER = /\b(qui ecoute|who listens|person who listens|zuhort|que escucha|quien escucha|celle qui ecoute|sur celle qui ecoute)\b/;
const SPEAKER = /\b(qui parle|who speaks|person who speaks|die spricht|que habla|quien habla|celle qui parle|sur celle qui parle)\b/;
const TAKE_REJECT = /\b(rejette\w*|reject(?:ing|ed)?(?: the| this)? take|bad face|mauvais visage|visage est mauvais|defaut de rendu|render defect|prise ratee)\b/;
const PREFERENCE_YES = /\b(oui|yes|ja|si|pour ce film|for this film|fur diesen film|para esta pelicula)\b/;
const PREFERENCE_NO = /\b(pas pour tout|not for the whole|nicht fur den ganzen|no para toda|non)\b/;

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

function readConstraint(value: unknown): DirectionConstraint | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<DirectionConstraint> & { audience?: string; glimpse?: string; on?: string; topic?: string };
  if (row.kind === "reveal" && (row.audience === "reaction-only" || row.audience === "with-her")) {
    return {
      kind: "reveal",
      audience: row.audience,
      who: typeof row.who === "string" ? row.who.slice(0, 80) : "",
      revealAt: typeof row.revealAt === "string" ? row.revealAt.slice(0, 80) : "",
      glimpse: row.glimpse === "reflection" || row.glimpse === "back" ? row.glimpse : "none",
      holdShotId: typeof row.holdShotId === "string" ? row.holdShotId.slice(0, 60) : "",
      revealShotId: typeof row.revealShotId === "string" ? row.revealShotId.slice(0, 60) : "",
    };
  }
  if (row.kind === "sound-scope") {
    return { kind: "sound-scope", shotId: typeof row.shotId === "string" ? row.shotId.slice(0, 60) : "", place: typeof row.place === "string" ? row.place.slice(0, 80) : "" };
  }
  if (row.kind === "sound" && typeof row.draft === "string") {
    return { kind: "sound", draft: row.draft.slice(0, 160), shotId: typeof row.shotId === "string" ? row.shotId.slice(0, 60) : "" };
  }
  if (row.kind === "coverage" && (row.on === "listener" || row.on === "speaker")) {
    return { kind: "coverage", on: row.on, shotId: typeof row.shotId === "string" ? row.shotId.slice(0, 60) : "" };
  }
  if (row.kind === "preference" && row.topic === "listener") return { kind: "preference", topic: "listener" };
  return null;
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
      effect: typeof decision.effect === "string" ? decision.effect.slice(0, 240) : "",
      status, origin, scope, constraint,
      sceneIds: Array.isArray(decision.sceneIds) ? decision.sceneIds.filter((id): id is string => typeof id === "string").slice(0, 12) : [],
      shotIds: Array.isArray(decision.shotIds) ? decision.shotIds.filter((id): id is string => typeof id === "string").slice(0, 24) : [],
      createdAt: typeof decision.createdAt === "string" ? decision.createdAt : "",
      updatedAt: typeof decision.updatedAt === "string" ? decision.updatedAt : "",
      ...(typeof decision.replacedBy === "string" && decision.replacedBy ? { replacedBy: decision.replacedBy.slice(0, 40) } : {}),
    });
  }
  let pending: DirectionQuestion | null = null;
  const pendingTopic = row.pending && typeof row.pending === "object"
    ? row.pending.topic === "reveal" || row.pending.topic === "coverage" || row.pending.topic === "preference" ? row.pending.topic : null
    : null;
  if (row.pending && typeof row.pending === "object" && pendingTopic && typeof row.pending.text === "string") {
    const choices = Array.isArray(row.pending.choices) ? row.pending.choices.flatMap(choice => {
      if (!choice || typeof choice !== "object" || typeof choice.id !== "string" || typeof choice.label !== "string") return [];
      return [{ id: choice.id.slice(0, 40), label: choice.label.slice(0, 80) }];
    }).slice(0, 2) : [];
    pending = {
      id: String(row.pending.id ?? "q").slice(0, 40),
      text: row.pending.text.slice(0, 400),
      choices,
      topic: pendingTopic,
      source: typeof row.pending.source === "string" ? row.pending.source.slice(0, 4000) : "",
      place: row.pending.place === "train" ? "train" : "other",
    };
  }
  const declined = Array.isArray(row.declined) ? row.declined.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
  return { schema: 1, decisions, pending, declined };
}

export function activeDecisions(book: DirectionBook): DirectionDecision[] {
  return book.decisions.filter(decision => !decision.replacedBy);
}

function corpusOf(text: string, brief: DirectionBrief, book: DirectionBook): string {
  const kept = activeDecisions(book).map(decision => decision.content).join(" ");
  return fold([text, brief.idee, brief.logline, brief.scenario, kept].join(" \n "));
}

function whoOf(folded: string, copy: Copy): string {
  if (/\b(frere|brother|bruder|hermano)\b/.test(folded)) return copy.brother;
  if (/\b(soeur|sister|schwester|hermana)\b/.test(folded)) return copy.sister;
  if (/\b(mere|mother|mutter|madre)\b/.test(folded)) return copy.mother;
  if (/\b(pere|father|vater|padre)\b/.test(folded)) return copy.father;
  return "";
}

function whereOf(folded: string, copy: Copy): string {
  if (STATION.test(folded)) return copy.station;
  return "";
}

function placeOf(folded: string): "train" | "other" {
  return TRAIN.test(folded) ? "train" : "other";
}

interface Reading {
  audience: "reaction-only" | "with-her" | null;
  who: string;
  revealAt: string;
  place: "train" | "other";
  sound: boolean;
  hesitate: boolean;
  reflection: boolean;
  back: boolean;
  show: boolean;
  explicit: boolean;
  recognition: boolean;
}

function readText(text: string, extra: string, copy: Copy): Reading {
  const folded = fold(`${text}\n${extra}`);
  const recognition = RECOGNIZE.test(folded) && (SOMEONE.test(folded) || KIN.test(folded)) || (FREEZE.test(folded) && SOMEONE.test(folded));
  let audience: Reading["audience"] = null;
  if (REACTION_ONLY.test(folded) || (LATER.test(folded) && (STATION.test(folded) || KIN.test(folded)))) audience = "reaction-only";
  else if (SEES_TOO.test(folded)) audience = "with-her";
  const sound = SURPRISE.test(folded) && SOUND.test(folded);
  return {
    audience,
    who: whoOf(folded, copy),
    revealAt: whereOf(folded, copy),
    place: placeOf(folded),
    sound,
    hesitate: HESITATE.test(folded) && !sound,
    reflection: REFLECTION.test(folded),
    back: BACK.test(folded),
    show: SHOW.test(folded) && (KIN.test(folded) || SOMEONE.test(folded)),
    explicit: EXPLICIT.test(folded) || (SHOW.test(folded) && REFLECTION.test(folded)),
    recognition,
  };
}

function revealDecision(book: DirectionBook): DirectionDecision | null {
  return activeDecisions(book).find(decision => decision.constraint.kind === "reveal") ?? null;
}

function questionFor(locale: DirectionLocale, source: string, place: "train" | "other", suffix: string): DirectionQuestion {
  const copy = COPY[locale];
  return {
    id: `q${suffix}`.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "q",
    text: copy.question,
    choices: [{ id: "together", label: copy.together }, { id: "reaction", label: copy.reaction }],
    topic: "reveal",
    source,
    place,
  };
}

interface Built {
  board: Storyboard;
  holdId: string;
  revealId: string;
  holdScene: string;
  revealScene: string;
}

function makeShot(id: string, format: Format, titre: string, action: string, cadrage: PlanSB["cadrage"], ambiance = ""): PlanSB {
  const plan = planVide(id, format);
  return {
    ...plan,
    titre: titre.slice(0, 80),
    action: action.slice(0, 240),
    cadrage,
    camera: "fixe",
    raccord: false,
    son: { musique: "", ambiance: ambiance.slice(0, 160) },
  };
}

function ensureBoard(board: Storyboard | null, source: string, options: { now: string; suffix: string; format: Format }, title: string): Storyboard {
  if (board) return board;
  const sb = storyboardVide({ id: nouvelId(title, options.suffix), titre: title.slice(0, 80), idee: source.slice(0, 600), format: options.format, dureeCible: 15, now: options.now });
  return { ...sb, scenario: source.slice(0, 8000), logline: source.slice(0, 240) };
}

function upsert(board: Storyboard, sceneId: string, sceneTitle: string, shot: PlanSB): Storyboard {
  const sequences = board.sequences.map(seq => ({ ...seq, plans: [...seq.plans] }));
  let scene = sequences.find(seq => seq.id === sceneId);
  if (!scene) {
    scene = { id: sceneId, titre: sceneTitle.slice(0, 80), resume: shot.action.slice(0, 240), plans: [] };
    sequences.push(scene);
  }
  const index = scene.plans.findIndex(plan => plan.id === shot.id);
  if (index >= 0) scene.plans[index] = { ...scene.plans[index], ...shot, id: shot.id, dialogue: scene.plans[index]!.dialogue, rendu: scene.plans[index]!.rendu, format: scene.plans[index]!.format, duree: scene.plans[index]!.duree, planFilmId: scene.plans[index]!.planFilmId, etat: scene.plans[index]!.etat };
  else scene.plans.push(shot);
  return { ...board, sequences, majLe: board.majLe };
}

function paint(board: Storyboard, book: DirectionBook): Storyboard {
  return {
    ...board,
    sequences: board.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => {
        const covered = shotCovered(board, plan.id, book) || activeDecisions(book).some(decision => decision.constraint.kind === "coverage" && decision.constraint.shotId === plan.id);
        if (!covered) return plan;
        const sound = activeDecisions(book).find(decision => decision.constraint.kind === "sound" && decision.constraint.shotId === plan.id);
        const retired = book.decisions.some(decision => decision.replacedBy && decision.constraint.kind === "sound" && decision.constraint.shotId === plan.id && decision.constraint.draft === plan.son.ambiance);
        const prompt = promptWithDirection(board, plan, book, promptCalcule(plan));
        const ambiance = sound && sound.constraint.kind === "sound" ? sound.constraint.draft.slice(0, 160) : retired ? "" : plan.son.ambiance;
        return {
          ...plan,
          son: { ...plan.son, ambiance },
          promptManuel: prompt.slice(0, 600),
        };
      }),
    })),
  };
}

function buildCut(input: {
  board: Storyboard | null;
  source: string;
  copy: Copy;
  audience: "reaction-only" | "with-her";
  who: string;
  revealAt: string;
  glimpse: "none" | "reflection" | "back";
  sound: boolean;
  place: "train" | "other";
  now: string;
  suffix: string;
  format: Format;
  holdId?: string;
  revealId?: string;
  customAction?: string;
}): Built {
  const copy = input.copy;
  const format = input.format;
  const holdId = input.holdId || "p-hold";
  const revealId = input.revealId || "p-reveal";
  const holdScene = "s-hold";
  const revealScene = "s-reveal";
  const title = input.place === "train" ? copy.holdTitle : (input.source.split(/[.!?]/)[0] || copy.holdTitle).slice(0, 80);
  let board = ensureBoard(input.board, input.source, { now: input.now, suffix: input.suffix, format }, title);
  const ambiance = input.sound ? copy.soundDraft : "";
  const holdAction = input.glimpse === "reflection"
    ? copy.reflectAction(input.who)
    : input.glimpse === "back"
      ? copy.backAction
      : input.customAction
        ? input.customAction
        : input.audience === "with-her"
          ? input.source.split(/(?<=[.!?…])\s+/)[0]?.trim() || copy.holdAction
          : copy.holdAction;
  const hold = makeShot(holdId, format, input.place === "train" ? copy.holdTitle : title, holdAction, input.audience === "with-her" && input.glimpse === "none" ? "moyen" : "serre", ambiance);
  board = upsert(board, holdScene, input.place === "train" ? copy.train : title, hold);
  if (input.audience === "with-her" && input.glimpse === "none") {
    const reverse = makeShot("p-reverse", format, copy.reverseTitle, copy.reverseAction, "moyen");
    board = upsert(board, holdScene, copy.train, reverse);
  } else {
    board = { ...board, sequences: board.sequences.map(seq => ({ ...seq, plans: seq.plans.filter(plan => plan.id !== "p-reverse") })) };
  }
  if (input.audience === "reaction-only" && input.revealAt) {
    const action = input.glimpse === "reflection" ? copy.stationAfter(input.who) : copy.stationAction(input.who);
    const station = makeShot(revealId, format, copy.stationTitle, action, "moyen");
    board = upsert(board, revealScene, copy.stationTitle, station);
  }
  return { board, holdId, revealId: input.revealAt ? revealId : "", holdScene, revealScene: input.revealAt ? revealScene : "" };
}

function decision(partial: Omit<DirectionDecision, "createdAt" | "updatedAt"> & { now: string }): DirectionDecision {
  const { now, ...rest } = partial;
  return { ...rest, createdAt: now, updatedAt: now };
}

function replace(book: DirectionBook, id: string, nextId: string): DirectionBook {
  return { ...book, decisions: book.decisions.map(item => item.id === id ? { ...item, replacedBy: nextId } : item) };
}

function applyReading(input: DirectionInput, reading: Reading, source: string, origin: DirectionOrigin, customAction?: string): DirectionOutcome {
  const copy = COPY[input.locale];
  const format = input.format ?? input.board?.format ?? "paysage";
  const previous = revealDecision(input.book);
  const previousReveal = previous?.constraint.kind === "reveal" ? previous.constraint : null;
  const audience = reading.audience ?? (reading.hesitate ? "reaction-only" : null);
  if (!audience && !reading.reflection && !reading.back) return { kind: "pass" };
  const who = reading.who || previousReveal?.who || "";
  const revealAt = reading.revealAt || previousReveal?.revealAt || "";
  const keptGlimpse = previousReveal?.glimpse === "reflection" || previousReveal?.glimpse === "back" ? previousReveal.glimpse : "none";
  const nextGlimpse = reading.reflection ? "reflection" : reading.back ? "back" : (audience === "reaction-only" && !reading.explicit ? keptGlimpse : "none");
  const place = reading.place === "train" || previous?.constraint.kind === "reveal" ? (reading.place === "other" && previous ? "train" : reading.place) : "other";
  const usedPlace: "train" | "other" = place === "train" || (previous && input.book.pending?.place === "train") ? "train" : reading.place;
  const built = buildCut({
    board: input.board,
    source,
    copy,
    audience: audience ?? "reaction-only",
    who,
    revealAt,
    glimpse: nextGlimpse,
    customAction,
    sound: false,
    place: usedPlace === "train" || TRAIN.test(fold(source)) ? "train" : "other",
    now: input.now,
    suffix: input.suffix,
    format,
    holdId: previousReveal?.holdShotId || undefined,
    revealId: previousReveal?.revealShotId || undefined,
  });
  let book = input.book.pending ? { ...input.book, pending: null } : input.book;
  if (previous) book = replace(book, previous.id, `d${input.suffix}r`.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "dr");
  const revealId = `d${input.suffix}r`.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "dr";
  const sceneIds = [built.holdScene, built.revealScene].filter(Boolean);
  const shotIds = [built.holdId, built.revealId, audience === "with-her" ? "p-reverse" : ""].filter(Boolean);
  const status: DirectionStatus = reading.hesitate && !reading.audience ? "delegated" : "confirmed";
  const revealOrigin: DirectionOrigin = reading.hesitate && !reading.audience ? "uttu" : origin;
  const effect = customAction?.trim() || copy.effectHide(who, revealAt);
  const reveal = decision({
    id: revealId,
    content: effect,
    effect,
    status,
    origin: revealOrigin,
    scope: built.revealScene ? "sequence" : "scene",
    sceneIds,
    shotIds,
    constraint: {
      kind: "reveal",
      audience: audience ?? "reaction-only",
      who,
      revealAt,
      glimpse: nextGlimpse,
      holdShotId: built.holdId,
      revealShotId: built.revealId,
    },
    now: input.now,
  });
  const wantSound = reading.sound || (reading.hesitate && SOUND.test(fold(input.text)) && SURPRISE.test(fold(input.text)));
  const decisions = book.decisions.map(item => {
    if (!wantSound || item.replacedBy) return item;
    if (item.constraint.kind === "sound" || item.constraint.kind === "sound-scope") return { ...item, replacedBy: "sound" };
    return item;
  });
  decisions.push(reveal);
  if (wantSound && (audience ?? "reaction-only") === "reaction-only") {
    const scopeId = `d${input.suffix}s`.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "ds";
    const soundId = `d${input.suffix}p`.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "dp";
    decisions.push(decision({
      id: scopeId,
      content: copy.effectScope,
      effect: copy.effectScope,
      status: "delegated",
      origin: "creator",
      scope: "scene",
      sceneIds: [built.holdScene],
      shotIds: [built.holdId],
      constraint: { kind: "sound-scope", shotId: built.holdId, place: copy.train },
      now: input.now,
    }));
    decisions.push(decision({
      id: soundId,
      content: copy.soundDraft,
      effect: copy.effectSound,
      status: "proposed",
      origin: "uttu",
      scope: "scene",
      sceneIds: [built.holdScene],
      shotIds: [built.holdId],
      constraint: { kind: "sound", draft: copy.soundDraft, shotId: built.holdId },
      now: input.now,
    }));
  }
  book = { ...book, decisions };
  let next = paint({ ...built.board, musique: input.board?.musique ?? "" }, book);
  if (wantSound) {
    next = {
      ...next,
      sequences: next.sequences.map(seq => ({
        ...seq,
        plans: seq.plans.map(plan => plan.id === built.holdId ? { ...plan, son: { ...plan.son, ambiance: copy.soundDraft.slice(0, 160) } } : plan),
      })),
    };
    next = paint(next, book);
  }
  const filmed = filmedNote(next, input, copy);
  let reply: string;
  if (reading.reflection) reply = `${copy.replyReflect(who)} ${filmed}`.trim();
  else if (reading.hesitate && !reading.audience) reply = `${copy.recommend} ${copy.replyHold(who, revealAt)} ${filmed}`.trim();
  else if (wantSound && who && revealAt) reply = `${copy.replyFull(who)} ${filmed}`.trim();
  else if ((audience ?? "reaction-only") === "with-her") reply = `${copy.replyWith} ${filmed}`.trim();
  else {
    const parts = [copy.replyHold(who, revealAt)];
    if (wantSound) parts.push(copy.replySound);
    if (revealAt) parts.push(copy.replyStation(who));
    reply = `${parts.join(" ")} ${filmed}`.trim();
  }
  return { kind: "apply", book, board: next, reply: reply.replace(/\s+/g, " ").trim() };
}

function filmedNote(board: Storyboard, input: DirectionInput, copy: Copy): string {
  const names = tousLesPlans(board).filter(plan => plan.etat === "tourne" || Boolean(plan.planFilmId) || input.filmedShotIds?.has(plan.id)).map(plan => plan.titre || plan.id);
  if (!names.length) return "";
  return names.map(name => copy.filmed(name)).join(" ");
}

function answersPending(text: string, question: DirectionQuestion): boolean {
  const folded = fold(text);
  if (!folded || SKIP.test(folded)) return false;
  if (question.choices.some(choice => fold(choice.label) === folded || folded.includes(fold(choice.label)))) return true;
  if (REACTION_ONLY.test(folded) || SEES_TOO.test(folded) || HESITATE.test(folded) || REFLECTION.test(folded) || BACK.test(folded) || (LATER.test(folded) && (STATION.test(folded) || KIN.test(folded))) || (SURPRISE.test(folded) && SOUND.test(folded))) return true;
  // A third way talks about what the viewer sees. Other work keeps the question open.
  return /\b(voit|voir|see|sehen|ver|cadre|frame|shot|einstellung|plano|cache|hidden|ocult|visage|face|dos|behind|reflexion|reflection)\b/.test(folded);
}

/** The cut a brief would get if Uttu never asked. Used to show what the answer changes. */
export function undirectedBoard(text: string, options: { now: string; suffix: string; format?: Format }): Storyboard {
  const format = options.format ?? "paysage";
  const sentences = text.split(/(?<=[.!?…])\s+/).map(part => part.trim()).filter(Boolean).slice(0, 6);
  const beats = sentences.length ? sentences : [text.trim()];
  const title = (beats[0] || "Storyboard").slice(0, 80);
  const sb = storyboardVide({ id: nouvelId(title, options.suffix), titre: title, idee: text.slice(0, 600), format, dureeCible: 15, now: options.now });
  const plans = beats.map((beat, index) => makeShot(`p${index + 1}`, format, beat.slice(0, 48), beat, "moyen"));
  return { ...sb, logline: beats[0]?.slice(0, 240) ?? "", scenario: text.slice(0, 8000), sequences: [{ id: "s1", titre: title, resume: beats[0]?.slice(0, 240) ?? "", plans }] };
}

export function cutSummary(board: Storyboard): string {
  return tousLesPlans(board).map((plan, index) => {
    const prompt = plan.promptManuel?.trim() || promptCalcule(plan);
    return `${index + 1}. [${plan.cadrage ?? "—"}] ${plan.action} | sound: ${plan.son.ambiance || "—"} | prompt: ${prompt}`;
  }).join("\n");
}

/**
 * One turn. `pass` means this message is not an artistic ambiguity: the existing
 * Uttu path continues, including its quote when a render or a model call is needed.
 */
const LISTEN_PROMPT = "Stay on the person who listens. Do not cut to the person who speaks.";

function tidyId(prefix: string, suffix: string): string {
  return `${prefix}${suffix}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || prefix;
}

function listenerPreference(book: DirectionBook): boolean {
  return activeDecisions(book).some(decision => decision.constraint.kind === "preference" && decision.constraint.topic === "listener");
}

function listenerChoices(book: DirectionBook): number {
  return activeDecisions(book).filter(decision => decision.origin === "creator" && decision.constraint.kind === "coverage" && decision.constraint.on === "listener").length;
}

function coverageOf(text: string): "listener" | "speaker" | null {
  const folded = fold(text);
  if (LISTENER.test(folded)) return "listener";
  if (SPEAKER.test(folded)) return "speaker";
  return null;
}

function coverageQuestion(locale: DirectionLocale, source: string, suffix: string): DirectionQuestion {
  const copy = COPY[locale];
  return {
    id: tidyId("q", suffix),
    text: copy.coverageQuestion,
    choices: [{ id: "listener", label: copy.listener }, { id: "speaker", label: copy.speaker }],
    topic: "coverage",
    source,
    place: "other",
  };
}

function preferenceQuestion(locale: DirectionLocale, source: string, suffix: string): DirectionQuestion {
  const copy = COPY[locale];
  return {
    id: tidyId("p", suffix),
    text: copy.preferenceAsk,
    choices: [{ id: "yes", label: copy.preferenceYes }, { id: "no", label: copy.preferenceNo }],
    topic: "preference",
    source,
    place: "other",
  };
}

function applyCoverage(input: DirectionInput, on: "listener" | "speaker", source: string, hesitate = false): DirectionOutcome {
  const copy = COPY[input.locale];
  const format = input.format ?? input.board?.format ?? "paysage";
  const shotId = tidyId("p", input.suffix);
  const sceneId = tidyId("s", input.suffix);
  const action = on === "listener" ? copy.listenAction : copy.speakAction;
  let board = ensureBoard(input.board, source, { now: input.now, suffix: input.suffix, format }, copy.listenTitle);
  board = upsert(board, sceneId, copy.listenTitle, makeShot(shotId, format, copy.listenTitle, action, on === "listener" ? "serre" : "moyen"));
  const origin: DirectionOrigin = hesitate ? "uttu" : "creator";
  const row = decision({
    id: tidyId("d", input.suffix),
    content: action,
    effect: action,
    status: hesitate ? "delegated" : "confirmed",
    origin,
    scope: "scene",
    sceneIds: [sceneId],
    shotIds: [shotId],
    constraint: { kind: "coverage", on, shotId },
    now: input.now,
  });
  let book: DirectionBook = {
    ...input.book,
    pending: null,
    declined: input.book.declined ?? [],
    decisions: [...input.book.decisions, row],
  };
  const askFilm = on === "listener" && origin === "creator" && !listenerPreference(book) && !(book.declined ?? []).includes("listener") && listenerChoices(book) >= 2;
  const pending = askFilm ? preferenceQuestion(input.locale, source, input.suffix) : null;
  if (pending) book = { ...book, pending };
  const next = paint({ ...board, musique: input.board?.musique ?? board.musique }, book);
  const reply = [hesitate ? copy.recommendListen : "", action, pending?.text ?? ""].filter(Boolean).join(" ");
  return { kind: "apply", book, board: next, reply: reply.replace(/\s+/g, " ").trim() };
}

function confirmPreference(input: DirectionInput): DirectionOutcome {
  const copy = COPY[input.locale];
  const row = decision({
    id: tidyId("g", input.suffix),
    content: copy.preferenceEffect,
    effect: copy.preferenceEffect,
    status: "confirmed",
    origin: "creator",
    scope: "project",
    sceneIds: [],
    shotIds: [],
    constraint: { kind: "preference", topic: "listener" },
    now: input.now,
  });
  const book: DirectionBook = {
    ...input.book,
    pending: null,
    declined: input.book.declined ?? [],
    decisions: [...input.book.decisions, row],
  };
  if (!input.board) return { kind: "contradict", book, reply: copy.preferenceKept };
  return { kind: "apply", book, board: paint(input.board, book), reply: copy.preferenceKept };
}

function declinePreference(input: DirectionInput): DirectionOutcome {
  const copy = COPY[input.locale];
  const book: DirectionBook = {
    ...input.book,
    pending: null,
    declined: [...new Set([...(input.book.declined ?? []), "listener"])],
  };
  if (!input.board) return { kind: "contradict", book, reply: copy.preferenceLocal };
  return { kind: "apply", book, board: input.board, reply: copy.preferenceLocal };
}

function answerPreference(input: DirectionInput): DirectionOutcome | null {
  const pending = input.book.pending;
  if (!pending) return null;
  const folded = fold(input.text);
  const hit = pending.choices.find(choice => fold(choice.label) === folded || folded.includes(fold(choice.label)));
  if (hit?.id === "no") return declinePreference(input);
  if (hit?.id === "yes") return confirmPreference(input);
  if (PREFERENCE_NO.test(folded) && !PREFERENCE_YES.test(folded)) return declinePreference(input);
  if (PREFERENCE_YES.test(folded) && !PREFERENCE_NO.test(folded)) return confirmPreference(input);
  return null;
}

/** Dialogue coverage and a film-wide preference. A rejected take never becomes taste. */
function consultGaze(input: DirectionInput): DirectionOutcome | null {
  const text = input.text.trim();
  if (!DIALOGUE.test(fold(text))) return null;
  const stated = coverageOf(text);
  if (stated) return applyCoverage(input, stated, text);
  if (listenerPreference(input.book)) return applyCoverage(input, "listener", text);
  const question = coverageQuestion(input.locale, text, input.suffix);
  return { kind: "ask", book: { ...input.book, pending: question, declined: input.book.declined ?? [] }, reply: question.text, question };
}

export function consultDirection(input: DirectionInput): DirectionOutcome {
  const text = input.text.trim();
  if (!text) return { kind: "pass" };
  const copy = COPY[input.locale];
  const pending = input.book.pending;
  if (pending?.topic === "preference") return answerPreference(input) ?? { kind: "pass" };
  if (pending?.topic === "coverage") {
    const on = coverageOf(text);
    if (on) return applyCoverage(input, on, pending.source || text);
    if (HESITATE.test(fold(text))) return applyCoverage(input, "listener", pending.source || text, true);
    return { kind: "pass" };
  }
  if (TAKE_REJECT.test(fold(text))) return { kind: "pass" };
  if (pending) {
    if (!answersPending(text, pending)) return { kind: "pass" };
    const reading = readText(text, pending.source, copy);
    if (!reading.audience && !reading.hesitate && !reading.reflection && !reading.back && !reading.show) {
      // Third way: keep the face hidden and write their words into the shot.
      return applyReading(input, { ...reading, audience: "reaction-only", recognition: true }, pending.source, "creator", text.trim());
    }
    if (reading.hesitate && !reading.audience) {
      return applyReading(input, { ...reading, audience: null, hesitate: true, recognition: true }, pending.source, "uttu");
    }
    return applyReading(input, { ...reading, recognition: true }, pending.source, "creator");
  }

  const known = revealDecision(input.book);
  const knownReveal = known?.constraint.kind === "reveal" ? known.constraint : null;
  const reading = readText(text, "", copy);
  const filed = readText("", corpusOf("", input.brief, input.book), copy);

  if (knownReveal && (reading.reflection || reading.back) && (reading.explicit || reading.show || reading.reflection)) {
    return applyReading(input, {
      ...reading,
      audience: "reaction-only",
      who: reading.who || knownReveal.who,
      revealAt: reading.revealAt || knownReveal.revealAt,
      place: "train",
      recognition: true,
    }, input.brief.scenario || input.brief.idee || text, "creator");
  }

  if (knownReveal && knownReveal.audience === "reaction-only" && reading.show && !reading.reflection && !reading.back && !reading.explicit) {
    return { kind: "contradict", book: input.book, reply: copy.contradict(knownReveal.who, knownReveal.revealAt) };
  }

  if (knownReveal && reading.sound && !reading.recognition && !reading.show) {
    return applyReading(input, {
      ...reading,
      audience: reading.audience ?? knownReveal.audience,
      who: reading.who || knownReveal.who,
      revealAt: reading.revealAt || knownReveal.revealAt,
      place: "train",
      sound: true,
      recognition: true,
    }, input.brief.scenario || known?.content || "", known?.origin ?? "creator");
  }

  // The creator can finish a decision in a later sentence: who it is, and where the audience learns it.
  if (knownReveal && !reading.recognition && !reading.show && !reading.reflection && !reading.back && (reading.revealAt || (reading.who && reading.audience))) {
    return applyReading(input, {
      ...reading,
      audience: reading.audience ?? knownReveal.audience,
      who: reading.who || knownReveal.who,
      revealAt: reading.revealAt || knownReveal.revealAt,
      place: "train",
      sound: reading.sound,
      recognition: true,
    }, input.brief.scenario || known?.content || "", known?.origin ?? "creator");
  }

  const established = filed.audience ?? (knownReveal ? knownReveal.audience : null);
  if (reading.recognition && established) {
    return applyReading(input, {
      ...reading,
      audience: established,
      who: reading.who || filed.who || knownReveal?.who || "",
      revealAt: reading.revealAt || filed.revealAt || knownReveal?.revealAt || "",
      sound: reading.sound,
      place: reading.place,
    }, text, filed.audience && !reading.audience ? "script" : "creator");
  }

  if (reading.recognition && !reading.audience) {
    const question = questionFor(input.locale, text, reading.place, input.suffix);
    return { kind: "ask", book: { ...input.book, pending: question }, reply: question.text, question };
  }

  if (reading.recognition && reading.audience) {
    return applyReading(input, reading, text, "creator");
  }

  return consultGaze(input) ?? { kind: "pass" };
}

function shotCovered(board: Storyboard, shotId: string, book: DirectionBook): boolean {
  return directionLines(board, shotId, book).length > 0;
}

function directionLines(board: Storyboard, shotId: string, book: DirectionBook): string[] {
  const lines: string[] = [];
  const order = tousLesPlans(board).map(plan => plan.id);
  const at = order.indexOf(shotId);
  for (const decision of activeDecisions(book)) {
    const constraint = decision.constraint;
    if (constraint.kind === "reveal" && constraint.audience === "reaction-only") {
      const revealAt = constraint.revealShotId ? order.indexOf(constraint.revealShotId) : -1;
      const before = revealAt >= 0 ? at >= 0 && at < revealAt : constraint.holdShotId === shotId || decision.shotIds.includes(shotId);
      if (constraint.revealShotId && shotId === constraint.revealShotId) {
        lines.push(constraint.glimpse === "reflection"
          ? "She meets them face to face. The reflection already showed them."
          : "This is the first time the audience sees them.");
      } else if (before && shotId === constraint.holdShotId && constraint.glimpse === "reflection") {
        lines.push("They appear only in the window reflection. No reverse shot. Do not show them face to face.");
      } else if (before && shotId === constraint.holdShotId && constraint.glimpse === "back") {
        lines.push("His face stays hidden. No reverse shot.");
      } else if (before) {
        lines.push("The audience does not see who she recognizes. No reverse shot.");
      }
    }
    if (constraint.kind === "reveal" && constraint.audience === "with-her" && (shotId === constraint.holdShotId || shotId === "p-reverse")) {
      lines.push("The viewer recognizes this person at the same time as she does.");
    }
    if (constraint.kind === "sound" && constraint.shotId === shotId) {
      const line = englishSound(constraint.draft);
      if (line) lines.push(line);
    }
    if (constraint.kind === "coverage" && constraint.on === "listener" && constraint.shotId === shotId && activeDecisions(book).some(item => item.constraint.kind === "preference" && item.constraint.topic === "listener")) {
      lines.push(LISTEN_PROMPT);
    }
  }
  return [...new Set(lines)];
}

function looksFrench(text: string): boolean {
  return /[éèêëàâäùûüôöîïçœ«»]/.test(text) || /\b(?:elle|dans|le|la|les|pas|de|du|des|une|frere|gare|annonce|contrechamp|reste|cadre|wagon|voit|pour|premiere|quelqu|cache|jusqu)\b/.test(fold(text));
}

function englishWho(who: string): string {
  const folded = fold(who);
  if (/\b(frere|brother|bruder|hermano)\b/.test(folded)) return "her brother";
  if (/\b(soeur|sister|schwester|hermana)\b/.test(folded)) return "her sister";
  if (/\b(mere|mother|mutter|madre)\b/.test(folded)) return "her mother";
  if (/\b(pere|father|vater|padre)\b/.test(folded)) return "her father";
  return "them";
}

/** The picture in this shot, in English. The decision text itself stays in the creator's language. */
function englishVisual(plan: PlanSB, book: DirectionBook): string {
  for (const decision of activeDecisions(book)) {
    const constraint = decision.constraint;
    if (constraint.kind !== "reveal") continue;
    const who = englishWho(constraint.who);
    if (plan.id === constraint.holdShotId) {
      if (constraint.glimpse === "reflection") return `She stays in frame. ${cap(who === "them" ? "the person she recognizes" : who)} appears in the window reflection.`;
      if (constraint.glimpse === "back") return "She stays in frame. We may see his back. His face stays hidden.";
      if (constraint.audience === "with-her") return "She recognizes someone and freezes.";
      return "She stays in frame in the carriage. She recognizes someone and freezes.";
    }
    if (constraint.revealShotId && plan.id === constraint.revealShotId) {
      if (constraint.glimpse === "reflection") return `At the station she meets ${who} face to face. The reflection already showed them.`;
      return `At the station, the audience sees ${who} for the first time.`;
    }
    if (plan.id === "p-reverse" && constraint.audience === "with-her") return "We see the person she recognizes, at the same time as she does.";
  }
  for (const decision of activeDecisions(book)) {
    const constraint = decision.constraint;
    if (constraint.kind === "coverage" && constraint.shotId === plan.id) {
      return constraint.on === "listener"
        ? "We stay with the person who is listening."
        : "We stay with the person who is speaking.";
    }
  }
  return "";
}

function englishSound(draft: string): string {
  const known = (Object.keys(COPY) as DirectionLocale[]).some(locale => COPY[locale].soundDraft === draft);
  if (known) return `Sound: ${COPY.en.soundDraft}`;
  const clean = draft.trim();
  if (!clean || looksFrench(clean)) return "";
  return `Sound: ${clean}`;
}

const CAMERA_EN = {
  fixe: "Static camera, it does not move.",
  suit: "The camera follows the character.",
  approche: "The camera slowly moves closer to the subject.",
  autour: "The camera slowly circles around the subject.",
} as const;

/** The prompt a future shot must obey. It names only what this shot shows, in English. */
export function promptWithDirection(board: Storyboard, plan: PlanSB, book: DirectionBook | null | undefined, base?: string): string {
  const plain = (base ?? promptDuPlan(plan)).trim();
  if (!book) return plain.slice(0, 600);
  const extra = directionLines(board, plan.id, book);
  const visual = englishVisual(plan, book);
  if (!extra.length && !visual) return plain.slice(0, 600);
  const framing = plan.cadrage ? CADRAGE_EN[plan.cadrage] : "";
  const camera = plan.camera ? CAMERA_EN[plan.camera] : "";
  const raccord = plan.raccord ? RACCORD_EN : "";
  return [framing, visual, camera, raccord, ...extra].filter(Boolean).join(" ").replace(/\s+/g, " ").trim().slice(0, 600);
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
  return {
    ...book,
    decisions: book.decisions.map(decision => decision.id === id ? { ...decision, replacedBy: "removed", updatedAt: now } : decision),
  };
}

const DIRECTED = /No reverse shot|only in the window reflection|first time the audience|Sound:/;

/** Rewrites prepared prompts from the decisions. A shot the decisions no longer cover loses only a prompt Uttu wrote. */
export function rebakeBoard(board: Storyboard, book: DirectionBook): Storyboard {
  const painted = paint(board, book);
  const sounds = activeDecisions(book).flatMap(decision => decision.constraint.kind === "sound" ? [decision.constraint.draft] : []);
  return {
    ...painted,
    sequences: painted.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => {
        if (shotCovered(painted, plan.id, book)) return plan;
        const promptManuel = plan.promptManuel && DIRECTED.test(plan.promptManuel) ? null : plan.promptManuel;
        const ambiance = sounds.length === 0 && plan.son.ambiance && /annonce du prochain|next-stop announcement|nächsten Haltestelle|próxima parada/i.test(plan.son.ambiance) ? "" : plan.son.ambiance;
        return { ...plan, promptManuel, son: { ...plan.son, ambiance } };
      }),
    })),
  };
}

export function sceneIdOf(board: Storyboard, shotId: string): string | null {
  return board.sequences.find(seq => seq.plans.some(plan => plan.id === shotId))?.id ?? null;
}
