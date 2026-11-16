import type { Metadata } from "next";
import { AtelierPage } from "@/components/app/atelier-page";
import { loadCatalog } from "@/lib/i18n/catalog";
import { requestLocale } from "@/lib/i18n/server";
import { routeMetadata } from "@/lib/route-meta";

export async function generateMetadata(): Promise<Metadata> {
  const meta = (await loadCatalog(await requestLocale())).meta as { libraryTitle: string; libraryDescription: string };
  return routeMetadata("creations", { robots: { index: false } }, { title: meta.libraryTitle, description: meta.libraryDescription });
}

export default function MonStudioPage() {
  return <AtelierPage />;
}
