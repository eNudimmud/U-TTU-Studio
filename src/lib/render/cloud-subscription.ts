// Cinema and Anime use specialised GPU models. Opening them asks Comfy one
// question: GET /customers/cloud-subscription-status (GetCloudSubscriptionStatus).
// That read returns is_active. It does not queue a workflow and it does not
// spend credits. The same-origin relay is GET-only, next to the balance read.

export const CLOUD_SUBSCRIPTION_PATH = "/api/router/customers/cloud-subscription-status";
export const CLOUD_SUBSCRIPTION_URL = "https://api.comfy.org/customers/cloud-subscription-status";
/** Repeat clicks in the same sitting reuse the answer. A new subscription shows up after this. */
export const SUBSCRIPTION_TTL_MS = 60_000;
/** The click stays quiet until the check is actually slow. */
export const SUBSCRIPTION_WAIT_MS = 300;

export type SubscriptionAnswer = "subscribed" | "closed";
export type SubscriptionProbe = SubscriptionAnswer | "retry";

export interface SubscriptionCacheEntry {
  state: SubscriptionAnswer;
  at: number;
}

export interface SubscriptionCache {
  get(now: number): SubscriptionAnswer | null;
  set(state: SubscriptionAnswer, now: number): void;
}

/** True only when Comfy says the Cloud subscription is active. Anything else is not a yes. */
export function readSubscriptionActive(body: unknown): boolean | null {
  if (!body || typeof body !== "object") return null;
  const active = (body as { is_active?: unknown }).is_active;
  if (active === true) return true;
  if (active === false) return false;
  return null;
}

/**
 * A 200 with is_active is the only subscribed answer.
 * 401 and 403 are a visitor who is not signed in: closed, and not cached.
 * Anything else (network, 5xx, a body we cannot read) fails closed as retry.
 */
export function classifySubscriptionResponse(status: number, body: unknown): SubscriptionProbe {
  if (status === 401 || status === 403) return "closed";
  if (status >= 200 && status < 300) {
    const active = readSubscriptionActive(body);
    if (active === true) return "subscribed";
    if (active === false) return "closed";
    return "retry";
  }
  return "retry";
}

export function createSubscriptionCache(storage?: Pick<Storage, "getItem" | "setItem"> | null, ttl = SUBSCRIPTION_TTL_MS): SubscriptionCache {
  let memory: SubscriptionCacheEntry | null = null;
  const key = "u-ttu-cloud-subscription";
  const read = (): SubscriptionCacheEntry | null => {
    if (memory) return memory;
    try {
      const raw = storage?.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SubscriptionCacheEntry>;
      if ((parsed.state === "subscribed" || parsed.state === "closed") && typeof parsed.at === "number") {
        memory = { state: parsed.state, at: parsed.at };
        return memory;
      }
    } catch { /* a broken row is a miss */ }
    return null;
  };
  return {
    get(now: number) {
      const entry = read();
      if (!entry || now - entry.at >= ttl || now < entry.at) return null;
      return entry.state;
    },
    set(state: SubscriptionAnswer, now: number) {
      memory = { state, at: now };
      try { storage?.setItem(key, JSON.stringify(memory)); } catch { /* the memory copy still serves this page */ }
    },
  };
}

export interface ProbeInput {
  fetch: typeof fetch;
  now: number;
  cache: SubscriptionCache;
  headers?: Record<string, string> | null;
  path?: string;
  shouldCache?: () => boolean;
}

/**
 * One free GET, or the cached answer. A visitor who is not signed in still asks:
 * Comfy answers 401, and the studio stays closed. A test can answer the same GET
 * with `is_active: true` without planting a key. A retry is not cached.
 * This function never posts a prompt.
 */
export async function probeCloudSubscription(input: ProbeInput): Promise<SubscriptionProbe> {
  const cached = input.cache.get(input.now);
  if (cached) return cached;
  let response: Response;
  try {
    response = await input.fetch(input.path ?? CLOUD_SUBSCRIPTION_PATH, { method: "GET", headers: input.headers ?? {} });
  } catch {
    return "retry";
  }
  let body: unknown = null;
  try { body = await response.json(); } catch { body = null; }
  const result = classifySubscriptionResponse(response.status, body);
  if (response.ok && (result === "subscribed" || result === "closed") && (input.shouldCache?.() ?? true)) input.cache.set(result, input.now);
  return result;
}

