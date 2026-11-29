import { handleVolumes } from "@/lib/volumes/handle";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return handleVolumes(request);
}
