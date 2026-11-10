// One graph per hub tool, built by the family builder the studio already trusts (Klein, LTX
// and H3 takes, video gestures, 3D, sounds, « Et ensuite ? ») or by the whole-template
// builder (generique.ts). Pure functions: nothing here opens a network.

import { stemGraph } from "../creation/stem.ts";
import { kleinNodes } from "../render/klein-graph.ts";
import { meshGesteGraph } from "../render/mesh-gestes.ts";
import { masqueParLicence } from "../open-weights.ts";
import { takeGraphFor } from "../render/run.ts";
import type { ApiGraph } from "../render/take-graph.ts";
import { isVideoGeste, videoGesteGraph } from "../render/video-gestes.ts";
import { isSuiteGeste, suiteGraph, type Elargir } from "../suite/graphs.ts";
import { finaliserVideoCredits, type FinaliserSource } from "../suite/quote.ts";
import { gesteParId } from "../workflows/registre.ts";
import { isCadre } from "./cadre.ts";
import { outilRow, type Outil } from "./catalogue.ts";
import { generiqueGraph, type OutilAspect, type OutilCamera, type OutilFiles, type OutilPiste } from "./generique.ts";
import { GENJUTSU_TEMPLATE, genjutsuQuote, type GenjutsuResolution } from "./genjutsu.ts";
import { VEED_TEMPLATE, veedQuote, type VeedChoix } from "./veed.ts";

export const OUTIL_SECONDS = 5;

export interface OutilInput {
  files: OutilFiles;
  prompt: string;
  seed: number;
  aspect?: OutilAspect;
  elargir?: Elargir;
  fluidifier?: boolean;
  /** Length of the source video (estimate per block, Finaliser chunks). */
  seconds?: number;
  mesh?: "objet" | "perso";
  resolution?: GenjutsuResolution;
  camera?: OutilCamera;
  piste?: OutilPiste;
  doublage?: Partial<VeedChoix>;
}

export const MESH_GESTE = { objet: "prise-volume-objet", perso: "prise-volume-perso" } as const;
export type MeshChoix = keyof typeof MESH_GESTE;
/** « Personnage » runs Hunyuan3D 2.1, hidden in open-weights mode for its licence: TRELLIS.2 (« Objet ») then does every picture. */
export const MESH_CHOIX: readonly MeshChoix[] = masqueParLicence("3d_hunyuan3d-v2.1") ? ["objet"] : ["objet", "perso"];
export function meshChoisi(mesh: MeshChoix | undefined): MeshChoix {
  return mesh && MESH_CHOIX.includes(mesh) ? mesh : "objet";
}

export function outilPrefix(outil: Outil): string {
  const folder = outil.sortie === "video" ? "video/" : outil.sortie === "audio" ? "audio/" : outil.sortie === "mesh" ? "3d/" : "";
  return `${folder}uttu-${outil.id}`;
}

function first(list: readonly string[] | undefined, what: string): string {
  const name = list?.[0];
  if (!name) throw new Error(`${what} manquant.`);
  return name;
}

export function outilGraph(outil: Outil, input: OutilInput): ApiGraph {
  const row = outilRow(outil);
  if (!row || !outil.moteur) throw new Error(`Outil pas encore branché : ${outil.id}`);
  const prompt = input.prompt.trim();
  if (outil.texte === "requis" && !prompt) throw new Error("Le texte est vide.");
  const images = input.files.images ?? [];
  const moteur = outil.moteur;
  switch (moteur.kind) {
    case "klein": {
      const graph = kleinNodes({ prefix: "klein_", prompt: `${prompt}\n\nNo text.`, seed: input.seed, aspect: input.aspect === "vertical" ? "9:16" : "16:9", images: [] });
      graph.save = { class_type: "SaveImage", inputs: { images: ["klein_decode", 0], filename_prefix: outilPrefix(outil) }, _meta: { title: "Enregistrer" } };
      return graph;
    }
    case "generique":
      return generiqueGraph({ template: outil.template, files: input.files, prompt, seed: input.seed, prefix: outilPrefix(outil), aspect: input.aspect, resolution: input.resolution, camera: input.camera, piste: input.piste, doublage: input.doublage });
    case "suite": {
      if (!isSuiteGeste(row.id)) throw new Error(row.id);
      const source = outil.entrees.includes("video") && row.id !== "suite-prolonger" ? input.files.video : images[0];
      return suiteGraph({ geste: row.id, files: { source: source ?? "", audio: input.files.audio }, prompt, seed: input.seed, aspect: input.aspect, elargir: input.elargir, fluidifier: input.fluidifier, seconds: input.seconds });
    }
    case "take": {
      const sound = outil.entrees.includes("audio");
      const text = sound ? `${prompt}\nUse <Audio 1> exactly as it is.` : prompt;
      const graph = takeGraphFor({ seconds: 5, quality: "rapide", aspect: input.aspect ?? "horizontal", engine: moteur.engine }, text, images.length ? images : [first(images, "Image")], input.seed);
      // Vidéo sur un son: the same H3 take, with the sound as its reference audio (as the creation bar sends it).
      if (sound) {
        const audio = input.files.audio;
        if (!audio || /[\\\u0000]/.test(audio)) throw new Error("Audio manquant.");
        const node = Object.entries(graph).find(([, item]) => item.class_type === "MiniMaxH3ReferenceToVideo")?.[0];
        if (!node) throw new Error("Nœud H3 absent.");
        graph.reference_audio = { class_type: "LoadAudio", inputs: { audio }, _meta: { title: "Audio 1" } };
        graph[node].inputs["ref_audios.ref_audio_0"] = ["reference_audio", 0];
      }
      return graph;
    }
    case "video": {
      if (!isVideoGeste(row.id)) throw new Error(row.id);
      const files: Record<string, string> = {};
      row.slots.forEach((slot, index) => {
        files[slot.slot] = slot.media === "video" ? (input.files.video ?? "") : (images[index] ?? images[0] ?? "");
      });
      return videoGesteGraph({ geste: row.id, files, prompt, seed: input.seed, aspect: input.aspect, cadre: isCadre(input.elargir) ? input.elargir : undefined });
    }
    case "mesh":
      return meshGesteGraph({ geste: MESH_GESTE[meshChoisi(input.mesh)], image: first(images, "Image"), seed: input.seed });
    case "stem":
      return stemGraph({ kind: moteur.stem, text: prompt, seed: input.seed });
  }
}