/**
 * Every imported workflow is queued on Comfy Cloud (POST /api/prompt), the same queue as Cinema and Anime.
 * Comfy refuses that queue without an active Cloud plan, partner nodes included: 402 PAYMENT_REQUIRED,
 * reason subscription_inactive, even for a graph with no paid node (probe 22.11.2026). Asked before the
 * confirm, so a credits-only account never sees a run that cannot start. Not cached: one free GET a press.
 */
export async function probeCloudQueue(headers: Record<string, string> | null, fetchImpl: typeof fetch, now = Date.now()): Promise<SubscriptionProbe> {
  if (!headers) return "closed";
  return probeCloudSubscription({ fetch: fetchImpl, now, cache: createSubscriptionCache(null, 0), headers });
}

export type GateSnap = { held: "closed" | "retry" | null; slow: boolean };

const EMPTY_GATE: GateSnap = { held: null, slow: false };
let gate: GateSnap = EMPTY_GATE;
let flight = 0;
let pendingUniverse: "cinema" | "anime" = "cinema";
const gateListeners = new Set<() => void>();
let headersOf: () => Promise<Record<string, string> | null> = async () => null;
// Never carry an account-blind grant across reloads or persist credentials.
let sessionCache = createSubscriptionCache();
let sessionAuth: string | null = null;

function emitGate() {
  for (const listener of gateListeners) listener();
}

function setGate(next: GateSnap) {
  if (gate.held === next.held && gate.slow === next.slow) return;
  gate = next;
  emitGate();
}

export function subscribeUniverseGate(listener: () => void) {
  gateListeners.add(listener);
  return () => { gateListeners.delete(listener); };
}

export function readUniverseGate(): GateSnap {
  return gate;
}

export function serverUniverseGate(): GateSnap {
  return EMPTY_GATE;
}

export function bindUniverseAuth(fn: () => Promise<Record<string, string> | null>) {
  headersOf = fn;
}

export function noteUniverse(next: "cinema" | "anime") {
  pendingUniverse = next;
}

export function pendingUniverseId() {
  return pendingUniverse;
}

/** Safety net when a GPU submit still comes back 402. Shows the closed screen. Does not start another job. */
export function holdUniverse(reason: "closed" | "retry") {
  flight += 1;
  if (reason === "closed") sessionCache = createSubscriptionCache();
  setGate({ held: reason, slow: false });
}

export function cancelUniverseCheck() {
  flight += 1;
  clearUniverseHold();
}

export function clearUniverseHold() {
  setGate({ held: null, slow: false });
}

/** The click check. Cached answers return before any wait. A slow check sets `slow` after 300 ms. */
export async function runUniverseCheck(fetchImpl: typeof fetch = globalThis.fetch): Promise<SubscriptionProbe> {
  const token = ++flight;
  const timer = setTimeout(() => {
    if (token === flight && gate.held === null) setGate({ held: null, slow: true });
  }, SUBSCRIPTION_WAIT_MS);
  try {
    const headers = await headersOf();
    if (token !== flight) return "retry";
    const identity = JSON.stringify(Object.entries(headers ?? {}).sort(([a], [b]) => a.localeCompare(b)));
    if (sessionAuth !== identity) {
      sessionCache = createSubscriptionCache();
      sessionAuth = identity;
    }
    const result = await probeCloudSubscription({ fetch: fetchImpl, now: Date.now(), cache: sessionCache, headers, shouldCache: () => token === flight });
    if (token !== flight) return "retry";
    if (result === "subscribed") clearUniverseHold();
    else setGate({ held: result === "retry" ? "retry" : "closed", slow: false });
    return result;
  } catch {
    if (token === flight) setGate({ held: "retry", slow: false });
    return "retry";
  } finally {
    clearTimeout(timer);
    if (token === flight && gate.slow) setGate({ held: gate.held, slow: false });
  }
}
