// Direction reading on Router, with a simulated fetch. No Comfy call, no credit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { knowledge } from "../scripts/agent-knowledge.mjs";
import { ATTEMPT_TIMEOUT_MS, MAX_OUTPUT_TOKENS, ROUTER_URL, routerBody, usageCredits } from "../src/lib/agent/uttu-comfy.ts";
import type { Knowledge } from "../src/lib/agent/uttu.ts";
import { createCinemaController, type ControllerPorts } from "../src/lib/cinema/controller.ts";
import { noLock } from "../src/lib/cinema/journal.ts";
import { readLedger, submissionBusy } from "../src/lib/cinema/spend-ledger.ts";
import type { StorageLike } from "../src/lib/cinema/types.ts";
import { completeDirectionJob } from "../src/lib/storyweave/direction-model.ts";
import { DIRECTION_SYSTEM } from "../src/lib/storyweave/direction-schema.ts";
import { directionRouterBody, completeDirectionOnRouter, handleDirectionRead, type DirectionRouterOutcome } from "../src/lib/storyweave/direction-router.ts";
import { directionRefusal } from "../src/lib/storyweave/direction-read.ts";

const NOW = "2026-11-23T08:00:00.000Z";
const KEY = "a".repeat(20);

function memory(): StorageLike {
  const map = new Map<string, string>();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, removeItem: key => { map.delete(key); } };
}

function okBody(text: string, usage?: { input_tokens: number; output_tokens: number }): string {
  return JSON.stringify({
    output: [{ type: "message", content: [{ type: "output_text", text }] }],
    usage: usage ?? { input_tokens: 120, output_tokens: 30 },
  });
}

function ports(storage: StorageLike, extra: Partial<ControllerPorts> & { posts?: { n: number } } = {}): ControllerPorts {
  const posts = extra.posts ?? { n: 0 };
  const { posts: _ignored, client, ...rest } = extra;
  void _ignored;
  return {
    storage,
    vault: { list: async () => [], get: async () => null, put: async () => undefined, remove: async () => undefined },
    lock: noLock,
    paidLocks: { request: async (_name: string, _options: unknown, fn: (lock: unknown) => Promise<unknown>) => fn({}) },
    sessionId: "tab",
    now: () => new Date(NOW),
    uuid: () => "job-1",
    seed: () => 1,
    trancheCapCredits: 10,
    campaign: { capCredits: 300, priorCredits: 0 },
    balance: async () => 0,
    projectAvailable: async () => true,
    openWeightsMode: true,
    purpose: "qualification",
    ...rest,
    client: client ?? (() => ({
      user: async () => ({ id: "acct" }),
      submit: async () => { posts.n += 1; return "job-direction"; },
      status: async () => "success",
      job: async () => ({ status: "success", outputs: { "3": { text: ["{\"stance\":\"pass\",\"reply\":\"\"}"] } } }),
    })) as ControllerPorts["client"],
  };
}

test("completeDirectionOnRouter attend le délai des conversations et garde une réponse lente", async () => {
  const model = readFileSync(new URL("../src/lib/storyweave/direction-model.ts", import.meta.url), "utf8");
  assert.doesNotMatch(model, /attempt < 8/);
  assert.match(model, /ATTEMPT_TIMEOUT_MS/);
  const original = AbortSignal.timeout.bind(AbortSignal);
  let seen = 0;
  AbortSignal.timeout = ((ms: number) => { seen = ms; return original(5_000); }) as typeof AbortSignal.timeout;
  try {
    const fast = await completeDirectionOnRouter(
      { system: DIRECTION_SYSTEM, user: "{\"locale\":\"fr\"}" },
      { fetch: async () => new Response(okBody("{\"stance\":\"pass\",\"reply\":\"\"}"), { status: 200 }), credential: { "X-API-Key": KEY }, uuid: () => "idem-fast" },
    );
    assert.equal(fast.ok, true);
    assert.equal(seen, ATTEMPT_TIMEOUT_MS);
  } finally {
    AbortSignal.timeout = original;
  }
  const started = Date.now();
  let posted = "";
  const slow = await completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{\"locale\":\"en\",\"text\":\"a quiet walk\"}" },
    {
      fetch: async (url, init) => {
        posted = String(url);
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        const chat = routerBody(knowledge("abcdef0123456789") as Knowledge, "en", "hi", []);
        assert.equal("model" in body, false);
        assert.deepEqual(Object.keys(body), Object.keys(chat));
        assert.equal(body.instructions, DIRECTION_SYSTEM);
        assert.equal((body.reasoning as { effort: string }).effort, chat.reasoning.effort);
        assert.equal(body.max_output_tokens, chat.max_output_tokens);
        assert.equal(body.store, chat.store);
        await new Promise(resolve => setTimeout(resolve, 2_900));
        return new Response(okBody("{\"stance\":\"ask\",\"reply\":\"Who do we watch?\"}"), { status: 200 });
      },
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-slow",
      timeoutMs: 5_000,
    },
  );
  assert.equal(posted, ROUTER_URL);
  assert.equal(slow.ok, true);
  assert.match(slow.text ?? "", /Who do we watch/);
  assert.ok(Date.now() - started >= 2_800, "la réponse arrivée après 2,8 s est gardée");
  assert.equal(slow.billed, true);
  assert.ok((slow.credits ?? 0) > 0);
});

