import { handleDirectionRead } from "@/lib/storyweave/direction-router";

// One artistic reading on the visitor's Comfy Router account. Same relay as
// /studio-agent/chat: the credential is forwarded, never stored.
export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleDirectionRead(request, { fetch, uuid: () => crypto.randomUUID() });
}
