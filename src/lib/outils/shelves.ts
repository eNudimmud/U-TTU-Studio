// Tools page sections, in production order: Prepare (Images, Characters, Places, 3D), Shoot (Shots),
// Fix (a picture, then a shot), Finish (Sound, Finish, Montage). A catalogue tool joins a section from its
// family (`familleVitrine`) unless SECTION_OF moves it; an imported job carries its section (`shelf`).
// Section ids stay the old shelf ids so #outils/<id> links keep working.

import { familleVitrine, intentDe, type Outil } from "./catalogue.ts";

export const SHELF_ORDER = ["creer", "cast", "set", "3d", "video", "retoucher", "son", "finish", "montage"] as const;
export type ShelfId = (typeof SHELF_ORDER)[number];

/** True for a Tools section id: #outils/<id> scrolls to that section. */
export function isShelf(id: string): id is ShelfId {
  return (SHELF_ORDER as readonly string[]).includes(id);
}

export const PHASES = ["prepare", "shoot", "fix", "finish"] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_OF: Record<ShelfId, Phase> = {
  creer: "prepare", cast: "prepare", set: "prepare", "3d": "prepare",
  video: "shoot",
  retoucher: "fix",
  son: "finish", finish: "finish", montage: "finish",
};

/** Fix shows two rows: a picture, then a shot. */
export type FixRow = "picture" | "shot";

/** Catalogue tools whose family is not their section. */
const SECTION_OF: Readonly<Record<string, ShelfId>> = {
  "cast-essayage": "cast",
  "dec-saison": "set",
  "dec-structure": "set",
  "dec-croquis": "creer",
  "dec-style": "creer",
  "ret-finaliser": "finish",
  "vid-finaliser": "finish",
  "vid-restyle": "retoucher",
  "vid-recadrer": "retoucher",
  "vid-levres": "retoucher",
  "vid-effacer-video": "retoucher",
  "vid-fond-video": "retoucher",
  "vid-vert": "retoucher",
  "vid-fond-remplacer": "retoucher",
  "mont-titre": "montage",
};

/** Imported jobs on Fix that change a shot rather than a picture. */
const SHOT_JOBS = new Set(["edit-clip", "edit-with-still", "restage-clip", "replace-person"]);

/** The section a ready catalogue tool belongs to. */
export function shelfOf(outil: Outil): ShelfId {
  return SECTION_OF[intentDe(outil.id)] ?? familleVitrine(outil);
}

/** On Fix: a catalogue tool that works on video, or a job from SHOT_JOBS, sits on the shot row. */
export function fixRowOf(item: Outil | { id: string; shelf: string }): FixRow {
  if ("sous" in item) return item.sous === "video" ? "shot" : "picture";
  return SHOT_JOBS.has(item.id) ? "shot" : "picture";
}

export type ShelfGroups = Record<ShelfId, Outil[]>;

export function groupByShelf(outils: readonly Outil[]): ShelfGroups {
  const groups = Object.fromEntries(SHELF_ORDER.map(id => [id, [] as Outil[]])) as ShelfGroups;
  for (const outil of outils) groups[shelfOf(outil)].push(outil);
  return groups;
}
