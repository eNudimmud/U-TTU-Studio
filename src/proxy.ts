import { type NextRequest, NextResponse } from "next/server";
import { proxyComfy } from "@/lib/comfy-proxy";
import { relayRouter } from "@/lib/router/relay";
import { cookieDemande } from "@/lib/storyboard/drapeau";
import { studioOriginGate } from "@/lib/studio-origin-gate";

// Every route is public. The proxy serves Comfy media on this host, and sends the studio pages
// to the login-authorized origin when this host cannot log in to Comfy (src/lib/studio-origin.ts).
export async function proxy(request: NextRequest) {
  const gate = studioOriginGate(request);
  if (gate instanceof Response) return rememberStoryboard(request, gate);
  if (gate) {
    // Landed from a hop: render here (one redirect in total, not two), with the carried language.
    const response = NextResponse.next({ request: { headers: gate.headers } });
    response.headers.set("cache-control", "no-store");
    if (gate.setCookie) response.headers.append("set-cookie", gate.setCookie);
    return rememberStoryboard(request, response);
  }
  if (request.nextUrl.pathname.startsWith("/api/router")) return rememberStoryboard(request, await relayRouter(request));
  // The invented-scene step is this studio, not a Comfy route. Every other /api path stays on Comfy.
  if (request.nextUrl.pathname === "/api/volumes") return rememberStoryboard(request, NextResponse.next());
  // Comfy media is same-site only when the frame is this host.
  const comfy = await proxyComfy(request);
  return rememberStoryboard(request, comfy ?? NextResponse.next());
}

/**
 * `?storyboard=0` closes /storyboard for this browser and `?storyboard=1` opens it again.
 * The choice has to be on the response: StoryWeave (what /storyboard mounts) never runs the
 * client writer, so the off cookie used to survive `?storyboard=1` and the next plain
 * /storyboard answered 404.
 */
function rememberStoryboard(request: NextRequest, response: Response): Response {
  const line = cookieDemande(request.nextUrl.search);
  if (line) response.headers.append("set-cookie", line);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Hashed Comfy files are excluded by the pattern above. These still have to reach the proxy.
    "/comfy-embed",
    "/assets/:path*",
    "/fonts/:path*",
    "/website/:path*",
    "/extensions/:path*",
    "/templates/:path*",
    "/internal/:path*",
    "/models/:path*",
    "/vhs/:path*",
    "/flags/:path*",
    "/cdn-cgi/:path*",
    "/materialdesignicons.min.css",
    "/ws",
  ],
};
