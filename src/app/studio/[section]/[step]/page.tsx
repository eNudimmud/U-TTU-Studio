import { notFound, permanentRedirect } from "next/navigation";
import type { LegacySearch } from "@/lib/sections/redirect";
import { shellAlias } from "@/lib/studio-alias";

export default async function Page({ params, searchParams }: { params: Promise<{ section: string; step: string }>; searchParams: Promise<LegacySearch> }) {
  const { section, step } = await params;
  const dest = shellAlias(section, step, await searchParams);
  if (!dest) notFound();
  permanentRedirect(dest);
}
