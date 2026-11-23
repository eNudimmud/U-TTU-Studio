// Artistic reading on Comfy Router (GPT-6 Luna, credits only), the same call as a
// conversation: one POST, one retry with the same Idempotency-Key, the conversation
// timeout. Comfy Cloud stays the fallback for an account that needs a subscription.

import {
  ATTEMPT_TIMEOUT_MS, CHARS_PER_TOKEN, MAX_OUTPUT_TOKENS, ROUTER_URL, billedHeaderCredits, ceil1, creditsFor, credentialHeaders, mapRouterError, retryable, usageCredits,
  type AgentErrorCode,
} from "../agent/uttu-comfy.ts";
import { isSubscriptionRequiredType } from "../render/subscription-required.ts";
import { readLedger, writeLedger, type Reservation } from "../cinema/spend-ledger.ts";
import type { StorageLike } from "../cinema/types.ts";
import { DIRECTION_SYSTEM, clipDirectionUser, maxDirectionUser } from "./direction-schema.ts";

export { DIRECTION_SYSTEM };

export interface DirectionRouterOutcome {
  ok: boolean;
  text: string | null;
  code: AgentErrorCode | "ok";
  /** A request left. Router may have billed it even when the answer never came back. */
  billed: boolean;
  credits: number | null;
  measured: boolean;
  idempotency: string;
  /** The account needs a Cloud subscription. The caller may try the Qwen graph. */
  cloudFallback: boolean;
}

export interface DirectionRouterDeps {
  fetch: typeof fetch;
  credential: Record<string, string>;
  uuid(): string;
  /** Defaults to the conversation timeout (`ATTEMPT_TIMEOUT_MS`, 25 s). */
  timeoutMs?: number;
}

/**
 * The Responses body for one reading. Same fields as a conversation (`routerBody`):
 * the model stays in the URL. Naming it again is a 422 `invalid_input`.
 */
export function directionRouterBody(system: string, user: string) {
  return {
    instructions: system.slice(0, DIRECTION_SYSTEM.length),
    input: [{ role: "user" as const, content: clipDirectionUser(user) }],
    text: {
      format: {
        type: "json_schema" as const,
        name: "direction_reading",
        strict: false,
        schema: {
          type: "object",
          additionalProperties: true,
          required: ["stance", "reply"],
          properties: {
            stance: { type: "string", enum: ["pass", "ask", "decide", "contradict"] },
            reply: { type: "string" },
          },
        },
      },
    },
    reasoning: { effort: "low" as const },
    max_output_tokens: MAX_OUTPUT_TOKENS,
    store: false,
  };
}

/**
 * Honest high ceiling for one reading: the largest body we send (system, brief,
 * shots, decisions, all clipped) at the Router input rate, plus the full output
 * allowance. Real reads land around 0.16. This is what the screen adds.
 */
export function directionRouterCredits(): number {
  const body = directionRouterBody(DIRECTION_SYSTEM, maxDirectionUser());
  const inputTokens = Math.ceil(JSON.stringify(body).length / CHARS_PER_TOKEN);
  return ceil1(creditsFor(inputTokens, MAX_OUTPUT_TOKENS));
}

function routerText(data: unknown): string {
  const row = data as { output?: { type?: string; content?: { type?: string; text?: string }[] }[]; output_text?: string };
  let text = "";
  for (const item of row?.output ?? []) {
    if (item?.type !== "message") continue;
    for (const part of item.content ?? []) if (part?.type === "output_text" && typeof part.text === "string") text += part.text;
  }
  if (!text && typeof row?.output_text === "string") text = row.output_text;
  return text.trim();
}

function outcome(partial: Omit<DirectionRouterOutcome, "idempotency">, idempotency: string): DirectionRouterOutcome {
  return { ...partial, idempotency };
}

/**
 * One artistic reading on Router. Call this from a real script: it posts to
 * `ROUTER_URL` (`openai/gpt-6-luna`) with the visitor's credential and waits
 * the conversation timeout. It does not touch Comfy Cloud.
 */
