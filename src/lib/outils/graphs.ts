// One graph per hub tool, built by the family builder the studio already trusts (Klein, LTX
// and H3 takes, video gestures, 3D, sounds, « Et ensuite ? ») or by the whole-template
// builder (generique.ts). Pure functions: nothing here opens a network.

import { stemGraph } from "../creation/stem.ts";
import { selecteurVoix, voixParId } from "../son/catalogue-voix.ts";
import { kleinNodes } from "../render/klein-graph.ts";
import { meshGesteGraph } from "../render/mesh-gestes.ts";
import { takeGraphFor } from "../render/run.ts";
import type { ApiGraph } from "../render/take-graph.ts";
import { isVideoGeste, videoGesteGraph } from "../render/video-gestes.ts";
import { isSuiteGeste, suiteGraph, type Elargir } from "../suite/graphs.ts";
import { isCadre } from "./cadre.ts";
import { outilRow, type Outil } from "./catalogue.ts";
import { generiqueGraph, type OutilAspect, type OutilCamera, type OutilFiles, type OutilPiste } from "./generique.ts";
import { type GenjutsuResolution } from "./genjutsu.ts";
import { type VeedChoix } from "./veed.ts";
import { MESH_GESTE, meshChoisi } from "./quote.ts";
export { MESH_GESTE, MESH_CHOIX, meshChoisi, OUTIL_SECONDS, outilQuote, type MeshChoix, type OutilQuote } from "./quote.ts";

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
  /** Voice-over: a catalogue id. Absent keeps Sarah. */
  voiceId?: string;
  /** Dialogue: speaker key → catalogue id. Absent keeps Roger then Laura. */
  voices?: Readonly<Record<string, string>>;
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
      return generiqueGraph({ template: outil.template, files: input.files, prompt, seed: input.seed, prefix: outilPrefix(outil), aspect: input.aspect, resolution: input.resolution, camera: input.camera, piste: input.piste, doublage: input.doublage, voices: input.voices });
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
      return stemGraph({ kind: moteur.stem, text: prompt, seed: input.seed, voice: voixParId(input.voiceId) ? selecteurVoix(voixParId(input.voiceId)!) : undefined });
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

