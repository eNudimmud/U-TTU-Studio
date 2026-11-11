// How many tools the studio shows: one card per public tool, plus « Repérer un lieu ».
// The landing, the rail and the tool list all read NOMBRE_OUTILS, which follows the same
// build flag as the catalogue (GPU queue on → open weights, otherwise the credits list).
// tests/outils-nombre.test.ts fails as soon as a constant and the catalogue disagree.

import { gpuQueueEnabled } from "../gpu-queue.ts";

/** Tools outside the catalogue that sit in the 3D row. */
export const OUTILS_HORS_CATALOGUE = 1;

/** Every ready tool, partner models included (no catalogue filter). */
export const NOMBRE_OUTILS_TOUS = 46;

/** Open-weights catalogue, shown when NEXT_PUBLIC_GPU_QUEUE=on. */
export const NOMBRE_OUTILS_OPEN_WEIGHTS = 34;

/** Default home: Router tools paid with credits, plus Repérer un lieu. */
export const NOMBRE_OUTILS_CREDITS = 21;

/** What this build shows: the same number on the landing and in the studio, on the first paint and after a reload. */
export const NOMBRE_OUTILS = gpuQueueEnabled() ? NOMBRE_OUTILS_OPEN_WEIGHTS : NOMBRE_OUTILS_CREDITS;