export async function completeDirectionOnRouter(
  input: { system: string; user: string },
  deps: DirectionRouterDeps,
): Promise<DirectionRouterOutcome> {
  const idempotency = deps.uuid();
  const timeoutMs = deps.timeoutMs ?? ATTEMPT_TIMEOUT_MS;
  const body = directionRouterBody(input.system, input.user);
  const ceiling = ceil1(creditsFor(Math.ceil(JSON.stringify(body).length / CHARS_PER_TOKEN), MAX_OUTPUT_TOKENS));
  const init = (): RequestInit => ({
    method: "POST",
    headers: { ...deps.credential, "content-type": "application/json", "idempotency-key": idempotency },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  let response: Response | null = null;
  let lastCode: AgentErrorCode = "network";
  let sent = false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      sent = true;
      response = await deps.fetch(ROUTER_URL, init());
    } catch (error) {
      response = null;
      lastCode = (error as { name?: string })?.name === "TimeoutError" || (error as { name?: string })?.name === "AbortError" ? "timeout" : "network";
      continue;
    }
    const type = response.headers.get("x-comfy-error-type");
    if (response.ok || !retryable(response.status, type)) break;
    lastCode = mapRouterError(response.status, type);
    response = null;
  }
  if (!response) {
    return outcome({
      ok: false, text: null, code: lastCode, billed: sent, credits: sent ? ceiling : null, measured: false, cloudFallback: false,
    }, idempotency);
  }
  const type = response.headers.get("x-comfy-error-type");
  if (!response.ok) {
    const subscription = (response.status === 402 && isSubscriptionRequiredType(type ?? "")) || mapRouterError(response.status, type) === "subscription";
    const code = subscription ? "subscription" : mapRouterError(response.status, type);
    return outcome({
      ok: false, text: null, code, billed: false, credits: null, measured: false, cloudFallback: code === "subscription",
    }, idempotency);
  }
  let data: unknown;
  try { data = await response.json(); } catch {
    return outcome({ ok: false, text: null, code: "failed", billed: true, credits: ceiling, measured: false, cloudFallback: false }, idempotency);
  }
  const measured = billedHeaderCredits(response.headers) ?? usageCredits(data);
  const text = routerText(data);
  if (!text) {
    return outcome({
      ok: false, text: null, code: "failed", billed: true, credits: measured ?? ceiling, measured: measured !== null, cloudFallback: false,
    }, idempotency);
  }
  try { JSON.parse(text); } catch {
    return outcome({
      ok: false, text, code: "invalid", billed: true, credits: measured ?? ceiling, measured: measured !== null, cloudFallback: false,
    }, idempotency);
  }
  return outcome({
    ok: true, text, code: "ok", billed: true, credits: measured ?? ceiling, measured: measured !== null, cloudFallback: false,
  }, idempotency);
}

/** One line in the spend ledger. An abandoned read stays `uncertain`: it is not dropped. */
export function rememberDirectionRead(storage: StorageLike, input: {
  attemptId: string;
  jobId?: string | null;
  credits: number | null;
  measured: boolean;
  uncertain: boolean;
  now: Date;
}): void {
  const ledger = readLedger(storage);
  if (ledger.reservations.some(item => item.attemptId === input.attemptId)) return;
  const at = input.now.toISOString();
  const reserved = input.credits ?? directionRouterCredits();
  const reservation: Reservation = {
    attemptId: input.attemptId,
    operationId: input.jobId || input.attemptId,
    approvalId: `direction-${input.attemptId}`,
    trancheId: "storyweave-direction",
    accountScope: "router",
    reservedCredits: reserved,
    basis: input.credits !== null ? "estimate" : "ceiling",
    state: input.uncertain ? "uncertain" : "settled",
    observed: input.credits !== null
      ? { credits: input.credits, provenance: input.measured ? "billing_job" : "gpu_estimate", unit: "credits", readAt: at }
      : { credits: null, provenance: "unknown", unit: "credits", readAt: null },
    createdAt: at,
    updatedAt: at,
  };
  writeLedger(storage, { ...ledger, reservations: [...ledger.reservations, reservation] });
}

/** POST /studio-agent/direction. The credential is relayed, never stored. */
export async function handleDirectionRead(request: Request, deps: { fetch: typeof fetch; uuid(): string; timeoutMs?: number }): Promise<Response> {
  const credential = credentialHeaders(request.headers);
  if (!credential) return Response.json({ ok: false, text: null, code: "auth", billed: false, credits: null, measured: false, idempotency: "", cloudFallback: false }, { status: 401, headers: { "cache-control": "no-store" } });
  let payload: { system?: unknown; user?: unknown };
  try { payload = await request.json(); } catch {
    return Response.json({ ok: false, text: null, code: "invalid", billed: false, credits: null, measured: false, idempotency: "", cloudFallback: false }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  const user = typeof payload.user === "string" ? payload.user : "";
  if (!user) return Response.json({ ok: false, text: null, code: "invalid", billed: false, credits: null, measured: false, idempotency: "", cloudFallback: false }, { status: 400, headers: { "cache-control": "no-store" } });
  const system = typeof payload.system === "string" && payload.system.trim() ? payload.system : DIRECTION_SYSTEM;
  const result = await completeDirectionOnRouter({ system, user }, { ...deps, credential });
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