/** Placeholder inputs for workflows/ and dry runs. */
export function outilExample(outil: Outil): OutilInput {
  return {
    files: {
      // Prolonger starts from the take's last frame, read in the browser.
      images: outil.geste === "suite-prolonger" ? ["uttu-derniere-image.png"] : outil.entrees.filter(item => item === "image" || item === "image2").map((_, index) => `uttu-${index + 1}.png`),
      video: outil.entrees.includes("video") ? "uttu-plan.mp4" : undefined,
      audio: outil.entrees.includes("audio") ? "uttu-voix.mp3" : undefined,
      audio2: outil.entrees.includes("audio2") ? "uttu-voix-cible.mp3" : undefined,
    },
    prompt: outil.id === "son-dialogue" ? "<réplique 1>\n<réplique 2>" : outil.texte === "aucun" ? "" : "<texte du visiteur>",
    seed: 0,
  };
}

export interface OutilQuote {
  credits: number;
  high: number;
  kind: "estime";
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Estimated from the registry row. Per-length tools count each started block of five seconds. */
export function outilQuote(outil: Outil, options: { seconds?: number; fluidifier?: boolean; mesh?: "objet" | "perso"; resolution?: GenjutsuResolution; doublage?: Partial<VeedChoix>; source?: FinaliserSource } = {}): OutilQuote | null {
  if (outil.template === GENJUTSU_TEMPLATE) return genjutsuQuote(options.seconds, options.resolution);
  if (outil.template === VEED_TEMPLATE) return veedQuote(options.seconds, options.doublage?.tier);
  const row = outil.moteur?.kind === "mesh" ? gesteParId(MESH_GESTE[meshChoisi(options.mesh)]) : outilRow(outil);
  if (!row || row.credits === null || row.high === null) return null;
  // Per-length tools (e.g. Musique pour une vidéo): wait for a real duration so the quote
  // does not jump 10→20 when the video metadata loads.
  if (outil.parTranche && !(Number.isFinite(options.seconds) && (options.seconds ?? 0) > 0)) return null;
  const seconds = Number.isFinite(options.seconds) && (options.seconds ?? 0) > 0 ? options.seconds! : OUTIL_SECONDS;
  // Encoded clips often land a few tens of ms past a block (e.g. 5.04 s). Without slack the
  // quote doubles the moment metadata loads (8→16). A 0.25 s grace keeps one block for a
  // "5 s" take while still billing a second block from ~5.25 s.
  const blocks = outil.parTranche ? Math.max(1, Math.ceil(Math.max(0, seconds - 0.25) / OUTIL_SECONDS - 1e-9)) : 1;
  let credits = row.credits * blocks;
  let high = row.high * blocks;
  // Agrandir une vidéo: priced on the clip's real frames and output size, not a flat block.
  if (outil.id === "vid-finaliser") ({ credits, high } = finaliserVideoCredits(seconds, options.source));
  if (outil.id === "vid-finaliser" && options.fluidifier) {
    const extra = gesteParId("suite-fluidifier");
    if (!extra || extra.credits === null || extra.high === null) return null;
    credits += extra.credits * blocks;
    high += extra.high * blocks;
  }
  return { credits: round1(credits), high: round1(high), kind: "estime" };
}
