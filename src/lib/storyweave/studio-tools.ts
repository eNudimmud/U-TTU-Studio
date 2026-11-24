// StoryWeave reaches the studio catalogue through this map. It does not keep a
// second tool list and it does not call a provider. A proposal is a choice the
// visitor confirms; nothing here submits a job.

import { OUTILS, outilEtat, outilParId, outilRow, type Etat, type Outil } from "../outils/catalogue.ts";
import { outilQuote } from "../outils/quote.ts";
import type { FiltreGestes } from "../workflows/registre.ts";

export const AUDIO_ROLES = ["voice", "dialogue", "music", "effect", "process", "align"] as const;
export type AudioRole = (typeof AUDIO_ROLES)[number];

/** Open-weight tool Uttu proposes for a role. Partner tools stay in the catalogue. */
const OPEN_DEFAULT: Record<AudioRole, string> = {
  voice: "son-voix-ouverte",
  dialogue: "son-voix-ouverte",
  music: "son-musique-ouverte",
  effect: "son-bruitage-ouvert",
  process: "son-separer",
  align: "vid-parler",
};

const ROLE: Record<string, AudioRole> = {
  "son-voix-ouverte": "voice",
  "son-voix": "voice",
  "son-dialogue": "dialogue",
  "son-musique-ouverte": "music",
  "son-musique": "music",
  "son-musique-video": "music",
  "son-bruitage-ouvert": "effect",
  "son-bruitage": "effect",
  "son-foule": "effect",
  "son-bruitage-video": "effect",
  "son-clone": "process",
  "son-transcrire": "process",
  "son-separer": "process",
  "vid-parler": "align",
  "vid-levres": "align",
  "vid-levres-sync": "align",
  "vid-doubler": "align",
  "vid-h3-audio": "align",
};

export type Need = "text" | "image" | "image2" | "video" | "audio" | "audio2" | "consent";

export interface ToolHave {
  text: boolean;
  image: boolean;
  image2: boolean;
  video: boolean;
  audio: boolean;
  audio2: boolean;
  consent: boolean;
}

export interface ToolBinding {
  id: string;
  family: Outil["famille"];
  template: string;
  audioRole: AudioRole | null;
  /** What the tool writes: StoryWeave places it on the timeline from this. */
  output: Outil["sortie"];
  state: Etat["kind"];
  reason: string | null;
  /** mesure is a billed figure. hypothese is an estimate. Anything else is not a price. */
  basis: "measured" | "estimated" | "none";
  credits: number | null;
  ceiling: number | null;
  perLength: boolean;
  needs: Record<Need, boolean>;
  /** The studio session runs this id through runOutil. This module never calls it. */
  invoke: "runOutil";
}

function needsOf(outil: Outil): Record<Need, boolean> {
  return {
    text: outil.texte === "requis",
    image: outil.entrees.includes("image"),
    image2: outil.entrees.includes("image2"),
    video: outil.entrees.includes("video"),
    audio: outil.entrees.includes("audio"),
    audio2: outil.entrees.includes("audio2"),
    consent: Boolean(outil.consentement),
  };
}

function basisOf(outil: Outil): Pick<ToolBinding, "basis" | "credits" | "ceiling"> {
  const row = outilRow(outil);
  if (!row || row.credits === null || row.high === null) return { basis: "none", credits: null, ceiling: null };
  // A per-length Router price (lip sync, reframe) replaces the flat registry figure, at one 5 s block.
  const quoted = outilQuote(outil, outil.parTranche ? { seconds: 5 } : {});
  return {
    basis: row.nature === "mesure" ? "measured" : "estimated",
    credits: quoted?.credits ?? row.credits,
    ceiling: quoted?.high ?? row.high,
  };
}

/** One binding per catalogue row, in catalogue order. The filter is the studio's. */
export function studioToolBindings(filters: FiltreGestes = { openWeightsOnly: true }): ToolBinding[] {
  return OUTILS.map(outil => {
    const etat = outilEtat(outil, filters);
    const price = basisOf(outil);
    return {
      id: outil.id,
      family: outil.famille,
      template: outil.template,
      audioRole: ROLE[outil.id] ?? null,
      output: outil.sortie,
      state: etat.kind,
      reason: etat.kind === "pret" ? null : etat.raison,
      ...price,
      perLength: Boolean(outil.parTranche),
      needs: needsOf(outil),
      invoke: "runOutil",
    };
  });
}

export function bindingById(id: string, filters?: FiltreGestes): ToolBinding | null {
  return studioToolBindings(filters).find(item => item.id === id) ?? null;
}

/** What the visitor still has to provide. A hidden or unwired tool is not "missing a file". */
export function missingNeeds(binding: ToolBinding, have: ToolHave): Need[] {
  if (binding.state !== "pret") return [];
  return (Object.keys(binding.needs) as Need[]).filter(key => binding.needs[key] && !have[key]);
}

export interface ToolProposal {
  binding: ToolBinding;
  missing: Need[];
  /** Ready partner tools the open-weight setting is hiding for this role. */
  hidden: ToolBinding[];
}

/**
 * The tool Uttu proposes for a sound or alignment job. It is the open-weight
 * default, including when a reference is still missing. It does not run.
 */
export function proposeAudio(role: AudioRole, have: ToolHave, filters?: FiltreGestes): ToolProposal | null {
  const all = studioToolBindings(filters);
  const ready = all.find(item => item.audioRole === role && item.state === "pret");
  if (!ready) return null;
  const id = ready.id;
  const binding = ready;
  const hidden = all.filter(item => item.audioRole === role && item.id !== id && item.state === "masque");
  return { binding, missing: missingNeeds(binding, have), hidden };
}
