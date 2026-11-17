import { notFound, permanentRedirect } from "next/navigation";
import type { LegacySearch } from "@/lib/sections/redirect";
import { shellAlias } from "@/lib/studio-alias";

export default async function Page({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<LegacySearch> }) {
  const { section } = await params;
  const dest = shellAlias(section, null, await searchParams);
  if (!dest) notFound();
  permanentRedirect(dest);
}
