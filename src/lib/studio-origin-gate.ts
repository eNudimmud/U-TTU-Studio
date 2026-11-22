// The proxy side of src/lib/studio-origin.ts: turns a decision into a Response.

import { isLocale, LOCALE_COOKIE, requestLocaleFrom } from "./i18n/config.ts";
import { contactEmail } from "./site.ts";
import { gateDecision, HOP_COOKIE, isAppPage, HOP_COOKIE_SECONDS, STUDIO_ORIGIN_CONFIG, type StudioOriginConfig } from "./studio-origin.ts";
import { loopPage } from "./studio-origin-page.ts";

function cookieValue(header: string | null, name: string): string | null {
  for (const part of (header ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

const localeCookie = (locale: string) => `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;

function withBase(basePath: string, pathAndQuery: string): string {
  return basePath ? `${basePath}${pathAndQuery}` : pathAndQuery;
}

/**
 * A page load, as opposed to a fetch, an image or a frame. Browsers say so with Sec-Fetch-Dest.
 * Without it (curl, link checkers, crawlers, older browsers), only a request that clearly wants
 * something other than a page passes: Accept `*\/*` or no Accept is a page too.
 */
export function isDocumentRequest(headers: Headers): boolean {
  const dest = headers.get("sec-fetch-dest");
  if (dest) return dest === "document";
  if (headers.has("x-requested-with")) return false;
  const accept = (headers.get("accept") ?? "").trim().toLowerCase();
  return accept === "" || accept.includes("text/html") || accept.includes("*/*");
}

/**
 * The hop reached the authorized origin: the page renders here, in the same response, instead of a
 * second redirect to the clean URL. `headers` are the request headers with the carried language in
 * the cookie, so this render already speaks it; `setCookie` keeps it for the next requests. The
 * markers leave the address bar in the browser (HOP_CLEANUP_SCRIPT). App pages only: Comfy's
 * proxied login pages still get one clean redirect.
 */
export type Landing = { kind: "land"; headers: Headers; setCookie: string | null };

/** Null when the request is not concerned. Never a redirect to the same host, never a loop. */
export function studioOriginGate(request: Request, options: { basePath?: string; config?: StudioOriginConfig } = {}): Response | Landing | null {
  const basePath = options.basePath ?? process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const config = options.config ?? STUDIO_ORIGIN_CONFIG;
  const raw = new URL(request.url);
  const path = basePath && raw.pathname.startsWith(basePath) ? raw.pathname.slice(basePath.length) || "/" : raw.pathname;
  const url = new URL(`${path}${raw.search}`, raw.origin);
  const headers = request.headers;
  const cookies = headers.get("cookie");
  const explicit = cookieValue(cookies, LOCALE_COOKIE);
  const isDocument = isDocumentRequest(headers);
  const decision = gateDecision({
    url,
    host: headers.get("x-forwarded-host") ?? headers.get("host") ?? raw.host,
    method: request.method,
    isDocument,
    hopCookie: cookieValue(cookies, HOP_COOKIE),
    fetchSite: headers.get("sec-fetch-site"),
    fetchUser: headers.get("sec-fetch-user"),
    locale: isLocale(explicit) ? explicit : null,
  }, config);
  if (decision.kind === "pass") return null;
  const noStore = { "cache-control": "no-store" };
  if (decision.kind === "hop") {
    const target = new URL(decision.location);
    target.pathname = withBase(basePath, target.pathname);
    return new Response(null, { status: 307, headers: { ...noStore, location: target.toString(), "set-cookie": `${HOP_COOKIE}=${encodeURIComponent(decision.page)}; Path=/; Max-Age=${HOP_COOKIE_SECONDS}; SameSite=Lax; Secure; HttpOnly` } });
  }
  if (decision.kind === "land" && !isAppPage(url.pathname)) {
    // Comfy's proxied login pages get their clean URL back first, as before.
    const response = new Response(null, { status: 307, headers: { ...noStore, location: new URL(withBase(basePath, decision.location), raw).toString() } });
    if (decision.locale) response.headers.append("set-cookie", localeCookie(decision.locale));
    return response;
  }
  if (decision.kind === "land") {
    const forwarded = new Headers(headers);
    if (!decision.locale) return { kind: "land", headers: forwarded, setCookie: null };
    const others = (cookies ?? "").split(";").map(part => part.trim()).filter(part => part && !part.startsWith(`${LOCALE_COOKIE}=`));
    forwarded.set("cookie", [...others, `${LOCALE_COOKIE}=${decision.locale}`].join("; "));
    return { kind: "land", headers: forwarded, setCookie: localeCookie(decision.locale) };
  }
  const locale = requestLocaleFrom(explicit, headers.get("accept-language"));
  const retry = new URL(decision.retry);
  retry.pathname = withBase(basePath, retry.pathname);
  const html = loopPage({ locale, retry: retry.toString(), home: withBase(basePath, "/"), origin: config.origin, email: contactEmail });
  return new Response(request.method === "HEAD" ? null : html, {
    status: 508,
    headers: { ...noStore, "content-type": "text/html; charset=utf-8", "set-cookie": `${HOP_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly` },
  });
}