test("un refus 402 abonnement ouvre Cloud, un refus crédits non", async () => {
  const call = (type: string) => completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{}" },
    {
      fetch: async () => new Response("{}", { status: 402, headers: { "x-comfy-error-type": type } }),
      credential: { "X-API-Key": KEY },
      uuid: () => `idem-${type}`,
      timeoutMs: 200,
    },
  );
  const subscription = await call("payment_required");
  assert.equal(subscription.code, "subscription");
  assert.equal(subscription.billed, false);
  assert.equal(subscription.cloudFallback, true);
  assert.equal(subscription.credits, null);
  const credits = await call("insufficient_credits");
  assert.equal(credits.code, "credits");
  assert.equal(credits.billed, false);
  assert.equal(credits.cloudFallback, false);

  const storage = memory();
  const posts = { n: 0 };
  const cloud = await createCinemaController(ports(storage, {
    posts,
    directionRouter: async () => subscription,
  })).completeDirection({ user: "{\"locale\":\"fr\",\"text\":\"hello\"}" });
  assert.equal(cloud?.text, "{\"stance\":\"pass\",\"reply\":\"\"}");
  assert.equal(cloud?.code, "ok");
  assert.equal(posts.n, 1);
  assert.equal(readLedger(storage).reservations.length, 1);
  assert.equal(readLedger(storage).reservations[0]?.state, "settled");

  const refused = memory();
  const refusedPosts = { n: 0 };
  const none = await createCinemaController(ports(refused, {
    posts: refusedPosts,
    directionRouter: async () => credits,
  })).completeDirection({ user: "{}" });
  assert.equal(none?.text, null);
  assert.equal(none?.code, "credits");
  assert.equal(none?.billed, false);
  assert.equal(refusedPosts.n, 0);
  assert.equal(readLedger(refused).reservations.length, 0);
});

