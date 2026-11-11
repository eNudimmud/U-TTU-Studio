// Submit one Router job through the studio relay and return the media bytes.
// Comfy stays mocked in tests: this module only talks to the fetch it is given.

import { RenderError } from "../render/client.ts";
import { INSUFFICIENT_CREDITS_MESSAGE, isSubscriptionRequiredType, SUBSCRIPTION_REQUIRED_MESSAGE } from "../render/subscription-required.ts";
import { creditRoute, type CreditRoute, type RouterFiles } from "./catalog.ts";
import { encodeFile } from "./media.ts";

const IMAGE_MAX = 8_000_000;
const VIDEO_MAX = 12_000_000;
const WAIT_CAP_MS = 10 * 60 * 1000;

export const FILE_TOO_LARGE = "Ce fichier est trop lourd pour un envoi par crédits. Rien n’a été envoyé.";
/** HTTP 502 provider_error: the model failed, the tool is not removed, and the owner’s check billed nothing. */
export const PROVIDER_ERROR_MESSAGE = "Le modèle n’a pas répondu cette fois. Rien n’a été facturé. L’outil reste disponible : réessaie.";
/** HTTP 400 invalid_input: the body missed what the model requires. Nothing was sent. */
export const INVALID_INPUT_MESSAGE = "Cette demande ne correspond pas à ce que le modèle accepte. Rien n’a été envoyé. L’outil reste disponible.";

export interface RouterCaller {
  (path: string, init?: RequestInit): Promise<Response>;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function throwRouter(status: number, errorType: string): never {
  if (status === 402 && isSubscriptionRequiredType(errorType)) throw new RenderError("subscription", SUBSCRIPTION_REQUIRED_MESSAGE);
  if (status === 402 && (errorType === "insufficient_credits" || errorType === "insufficient_balance")) {
    throw new RenderError("credits", INSUFFICIENT_CREDITS_MESSAGE);
  }
  if (status === 401 || status === 403) throw new RenderError("auth", "Le compte de rendu refuse la connexion. Reconnecte-toi.");
  if (errorType === "insufficient_credits") throw new RenderError("credits", INSUFFICIENT_CREDITS_MESSAGE);
  if (errorType === "provider_error" || status === 502) throw new RenderError("failed", PROVIDER_ERROR_MESSAGE);
  if (errorType === "invalid_input" || status === 400 || status === 422) throw new RenderError("invalid", INVALID_INPUT_MESSAGE);
  throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
}

async function errorTypeOf(response: Response): Promise<string> {
  const header = response.headers.get("x-comfy-error-type") ?? "";
  if (header) return header.toLowerCase();
  try {
    const body = await response.clone().json() as { error_type?: unknown };
    if (typeof body?.error_type === "string") return body.error_type.toLowerCase();
  } catch { /* no json */ }
  return "";
}

export async function filesForRoute(route: CreditRoute, source: { prompt: string; aspect?: "horizontal" | "vertical"; images?: Blob[]; video?: Blob | null; seconds?: number }): Promise<RouterFiles> {
  const needsImage = ["ret-modifier", "ret-elargir", "ret-detourer", "ret-finaliser", "dec-saison", "vid-kling", "vid-seedance", "vid-wan", "vid-h3max"].includes(route.tool);
  const needsVideo = route.tool === "vid-finaliser" || route.tool === "vid-restyle";
  let image: string | undefined;
  if (source.images?.[0]) {
    try {
      image = (await encodeFile(source.images[0], "image", IMAGE_MAX)).base64;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  } else if (needsImage && route.tool !== "vid-kling" && route.tool !== "vid-seedance" && route.tool !== "vid-h3max") {
    throw new RenderError("invalid", "Il manque une image. Rien n’a été envoyé.");
  }
  let video: string | undefined;
  if (needsVideo) {
    if (!source.video) throw new RenderError("invalid", "Il manque une vidéo. Rien n’a été envoyé.");
    try {
      video = (await encodeFile(source.video, "video", VIDEO_MAX)).base64;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  }
  return { prompt: source.prompt, aspect: source.aspect === "vertical" ? "vertical" : "horizontal", image, video, seconds: source.seconds };
}

export async function runRouterJob(options: {
  call: RouterCaller;
  route: CreditRoute;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
}): Promise<{ blob: Blob; credits: number | null }> {
  const { call, route, files } = options;
  const wait = options.wait ?? sleep;
  const now = options.now ?? Date.now;
  const body = JSON.stringify(route.build(files));
  const idempotency = crypto.randomUUID();
  if (route.delivery === "sync") {
    const response = await call(`/v2/models/${route.model}`, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": idempotency, "x-uttu-pull": "1" },
      body,
    });
    if (!response.ok) throwRouter(response.status, await errorTypeOf(response));
    return { blob: await response.blob(), credits: readCredits(response) };
  }
  const submitted = await call(`/v2/models/${route.model}/requests`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": idempotency },
    body,
  });
  if (!submitted.ok) throwRouter(submitted.status, await errorTypeOf(submitted));
  const created = await submitted.json() as { request_id?: unknown };
  if (typeof created.request_id !== "string" || !created.request_id) throw new RenderError("failed", "Le routeur n’a pas donné de numéro de rendu.");
  const started = now();
  let requestId = created.request_id;
  for (;;) {
    if (now() - started > WAIT_CAP_MS) throw new RenderError("timeout", "Le rendu dépasse la durée permise.");
    const status = await call(`/v2/models/${route.model}/requests/${requestId}/status`);
    if (!status.ok) throwRouter(status.status, await errorTypeOf(status));
    const row = await status.json() as { status?: unknown; error_type?: unknown };
    const state = typeof row.status === "string" ? row.status : "";
    const failure = typeof row.error_type === "string" ? row.error_type : "";
    if (failure && state !== "IN_QUEUE" && state !== "IN_PROGRESS") {
      throwRouter(failure === "insufficient_credits" ? 402 : failure === "provider_error" ? 502 : 400, failure);
    }
    if (state === "COMPLETED") break;
    if (state && state !== "IN_QUEUE" && state !== "IN_PROGRESS") throw new RenderError("failed", PROVIDER_ERROR_MESSAGE);
    const retry = Number(status.headers.get("retry-after"));
    await wait(Number.isFinite(retry) && retry > 0 ? Math.min(retry, 15) * 1000 : 2000);
  }
  const file = await call(`/v2/models/${route.model}/requests/${requestId}/file`);
  if (!file.ok) throwRouter(file.status, await errorTypeOf(file));
  const blob = await file.blob();
  if (!blob.size) throw new RenderError("empty", "Le rendu est fini, mais aucun fichier n’est sorti.");
  return { blob, credits: readCredits(file) };
}

function readCredits(response: Response): number | null {
  const raw = response.headers.get("x-comfy-credits-used");
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function routeForTool(toolId: string): CreditRoute | null {
  return creditRoute(toolId);
}
