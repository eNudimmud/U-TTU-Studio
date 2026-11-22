// The Guide's price table, read from Tools: each row is a Tools card and the price its row shows
// (its first credits-only model on this build). Computed on the server, so the Guide does not load the catalogue.

import type { Copy } from "../workflow-import/schema.ts";
import { LOCALES, type Locale } from "../i18n/config.ts";
import { DEFAULT_PREFS, filtreOutils } from "../studio-prefs.ts";
import { optionPrice, tasksFor } from "../outils/tasks.ts";

/** The cards the Guide quotes: a quick image, a video from words, a voice, and enlarging a picture or a shot. */
const COST_TASKS = ["create-image", "video-from-words", "voice", "enlarge-image", "enlarge-video"] as const;

export interface GuideCost {
  id: string;
  title: Copy;
  price: Record<Locale, string>;
}

export function guideCosts(): GuideCost[] {
  const tasks = tasksFor(filtreOutils(DEFAULT_PREFS));
  return COST_TASKS.flatMap(id => {
    const task = tasks.find(item => item.id === id);
    const first = task?.options.find(option => option.billing === "credits");
    if (!task || !first || !optionPrice(first, "en")) return [];
    const price = Object.fromEntries(LOCALES.map(lang => [lang, optionPrice(first, lang)!])) as Record<Locale, string>;
    return [{ id, title: task.title, price }];
  });
}
