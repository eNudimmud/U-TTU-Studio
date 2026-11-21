import { loadCatalog } from "@/lib/i18n/catalog";
import { LOCALES, readLocaleValue } from "@/lib/i18n/config";

// The browser's copy of a catalogue: built once per language, served as a static file, preloaded by
// the root layout so hydration does not wait for an extra round trip (components/i18n/provider.tsx).
export const dynamic = "force-static";

export function generateStaticParams() {
  return LOCALES.map(locale => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return Response.json(await loadCatalog(readLocaleValue(locale)));
}
