// Old section addresses (/studio/{cinema,anime}/{cast,set,shoot,edit,finish}[/tool]) land on Tools in the
// one studio shell: the universe is kept as ?u=, the step opens its Tools section (studio-retired.ts).
// A project or job already in the link is kept. Never StoryWeave.

import type { LegacySearch } from "./sections/redirect.ts";
import { isSection, isStep } from "./sections/registry.ts";
import { STEP_TARGET } from "./studio-retired.ts";

const EXTRA = new Set(["prompts", "bible"]);
const OWN = new Set(["u", "step", "promptotheque", "bible", "plan", "take"]);

/** Address for one old section route, or null when the route is unknown. */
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
  params.set("u", section);
  if (step === "prompts") return `/glossary?${params.toString()}`;
  if (step === "bible") params.set("bible", "1");
  const hash = tool ? `outils/${tool}` : step === "bible" ? STEP_TARGET.cast : step && isStep(step) ? STEP_TARGET[step] : null;
  return `/studio?${params.toString()}${hash ? `#${hash}` : ""}`;
}
