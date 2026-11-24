// Duration and size for a Seedance shot that has no guide video.
// One list for every panel that offers those chips, so the two story tools cannot drift.

import { seedanceBlockoutQuote } from "../router/price-models.ts";
import { selectDefault, type Control, type Copy, type WorkflowManifest } from "./schema.ts";

export const SEEDANCE_SHOT_SECONDS = [4, 5, 8, 10, 15] as const;
export const SEEDANCE_SHOT_SIZES = ["480p", "720p", "1080p"] as const;

const same = (text: string): Copy => ({ en: text, fr: text, de: text, es: text });

/** Duration and resolution chips. `durationDefault` is the graph's own length. */
export function seedanceShotInputs(durationDefault: number): Control[] {
  return [
    {
      kind: "select",
      key: "duration",
      required: false,
      chips: true,
      label: { en: "Duration", fr: "Durée", de: "Dauer", es: "Duración" },
      defaultValue: String(durationDefault),
      options: SEEDANCE_SHOT_SECONDS.map(seconds => ({ value: String(seconds), label: same(`${seconds} s`) })),
    },
    {
      kind: "select",
      key: "resolution",
      required: false,
      chips: true,
      label: { en: "Resolution", fr: "Résolution", de: "Auflösung", es: "Resolución" },
      defaultValue: "720p",
      options: SEEDANCE_SHOT_SIZES.map(size => ({ value: size, label: same(size) })),
    },
  ];
}

/** The Seedance node inputs these chips write. */
export function seedanceShotSlots(node: string): { key: string; node: string; input: string }[] {
  return [
    { key: "duration", node, input: "model.duration" },
    { key: "resolution", node, input: "model.resolution" },
  ];
}

function chosen(manifest: WorkflowManifest, key: string, values: Record<string, unknown>): string {
  const input = manifest.inputs.find(item => item.kind === "select" && item.key === key);
  if (!input || input.kind !== "select") return "";
  const raw = values[key];
  if (typeof raw === "string" && input.options.some(option => option.value === raw)) return raw;
  return selectDefault(input);
}

/**
 * The shown Seedance figure for a shot with no guide video (referenceSeconds 0).
 * Empty form values fall back to the chip defaults, so a card and an opened panel agree.
 */
export function seedanceFormulaQuote(manifest: WorkflowManifest, values: Record<string, unknown> = {}): { credits: number; high: number } | null {
  if (manifest.price.source !== "estimate_credits" || manifest.price.formula !== "seedance") return null;
  const seconds = Number(chosen(manifest, "duration", values));
  const resolution = chosen(manifest, "resolution", values) || "720p";
  if (!(seconds > 0)) return null;
  const priced = seedanceBlockoutQuote({ outputSeconds: seconds, referenceSeconds: 0, resolution, ratio: "16:9" });
  if (!priced) return null;
  return { credits: priced.shown, high: priced.ceiling };
}
