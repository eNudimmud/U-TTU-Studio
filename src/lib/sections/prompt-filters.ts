// Shared prompt-library filters: Framing · shots, Cinema, Anime.
// The glossary page and the in-studio sheet both read this list and these helpers,
// so a new tab or a family rule only has to change here.

import type { Section } from "./registry.ts";
import { FRAMING_FAMILIES, isFramingFamily, searchFraming, type FramingCard } from "./framing.ts";
import { STYLE_RECIPES, searchStyles, type StyleRecipe } from "./styles.ts";

export type GlossaryCategory = "framing" | Section;
export const GLOSSARY_CATEGORIES: readonly GlossaryCategory[] = ["framing", "cinema", "anime"];

/** i18n keys already used on /glossary: framing.tab, shell.cinema, shell.anime (EN + FR/DE/ES). */
export const GLOSSARY_CATEGORY_LABEL: Record<GlossaryCategory, "framing.tab" | "shell.cinema" | "shell.anime"> = {
  framing: "framing.tab",
  cinema: "shell.cinema",
  anime: "shell.anime",
};

export const ALL_FAMILIES = "all";

export function isGlossaryCategory(value: string): value is GlossaryCategory {
  return (GLOSSARY_CATEGORIES as readonly string[]).includes(value);
}

/** Cinema and Anime styles; Framing has no style section, so it falls back to cinema for empty-state copy. */
export function styleSectionOf(category: GlossaryCategory): Section {
  return category === "anime" ? "anime" : "cinema";
}

export function libraryFamilies(category: GlossaryCategory): readonly string[] {
  if (category === "framing") return [ALL_FAMILIES, ...FRAMING_FAMILIES];
  const names = [...new Set(STYLE_RECIPES.filter(style => style.section === styleSectionOf(category)).map(style => style.family))];
  return [ALL_FAMILIES, ...names];
}

export function isAllFamilies(family: string): boolean {
  return family === ALL_FAMILIES || family === "Toutes";
}

export function librarySearch(category: GlossaryCategory, query: string, family: string): {
  shots: FramingCard[];
  styles: StyleRecipe[];
} {
  if (category === "framing") {
    return { shots: searchFraming(query, isFramingFamily(family) ? family : "all"), styles: [] };
  }
  return { shots: [], styles: searchStyles(styleSectionOf(category), query, isAllFamilies(family) ? "Toutes" : family) };
}
