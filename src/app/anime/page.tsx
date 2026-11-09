import { permanentRedirect } from "next/navigation";
import { studioHome, type LegacySearch } from "@/lib/sections/redirect";

export default async function Page({ searchParams }: { searchParams: Promise<LegacySearch> }) {
  permanentRedirect(studioHome("anime", await searchParams));
}
