// Old section addresses land on the one studio shell. Cast, Décor and the Film
// stages stay mounted by that shell; this module only builds the address.
// A project, plan or job already in the link is kept. The hash is the step.

import type { LegacySearch } from "./sections/redirect.ts";
import { isSection, isStep, type Step } from "./sections/registry.ts";

const STEP_HASH: Record<Step, string> = {
  cast: "personnage",
  set: "decor",
  shoot: "prise",
  edit: "montage",
  finish: "finaliser",
};

const EXTRA = new Set(["prompts", "bible"]);
const OWN = new Set(["u", "step", "promptotheque", "bible"]);

/** Address of the shell for one old section route, or null when the route is unknown. */
export function shellAlias(section: string, step: string | null, search: LegacySearch, tool?: string | null): string | null {
  if (!isSection(section)) return null;
  if (step && !isStep(step) && !EXTRA.has(step)) return null;
  if (tool && !/^[a-z0-9-]+$/.test(tool)) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (OWN.has(key)) continue;
    if (Array.isArray(value)) for (const item of value) params.append(key, item);
    else if (value !== undefined) params.append(key, value);
  }
  if (step === "prompts") {
    params.set("u", section);
    return `/glossary?${params.toString()}`;
  }
  params.set("u", section);
  const hashStep = step && isStep(step) ? STEP_HASH[step] : "personnage";
  params.set("step", tool ? "outils" : hashStep);
  if (step === "bible") params.set("bible", "1");
  const hash = tool ? `#outils/${tool}` : `#${hashStep}`;
  return `/studio?${params.toString()}${hash}`;
}
