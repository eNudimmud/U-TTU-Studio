import type { Metadata } from "next";
import { StudioApp } from "@/components/app/studio-app";
import { loadCatalog } from "@/lib/i18n/catalog";
import { requestLocale } from "@/lib/i18n/server";
import { routeMetadata } from "@/lib/route-meta";
import { storyboardDoorMessages } from "@/lib/storyboard/door-messages";
import { tabFromLocation, type Tab } from "@/lib/studio-route";
import { STUDIO_BOOT } from "@/lib/studio-boot";

export async function generateMetadata(): Promise<Metadata> {
  const meta = (await loadCatalog(await requestLocale())).meta as { studioTitle: string; studioDescription: string };
  return routeMetadata("studio", {}, { title: meta.studioTitle, description: meta.studioDescription });
}

export default async function StudioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.step) ? params.step[0] : params.step;
  const asked = tabFromLocation("", raw ? `?${new URLSearchParams({ step: raw })}` : "");
  const initialTab: Tab | null = asked;
  const storyboardMessages = await storyboardDoorMessages(params);
  // F14 · Before the home paints: a stage address or a saved link (see studio-boot.ts).
  return <>
    <script dangerouslySetInnerHTML={{ __html: STUDIO_BOOT }} />
    <StudioApp initialTab={initialTab} home="/studio/legacy" storyboardMessages={storyboardMessages} />
  </>;
}
