// How many tools the studio shows with the default settings: one card per tool in the catalogue,
// plus « Repérer un lieu » (3D row, outside the catalogue).
// Kept as tiny constants so the home page does not ship the catalogue;
// tests/outils-nombre.test.ts fails as soon as the catalogue and these numbers disagree.

/** Tools outside the catalogue that sit in the 3D row. */
export const OUTILS_HORS_CATALOGUE = 1;

/** Every ready tool, partner models included (no catalogue filter). */
export const NOMBRE_OUTILS_TOUS = 47;

/** Open-weights catalogue, shown when NEXT_PUBLIC_GPU_QUEUE=on. */
export const NOMBRE_OUTILS_OPEN_WEIGHTS = 34;

/** Default home: Router tools paid with credits, plus Repérer un lieu. */
export const NOMBRE_OUTILS_CREDITS = 21;

/** Total shown by the studio rail and the home page. */
export const NOMBRE_OUTILS = NOMBRE_OUTILS_CREDITS;
