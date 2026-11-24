// Tool price estimates. No Comfy template: building the graph stays in graphs.ts.

import { creditQuote } from "../router/catalog.ts";
import { isPerSecondVideo } from "../router/nov15.ts";
import { gesteParId } from "../workflows/registre.ts";
import { masqueParLicence } from "../open-weights.ts";
import { finaliserVideoCredits, type FinaliserSource } from "../suite/quote.ts";
import { outilRow, type Outil } from "./catalogue.ts";
import { GENJUTSU_TEMPLATE, genjutsuQuote, type GenjutsuResolution } from "./genjutsu.ts";
import { VEED_TEMPLATE, veedQuote, type VeedChoix } from "./veed.ts";

export const OUTIL_SECONDS = 5;

export const MESH_GESTE = { objet: "prise-volume-objet", perso: "prise-volume-perso" } as const;
export type MeshChoix = keyof typeof MESH_GESTE;
/** « Personnage » runs Hunyuan3D 2.1, hidden in open-weights mode for its licence: TRELLIS.2 (« Objet ») then does every picture. */
export const MESH_CHOIX: readonly MeshChoix[] = masqueParLicence("3d_hunyuan3d-v2.1") ? ["objet"] : ["objet", "perso"];
export function meshChoisi(mesh: MeshChoix | undefined): MeshChoix {
  return mesh && MESH_CHOIX.includes(mesh) ? mesh : "objet";
}

export interface OutilQuote {
  credits: number;
  high: number;
  kind: "estime";
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Estimated from the registry row. Per-length tools count each started block of five seconds. */
export function outilQuote(outil: Outil, options: { seconds?: number; fluidifier?: boolean; mesh?: "objet" | "perso"; resolution?: GenjutsuResolution; doublage?: Partial<VeedChoix>; source?: FinaliserSource; prompt?: string; images?: number; luma?: boolean; crowdVoices?: number } = {}): OutilQuote | null {
  const routed = creditQuote(outil.id, { prompt: options.prompt, seconds: options.seconds, sourceHeight: options.source?.height, images: options.images, luma: options.luma, crowdVoices: options.crowdVoices });
  if (routed) return { ...routed, kind: "estime" };
  // A per-second Router video has no quote until the clip's length is known. The registry row is the rate, not a 5 s block.
  if (isPerSecondVideo(outil.id)) return null;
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
