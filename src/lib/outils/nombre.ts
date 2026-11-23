// How many tools the studio counts.
// NOMBRE_OUTILS is the number on the landing page: the Tools cards of this build (one card per job,
// Tools v2). It follows the build (GPU queue on → open weights, otherwise the credits list).
// The NOMBRE_OUTILS_* constants count the catalogue entries behind those cards (README, Uttu).
// tests/outils-nombre.test.ts fails as soon as a constant and the catalogue disagree.

import { gpuQueueEnabled } from "../gpu-queue.ts";

/** Tools outside the catalogue: « Repérer un lieu », an option of « 3D & sets ». */
export const OUTILS_HORS_CATALOGUE = 1;

/** Every ready tool, partner models included (no catalogue filter). */
export const NOMBRE_OUTILS_TOUS = 69;

/** Open-weights catalogue entries (NEXT_PUBLIC_GPU_QUEUE=on). */
export const NOMBRE_OUTILS_OPEN_WEIGHTS = 34;

/** Credits catalogue entries: Router tools paid with credits, plus Repérer un lieu. */
export const NOMBRE_OUTILS_CREDITS = 45;

/** Tools cards on a credits build (the default). */
export const NOMBRE_CARTES_CREDITS = 60;

/** Tools cards on the open-weights build (NEXT_PUBLIC_GPU_QUEUE=on). */
export const NOMBRE_CARTES_OPEN_WEIGHTS = 31;

/** Landing page count: the Tools cards of this build. */
export const NOMBRE_OUTILS = gpuQueueEnabled() ? NOMBRE_CARTES_OPEN_WEIGHTS : NOMBRE_CARTES_CREDITS;
