// The old pipeline (CAST → DÉCOR → PRISE → Montage → Finaliser) is retired. Its addresses land on Tools,
// never on StoryWeave: CAST opens Make an image, DÉCOR 3D & sets, PRISE Make a video, Finaliser Fix an
// image, Montage the Montage tool. One table for the hash, ?step=, the /studio/{section}/{step} routes and studioTarget().

export const RETIRED_STEPS = ["cast", "set", "shoot", "edit", "finish"] as const;
export type RetiredStep = (typeof RETIRED_STEPS)[number];

/** The Tools address (hash, without « # ») each retired step opens. */
export const STEP_TARGET: Record<RetiredStep, string> = {
  cast: "outils/make-image",
  set: "outils/3d",
  shoot: "outils/make-video",
  edit: "outils/montage",
  finish: "outils/fix-image",
};

/** Old words for the five steps, in every language they were written in. The photo sheet and the
 * character cards were Cast places; the library (#sphere) is /mon-studio now. */
const WORDS: Record<string, RetiredStep | "library"> = {
  look: "cast", photos: "cast", style: "cast", identite: "cast", identité: "cast", fiches: "cast", fiche: "cast",
  lora: "cast", former: "cast", entrainer: "cast", entraîner: "cast", double: "cast", role: "cast", rôle: "cast", personnage: "cast", personnages: "cast", cast: "cast",
  scene: "set", scène: "set", plateau: "set", monde: "set", decor: "set", décor: "set", decors: "set", décors: "set", set: "set", lieu: "set", lieux: "set", place: "set", places: "set", kulisse: "set", decorado: "set",
  prise: "shoot", take: "shoot", studio: "shoot", plan: "shoot", plans: "shoot", toma: "shoot", shoot: "shoot",
  montage: "edit", monter: "edit", edit: "edit",
  finaliser: "finish", finish: "finish", finition: "finish", finalizar: "finish", finalisieren: "finish",
  sphere: "library", sphère: "library", bibliotheque: "library", bibliothèque: "library",
};

/** The retired place one old word names, or null. */
export function retiredWord(word: string): RetiredStep | "library" | null {
  const key = word.trim().toLowerCase();
  return Object.hasOwn(WORDS, key) ? WORDS[key] : null;
}

/** Words for the live Tools place: they never fall back on ?step=. */
export const TOOLS_WORDS = ["outils", "outil", "creer", "créer", "tools", "werkzeuge", "herramientas"] as const;

function head(hash: string): string {
  return decodeURIComponent(hash.replace(/^#/, "").split(/[?&/]/)[0] ?? "").trim().toLowerCase();
}

/**
 * Where an old studio link goes now: « ?query#hash » on the same studio page, an absolute path
 * (/mon-studio…), or null when the link names no retired place. The hash wins over ?step=, as before.
 * A gesture (?geste=) opens its tool when one exists, else its section.
 */
export function retiredHref(hash: string, search: string, toolForGesture: (id: string) => string | null = () => null): string | null {
  let word: string;
  try { word = head(hash); } catch { return null; }
  const params = new URLSearchParams(search);
  const live = (TOOLS_WORDS as readonly string[]).includes(word);
  let place = live ? null : retiredWord(word) ?? retiredWord(params.get("step") ?? "");
  if (!place && !word && (params.has("plan") || params.has("take"))) place = "shoot";
  if (!place) return null;
  // ?step=, ?plan= and ?take= only meant something to PRISE. Dropping them also keeps the server
  // redirect from answering its own address again (the #hash never reaches the server).
  for (const key of ["step", "plan", "take"]) params.delete(key);
  if (place === "library") {
    const query = params.toString();
    return `/mon-studio${query ? `?${query}` : ""}`;
  }
  let target = STEP_TARGET[place];
  const geste = params.get("geste");
  if (geste) {
    params.delete("geste");
    const tool = toolForGesture(geste);
    if (tool && /^[a-z0-9-]+$/.test(tool)) target = `outils/${tool}`;
  }
  const query = params.toString();
  return `${query ? `?${query}` : ""}#${target}`;
}
