import { permanentRedirect } from "next/navigation";
import { studioHome, type LegacySearch } from "@/lib/sections/redirect";

/** The old Cinema CGI address opens the studio on Cinema (Tools), never a pipeline step. */
export default async function Page({ searchParams }: { searchParams: Promise<LegacySearch> }) {
  permanentRedirect(studioHome("cinema", await searchParams));
}
