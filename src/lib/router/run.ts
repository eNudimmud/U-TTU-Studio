// Submit one Router job through the studio relay and return the media bytes.
// Comfy stays mocked in tests: this module only talks to the fetch it is given.

import { RenderError } from "../render/client.ts";
import { INSUFFICIENT_CREDITS_MESSAGE, isSubscriptionRequiredType, SUBSCRIPTION_REQUIRED_MESSAGE } from "../render/subscription-required.ts";
import { creditRoute, quickImageFallback, type CreditRoute, type RouterFiles } from "./catalog.ts";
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

export async function filesForRoute(route: CreditRoute, source: { prompt: string; aspect?: "horizontal" | "vertical"; ratio?: string; images?: Blob[]; video?: Blob | null; audio?: Blob | null; seconds?: number; transparent?: boolean }): Promise<RouterFiles> {
  const needsImage = ["ret-modifier", "ret-elargir", "ret-detourer", "ret-finaliser", "dec-saison", "vid-kling", "vid-seedance", "vid-wan", "vid-h3max"].includes(route.tool);
  const needsVideo = route.tool === "vid-finaliser" || route.tool === "vid-restyle" || route.tool === "vid-recadrer" || route.tool === "vid-levres";
  const needsAudio = route.tool === "vid-levres";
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
  let videoUrl: string | undefined;
  if (needsVideo) {
    if (!source.video) throw new RenderError("invalid", "Il manque une vidéo. Rien n’a été envoyé.");
    try {
      const encoded = await encodeFile(source.video, "video", VIDEO_MAX);
      video = encoded.base64;
      videoUrl = encoded.dataUrl;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  }
  let audioUrl: string | undefined;
  if (needsAudio) {
    if (!source.audio) throw new RenderError("invalid", "Il manque un son. Rien n’a été envoyé.");
    try {
      audioUrl = (await encodeFile(source.audio, "audio", VIDEO_MAX)).dataUrl;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  }
  return {
    prompt: source.prompt,
    aspect: source.aspect === "vertical" ? "vertical" : "horizontal",
    ratio: source.ratio,
    image, video, videoUrl, audioUrl,
    seconds: source.seconds,
    transparent: source.transparent,
  };
}

export async function runRouterJob(options: {
  call: RouterCaller;
  route: CreditRoute;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  /** Fired with estimate.credits as soon as the submit body has it, before the wait. */
  onEstimate?: (credits: number) => void;
}): Promise<{ blob: Blob; credits: number | null }> {
  const { call, route, files } = options;
  const wait = options.wait ?? sleep;
  const now = options.now ?? Date.now;
  const body = JSON.stringify(route.build(files));
  const idempotency = crypto.randomUUID();
  let quoted: number | null = null;
  const note = (credits: number | null) => { if (credits === null || quoted !== null) return; quoted = credits; options.onEstimate?.(credits); };
  if (route.delivery === "sync") {
    const response = await call(`/v2/models/${route.model}`, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": idempotency, "x-uttu-pull": "1" },
      body,
    });
    if (!response.ok) throwRouter(response.status, await errorTypeOf(response));
    const credits = readCredits(response);
    note(credits);
    return { blob: await response.blob(), credits };
  }
  const submitted = await call(`/v2/models/${route.model}/requests`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": idempotency },
    body,
  });
  if (!submitted.ok) throwRouter(submitted.status, await errorTypeOf(submitted));
  const created = await submitted.json() as { request_id?: unknown };
  note(estimateCredits(created) ?? readCredits(submitted));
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
  return { blob, credits: readCredits(file) ?? quoted };
}

function readCredits(response: Response): number | null {
  const raw = response.headers.get("x-comfy-credits-used") ?? response.headers.get("x-uttu-estimate-credits");
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function routeForTool(toolId: string): CreditRoute | null {
  return creditRoute(toolId);
}

/** One line when Quick image leaves Luma for the synchronous GPT Image 2 call. */
export const QUICK_FALLBACK_LINE = "Luma n’a pas répondu. L’image continue sur le modèle rapide, ≈ 1,5 crédits estimés.";

/** Credits from a Router submit body: `estimate.credits`, else USD amount × 211. */
export function estimateCredits(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as { estimate?: { credits?: unknown; amount?: unknown } };
  const credits = Number(row.estimate?.credits);
  if (Number.isFinite(credits) && credits >= 0) return Math.round(credits * 100) / 100;
  const usd = Number(row.estimate?.amount);
  if (Number.isFinite(usd) && usd >= 0) return Math.round(usd * 211 * 100) / 100;
  return null;
}

/**
 * Quick image tries Luma, then, only on provider_error, the synchronous GPT Image 2
 * call. The fallback line is delivered before that second request.
 */
export async function runQuickImage(options: {
  call: RouterCaller;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  onFallback?: () => void | Promise<void>;
  onEstimate?: (credits: number) => void;
}): Promise<{ blob: Blob; credits: number | null; fellBack: boolean }> {
  const luma = creditRoute("img-luma");
  const gpt = quickImageFallback();
  if (!luma || !gpt) throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
  try {
    const done = await runRouterJob({ call: options.call, route: luma, files: options.files, wait: options.wait, now: options.now, onEstimate: options.onEstimate });
    return { ...done, fellBack: false };
  } catch (error) {
    if (!(error instanceof RenderError) || error.message !== PROVIDER_ERROR_MESSAGE) throw error;
    await options.onFallback?.();
    const done = await runRouterJob({
      call: options.call,
      route: gpt,
      files: { prompt: options.files.prompt, aspect: options.files.aspect },
      wait: options.wait,
      now: options.now,
      onEstimate: options.onEstimate,
    });
    return { ...done, fellBack: true };
  }
}
