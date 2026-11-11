// Illustration-generation text for the 88 style card pictures. Offline tooling only:
// it reads docs/production/style-illustrations.json and is never imported by the app,
// so these scene descriptions never reach the browser, a copy button or the bar.
import { readFileSync } from "node:fs";
import type { PromptUse } from "../src/lib/sections/styles.ts";

export type StyleIllustration = {
  section: "cinema" | "anime";
  setting: string;
  movement: string;
  illustrationTreatment: string;
  illustrationPalette: string;
  illustrationAvoid: string;
};

export function styleIllustrations(): Record<string, StyleIllustration> {
  return JSON.parse(readFileSync(new URL("../docs/production/style-illustrations.json", import.meta.url), "utf8"));
}

const COURIER = "a courier wearing a patched work jacket, carrying a sealed metal case";

export function buildStylePrompt(id: string, use: PromptUse, subject = COURIER, setting?: string): string {
  const style = styleIllustrations()[id];
  if (!style) throw new Error(`Unknown style illustration: ${id}`);
  const person = subject.trim() || COURIER;
  const place = setting?.trim() || style.setting;
  if (use === "motion")
    return `${style.movement} Preserve the source image’s character identity, costume, proportions, composition and palette. Maintain consistent spatial relationships, natural contact with the ground and coherent light throughout the shot. No cuts, no new characters, no text.`;
  const scene =
    use === "cast"
      ? `Character study of ${person}. Three-quarter full-body view, hands visible, readable face and costume silhouette, quiet uncluttered background.`
      : use === "set"
        ? `Environment study of ${place}. No main character. Establish foreground, middle ground and background with a clear path through the space.`
        : `A cinematic wide shot of ${person} in ${place}. Clear visual hierarchy, one readable action, coherent eyeline and scale.`;
  return `${scene}\n\n${style.illustrationTreatment}\n\nPalette: ${style.illustrationPalette}. Preserve all supplied character identity references. No captions, logos or watermark. Avoid: ${style.illustrationAvoid}.`;
}
