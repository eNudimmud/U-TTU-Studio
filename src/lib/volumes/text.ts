// The volume step asks the studio's text client for one scene JSON.
// Same Comfy Router call as /studio-agent/chat: the visitor's own credential,
// relayed and never stored, logged, or returned. The body is only the JSON
// contract plus the visitor's words. The chat's knowledge pack is not sent.
// Open-weights mode closes the call before any request, the same gate as the chat.

import { routerChatAllowed } from "../agent/conversation-route.ts";
import {
  ATTEMPT_TIMEOUT_MS,
  MAX_OUTPUT_TOKENS,
  ROUTER_URL,
  ceil1,
  credentialHeaders,
  estimateBody,
  retryable,
} from "../agent/uttu-comfy.ts";
import { OPEN_WEIGHTS_MODE } from "../open-weights.ts";
import type { VolumeScene } from "./schema.ts";

const INSTRUCTIONS = [
  "Place the scene the visitor describes. Reply with one JSON object and no other text.",
  'Shape: {"label":"short title","night":false,"volumes":[{"id":"table-1","name":"Table","kind":"table","shape":"box","pos":[0,0,0],"size":[1,1,1],"rotY":0}]}.',
  "pos is the centre in metres. Things that stand on the floor use y 0. size is width, height, depth, all positive. rotY is radians; walls stay upright. Two people facing each other have rotY half a turn apart. A person may set pose to stand, sit, walk or point.",
  "Always include one ground volume. One volume for each named place, object, or person. Use the words they used for kind.",
  "A correction includes the current scene: change only what they ask, and return the whole scene.",
].join(" ");

export interface VolumeAskDeps {
  fetch?: typeof fetch;
  openWeightsMode?: boolean;
  uuid?: () => string;
}

/** The request this step would send. Short on purpose: not the chat knowledge pack. */
export function volumeRouterBody(text: string, scene: VolumeScene | null) {
  const words = text.trim();
  const content = scene ? `${words}\n\nCURRENT SCENE\n${JSON.stringify(scene)}` : words;
  return {
    instructions: INSTRUCTIONS,
    input: [{ role: "user" as const, content }],
    text: { format: { type: "text" as const } },
    reasoning: { effort: "low" as const },
    max_output_tokens: MAX_OUTPUT_TOKENS,
    store: false,
  };
}

/** « ≈ X crédits estimés » for this exact body. The chat pack ceiling is a different request. */
export function volumeQuote(text: string, scene: VolumeScene | null): number {
  return ceil1(estimateBody(volumeRouterBody(text, scene)).credits);
}

function readOutputText(data: unknown): string {
  const payload = data as { output?: { type?: string; content?: { type?: string; text?: string }[] }[]; output_text?: string };
  let text = "";
  for (const item of payload?.output ?? []) {
    if (item?.type !== "message") continue;
    for (const part of item.content ?? []) if (part?.type === "output_text" && typeof part.text === "string") text += part.text;
  }
  if (!text && typeof payload?.output_text === "string") text = payload.output_text;
  return text.trim();
}

export type VolumeAsk =
  | { ok: true; text: string }
  | { ok: false; reason: "auth" | "closed" | "invalid" | "failed" };

/** One Router call. Nothing is fetched when the route is closed or no credential was relayed. */
export async function askVolumeModel(request: Request, text: string, scene: VolumeScene | null, deps: VolumeAskDeps = {}): Promise<VolumeAsk> {
  if (!routerChatAllowed(deps.openWeightsMode ?? OPEN_WEIGHTS_MODE)) return { ok: false, reason: "closed" };
  const credential = credentialHeaders(request.headers);
  if (!credential) return { ok: false, reason: "auth" };
  const body = JSON.stringify(volumeRouterBody(text, scene));
  const fetchImpl = deps.fetch ?? fetch;
  const idempotency = deps.uuid?.() ?? crypto.randomUUID();
  const init = (): RequestInit => ({
    method: "POST",
    headers: { ...credential, "content-type": "application/json", "idempotency-key": idempotency },
    body,
    signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
    cache: "no-store",
  });
  let response: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetchImpl(ROUTER_URL, init());
    } catch {
      response = null;
      continue;
    }
    const type = response.headers.get("x-comfy-error-type");
    if (response.ok || !retryable(response.status, type)) break;
    if (attempt === 1) break;
    response = null;
  }
  if (!response?.ok) return { ok: false, reason: "failed" };
  let data: unknown;
  try { data = await response.json(); } catch { return { ok: false, reason: "invalid" }; }
  const raw = readOutputText(data);
  if (!raw) return { ok: false, reason: "invalid" };
  return { ok: true, text: raw };
}
