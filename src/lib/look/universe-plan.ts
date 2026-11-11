// Anime and Cinema generations use the specialised GPU workflows even when the
// credits catalogue is on. The prompt sentence is only the standard-model
// fallback, after Comfy answers 402 subscription_required.
// This file stays off src/lib/look/graphs.ts: that module names a partner the
// client bundle is not allowed to carry.

import { cameraFromWords } from "../prise/camera-words.ts";
import { qwenImageGraph } from "../render/qwen-image.ts";
import type { ApiGraph } from "../render/take-graph.ts";
import { creditRoute } from "../router/catalog.ts";
import { applyLook } from "../router/look.ts";
import { kreaStillGraph } from "./krea-graph.ts";
import type { ProjectLook } from "./model.ts";
import { COUT_CADRE, COUT_PLANCHE } from "./quote.ts";

const QWEN_EDIT = "image_qwen_image_2_1_image_edit";
const KREA_T2I = "image_krea2_turbo_t2i_int8";
const KLEIN_EDIT = "image_flux3_klein_image_edit";
const LORA_STYLE = "krea2_style_reference";
const LORA_RETRO = "krea2_retroanime";
const EXTRA_MOVE = /\b(crane|grue|gr[uú]a|kamerakran|parallaxe?|parralaxe)\b/i;

export interface StillChoice {
  template: string;
  loras: readonly string[];
}

function anime(look: ProjectLook | null): look is ProjectLook {
  return look?.kind === "anime25d";
}

/**
 * Specialised GPU graphs only when Anime is the project look or Cinema was chosen
 * on purpose. The default screen shows Cinema without that choice, and then the
 * creation bar stays on Router.
 */
export function creationUsesGpu(input: { picked: "anime" | "cinema" | null; animeLook: boolean; standardModel?: boolean }): boolean {
  if (input.standardModel) return false;
  return input.animeLook || input.picked === "anime" || input.picked === "cinema";
}

/** Which quote the creation bar shows. Null stays on Router, the same route the render sends. */
export function creationQuoteUniverse(input: { picked: "anime" | "cinema" | null; animeLook: boolean; standardModel?: boolean }): "anime" | "cinema" | null {
  if (!creationUsesGpu(input)) return null;
  if (input.animeLook || input.picked === "anime") return "anime";
  return "cinema";
}

/** The GPU still for this universe. Cinema keeps the caller's template. */
export function specialisedStill(input: {
  look: ProjectLook | null;
  stage: "cast" | "decor";
  refs: number;
  fallbackTemplate: string;
}): StillChoice {
  if (!anime(input.look)) return { template: input.fallbackTemplate, loras: [] };
  if (input.refs === 0) {
    const loras = input.look.preset === "retro" ? [LORA_STYLE, LORA_RETRO] : [LORA_STYLE];
    return { template: KREA_T2I, loras };
  }
  if (input.refs <= 2) return { template: QWEN_EDIT, loras: [] };
  return { template: KLEIN_EDIT, loras: [] };
}

/** Anime image graph, or null when Cinema keeps its own still graph. */
export function specialisedImageGraph(input: { look: ProjectLook | null; prompt: string; images: readonly string[]; seed: number }): ApiGraph | null {
  if (!anime(input.look)) return null;
  const choice = specialisedStill({ look: input.look, stage: input.images.length ? "cast" : "decor", refs: input.images.length, fallbackTemplate: KREA_T2I });
  if (choice.template === KREA_T2I) return kreaStillGraph({ prompt: input.prompt, seed: input.seed, loras: choice.loras });
  if (choice.template === QWEN_EDIT && input.images.length > 0 && input.images.length <= 2) {
    return qwenImageGraph({ prompt: input.prompt, images: input.images, seed: input.seed, edit: true });
  }
  return null;
}

/** Acting uses Wan + AniSora. A travelling camera stays on LTX. Cinema is unchanged. */
export function takeSpecialised(look: ProjectLook | null, prompt: string): "anisora" | "ltx" | "cinema" {
  if (!anime(look)) return "cinema";
  const said = cameraFromWords(prompt);
  if ((said && said.move !== "fixe" && said.move !== "epaule") || EXTRA_MOVE.test(prompt)) return "ltx";
  return "anisora";
}

export interface StandardPlan {
  label: "standard";
  tool: string;
  model: string;
  prompt: string;
}

/** Router path after a 402. The sentence is this fallback, and it is labelled standard. */
export function standardPlan(stage: "image" | "video", look: ProjectLook | null, prompt: string): StandardPlan {
  const tool = stage === "video" ? "vid-texte" : "img-klein";
  const route = creditRoute(tool);
  if (!route) throw new Error("Modèle standard introuvable.");
  const styled = applyLook(route, prompt, look);
  return { label: "standard", tool, model: styled.route.model, prompt: styled.prompt };
}

/** Quote for an anime still on the creation bar. Cinema keeps the existing GPU quote. */
export function animeStillQuote(refs: number): { credits: number; high: number } | null {
  if (refs === 0) return { credits: COUT_CADRE.credits, high: COUT_CADRE.high };
  if (refs <= 2) return { credits: COUT_PLANCHE.credits, high: COUT_PLANCHE.high };
  return null;
}
