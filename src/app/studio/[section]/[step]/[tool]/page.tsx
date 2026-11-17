import { notFound, permanentRedirect } from "next/navigation";
import type { LegacySearch } from "@/lib/sections/redirect";
import { isSection, isStep } from "@/lib/sections/registry";
import { sectionTools } from "@/lib/sections/tools";
import { shellAlias } from "@/lib/studio-alias";

export default async function Page({ params, searchParams }: { params: Promise<{ section: string; step: string; tool: string }>; searchParams: Promise<LegacySearch> }) {
  const { section, step, tool } = await params;
  if (!isSection(section) || !isStep(step) || !sectionTools(step).some(entry => entry.tool.id === tool)) notFound();
  const dest = shellAlias(section, step, await searchParams, tool);
  if (!dest) notFound();
  permanentRedirect(dest);
}
