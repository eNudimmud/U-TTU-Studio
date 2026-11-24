// Submit one Router job through the studio relay and return the media bytes.
// Comfy stays mocked in tests: this module only talks to the fetch it is given.

import { RenderError } from "../render/client.ts";
import { INSUFFICIENT_CREDITS_MESSAGE, isSubscriptionRequiredType, SUBSCRIPTION_REQUIRED_MESSAGE } from "../render/subscription-required.ts";
import { creditRoute, quickImageFallback, type CreditRoute, type RouterFiles } from "./catalog.ts";
import { AVATAR_MAX_SECONDS, AVATAR_MIN_SECONDS, EXTEND_540_CREDITS, seedClipBody } from "./new-tools.ts";
import { HTTPS_STILLS, HTTPS_VIDEOS, SECOND_STILLS, describeStillBody, readGeminiText } from "./nov15.ts";
import { estimateCredits, honestQuote, priceProfile, type HonestQuote, type PriceFacts } from "./estimate.ts";
import type { CostRecord } from "../credits.ts";
import { CONTENT_POLICY_MESSAGE, FILE_TOO_LARGE, NOT_ENABLED_MESSAGE, readErrorType, routerHttpFailure } from "./errors.ts";
import { encodeFile } from "./media.ts";

export { estimateCredits } from "./estimate.ts";
export { CONTENT_POLICY_MESSAGE, FILE_TOO_LARGE, NOT_ENABLED_MESSAGE } from "./errors.ts";

/** Raw bytes that still fit a Vercel request after base64 (about 4/3) and a little JSON. */
export const ROUTER_INLINE_MAX = 3_200_000;
/**
 * Raw audio through the upload route. It is not base64, so the cap is the
 * platform body (about 4.5 MB), not the 3.2 MB inline budget. BytePlus allows
 * 15 MB. A 30 s stereo WAV is about 5 MB and stays above this cap.
 */
export const ROUTER_AUDIO_MAX = 4_400_000;
const WAIT_CAP_MS = 10 * 60 * 1000;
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
  const named = routerHttpFailure(status, errorType);
  if (named) throw new RenderError(named.code, named.message);
  if (status === 402 && isSubscriptionRequiredType(errorType)) throw new RenderError("subscription", SUBSCRIPTION_REQUIRED_MESSAGE);
  if (status === 402 && (errorType === "insufficient_credits" || errorType === "insufficient_balance")) {
    throw new RenderError("credits", INSUFFICIENT_CREDITS_MESSAGE);
  }
  if (status === 401 || status === 403) throw new RenderError("auth", "Le compte de rendu refuse la connexion. Reconnecte-toi.");
  if (errorType === "insufficient_credits") throw new RenderError("credits", INSUFFICIENT_CREDITS_MESSAGE);
  if (errorType === "provider_error" || status === 502) throw new RenderError("failed", PROVIDER_ERROR_MESSAGE);
  if (errorType === "invalid_input" || status === 400 || status === 422) throw new RenderError("invalid", INVALID_INPUT_MESSAGE);
  if (status === 402) throw new RenderError("failed", "Comfy a refusé la requête (HTTP 402). La cause exacte n'a pas été transmise ; un manque de crédits n'est pas confirmé.");
  throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
}

async function errorTypeOf(response: Response): Promise<string> {
  return readErrorType(response);
}

