// The six Tools categories, their copy, and the old section ids that now open them.
// Kept apart from tasks.ts so a page that only links to the categories (the Guide) does not load
// the catalogue.

import type { Copy } from "../workflow-import/schema.ts";

// A creator's order: pictures, then places and 3D (scouting, BlockOut), then video, its edit, and sound.
export const CATEGORIES = ["make-image", "fix-image", "3d", "make-video", "fix-video", "sound"] as const;
export type CategoryId = (typeof CATEGORIES)[number];

export function isCategory(id: string): id is CategoryId {
  return (CATEGORIES as readonly string[]).includes(id);
}

const copy = (en: string, fr: string, de: string, es: string): Copy => ({ en, fr, de, es });

interface Category {
  title: Copy;
  line: Copy;
  /** Label of the category switch on a phone (3 × 2 buttons). */
  short: Copy;
  /** Card whose thumbnail the tile shows. */
  thumb: string;
}

export const CATEGORY: Readonly<Record<CategoryId, Category>> = {
  "make-image": { title: copy("Make an image", "Créer une image", "Ein Bild erstellen", "Crear una imagen"), line: copy("From words or a sketch", "À partir de mots ou d'un croquis", "Aus Worten oder einer Skizze", "A partir de palabras o un boceto"), short: copy("Image", "Image", "Bild", "Imagen"), thumb: "img-flux3" },
  "fix-image": { title: copy("Fix an image", "Retoucher une image", "Ein Bild bearbeiten", "Retocar una imagen"), line: copy("Erase, background, light, enlarge", "Effacer, fond, lumière, agrandir", "Entfernen, Hintergrund, Licht, vergrößern", "Borrar, fondo, luz, ampliar"), short: copy("Fix image", "Retouche image", "Bild ändern", "Retocar imagen"), thumb: "ret-detourer" },
  "make-video": { title: copy("Make a video", "Créer une vidéo", "Ein Video erstellen", "Crear un vídeo"), line: copy("Animate a picture or a script", "Animer une image ou un texte", "Ein Bild oder einen Text animieren", "Animar una imagen o un texto"), short: copy("Video", "Vidéo", "Video", "Vídeo"), thumb: "vid-wan" },
  "fix-video": { title: copy("Fix a video", "Retoucher une vidéo", "Ein Video bearbeiten", "Retocar un vídeo"), line: copy("Edit, extend, assemble a film", "Modifier, prolonger, monter", "Ändern, verlängern, schneiden", "Editar, alargar, montar"), short: copy("Fix video", "Retouche vidéo", "Video ändern", "Retocar vídeo"), thumb: "vid-restyle" },
  sound: { title: copy("Sound & voice", "Son et voix", "Ton & Stimme", "Sonido y voz"), line: copy("Voices, music, effects", "Voix, musique, bruitages", "Stimmen, Musik, Geräusche", "Voces, música, efectos"), short: copy("Sound", "Son", "Ton", "Sonido"), thumb: "son-voix-ouverte" },
  "3d": { title: copy("3D & sets", "3D et décors", "3D & Sets", "3D y decorados"), line: copy("Scouting, BlockOut, objects, materials", "Repérage, BlockOut, objets, matières", "Motivsuche, BlockOut, Objekte, Materialien", "Localización, BlockOut, objetos, materiales"), short: copy("3D", "3D", "3D", "3D"), thumb: "3d-point" },
};

/** Old Tools section ids (#outils/<id>, PR #341) and the category that now holds most of their tools.
 *  #outils/montage is not a section: it opens the Montage tool. */
export const CATEGORY_OF_SECTION: Readonly<Record<string, CategoryId>> = {
  creer: "make-image",
  cast: "make-image",
  set: "3d",
  "3d": "3d",
  video: "make-video",
  retoucher: "fix-image",
  son: "sound",
  finish: "fix-image",
};

/** The category a #outils/<id> address shows: a category id, or an old section id. Null for anything else. */
export function categoryOf(id: string): CategoryId | null {
  if (isCategory(id)) return id;
  return Object.hasOwn(CATEGORY_OF_SECTION, id) ? CATEGORY_OF_SECTION[id] : null;
}
