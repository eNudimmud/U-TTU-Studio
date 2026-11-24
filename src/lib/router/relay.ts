// Same-origin relay to Comfy Router (https://api.comfy.org). The visitor's key
// is forwarded and never logged, never stored, and never read from the environment.
// Only model ids the studio builds a body for are accepted.

import { masterVoiceResponse } from "../son/master.ts";
import { creditModels } from "./catalog.ts";
import { estimateCredits } from "./estimate.ts";
import { dataUriToBytes, firstMedia } from "./media.ts";
import { lumaGenerationId } from "./new-tools.ts";
import { ROUTER_AUDIO_MAX, ROUTER_INLINE_MAX } from "./run.ts";
import { ROUTER_BALANCE_PATH } from "./paths.ts";

export const ROUTER_ORIGIN = "https://api.comfy.org";
export const ROUTER_BALANCE_URL = `${ROUTER_ORIGIN}/customers/balance`;
export const ROUTER_UPLOAD_PATH = "/api/router/upload";
const STORAGE_URL = `${ROUTER_ORIGIN}/customers/storage`;
/** Customer read. Comfy's GetCloudSubscriptionStatus. Never a workflow, never a credit charge. */
export const ROUTER_SUBSCRIPTION_PATH = "/api/router/customers/cloud-subscription-status";
export const ROUTER_SUBSCRIPTION_URL = `${ROUTER_ORIGIN}/customers/cloud-subscription-status`;

const ALLOWED = new Set(creditModels());
const MODEL = /^[a-z0-9][a-z0-9._-]{0,80}$/;
const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FORWARD = ["authorization", "x-api-key", "content-type", "accept", "idempotency-key"];

export interface RouterTarget {
  model: string;
  upstream: string;
  pull: boolean;
}

/** Parse /api/router/v2/models/{provider}/{model}[/requests[/{id}[/status|/file]]]. */
export function parseRouterPath(pathname: string): RouterTarget | null {
  const path = pathname.replace(/\/+$/, "");
  const match = /^\/api\/router\/v2\/models\/([^/]+)\/([^/]+)(?:\/requests(?:\/([^/]+)(?:\/(status|file))?)?)?$/.exec(path);
  if (!match) return null;
  const [, provider, model, requestId, tail] = match;
  if (!MODEL.test(provider) || !MODEL.test(model)) return null;
  const id = `${provider}/${model}`;
  if (!ALLOWED.has(id)) return null;
  if (requestId && !REQUEST_ID.test(requestId)) return null;
  if (requestId && !path.includes("/requests/")) return null;
  const suffix = requestId ? `/requests/${requestId}${tail === "status" ? "/status" : ""}` : path.endsWith("/requests") ? "/requests" : "";
  return {
    model: id,
    upstream: `${ROUTER_ORIGIN}/v2/models/${provider}/${model}${suffix}`,
    pull: tail === "file",
  };
}

function clientHeaders(upstream: Response): Headers {
  const headers = new Headers();
  headers.set("cache-control", "no-store");
  const type = upstream.headers.get("content-type");
  if (type) headers.set("content-type", type);
  const error = upstream.headers.get("x-comfy-error-type");
  if (error && /^[a-z0-9._-]{1,64}$/i.test(error)) headers.set("x-comfy-error-type", error.toLowerCase());
  const credits = upstream.headers.get("x-comfy-credits-used");
  if (credits && /^[0-9]+(?:\.[0-9]+)?$/.test(credits)) headers.set("x-comfy-credits-used", credits);
  const retry = upstream.headers.get("retry-after");
  if (retry && /^[0-9]{1,4}$/.test(retry)) headers.set("retry-after", retry);
  return headers;
}

