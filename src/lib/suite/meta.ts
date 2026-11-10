// Suite tool ids, quotes and frames. No Comfy template: the graphs live in graphs.ts.

import type { Cadre } from "../outils/cadre.ts";

export const SUITE_GESTES = [
  "suite-modifier",
  "suite-finaliser-image",
  "suite-detourer",
  "suite-elargir",
  "suite-animer",
  "suite-finaliser-video",
  "suite-fluidifier",
  "suite-prolonger",
  "suite-parler",
] as const;
export type SuiteGeste = (typeof SUITE_GESTES)[number];

export function isSuiteGeste(id: string): id is SuiteGeste {
  return (SUITE_GESTES as readonly string[]).includes(id);
}

/** What the tool returns. Images are PNG, videos MP4. */
export const SUITE_SORTIE: Record<SuiteGeste, "image" | "video"> = {
  "suite-modifier": "image",
  "suite-finaliser-image": "image",
  "suite-detourer": "image",
  "suite-elargir": "image",
  "suite-animer": "video",
  "suite-finaliser-video": "video",
  "suite-fluidifier": "video",
  "suite-prolonger": "video",
  "suite-parler": "video",
};

/** What the tool starts from. */
export const SUITE_SOURCE: Record<SuiteGeste, "image" | "video"> = {
  "suite-modifier": "image",
  "suite-finaliser-image": "image",
  "suite-detourer": "image",
  "suite-elargir": "image",
  "suite-animer": "image",
  "suite-finaliser-video": "video",
  "suite-fluidifier": "video",
  "suite-prolonger": "video",
  "suite-parler": "image",
};

/** The visitor text is required for these. */
export const SUITE_TEXTE: Record<SuiteGeste, "requis" | "facultatif" | "aucun"> = {
  "suite-modifier": "requis",
  "suite-finaliser-image": "aucun",
  "suite-detourer": "aucun",
  "suite-elargir": "facultatif",
  "suite-animer": "requis",
  "suite-finaliser-video": "aucun",
  "suite-fluidifier": "aucun",
  "suite-prolonger": "facultatif",
  "suite-parler": "requis",
};

export const SUITE_PREFIX: Record<SuiteGeste, string> = {
  "suite-modifier": "uttu-modifie",
  "suite-finaliser-image": "uttu-finalise",
  "suite-detourer": "uttu-detoure",
  "suite-elargir": "uttu-elargi",
  "suite-animer": "video/uttu-anime",
  "suite-finaliser-video": "video/uttu-finalise",
  "suite-fluidifier": "video/uttu-fluide",
  "suite-prolonger": "video/uttu-prolonge",
  "suite-parler": "video/uttu-parle",
};

/** Video length sent to the engine, in seconds. One fixed length keeps one estimate. */
export const SUITE_SECONDS = 5;
/** Lip-sync length cap. Output matches the voice up to this. */
export const PARLER_MAX_SECONDS = 20;
/** Finaliser vidéo: the shorter side after restoration. */
export const FINAL_SHORTER = 1080;

/** A target frame (exact padding to that ratio), or the former fixed bands (advanced). */
export type Elargir = "cotes" | "haut-bas" | "tout" | Cadre;
export const ELARGIR_BANDES = ["cotes", "haut-bas", "tout"] as const;
export type SuiteAspect = "horizontal" | "vertical";
