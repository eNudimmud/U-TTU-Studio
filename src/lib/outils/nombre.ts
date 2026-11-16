// How many tools the catalogue counts: one card per public tool, plus « Repérer un lieu ».
// The landing and the rail read NOMBRE_OUTILS, which follows the same build flag as the
// catalogue (GPU queue on → open weights, otherwise the credits list). The studio tools
// counter is the sum of the shelf headers on the page, so it also counts the on-device
// montage editor. tests/outils-nombre.test.ts fails as soon as a constant and the catalogue disagree.

import { gpuQueueEnabled } from "../gpu-queue.ts";
import { NOMBRE_EMPLOIS_IMPORTES } from "../workflow-import/jobs.ts";

/** Tools outside the catalogue that sit in the 3D row. */
export const OUTILS_HORS_CATALOGUE = 1;

/** Every ready tool, partner models included (no catalogue filter). */
export const NOMBRE_OUTILS_TOUS = 68;

/** Open-weights catalogue, shown when NEXT_PUBLIC_GPU_QUEUE=on. */
export const NOMBRE_OUTILS_OPEN_WEIGHTS = 34;

/** Default home: Router tools paid with credits, plus Repérer un lieu. */
export const NOMBRE_OUTILS_CREDITS = 44;

/** What this build shows: catalogue jobs, plus imported jobs on a credits build. */
export const NOMBRE_OUTILS = gpuQueueEnabled() ? NOMBRE_OUTILS_OPEN_WEIGHTS : NOMBRE_OUTILS_CREDITS + NOMBRE_EMPLOIS_IMPORTES;

export { NOMBRE_EMPLOIS_IMPORTES };
