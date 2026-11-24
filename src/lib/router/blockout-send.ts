// One BlockOut job. Confirm is required: a false flag returns before any upload or POST.
// The bill is only X-Comfy-Credits-Used. The Router maximum is never a result.

import type { CostRecord } from "../credits.ts";
import { RenderError } from "../render/client.ts";
import { failView, type FailView } from "../render/fail.ts";
import { creditRoute, type RouterFiles } from "./catalog.ts";
import { blockoutReady } from "./blockout.ts";
import type { HonestQuote } from "./estimate.ts";
import { fitRouterFile } from "./fit.ts";
import { filesForRoute, runRouterJob, uploadRouterFile, type RouterCaller } from "./run.ts";

const TIMEOUT = "Le rendu dépasse la durée permise.";

export interface BlockoutLook {
  url?: string;
  file?: Blob;
}

export interface BlockoutSendInput {
  confirmed: boolean;
  prompt: string;
  seconds: number;
  referenceSeconds: number;
  resolution: string;
  ratio: string;
  guideUrl?: string;
  guideFile?: Blob;
  looks?: readonly BlockoutLook[];
  call: RouterCaller;
  wait?: (ms: number) => Promise<void>;
  now?: () => number;
  onEstimate?: (credits: number) => void;
  onQuote?: (quote: HonestQuote) => void;
  invoices?: readonly CostRecord[];
  onInvoice?: (record: CostRecord) => void;
  onStage?: (stage: "envoi" | "calcul" | "retour") => void;
}

export type BlockoutSendResult =
  | { sent: false }
  | { sent: true; blob: Blob; credits: number | null; invoice: CostRecord | null };

/** What the sheet asks the studio to run. The blobs stay local until sendBlockout uploads them. */
export interface BlockoutRun {
  confirmed: boolean;
  prompt: string;
  seconds: number;
  referenceSeconds: number;
  resolution: string;
  ratio: string;
  guide: Blob;
  looks: readonly Blob[];
  onStage?(stage: "envoi" | "calcul" | "retour"): void;
  onEstimate?(credits: number): void;
}

/**
 * Timeout and a plain refusal keep their own sentence. failView would replace both
 * with a generic network or cloud line. 402 sentences already survive failView.
 */
export function blockoutFailure(error: unknown): FailView {
  const view = failView(error);
  if (!(error instanceof RenderError)) return view;
  if (error.code === "timeout" || error.message === TIMEOUT || error.message.startsWith("Le routeur a refusé ce rendu.")) {
    return { ...view, message: error.message };
  }
  return view;
}

async function httpsUrl(call: RouterCaller, url: string | undefined, file: Blob | undefined, kind: "image" | "video"): Promise<string> {
  if (url?.startsWith("https://")) return url;
  if (!file) throw new RenderError("invalid", kind === "video" ? "https-video" : "https-image");
  return uploadRouterFile(call, await fitRouterFile(file, kind));
}

/** Sends one Seedance reference job, or nothing when the visitor has not confirmed. */
export async function sendBlockout(input: BlockoutSendInput): Promise<BlockoutSendResult> {
  const looks = input.looks ?? [];
  const ready = blockoutReady({
    video: Boolean(input.guideUrl?.startsWith("https://") || input.guideFile),
    looks: looks.length,
    seconds: input.seconds,
    referenceSeconds: input.referenceSeconds,
    resolution: input.resolution,
    ratio: input.ratio,
    confirmed: input.confirmed,
  });
  if (!ready.ok) return { sent: false };
  const route = creditRoute("vid-blockout");
  if (!route) throw new RenderError("failed", "Le routeur a refusé ce rendu. Rien n’a été enregistré.");
  input.onStage?.("envoi");
  const videoUrl = await httpsUrl(input.call, input.guideUrl, input.guideFile, "video");
  const lookUrls: string[] = [];
  for (const look of looks) lookUrls.push(await httpsUrl(input.call, look.url, look.file, "image"));
  const files: RouterFiles = await filesForRoute(route, {
    prompt: input.prompt,
    videoUrl,
    lookUrls,
    seconds: input.seconds,
    referenceSeconds: input.referenceSeconds,
    resolution: input.resolution,
    ratio: input.ratio,
  });
  input.onStage?.("calcul");
  const done = await runRouterJob({
    call: input.call,
    route,
    files,
    wait: input.wait,
    now: input.now,
    onEstimate: input.onEstimate,
    onQuote: input.onQuote,
    invoices: input.invoices,
    onInvoice: input.onInvoice,
  });
  return { sent: true, blob: done.blob, credits: done.credits, invoice: done.invoice };
}
