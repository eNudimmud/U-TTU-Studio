import type { Metadata } from "next";
import { GlossaryPage } from "@/components/glossary/glossary-page";
import type { Section } from "@/lib/sections/registry";

export const metadata: Metadata = {
  title: "Prompt library · U*TTU Studio",
  description: "A glossary of artistic directions. Copy a prompt. Nothing is sent to render.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ u?: string | string[]; from?: string | string[] }> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.u) ? params.u[0] : params.u;
  const from = Array.isArray(params.from) ? params.from[0] : params.from;
  const initial: Section = raw === "anime" ? "anime" : "cinema";
  return <GlossaryPage initial={initial} from={from ?? null} />;
}
