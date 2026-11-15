// Home shelves. A tool joins a shelf from its catalogue family (`familleVitrine`).
// Adding a ready tool is a catalogue entry: no shelf list to edit, and unwired
// tools (`bientot`) never become tiles. Montage is the on-device bench, not a
// catalogue row. Room for about twenty more tools is the same path.

import { familleVitrine, intentDe, type Outil } from "./catalogue.ts";

/** Image, Edit, Video, Sound, 3D, then the on-device Montage bench. */
export const SHELF_ORDER = ["creer", "retoucher", "video", "son", "3d", "montage"] as const;
export type ShelfId = (typeof SHELF_ORDER)[number];

export type CatalogueShelf = Exclude<ShelfId, "montage">;

const CATALOGUE_SHELVES = new Set<CatalogueShelf>(["creer", "retoucher", "video", "son", "3d"]);

/** Titles and video finishes measured on 15 Nov. They sit on Montage, next to the on-device bench. */
const MONTAGE_TOOLS = new Set(["mont-titre", "vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer"]);

export function isCatalogueShelf(id: string): id is CatalogueShelf {
  return CATALOGUE_SHELVES.has(id as CatalogueShelf);
}

export type ShelfGroups = Record<ShelfId, Outil[]>;

/** The shelf a ready catalogue tool belongs to. Montage holds the bench plus the title and video-finish cards. */
export function shelfOf(outil: Outil): ShelfId {
  if (MONTAGE_TOOLS.has(intentDe(outil.id))) return "montage";
  return familleVitrine(outil);
}

export function groupByShelf(outils: readonly Outil[]): ShelfGroups {
  const groups: ShelfGroups = { creer: [], retoucher: [], video: [], son: [], "3d": [], montage: [] };
  for (const outil of outils) groups[shelfOf(outil)].push(outil);
  return groups;
}