async function pullMedia(payload: unknown, fetchImpl: typeof fetch, headers: Headers): Promise<Response | null> {
  const media = firstMedia(payload);
  if (!media) return null;
  if (media.startsWith("data:")) {
    const decoded = dataUriToBytes(media);
    if (!decoded) return null;
    headers.set("content-type", decoded.mime);
    return new Response(Buffer.from(decoded.bytes), { status: 200, headers });
  }
  if (!media.startsWith("https://")) return null;
  let file: Response;
  try {
    file = await fetchImpl(media, { redirect: "follow", signal: AbortSignal.timeout(120_000) });
  } catch {
    return new Response("Le résultat du modèle est illisible.", { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }
  if (!file.ok) return new Response("Le résultat du modèle est illisible.", { status: 502, headers });
  const type = file.headers.get("content-type");
  if (type) headers.set("content-type", type);
  return new Response(file.body, { status: 200, headers });
}

/** GET /v2/models/{provider}/{model}/openapi.json. The live route answers 401 without a credential. */
export function parseRouterSchemaPath(pathname: string): string | null {
  const match = /^\/api\/router\/v2\/models\/([^/]+)\/([^/]+)\/openapi\.json$/.exec(pathname.replace(/\/+$/, ""));
  if (!match) return null;
  const [, provider, model] = match;
  if (!MODEL.test(provider) || !MODEL.test(model)) return null;
  const id = `${provider}/${model}`;
  if (!ALLOWED.has(id)) return null;
  return `${ROUTER_ORIGIN}/v2/models/${provider}/${model}/openapi.json`;
}

function sameOrigin(request: Request): boolean {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  return !(origin && origin !== url.origin) && request.headers.get("sec-fetch-site") !== "cross-site";
}

function forwardedAuth(request: Request): Headers {
  const headers = new Headers();
  for (const name of FORWARD) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

/**
 * Relay one Router call. `pull` (the /file suffix, or the x-uttu-pull header on a sync call)
 * replaces a JSON result with the media bytes. The visitor key and the sign-in token are
 * forwarded and never written to the log.
 */
export async function relayRouter(request: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  if (!sameOrigin(request)) {
    return new Response("Origine refusée.", { status: 403, headers: { "cache-control": "no-store" } });
  }
  const path = url.pathname.replace(/\/+$/, "");
  if (path === ROUTER_UPLOAD_PATH) return relayStorageUpload(request, fetchImpl);
  if (path === ROUTER_BALANCE_PATH || path === ROUTER_SUBSCRIPTION_PATH) {
    if (request.method !== "GET") return new Response("Méthode refusée.", { status: 405, headers: { allow: "GET", "cache-control": "no-store" } });
    if (path === ROUTER_SUBSCRIPTION_PATH) return relaySubscription(request, fetchImpl);
    return relayGet(ROUTER_BALANCE_URL, request, fetchImpl);
  }
  const schema = parseRouterSchemaPath(url.pathname);
  if (schema) {
    if (request.method !== "GET") return new Response("Méthode refusée.", { status: 405, headers: { allow: "GET", "cache-control": "no-store" } });
    return relayGet(schema, request, fetchImpl);
  }
  const target = parseRouterPath(url.pathname);
  if (!target) return new Response("Modèle refusé.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  if (!["GET", "POST"].includes(request.method)) return new Response("Méthode refusée.", { status: 405, headers: { allow: "GET, POST", "cache-control": "no-store" } });
  if (target.pull && request.method !== "GET") return new Response("Méthode refusée.", { status: 405, headers: { "cache-control": "no-store" } });

  const headers = forwardedAuth(request);
  const hasBody = request.method === "POST";
  let upstream: Response;
  try {
    upstream = await fetchImpl(target.upstream, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
      ...(hasBody ? { duplex: "half" } : {}),
    } as RequestInit);
  } catch {
    return new Response("Le routeur est injoignable.", { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }

  const outHeaders = clientHeaders(upstream);
  const wantPull = target.pull || request.headers.get("x-uttu-pull") === "1";
  const type = upstream.headers.get("content-type") ?? "";
  if (upstream.ok && type.includes("json") && (wantPull || upstream.status === 201)) {
    let payload: unknown;
    try { payload = await upstream.json(); } catch { payload = null; }
    const estimate = estimateHeader(payload);
    if (estimate) outHeaders.set("x-uttu-estimate-credits", estimate);
    const generation = lumaGenerationId(payload);
    if (generation) outHeaders.set("x-uttu-generation-id", generation);
    if (wantPull) {
      const media = await pullMedia(payload, fetchImpl, outHeaders);
      if (media) return masterVoiceResponse(target.model, media);
    }
    return new Response(JSON.stringify(payload ?? {}), { status: upstream.status, headers: outHeaders });
  }
  return masterVoiceResponse(target.model, new Response(upstream.body, { status: upstream.status, headers: outHeaders }));
}

function estimateHeader(payload: unknown): string | null {
  const credits = estimateCredits(payload);
  if (credits === null) return null;
  return String(credits);
}

/** Images, clips, and the BlockOut music types (wav / mp3, including the browser aliases). */
const UPLOAD_TYPE = /^(image\/(jpeg|png|webp)|video\/(mp4|webm)|audio\/(mpeg|mp3|wav|x-wav|wave))$/;
const AUDIO_UPLOAD = /^audio\/(mpeg|mp3|wav|x-wav|wave)$/;

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * The browser cannot PUT to Comfy's signed storage URL (the CORS preflight has no
 * Access-Control-Allow-* headers). This route uploads server-side and returns download_url.
 */
export async function relayStorageUpload(request: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (!sameOrigin(request)) return new Response("Origine refusée.", { status: 403, headers: { "cache-control": "no-store" } });
  if (request.method !== "POST") return new Response("Méthode refusée.", { status: 405, headers: { allow: "POST", "cache-control": "no-store" } });
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!UPLOAD_TYPE.test(type)) return new Response("Fichier refusé.", { status: 415, headers: { "cache-control": "no-store" } });
  const bytes = new Uint8Array(await request.arrayBuffer());
  const cap = AUDIO_UPLOAD.test(type) ? ROUTER_AUDIO_MAX : ROUTER_INLINE_MAX;
  if (!bytes.byteLength || bytes.byteLength > cap) {
    return new Response("Fichier trop lourd.", { status: 413, headers: { "cache-control": "no-store" } });
  }
  const asked = request.headers.get("x-uttu-file-name") ?? "image.jpg";
  const fileName = asked.split(/[/\\]/).pop()?.replace(/[^a-z0-9._-]/gi, "") || "image.jpg";
  const headers = forwardedAuth(request);
  headers.set("content-type", "application/json");
  let ticket: Response;
  try {
    ticket = await fetchImpl(STORAGE_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ file_name: fileName, content_type: type, file_hash: await sha256Hex(bytes) }),
      redirect: "manual",
    });
  } catch {
    return new Response("Le routeur est injoignable.", { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }
  if (!ticket.ok) return new Response(ticket.body, { status: ticket.status, headers: clientHeaders(ticket) });
  const created = await ticket.json() as { upload_url?: unknown; download_url?: unknown };
  if (typeof created.upload_url !== "string" || typeof created.download_url !== "string" || !created.download_url.startsWith("https://")) {
    return new Response("Le stockage n’a pas répondu.", { status: 502, headers: { "cache-control": "no-store" } });
  }
  let put: Response;
  try {
    put = await fetchImpl(created.upload_url, { method: "PUT", headers: { "content-type": type }, body: bytes, redirect: "manual" });
  } catch {
    return new Response("Le stockage est injoignable.", { status: 502, headers: { "cache-control": "no-store" } });
  }
  if (!put.ok && put.status !== 204) return new Response("Le stockage a refusé l’image.", { status: 502, headers: { "cache-control": "no-store" } });
  return new Response(JSON.stringify({ download_url: created.download_url }), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** A visitor with no key is not subscribed. 200, so the browser does not log a 401. */
function notSubscribed(): Response {
  return new Response(JSON.stringify({ is_active: false }), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * Subscription is a free read. No credential: answer closed without calling Comfy.
 * Comfy's 401 and 403 mean the same thing, and are not forwarded: a 401 in the
 * browser is a console error, and the closed screen already treats that answer as not subscribed.
 */
async function relaySubscription(request: Request, fetchImpl: typeof fetch): Promise<Response> {
  const headers = forwardedAuth(request);
  headers.delete("content-type");
  headers.delete("idempotency-key");
  if (!headers.has("authorization") && !headers.has("x-api-key")) return notSubscribed();
  let upstream: Response;
  try {
    upstream = await fetchImpl(ROUTER_SUBSCRIPTION_URL, { method: "GET", headers, redirect: "manual" });
  } catch {
    return new Response("Le routeur est injoignable.", { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }
  if (upstream.status === 401 || upstream.status === 403) {
    await upstream.body?.cancel().catch(() => {});
    return notSubscribed();
  }
  const out = clientHeaders(upstream);
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

/** A GET that only forwards the visitor's Bearer token or API key. Nothing from the request is logged. */
async function relayGet(upstreamUrl: string, request: Request, fetchImpl: typeof fetch): Promise<Response> {
  const headers = forwardedAuth(request);
  headers.delete("content-type");
  headers.delete("idempotency-key");
  let upstream: Response;
  try {
    upstream = await fetchImpl(upstreamUrl, { method: "GET", headers, redirect: "manual" });
  } catch {
    return new Response("Le routeur est injoignable.", { status: 502, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }
  const out = clientHeaders(upstream);
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
