// Fiche lieu: what a décor of one place was made with (seed, ambiance, wish, street photos), kept in
// the project so the next shot of the same place starts from the same settings and the plans match.
// Plain data, no network: the file lives in the vault (`Lieux/fiches.json`).

import { CADRE_AMBIANCES, type CadreAmbiance } from "../creation/decor-cadre.ts";
import { distanceMeters } from "../repere/panoramax.ts";

export const FICHES_FILE = "Lieux/fiches.json";
/** Two captures closer than this are the same place. */
export const FICHE_RADIUS_M = 120;
const FICHES_MAX = 200;
const WISH_MAX = 240;

export interface FicheLieu {
  name: string;
  lat: number;
  lon: number;
  seed: number;
  ambiance: CadreAmbiance;
  wish: string;
  /** Pool keys of the open street photos (`rue-<id>`, `pano-<id>`); imported files never come back. */
  photos: string[];
  /** Name of the last décor made here, shown to say where the settings come from. */
  decor: string;
  updated: string;
}

function clean(raw: unknown): FicheLieu | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const { lat, lon, seed } = value;
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  if (typeof seed !== "number" || !Number.isSafeInteger(seed) || seed < 0) return null;
  const ambiance = CADRE_AMBIANCES.includes(value.ambiance as CadreAmbiance) ? value.ambiance as CadreAmbiance : "photos";
  const photos = Array.isArray(value.photos) ? value.photos.filter((key): key is string => typeof key === "string" && /^(rue|pano)-[\w:.-]{1,120}$/.test(key)).slice(0, 3) : [];
  return {
    name: typeof value.name === "string" ? value.name.slice(0, 80) : "",
    lat, lon, seed, ambiance,
    wish: typeof value.wish === "string" ? value.wish.slice(0, WISH_MAX) : "",
    photos,
    decor: typeof value.decor === "string" ? value.decor.slice(0, 80) : "",
    updated: typeof value.updated === "string" ? value.updated.slice(0, 40) : "",
  };
}

/** Reads the file; anything broken is dropped, never thrown. */
export function lireFiches(text: string | undefined | null): FicheLieu[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text) as unknown;
    const list = Array.isArray(parsed) ? parsed : parsed && typeof parsed === "object" && Array.isArray((parsed as { fiches?: unknown }).fiches) ? (parsed as { fiches: unknown[] }).fiches : [];
    return list.map(clean).filter((item): item is FicheLieu => item !== null);
  } catch {
    return [];
  }
}

/** The closest fiche within the radius, or null. */
export function ficheProche(fiches: readonly FicheLieu[], lat: number, lon: number): FicheLieu | null {
  let best: FicheLieu | null = null;
  let bestD = Infinity;
  for (const fiche of fiches) {
    const d = distanceMeters(lat, lon, fiche.lat, fiche.lon);
    if (d <= FICHE_RADIUS_M && d < bestD) { best = fiche; bestD = d; }
  }
  return best;
}

/** Replaces the fiche of the same place (or adds one), newest first, and serialises the file. */
export function ecrireFiche(fiches: readonly FicheLieu[], fiche: FicheLieu): string {
  const next = clean(fiche);
  if (!next) return JSON.stringify({ v: 1, fiches }, null, 2);
  const others = fiches.filter(item => distanceMeters(item.lat, item.lon, next.lat, next.lon) > FICHE_RADIUS_M);
  return JSON.stringify({ v: 1, fiches: [next, ...others].slice(0, FICHES_MAX) }, null, 2);
}