const IMAGE_TOOLS = new Set(["prod-seedream", "color-seedream", "sheet-seedream", "thumb-seedream", "ret-modifier", "ret-elargir", "ret-detourer", "ret-finaliser", "dec-saison", "vid-kling", "vid-seedance", "vid-wan", "vid-h3max", "ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "vid-avatar", "ret-effacer-masque", "ret-ajouter", "ret-remplacer-objet", "ret-recolorier", "ret-restaurer", "cast-essayage", "dec-croquis", "dec-style", "dec-transfert", "3d-point", "vid-omni", "vid-fond-remplacer"]);
const HTTPS_IMAGE = HTTPS_STILLS;
const SECOND_IMAGE = SECOND_STILLS;
const VIDEO_HTTPS = HTTPS_VIDEOS;

export async function filesForRoute(route: CreditRoute, source: { prompt: string; aspect?: "horizontal" | "vertical"; ratio?: string; images?: Blob[]; video?: Blob | null; audio?: Blob | null; imageUrl?: string; image2Url?: string; videoUrl?: string; audioUrl?: string; seconds?: number; referenceSeconds?: number; resolution?: string; transparent?: boolean; sourceHeight?: number; mask?: Blob | null; maskUrl?: string; lightType?: string; lightDirection?: string; controlStrength?: number; generationId?: string; selectPrompt?: string; fidelity?: number; changeStrength?: number; background?: string; lastImage?: Blob | null; lookUrls?: string[] }): Promise<RouterFiles> {
  const needsImage = IMAGE_TOOLS.has(route.tool);
  // A continuation sends a generation id or a last frame; the original stays local.
  const needsVideo = route.tool === "vid-finaliser" || route.tool === "vid-restyle" || route.tool === "vid-recadrer" || route.tool === "vid-levres" || route.tool === "vid-levres-sync" || VIDEO_HTTPS.has(route.tool);
  const needsAudio = route.tool === "vid-levres" || route.tool === "vid-levres-sync" || route.tool === "vid-avatar";
  if (route.tool === "vid-avatar" && (!Number.isFinite(source.seconds) || !source.seconds)) {
    throw new RenderError("invalid", "audio-duration");
  }
  if (route.tool === "vid-avatar" && source.seconds && (source.seconds < AVATAR_MIN_SECONDS || source.seconds > AVATAR_MAX_SECONDS)) {
    throw new RenderError("invalid", source.seconds < AVATAR_MIN_SECONDS ? "short-audio" : "long-audio");
  }
  let image: string | undefined;
  let mime: string | undefined;
  const imageUrl = source.imageUrl?.startsWith("https://") ? source.imageUrl : undefined;
  if (!imageUrl && source.images?.[0]) {
    try {
      const encoded = await encodeFile(source.images[0], "image", ROUTER_INLINE_MAX);
      image = encoded.base64;
      mime = encoded.mime;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  } else if (!imageUrl && needsImage && route.tool !== "vid-kling" && route.tool !== "vid-seedance" && route.tool !== "vid-h3max") {
    throw new RenderError("invalid", "Il manque une image. Rien n’a été envoyé.");
  }
  let video: string | undefined;
  let videoUrl: string | undefined = source.videoUrl?.startsWith("https://") ? source.videoUrl : undefined;
  if (!videoUrl && needsVideo) {
    if (VIDEO_HTTPS.has(route.tool)) throw new RenderError("invalid", source.video ? "https-video" : "Il manque une vidéo. Rien n’a été envoyé.");
    if (!source.video) throw new RenderError("invalid", "Il manque une vidéo. Rien n’a été envoyé.");
    try {
      const encoded = await encodeFile(source.video, "video", ROUTER_INLINE_MAX);
      video = encoded.base64;
      videoUrl = encoded.dataUrl;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  } else if (videoUrl && source.video && source.video.size <= ROUTER_INLINE_MAX) {
    try {
      video = (await encodeFile(source.video, "video", ROUTER_INLINE_MAX)).base64;
    } catch { /* The https URL is enough when the bytes will not fit. */ }
  }
  let audioUrl: string | undefined;
  let sound: string | undefined;
  if (needsAudio) {
    if (!source.audio) throw new RenderError("invalid", "Il manque un son. Rien n’a été envoyé.");
    try {
      const encoded = await encodeFile(source.audio, "audio", ROUTER_INLINE_MAX);
      audioUrl = encoded.dataUrl;
      if (route.tool === "vid-avatar") sound = encoded.base64;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  }
  let mask: string | undefined;
  if (route.tool === "ret-remplir" || route.tool === "ret-effacer-masque") {
    if (!source.mask) throw new RenderError("invalid", "empty-mask");
    try { mask = (await encodeFile(source.mask, "image", ROUTER_INLINE_MAX)).base64; }
    catch { throw new RenderError("invalid", FILE_TOO_LARGE); }
  }
  let refImage: string | undefined;
  let image2: string | undefined;
  let image2Mime: string | undefined;
  if (route.tool === "dec-fond" && source.images && source.images.length > 1) {
    try { refImage = (await encodeFile(source.images[1], "image", ROUTER_INLINE_MAX)).base64; }
    catch { throw new RenderError("invalid", FILE_TOO_LARGE); }
  }
  if (route.tool === "cast-essayage" || route.tool === "prod-seedream") {
    if (!source.images?.[1]) throw new RenderError("invalid", "Il manque une image. Rien n’a été envoyé.");
    try { const encoded = await encodeFile(source.images[1], "image", ROUTER_INLINE_MAX); image2 = encoded.base64; image2Mime = encoded.mime; }
    catch { throw new RenderError("invalid", FILE_TOO_LARGE); }
  }
  if (SECOND_IMAGE.has(route.tool) && route.tool !== "cast-essayage" && !source.image2Url?.startsWith("https://")) {
    throw new RenderError("invalid", "https-image");
  }
  const image2Url = source.image2Url?.startsWith("https://") ? source.image2Url : undefined;
  if ((route.tool === "dec-structure" || HTTPS_IMAGE.has(route.tool)) && !imageUrl?.startsWith("https://")) {
    throw new RenderError("invalid", "https-image");
  }
  if (VIDEO_HTTPS.has(route.tool) && !videoUrl?.startsWith("https://")) {
    throw new RenderError("invalid", "https-video");
  }
  const maskUrl = source.maskUrl?.startsWith("https://") ? source.maskUrl : undefined;
  if (route.tool === "vid-effacer-video" && !maskUrl) throw new RenderError("invalid", "empty-mask");
  let lastImage: string | undefined;
  let lastMime: string | undefined;
  if (source.lastImage) {
    try {
      const encoded = await encodeFile(source.lastImage, "image", ROUTER_INLINE_MAX);
      lastImage = encoded.base64;
      lastMime = encoded.mime;
    } catch {
      throw new RenderError("invalid", FILE_TOO_LARGE);
    }
  }
  let lookUrls: string[] | undefined;
  let blockoutAudio: string | undefined;
  if (route.tool === "vid-blockout") {
    const urls = source.lookUrls ?? [];
    if (urls.length > 4) throw new RenderError("invalid", "look-refs");
    if (urls.some(url => !url.startsWith("https://"))) throw new RenderError("invalid", "https-image");
    if ((source.images?.length ?? 0) > 0) throw new RenderError("invalid", "https-image");
    if (source.audioUrl && !source.audioUrl.startsWith("https://")) throw new RenderError("invalid", "https-audio");
    lookUrls = urls;
    blockoutAudio = source.audioUrl?.startsWith("https://") ? source.audioUrl : undefined;
  }
  if (route.tool === "vid-veo" && lastImage && !image) throw new RenderError("invalid", "Il manque une image. Rien n’a été envoyé.");
  if (route.tool === "vid-continuer" && !source.generationId && !image) {
    throw new RenderError("invalid", "Il manque une image. Rien n’a été envoyé.");
  }
  return {
    prompt: source.prompt,
    aspect: source.aspect === "vertical" ? "vertical" : "horizontal",
    ratio: source.ratio,
    image, imageUrl, image2, image2Mime, image2Url, mime, video, videoUrl, audioUrl: blockoutAudio ?? audioUrl, sound, mask, maskUrl, refImage,
    lastImage, lastMime, selectPrompt: source.selectPrompt, fidelity: source.fidelity, changeStrength: source.changeStrength, background: source.background,
    lightType: source.lightType, lightDirection: source.lightDirection, controlStrength: source.controlStrength,
    generationId: source.generationId,
    seconds: source.seconds,
    referenceSeconds: source.referenceSeconds,
    resolution: source.resolution,
    transparent: source.transparent,
    sourceHeight: source.sourceHeight,
    lookUrls,
  };
}

export async function runRouterJob(options: {
  call: RouterCaller;
  route: CreditRoute;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  /** The one number on screen. Never the Router maximum of a range. */
  onEstimate?: (credits: number) => void;
  /** Basis, ceiling, and the out-of-date flag. A stale quote does not call onEstimate. */
  onQuote?: (quote: HonestQuote) => void;
  /** Last invoices for this browser. Calibration only. Never a balance delta. */
  invoices?: readonly CostRecord[];
  /** Fired when the file response carries X-Comfy-Credits-Used next to the shown estimate. */
  onInvoice?: (record: CostRecord) => void;
}): Promise<{ blob: Blob; credits: number | null; generationId: string | null; invoice: CostRecord | null }> {
  const { call, route, files } = options;
  const wait = options.wait ?? sleep;
  const now = options.now ?? Date.now;
  const body = JSON.stringify(route.build(files));
  const idempotency = crypto.randomUUID();
  const facts = quoteFacts(route, files);
  let quoted: number | null = null;
  let shownPrecise: number | null = null;
  let displayed: number | null = null;
  const note = (credits: number | null, precise: number | null = credits) => {
    if (credits === null || quoted !== null) return;
    quoted = credits;
    shownPrecise = precise;
    displayed = credits;
    options.onEstimate?.(credits);
  };
  const show = (payload: unknown) => {
    const quote = honestQuote(payload, facts, options.invoices ?? []);
    if (quote?.stale) {
      options.onQuote?.(quote);
      return;
    }
    if (quote) {
      options.onQuote?.(quote);
      note(quote.displayed, quote.credits);
      return;
    }
    note(estimateCredits(payload));
  };
  const invoiceFrom = (billed: number | null): CostRecord | null => {
    if (billed === null || shownPrecise === null || displayed === null) return null;
    const record: CostRecord = {
      profile: priceProfile(facts),
      credits: billed,
      shown: shownPrecise,
      displayed,
      gpuSeconds: null,
      at: new Date().toISOString(),
      model: route.model,
    };
    options.onInvoice?.(record);
    return record;
  };
  if (route.delivery === "sync") {
    const response = await call(`/v2/models/${route.model}`, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": idempotency, "x-uttu-pull": "1" },
      body,
    });
    if (!response.ok) throwRouter(response.status, await errorTypeOf(response));
    const billed = readBilled(response);
    note(billed);
    const blob = await response.blob();
    if (!blob.size) throw new RenderError("empty", "Le rendu est fini, mais aucun fichier n’est sorti.");
    return { blob, credits: billed, generationId: response.headers.get("x-uttu-generation-id") || null, invoice: invoiceFrom(billed) };
  }
  const submitted = await call(`/v2/models/${route.model}/requests`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": idempotency },
    body,
  });
  if (!submitted.ok) throwRouter(submitted.status, await errorTypeOf(submitted));
  const created = await submitted.json() as { request_id?: unknown };
  show(created);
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
  const generationId = file.headers.get("x-uttu-generation-id");
  const billed = readBilled(file);
  return { blob, credits: billed, generationId: generationId && generationId.length > 8 ? generationId : null, invoice: invoiceFrom(billed) };
}

/**
 * Continue a shot. A Luma generation extends directly. Any other clip first becomes a 360p
 * Luma seed from its last frame, then that id is extended at 540p. The caller must
 * join the new frames to the original: the provider never received that original.
 */
export async function runContinueShot(options: {
  call: RouterCaller;
  route: CreditRoute;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  onEstimate?: (credits: number) => void;
  onQuote?: (quote: HonestQuote) => void;
  invoices?: readonly CostRecord[];
  onInvoice?: (record: CostRecord) => void;
}): Promise<{ blob: Blob; credits: number | null; generationId: string | null; seedBlob?: Blob; invoice: CostRecord | null }> {
  const { call, route, files } = options;
  if (files.generationId) {
    return runRouterJob({ ...options, route, files: { ...files, image: undefined } });
  }
  const seed = await runRouterJob({
    ...options,
    route: { ...route, build: seedClipBody },
    files,
    onEstimate: credits => options.onEstimate?.(Math.round((credits + EXTEND_540_CREDITS) * 100) / 100),
  });
  if (!seed.generationId) throw new RenderError("failed", "Le routeur n’a pas donné de numéro de rendu.");
  const extended = await runRouterJob({
    ...options,
    route,
    files: { ...files, generationId: seed.generationId, image: undefined },
    onEstimate: undefined,
  });
  const credits = (seed.credits ?? 0) + (extended.credits ?? 0);
  return { blob: extended.blob, credits: credits > 0 ? Math.round(credits * 100) / 100 : extended.credits ?? seed.credits, generationId: extended.generationId, seedBlob: seed.blob, invoice: extended.invoice ?? seed.invoice };
}

/** The provider's bill. The estimate header is not a bill, and a balance delta is not one either. */
function readBilled(response: Response): number | null {
  const raw = response.headers.get("x-comfy-credits-used");
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function quoteFacts(route: CreditRoute, files: RouterFiles): PriceFacts {
  const hasVideo = Boolean(files.video || files.videoUrl);
  return {
    model: route.model,
    outputSeconds: files.seconds,
    referenceSeconds: files.referenceSeconds ?? (hasVideo ? undefined : 0),
    resolution: files.resolution,
    ratio: files.ratio ?? (files.aspect === "vertical" ? "9:16" : "16:9"),
    imageCount: [files.image, files.imageUrl, files.image2, files.image2Url, files.lastImage].filter(Boolean).length + (files.lookUrls?.length ?? 0),
  };
}

const UPLOAD_NAME: Record<string, string> = {
  "image/png": "image.png",
  "image/webp": "image.webp",
  "image/jpeg": "image.jpg",
  "video/mp4": "clip.mp4",
  "video/webm": "clip.webm",
  "audio/mpeg": "track.mp3",
  "audio/mp3": "track.mp3",
  "audio/wav": "track.wav",
  "audio/x-wav": "track.wav",
  "audio/wave": "track.wav",
};

/** Uploads an image or a short clip through the studio relay. The browser cannot PUT the signed URL itself. */
export async function uploadRouterFile(call: RouterCaller, file: Blob): Promise<string> {
  const type = UPLOAD_NAME[file.type]
    ? (file.type === "audio/mp3" ? "audio/mpeg" : file.type === "audio/x-wav" || file.type === "audio/wave" ? "audio/wav" : file.type)
    : file.type.startsWith("video/") ? "video/mp4" : "image/jpeg";
  const response = await call("/upload", {
    method: "POST",
    headers: { "content-type": type, "x-uttu-file-name": UPLOAD_NAME[type] ?? "image.jpg" },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throwRouter(response.status, await errorTypeOf(response));
  const body = await response.json() as { download_url?: unknown };
  if (typeof body.download_url !== "string" || !body.download_url.startsWith("https://")) {
    throw new RenderError("failed", "Le stockage n’a pas répondu.");
  }
  return body.download_url;
}

/** Uploads an image through the studio relay. The browser cannot PUT the signed URL itself. */
export async function uploadRouterImage(call: RouterCaller, file: Blob): Promise<string> {
  return uploadRouterFile(call, file);
}

/** Uttu describes one still. The call is synchronous and is not pulled as a file: the answer is text. */
export async function runDescribeStill(call: RouterCaller, imageBase64: string, mime = "image/jpeg"): Promise<{ text: string; credits: number | null }> {
  const route = creditRoute("uttu-decrire");
  if (!route) throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
  const response = await call(`/v2/models/${route.model}`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
    body: JSON.stringify(describeStillBody(imageBase64, mime)),
  });
  if (!response.ok) throwRouter(response.status, await errorTypeOf(response));
  let payload: unknown = null;
  try { payload = await response.json(); } catch { payload = null; }
  const text = readGeminiText(payload);
  if (!text) throw new RenderError("empty", "Le rendu est fini, mais aucun fichier n’est sorti.");
  return { text, credits: readBilled(response) };
}

export function routeForTool(toolId: string): CreditRoute | null {
  return creditRoute(toolId);
}

/**
 * Quick image is the synchronous GPT Image 2 call. Luma photon-flash-1 is not tried:
 * its render answers provider_error, so the fallback used to run on every send.
 */
export async function runQuickImage(options: {
  call: RouterCaller;
  files: RouterFiles;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  onFallback?: () => void | Promise<void>;
  onEstimate?: (credits: number) => void;
}): Promise<{ blob: Blob; credits: number | null; fellBack: boolean }> {
  const gpt = quickImageFallback();
  if (!gpt) throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
  const done = await runRouterJob({
    call: options.call,
    route: gpt,
    files: { prompt: options.files.prompt, aspect: options.files.aspect, ratio: options.files.ratio },
    wait: options.wait,
    now: options.now,
    onEstimate: options.onEstimate,
  });
  return { ...done, fellBack: false };
}
