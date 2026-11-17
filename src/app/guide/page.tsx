import type { Metadata } from "next";
import { GuideHome } from "@/components/guide/guide-home";
import { guideCosts } from "@/lib/guide/costs";
import { loadCatalog } from "@/lib/i18n/catalog";
import { requestLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const meta = (await loadCatalog(await requestLocale())).meta as { guideTitle: string; guideDescription: string };
  return { title: meta.guideTitle, description: meta.guideDescription };
}

export default function Page() {
  return <GuideHome costs={guideCosts()} />;
}