test("un 422 invalid_input n'est pas facturé et n'est pas un pass silencieux", async () => {
  const outcome = await completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{\"locale\":\"fr\",\"text\":\"hello\"}" },
    {
      fetch: async () => new Response(JSON.stringify({ error: "The request body's model names a different model than the path." }), {
        status: 422,
        headers: { "x-comfy-error-type": "invalid_input" },
      }),
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-422",
      timeoutMs: 200,
    },
  );
  assert.equal(outcome.code, "invalid");
  assert.equal(outcome.billed, false);
  assert.equal(outcome.credits, null);
  assert.equal(outcome.cloudFallback, false);
  assert.equal(outcome.text, null);
  const storage = memory();
  const posts = { n: 0 };
  const read = await createCinemaController(ports(storage, {
    posts,
    directionRouter: async () => outcome,
  })).completeDirection({ user: "{}" });
  assert.equal(read?.code, "invalid");
  assert.equal(read?.billed, false);
  assert.equal(read?.text, null);
  assert.equal(posts.n, 0);
  assert.equal(readLedger(storage).reservations.length, 0);
  assert.equal(directionRefusal(read), "[storyweave] direction invalid");
  assert.equal(directionRefusal({ text: "pas du json", code: "invalid", billed: true }), null);
  assert.equal(directionRefusal({ text: null, code: "credits", billed: false }), null);
  const turn = readFileSync(new URL("../src/components/storyweave/use-turn.ts", import.meta.url), "utf8");
  assert.match(turn, /console\.error\(refusal\)/);
  assert.match(turn, /directionRefusal\(read\)/);
  assert.match(turn, /storyweave\.directionUnread/);
  const copy = {
    fr: /n'a pas pu lire la mise en scène/,
    en: /could not read the staging/,
    de: /die Inszenierung nicht lesen/,
    es: /la puesta en escena/,
  } as const;
  for (const [lang, pattern] of Object.entries(copy)) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/storyboard/${lang}.json`, import.meta.url), "utf8")) as { storyweave: { directionUnread: string } };
    assert.match(messages.storyweave.directionUnread, pattern, lang);
    assert.match(messages.storyweave.directionUnread, /dépensé|spent|ausgegeben|gastó/, lang);
  }
  const body = directionRouterBody(DIRECTION_SYSTEM, "{}");
  assert.equal("model" in body, false);
  assert.equal(body.max_output_tokens, MAX_OUTPUT_TOKENS);
});

test("le coût enregistré compte le cache, et l'en-tête facturé gagne", async () => {
  const usage = {
    input_tokens: 6000,
    output_tokens: 400,
    input_tokens_details: { cached_tokens: 1000, cache_write_tokens: 3000, cache_write_tokens_details: { ttl_12h_tokens: 3000 } },
  };
  const fromUsage = await completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{\"locale\":\"es\",\"text\":\"aceite\"}" },
    {
      fetch: async () => new Response(JSON.stringify({ output: [{ type: "message", content: [{ type: "output_text", text: "{\"stance\":\"pass\",\"reply\":\"ok\"}" }] }], usage }), { status: 200 }),
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-usage",
      timeoutMs: 200,
    },
  );
  assert.equal(fromUsage.credits, usageCredits({ usage }));
  assert.ok((fromUsage.credits ?? 0) > usageCredits({ usage: { input_tokens: 6000, output_tokens: 400 } })!);
  const billed = await completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{\"locale\":\"es\",\"text\":\"aceite\"}" },
    {
      fetch: async () => new Response(okBody("{\"stance\":\"pass\",\"reply\":\"ok\"}", { input_tokens: 200, output_tokens: 10 }), {
        status: 200,
        headers: { "x-comfy-credits-used": "0.21" },
      }),
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-billed",
      timeoutMs: 200,
    },
  );
  assert.equal(billed.credits, 0.21);
  assert.equal(billed.measured, true);
  assert.notEqual(billed.credits, usageCredits({ usage: { input_tokens: 200, output_tokens: 10 } }));
});

test("un JSON invalide est facturé et reste dans le journal", async () => {
  const outcome = await completeDirectionOnRouter(
    { system: DIRECTION_SYSTEM, user: "{\"locale\":\"fr\",\"text\":\"bonjour\"}" },
    {
      fetch: async () => new Response(okBody("pas du json", { input_tokens: 200, output_tokens: 10 }), { status: 200 }),
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-bad",
      timeoutMs: 200,
    },
  );
  assert.equal(outcome.ok, false);
  assert.equal(outcome.code, "invalid");
  assert.equal(outcome.text, "pas du json");
  assert.equal(outcome.billed, true);
  assert.ok((outcome.credits ?? 0) > 0);
  assert.equal(outcome.measured, true);
  const storage = memory();
  const posts = { n: 0 };
  const text = await createCinemaController(ports(storage, {
    posts,
    directionRouter: async () => outcome,
  })).completeDirection({ user: "{}" });
  assert.equal(text?.text, null);
  assert.equal(text?.code, "invalid");
  assert.equal(text?.billed, true);
  assert.equal(posts.n, 0);
  const line = readLedger(storage).reservations[0];
  assert.equal(line?.state, "settled");
  assert.equal(line?.observed?.provenance, "billing_job");
  assert.equal(line?.observed?.credits, outcome.credits);
  assert.equal(submissionBusy(storage), false);
});

test("une lecture abandonnée laisse une trace et n'appelle pas Cloud", async () => {
  let calls = 0;
  const storage = memory();
  const posts = { n: 0 };
  const text = await createCinemaController(ports(storage, {
    posts,
    directionRouter: (input) => completeDirectionOnRouter(input, {
      fetch: async (_url, init) => {
        calls += 1;
        await new Promise((resolve, reject) => {
          const timer = setTimeout(resolve, 500);
          init?.signal?.addEventListener("abort", () => {
            clearTimeout(timer);
            const reason = init.signal?.reason as { name?: string } | undefined;
            const error = new Error("timeout");
            error.name = reason?.name || "TimeoutError";
            reject(error);
          });
        });
        return new Response("{}", { status: 200 });
      },
      credential: { "X-API-Key": KEY },
      uuid: () => "idem-wait",
      timeoutMs: 40,
    }),
  })).completeDirection({ user: "{\"locale\":\"fr\",\"text\":\"hello\"}" });
  assert.equal(text?.text, null);
  assert.equal(text?.billed, true);
  assert.equal(calls, 2);
  assert.equal(posts.n, 0);
  const line = readLedger(storage).reservations[0];
  assert.equal(line?.state, "uncertain");
  assert.equal(line?.attemptId, "idem-wait");
  assert.ok((line?.reservedCredits ?? 0) > 0);
  assert.equal(submissionBusy(storage), true);
});

test("le repli Cloud abandonné rend l'identifiant du job au lieu de null", async () => {
  const started = Date.now();
  const result = await completeDirectionJob({
    submit: async () => "job-still-running",
    status: async () => "pending",
    job: async () => ({ status: "pending", outputs: {} }),
  }, { system: DIRECTION_SYSTEM, user: "{}", seed: 1, jobId: "job-still-running", timeoutMs: 90 });
  assert.equal(result.text, null);
  assert.equal(result.abandoned, true);
  assert.equal(result.jobId, "job-still-running");
  const elapsed = Date.now() - started;
  assert.ok(elapsed >= 80 && elapsed < 800, String(elapsed));
});

test("un Router qui jette laisse une trace et n'appelle pas Cloud", async () => {
  const storage = memory();
  const posts = { n: 0 };
  const text = await createCinemaController(ports(storage, {
    posts,
    directionRouter: async () => { throw new Error("socket"); },
  })).completeDirection({ user: "{}" });
  assert.equal(text?.text, null);
  assert.equal(text?.billed, true);
  assert.equal(posts.n, 0);
  assert.equal(readLedger(storage).reservations[0]?.state, "uncertain");
});

test("sans verrou payant, completeDirection n'appelle pas le Router", async () => {
  let calls = 0;
  const controller = createCinemaController(ports(memory(), {
    paidLocks: null,
    directionRouter: async () => { calls += 1; return { ok: false } as DirectionRouterOutcome; },
  }));
  assert.equal(await controller.completeDirection({ user: "{}" }), null);
  assert.equal(calls, 0);
});

test("POST /studio-agent/direction relaie vers completeDirectionOnRouter", async () => {
  let calls = 0;
  const missing = await handleDirectionRead(new Request("http://studio/direction", { method: "POST", body: "{}" }), {
    fetch: async () => { calls += 1; return new Response("{}", { status: 200 }); },
    uuid: () => "idem",
  });
  assert.equal(missing.status, 401);
  assert.equal(calls, 0);
  const response = await handleDirectionRead(new Request("http://studio/direction", {
    method: "POST",
    headers: { "x-api-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({ system: DIRECTION_SYSTEM, user: "{\"locale\":\"fr\",\"text\":\"hello\"}" }),
  }), {
    fetch: async (url, init) => {
      calls += 1;
      assert.equal(String(url), ROUTER_URL);
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("idempotency-key"), "idem-route");
      assert.equal(headers.get("x-api-key"), KEY);
      return new Response(okBody("{\"stance\":\"pass\",\"reply\":\"\"}"), { status: 200 });
    },
    uuid: () => "idem-route",
    timeoutMs: 200,
  });
  const body = await response.json() as DirectionRouterOutcome;
  assert.equal(body.ok, true);
  assert.match(body.text ?? "", /pass/);
  assert.equal(calls, 1);
});
