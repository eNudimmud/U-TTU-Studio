import type { AbstractIntlMessages } from "next-intl";
import type { Locale } from "./config";
import { assetPath } from "../site";

/** One catalogue. The other three stay out of the first script until the switcher asks. */
function asMessages(value: unknown): AbstractIntlMessages {
  return value as AbstractIntlMessages;
}

export async function loadCatalog(locale: Locale): Promise<AbstractIntlMessages> {
  switch (locale) {
    case "fr": return asMessages((await import("../../../messages/fr.json")).default);
    case "de": return asMessages((await import("../../../messages/de.json")).default);
    case "es": return asMessages((await import("../../../messages/es.json")).default);
    default: return asMessages((await import("../../../messages/en.json")).default);
  }
}

/** Where the browser reads a catalogue (app/i18n/[locale]/route.ts); the root layout preloads it. */
export function catalogHref(locale: Locale): string {
  return assetPath(`/i18n/${locale}`);
}
