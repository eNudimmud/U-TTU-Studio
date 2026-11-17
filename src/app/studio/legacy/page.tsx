import { permanentRedirect } from "next/navigation";
import { withSearchParams, type LegacySearch } from "@/lib/sections/redirect";

/** The old « studio without splash » alias is the studio. The browser keeps the #hash; the studio
 * then rewrites a retired one (#personnage, #prise…) to Tools. */
export default async function Page({ searchParams }: { searchParams: Promise<LegacySearch> }) {
  permanentRedirect(withSearchParams("/studio", await searchParams));
}
