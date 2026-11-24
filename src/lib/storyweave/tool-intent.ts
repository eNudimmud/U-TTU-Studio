// Plain-language request → one studio tool, read against the shared catalogue (OUTILS through
// studioToolBindings). Pure and local: nothing here calls a model or a provider, and a match is a
// proposal the visitor confirms. Story text that only mentions a word is not a tool request: the
// request has to ask for the action (verb + object), and the caller only asks once a board exists.

import { fold } from "../intention/words.ts";
import type { Need, ToolBinding, ToolHave } from "./studio-tools.ts";
import { missingNeeds } from "./studio-tools.ts";

export interface ToolIntent {
  /** Catalogue id the visitor would run. */
  toolId: string;
  /** Short id of the rule that matched, for tests and the parity doc. */
  rule: string;
}

interface Rule {
  id: string;
  test: RegExp;
  /** Tool ids in preference order. The first ready one wins; else the first one, with its reason. */
  tools: readonly string[];
  /** Prefer the video variant when the selected shot has a take. */
  videoTools?: readonly string[];
}

// One action word per language family is enough: the verbs carry the request. Order matters:
// the more specific rule comes first (a voice change before a voice, a video on a sound before a video).
const RULES: readonly Rule[] = [
  { id: "revoice", test: /\b(change|switch|swap)\b.{0,20}\bvoice\b|\banother voice\b|\bclone\b.{0,12}\bvoice\b|\bchanger?\b.{0,12}\b(de |la )?voix\b|\bautre voix\b|\bstimme\b.{0,12}\b(andern|wechseln|tauschen)\b|\bandere stimme\b|\bcambiar?\b.{0,12}\b(la )?voz\b|\botra voz\b/, tools: ["son-clone"] },
  { id: "transcribe", test: /\btranscri\w*|\bsubtitle\w*|\bsous ?titr\w*|\btranskri\w*|\buntertitel\w*|\bsubtitul\w*/, tools: ["son-transcrire"] },
  { id: "separate", test: /\b(separate|isolate|split)\b.{0,24}\b(voice|vocals?|music|stems?)\b|\bstems?\b|\b(separer|isoler)\b.{0,24}\b(voix|musique|pistes?)\b|\b(trenn\w*|isolier\w*)\b.{0,24}\b(stimme|musik)\b|\b(separar|aislar)\b.{0,24}\b(voz|musica|pistas?)\b/, tools: ["son-separer"] },
  { id: "speak", test: /\bmake (him|her|them|it) (speak|talk)\b|\bfai(re|s|tes) parler\b|\bhacer hablar\b/, tools: ["vid-parler"] },
  { id: "lipsync", test: /\blip ?-?sync\w*|\bsynchro\w* labiale\b|\blippensynchron\w*|\bsincroniza\w* (de )?labios\b/, tools: ["vid-levres", "vid-parler"] },
  { id: "dub", test: /\bdub\w*\b|\bdoubl(e|er|age)\b.{0,16}\b(en|in|into|au|a)\b|\bsynchronis\w* (auf|in)\b|\bdoblar?\b|\bdoblaje\b/, tools: ["vid-doubler"] },
  { id: "on-sound", test: /\b(on|to) the (beat|music|sound|song|voice)\b|\bcale\w* sur\b|\bsur (la musique|le son|la voix|le rythme)\b|\bzum (takt|beat|ton)\b|\bauf die musik\b|\bal ritmo\b|\bsobre (la musica|el sonido)\b/, tools: ["vid-h3-audio"] },
  { id: "music", test: /\b(add|make|compose|write|generate|create|put)\b.{0,24}\b(music|soundtrack|score|song)\b|\b(ajoute\w*|compose\w*|cree\w*|fai[st]e?s?|mets?)\b.{0,24}\b(musique|bande[- ]son|chanson)\b|\b(musik|soundtrack)\b.{0,24}\b(hinzu\w*|machen|erstell\w*|komponier\w*)\b|\b(hinzu\w*|erstell\w*|komponier\w*)\b.{0,24}\bmusik\b|\b(anade|añade|crea|compon\w*|pon)\b.{0,24}\b(musica|cancion|banda sonora)\b/, tools: ["son-musique-ouverte", "son-musique"], videoTools: ["son-musique-video", "son-musique-ouverte"] },
  { id: "crowd", test: /\bcrowd\b|\bwalla\b|\bfoule\b|\bmenge\b|\bmultitud\b/, tools: ["son-foule"] },
  { id: "effect", test: /\bsound effects?\b|\bsfx\b|\bfoley\b|\bbruitages?\b|\beffets? sonores?\b|\bgerausch\w*|\bsoundeffekt\w*|\befectos? de sonido\b/, tools: ["son-bruitage-ouvert", "son-bruitage"], videoTools: ["son-bruitage-video", "son-bruitage-ouvert"] },
  { id: "voice", test: /\b(record|voice|say|read)\b.{0,20}\b(line|lines|narration|voice ?-?over|dialogue)\b|\bvoice ?-?over\b|\bnarrat\w*\b|\b(enregistr\w*|di[st]e?s?|lis|lire)\b.{0,20}\b(replique|voix|narration|dialogue)\b|\bvoix off\b|\b(aufnehm\w*|sprech\w*|einsprech\w*)\b.{0,20}\b(text|stimme|satz|dialog)\b|\bsprecherstimme\b|\b(graba\w*|di|leer)\b.{0,20}\b(frase|voz|narracion|dialogo)\b|\bvoz en off\b/, tools: ["son-voix-ouverte", "son-voix", "son-dialogue"] },
  { id: "upscale", test: /\bupscale\w*|\bsharpen\w*|\benhance\w*|\b(4k|1080p?)\b|\bfinalis\w*|\bfinish (it|this|the (shot|take|picture|image))\b|\bnettet\w*|\bschar(f|fer)\w*|\bhochskal\w*|\bmejora\w*|\bescala\w*|\bfinaliza\w*|\bameliore\w*|\baffine\w*/, tools: ["ret-finaliser"], videoTools: ["vid-finaliser"] },
  { id: "cutout", test: /\b(remove|drop|delete)\b.{0,12}\bbackground\b|\bcut ?-?out\b|\bdetour\w*|\b(enleve\w*|retire\w*|supprime\w*)\b.{0,12}\bfond\b|\bfreistell\w*|\bhintergrund\b.{0,16}\b(entfern\w*|weg)\b|\b(quita\w*|elimina\w*)\b.{0,12}\bfondo\b/, tools: ["ret-detourer"], videoTools: ["vid-detourer", "ret-detourer"] },
  { id: "extend", test: /\b(extend|lengthen|continue)\b.{0,16}\b(shot|take|clip|video)\b|\bmake (it|the (shot|take|clip)) longer\b|\bprolong\w*|\brallong\w*|\bverlanger\w*|\balarga\w*|\bextiende\w*/, tools: ["vid-prolonger", "vid-prolonger-grok"] },
  { id: "widen", test: /\bwiden\w*|\boutpaint\w*|\bwider\b|\belargi\w*|\bagrandi\w* le cadre\b|\berweiter\w*|\bbreiter\b|\bampli(a|ar)\b.{0,12}\b(encuadre|imagen|plano)\b/, tools: ["ret-elargir"], videoTools: ["vid-recadrer", "ret-elargir"] },
  { id: "erase", test: /\b(erase|remove)\b.{0,16}\b(object|person|man|woman|car|sign|logo|thing)\b|\befface\w*|\bgomme\w*|\bentfern\w*.{0,16}\b(objekt|person|auto)\b|\bradier\w*|\bborra\w*/, tools: ["ret-gommer"], videoTools: ["vid-effacer", "ret-gommer"] },
  { id: "relight", test: /\brelight\w*|\b(change|warmer|colder|softer)\b.{0,12}\blight(ing)?\b|\breeclair\w*|\beclair\w*|\blumiere\b|\bbeleucht\w*|\blicht\b.{0,12}\b(ander|warm|kalt)\w*|\bilumina\w*|\bluz\b/, tools: ["ret-eclairer-ouvert", "ret-lumiere-image", "ret-eclairer"] },
  { id: "smooth", test: /\bsmooth\w*|\bslow ?-?motion\b|\binterpolat\w*|\bfluidif\w*|\bralenti\b|\bflussig\w*|\bzeitlupe\b|\bcamara lenta\b|\bfluid\w*/, tools: ["vid-fluidifier"] },
  { id: "copy-motion", test: /\bcopy (the )?(motion|movement|moves)\b|\bmotion transfer\b|\b(copie|reprend)\w* (le )?mouvement\b|\bbewegung\w* (ubertrag\w*|kopier\w*)\b|\bcopiar (el )?movimiento\b/, tools: ["vid-mouvement", "vid-genjutsu"] },
  { id: "angles", test: /\b(other|new|more|every) angles?\b|\bfrom (the )?(side|behind|above)\b|\b(autres?|nouveaux?) angles?\b|\bvu de (cote|dos|dessus)\b|\b(andere|neue) (winkel|perspektive\w*)\b|\b(otros?|nuevos?) angulos?\b/, tools: ["ret-camera", "ret-angles-decor", "ret-angles-perso"] },
  { id: "mesh", test: /\b3d\b|\bmesh\b|\bmodele 3d\b|\b3d modell\b|\bmodelo 3d\b/, tools: ["3d-ouvert", "3d-tripo", "3d-hunyuan", "3d-meshy"] },
  { id: "pano", test: /\b360\b|\bpanoram\w*/, tools: ["img-360"] },
  { id: "animate", test: /\banimate\b|\bbring (it|this|the (picture|image|frame)) to life\b|\banime[rz]?\b (la |l'|cette )?(image|photo|plan)\b|\bfais bouger\b|\banimier\w*|\banima(r)?\b (la |esta )?(imagen|foto)\b/, tools: ["vid-wan", "vid-animer", "vid-ltx-image"] },
  { id: "retouch", test: /\bretouch\w*|\bedit (the )?(picture|image|frame|still)\b|\bretouche\w*|\bmodifie\w* (l |la )?(image|photo)\b|\bbild\b.{0,12}\bbearbeit\w*|\bretoca\w*|\bedita\w* (la )?(imagen|foto)\b/, tools: ["ret-modifier"] },
];

/** The tool a plain request asks for, or null. `hasTake`: the selected shot has a filmed take. */
export function toolForRequest(text: string, bindings: readonly ToolBinding[], hasTake: boolean): ToolIntent | null {
  const words = fold(text);
  if (!words.trim() || words.length > 400) return null;
  const byId = new Map(bindings.map(item => [item.id, item]));
  for (const rule of RULES) {
    if (!rule.test.test(words)) continue;
    const list = (hasTake && rule.videoTools ? rule.videoTools : rule.tools).filter(id => byId.has(id));
    if (!list.length) continue;
    const ready = list.find(id => byId.get(id)!.state === "pret");
    return { toolId: ready ?? list[0]!, rule: rule.id };
  }
  return null;
}

export interface ToolPlan {
  binding: ToolBinding;
  missing: Need[];
  /** Why the run button is off, when it is off. */
  blocked: "hidden" | "soon" | "missing" | null;
}

/** What the visitor still has to bring, and why a button is disabled. Same rules as the studio. */
export function toolPlan(binding: ToolBinding, have: ToolHave): ToolPlan {
  if (binding.state === "masque") return { binding, missing: [], blocked: "hidden" };
  if (binding.state === "bientot") return { binding, missing: [], blocked: "soon" };
  const missing = missingNeeds(binding, have);
  return { binding, missing, blocked: missing.length ? "missing" : null };
}

export const TOOL_RULES = RULES.map(rule => rule.id);

/** Every tool id a plain request can reach (for tests and the parity doc). */
export const TOOL_RULE_TARGETS: readonly string[] = [...new Set(RULES.flatMap(rule => [...rule.tools, ...(rule.videoTools ?? [])]))];
