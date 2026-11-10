// Server only. The studio home paints the storyboard door from this catalog
// instead of waiting for a second client fetch.

import { cookies } from "next/headers";
import type { AbstractIntlMessages } from "next-intl";
import { requestLocale } from "@/lib/i18n/server";
import { loadStoryboardCatalog } from "./catalogue";
import { STORYBOARD_COOKIE, storyboardActif } from "./drapeau";

export async function storyboardDoorMessages(params: Record<string, string | string[] | undefined>): Promise<AbstractIntlMessages | null> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const one = Array.isArray(value) ? value[0] : value;
    if (one) query.set(key, one);
  }
  const search = query.size ? `?${query}` : "";
  const jar = await cookies();
  if (!storyboardActif(search, jar.get(STORYBOARD_COOKIE)?.value)) return null;
  return loadStoryboardCatalog(await requestLocale());
}
