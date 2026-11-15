// Home shelves. A tool joins a shelf from its catalogue family (`familleVitrine`).
// Adding a ready tool is a catalogue entry: no shelf list to edit, and unwired
// tools (`bientot`) never become tiles. Montage is the on-device bench, not a
// catalogue row. Room for about twenty more tools is the same path.

import { familleVitrine, type Famille, type Outil } from "./catalogue.ts";

/** Image, Edit, Video, Sound, 3D, then the on-device Montage bench. */
export const SHELF_ORDER = ["creer", "retoucher", "video", "son", "3d", "montage"] as const;
export type ShelfId = (typeof SHELF_ORDER)[number];

export type CatalogueShelf = Exclude<ShelfId, "montage">;

const CATALOGUE_SHELVES = new Set<CatalogueShelf>(["creer", "retoucher", "video", "son", "3d"]);

export function isCatalogueShelf(id: string): id is CatalogueShelf {
  return CATALOGUE_SHELVES.has(id as CatalogueShelf);
}

/** The shelf a ready catalogue tool belongs to. Montage is not a catalogue family. */
export function shelfOf(outil: Outil): CatalogueShelf {
  const fam: Famille = familleVitrine(outil);
  return fam;
}

export function groupByShelf(outils: readonly Outil[]): Record<CatalogueShelf, Outil[]> {
  const groups: Record<CatalogueShelf, Outil[]> = { creer: [], retoucher: [], video: [], son: [], "3d": [] };
  for (const outil of outils) groups[shelfOf(outil)].push(outil);
  return groups;
}
