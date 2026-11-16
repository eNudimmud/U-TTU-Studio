// How many tools the catalogue counts: one card per public tool, plus « Repérer un lieu ».
// NOMBRE_OUTILS is the number on the landing page and on the studio tools counter.
// It follows the build (GPU queue on → open weights, otherwise the credits list) and
// adds the on-device montage editor, which the Montage shelf also counts.
// tests/outils-nombre.test.ts fails as soon as a constant and the catalogue disagree.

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

/** The on-device montage editor. It sits on the Montage shelf and in the announced count. */
export const NOMBRE_MONTAGE_LOCAL = 1;

/** Landing page and studio tools counter: catalogue, imported jobs on a credits build, and the on-device editor. */
export const NOMBRE_OUTILS = (gpuQueueEnabled() ? NOMBRE_OUTILS_OPEN_WEIGHTS : NOMBRE_OUTILS_CREDITS + NOMBRE_EMPLOIS_IMPORTES) + NOMBRE_MONTAGE_LOCAL;

export { NOMBRE_EMPLOIS_IMPORTES };
