// Anime vs Cinema on Router. The GPU look swaps checkpoints and LoRAs
// (Krea style, AniSora, Real-ESRGAN anime). Router has no those weights.
// Cinema keeps the tool's model and a photoreal prefix. Anime keeps that
// model too, except a text-to-video shot, which moves to Wan (the family
// the GPU acting path used) and adds the project look's style sentence.

import type { ProjectLook } from "../look/model.ts";
import { animeLookPromptSuffix } from "../look/prompt-suffix.ts";
import { creditRoute, type CreditRoute } from "./catalog.ts";

const CINEMA_STILL = "Photorealistic cinematic film still, real skin, real fabric, real materials.";
const CINEMA_MOVE = "Cinematic live-action shot, natural motion, real light.";

const STILLS = new Set(["img-klein", "img-luma", "img-qwen", "img-flux3", "img-ideogram", "img-gpt", "img-seedream", "img-nano", "ret-modifier", "vid-restyle"]);
const MOVES = new Set(["vid-texte", "vid-veo", "vid-wan", "vid-kling", "vid-seedance", "vid-h3max"]);

export interface LookChoice {
  look: "cinema" | "anime";
  model: string;
  setting: string;
  lost: string;
}

export function lookOf(look: ProjectLook | null): "cinema" | "anime" {
  return look?.kind === "anime25d" ? "anime" : "cinema";
}

function styled(prompt: string, extra: string): string {
  const text = prompt.trim();
  if (!extra || text.toLowerCase().includes(extra.slice(0, 24).toLowerCase())) return text;
  return text ? `${extra} ${text}` : extra;
}

/** Model and prompt the Router call should use for this tool and look. */
export function applyLook(route: CreditRoute, prompt: string, look: ProjectLook | null): { route: CreditRoute; prompt: string } {
  const anime = lookOf(look) === "anime";
  const visual = STILLS.has(route.tool) || MOVES.has(route.tool);
  const extra = !visual ? "" : anime ? animeLookPromptSuffix(look) : (MOVES.has(route.tool) ? CINEMA_MOVE : CINEMA_STILL);
  return { route, prompt: styled(prompt, extra) };
}

/** One row of the look table. `model` is what Router runs. */
export function lookChoice(toolId: string): { cinema: LookChoice; anime: LookChoice } | null {
  const route = creditRoute(toolId);
  if (!route) return null;
  const visual = STILLS.has(toolId) || MOVES.has(toolId);
  const cinema: LookChoice = {
    look: "cinema",
    model: route.model,
    setting: visual ? (MOVES.has(toolId) ? "cinematic live-action prefix" : "photoreal cinematic prefix") : "no style prefix",
    lost: "GPU checkpoints and LoRAs are not on Router",
  };
  const anime: LookChoice = {
    look: "anime",
    model: route.model,
    setting: visual ? "same model + cel-shading suffix" : "no style prefix",
    lost: lostFor(toolId),
  };
  return { cinema, anime };
}

function lostFor(toolId: string): string {
  if (toolId === "vid-texte" || toolId === "vid-wan" || toolId === "vid-kling" || toolId === "vid-seedance" || toolId === "vid-h3max") return "AniSora high/low checkpoints are not on Router; Wan or the tool's model plus the style sentence";
  if (toolId === "vid-finaliser") return "Real-ESRGAN anime is not on Router; FlashVSR stays";
  if (toolId === "img-klein" || toolId === "img-luma" || toolId === "img-qwen") return "Krea style LoRA and Klein weights are not on Router; the style sentence is appended";
  if (STILLS.has(toolId) || MOVES.has(toolId)) return "no dedicated anime checkpoint on Router; the style sentence is appended";
  return "look does not change this tool";
}
