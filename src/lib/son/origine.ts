// Next rewrites request.url to localhost even when the visitor used 127.0.0.1.
// Compare the browser Origin with the Host header the visitor actually sent.

/** True for a same-site browser call, and for a client that sends no Origin. */
export function origineAcceptee(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  if (originHost === new URL(request.url).host) return true;
  const forwarded = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0]?.trim() ?? "";
  return forwarded.length > 0 && originHost === forwarded;
}
