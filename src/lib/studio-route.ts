// The studio has two live places: Tools (#outils, #outils/<category or tool>) and the Montage tool
// (#outils/montage). The old pipeline words (#personnage, #prise, ?step=montage…) are retired: the
// studio rewrites them to Tools first (studio-retired.ts); read here, they fall back on Tools.

import { STEP_TARGET, TOOLS_WORDS, retiredWord } from "./studio-retired.ts";

export type Tab = "montage" | "outils";

/** Hash written when the studio moves to a place. */
export const TAB_HASH: Record<Tab, string> = {
  montage: STEP_TARGET.edit,
  outils: "outils",
};

/** The place a link asks for, or null when it asks for none. Only Tools and the Montage tool. */
export function tabFromLocation(hash: string, search: string): Tab | null {
  const parts = decodeURIComponent(hash.replace(/^#/, "")).split(/[?&/]/).map(part => part.trim().toLowerCase());
  const raw = parts[0] ?? "";
  if ((TOOLS_WORDS as readonly string[]).includes(raw)) return parts[1] === "montage" ? "montage" : "outils";
  if (raw && retiredWord(raw)) return "outils";
  const step = new URLSearchParams(search).get("step")?.trim().toLowerCase() ?? "";
  if ((TOOLS_WORDS as readonly string[]).includes(step)) return "outils";
  return retiredWord(step) ? "outils" : null;
}

/** The four places of the top bar, in order. Story is the studio home (StoryWeave); Tools opens on all
 *  its categories. The top bar, the tab bar and Uttu all read this list. */
export const STUDIO_PLACES = ["story", "tools", "library", "guide"] as const;
export type StudioPlace = (typeof STUDIO_PLACES)[number];

/** The address of a place. `home` is the studio home (« /studio », or the demo's own). */
export function placeHref(place: StudioPlace, home = "/studio"): string {
  if (place === "story") return home;
  if (place === "tools") return `${home}#outils/tous`;
  return place === "library" ? "/mon-studio" : "/guide";
}
