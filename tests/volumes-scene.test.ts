import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { ceil1, estimateBody, perMessageCeiling, ROUTER_URL } from "../src/lib/agent/uttu-comfy.ts";
import { changeBetween, handleVolumes } from "../src/lib/volumes/handle.ts";
import { nudgePiece } from "../src/lib/volumes/edit.ts";
import { acceptScene, listedVolumes, type VolumeScene } from "../src/lib/volumes/schema.ts";
import { suggestions } from "../src/lib/volumes/suggest.ts";
import { volumeQuote, volumeRouterBody } from "../src/lib/volumes/text.ts";

function piece(id: string, kind: string, pos: [number, number, number], size: [number, number, number] = [1, 1, 1]): VolumeScene["volumes"][number] {
  return { id, name: kind, kind, shape: kind === "person" ? "person" : "box", pos, size, rotY: 0 };
}

const ground = piece("ground", "ground", [0, -0.04, 0], [6, 0.08, 5]);

const BAKERY: VolumeScene = {
  label: "a bakery at dawn",
  night: false,
  volumes: [
    ground,
    piece("oven-1", "oven", [-1.4, 0, 1.2], [0.9, 1.4, 0.8]),
    piece("cat-1", "cat", [0.6, 0, 1.1], [0.45, 0.35, 0.7]),
  ],
};

const TERRACE: VolumeScene = {
  label: "un toit en terrasse la nuit",
  night: true,
  volumes: [
    ground,
    piece("rail", "railing", [0, 0, 2.4], [6, 1, 0.08]),
    piece("table-1", "table", [0, 0, 0.4], [1.35, 0.74, 1.35]),
    piece("chair-1", "chair", [-1.2, 0, 0.4], [0.5, 0.9, 0.5]),
    piece("person-1", "person", [0, 0, 1.8], [0.48, 1.75, 0.36]),
  ],
};

const KITCHEN: VolumeScene = {
  label: "a small kitchen",
  night: false,
  volumes: [
    ground,
    piece("wall-1", "wall", [0, 0, 2], [4, 2.6, 0.12]),
    piece("fridge-1", "fridge", [-1.4, 0, 0.6], [0.8, 1.9, 0.7]),
    piece("sink-1", "sink", [0.4, 0, 1.4], [1.2, 0.9, 0.6]),
    piece("person-1", "person", [0.4, 0, 0.4], [0.48, 1.75, 0.36]),
  ],
};

const KEY = "comfyui-test-key1";

function request(text: string, scene?: VolumeScene, headers: Record<string, string> = { "x-api-key": KEY }) {
  return new Request("http://local/api/volumes", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ text, ...(scene ? { scene } : {}) }),
  });
}

function routerText(text: string, status = 200): Response {
  return new Response(JSON.stringify({
    output: [{ type: "message", content: [{ type: "output_text", text }] }],
  }), { status, headers: { "content-type": "application/json" } });
}

function mockFetch(text: string, calls: { url: string; body: string; key: string | null }[]) {
  const fetchImpl: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    calls.push({ url: String(input), body: String(init?.body ?? ""), key: headers.get("x-api-key") });
    return routerText(text);
  };
  return fetchImpl;
}

describe("scène en volumes", () => {
  it("sends the visitor's words to the router and accepts the returned JSON", async () => {
    const words = "a bakery at dawn, an oven on the left and a cat on the counter";
    const calls: { url: string; body: string; key: string | null }[] = [];
    const response = await handleVolumes(request(words), {
      fetch: mockFetch(JSON.stringify(BAKERY), calls),
      openWeightsMode: false,
      uuid: () => "vol-1",
    });
    const body = await response.json() as { ok: boolean; scene: VolumeScene };
    assert.equal(body.ok, true);
    assert.deepEqual(body.scene.volumes.map(volume => volume.kind).sort(), ["cat", "ground", "oven"]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, ROUTER_URL);
    assert.equal(calls[0].key, KEY);
    const sent = JSON.parse(calls[0].body) as { instructions: string; input: { content: string }[] };
    assert.match(sent.input[0].content, /bakery at dawn/);
    assert.equal(sent.instructions.includes("TOOLS PAGE"), false);
    assert.ok(sent.instructions.length < 2000);
    assert.equal(JSON.stringify(body).includes(KEY), false);
    assert.equal("model" in body, false);
    assert.equal("fal" in body, false);
    assert.equal("model_provider" in body, false);
  });

  it("invalid model JSON does not invent a scene", async () => {
    const calls: { url: string; body: string; key: string | null }[] = [];
    const response = await handleVolumes(request("a bakery at dawn, an oven and a cat"), {
      fetch: mockFetch("{", calls),
      openWeightsMode: false,
      uuid: () => "vol-2",
    });
    const body = await response.json() as { ok: boolean; scene?: unknown; reason?: string; change: { type: string } };
    assert.equal(body.ok, false);
    assert.equal(body.reason, "invalid");
    assert.equal(body.scene, undefined);
    assert.equal(body.change.type, "invalid");
    assert.equal(calls.length, 1);
    assert.equal(acceptScene("not json").ok, false);
    const noGround = { label: "empty", night: false, volumes: [piece("box-1", "box", [0, 0, 0])] };
    const refused = await handleVolumes(request("a room"), {
      fetch: mockFetch(JSON.stringify(noGround), []),
      openWeightsMode: false,
      uuid: () => "vol-3",
    });
    const again = await refused.json() as { ok: boolean; scene?: unknown };
    assert.equal(again.ok, false);
    assert.equal(again.scene, undefined);
  });

  it("does not call the router when it is closed or no credential was relayed", async () => {
    let called = 0;
    const fetchImpl: typeof fetch = async () => {
      called += 1;
      return routerText(JSON.stringify(BAKERY));
    };
    const closed = await handleVolumes(request("a bakery at dawn, an oven and a cat"), { fetch: fetchImpl, openWeightsMode: true });
    const closedBody = await closed.json() as { ok: boolean; reason: string; scene?: unknown };
    assert.equal(closedBody.ok, false);
    assert.equal(closedBody.reason, "closed");
    assert.equal(closedBody.scene, undefined);
    const anonymous = await handleVolumes(request("a bakery at dawn, an oven and a cat", undefined, {}), { fetch: fetchImpl, openWeightsMode: false });
    const authBody = await anonymous.json() as { ok: boolean; reason: string; scene?: unknown };
    assert.equal(authBody.ok, false);
    assert.equal(authBody.reason, "auth");
    assert.equal(authBody.scene, undefined);
    assert.equal(called, 0);
    const quote = volumeQuote("a bakery at dawn, an oven and a cat", null);
    assert.equal(quote, ceil1(estimateBody(volumeRouterBody("a bakery at dawn, an oven and a cat", null)).credits));
    assert.ok(quote > 0);
    assert.ok(quote < perMessageCeiling(null));
    const corrected = volumeQuote("move the table closer", TERRACE);
    assert.equal(corrected, ceil1(estimateBody(volumeRouterBody("move the table closer", TERRACE)).credits));
    assert.ok(corrected >= quote);
    const source = readFileSync(new URL("../src/lib/volumes/handle.ts", import.meta.url), "utf8")
      + readFileSync(new URL("../src/lib/volumes/text.ts", import.meta.url), "utf8");
    assert.equal(source.includes("interpret("), false);
    assert.equal(source.includes("revise("), false);
    assert.match(source, /fetchImpl\(ROUTER_URL/);
    assert.equal(source.includes("VOLUMES_TEXT_STUB"), false);
    assert.equal(source.includes("x-volume-fixture"), false);
  });

  it("a correction is the difference between two accepted scenes", () => {
    const moved = {
      ...TERRACE,
      volumes: TERRACE.volumes.map(volume => volume.kind === "person" ? { ...volume, pos: [volume.pos[0], volume.pos[1], volume.pos[2] - 0.6] as [number, number, number] } : volume),
    };
    const change = changeBetween(TERRACE, moved);
    assert.equal(change.type, "move");
    if (change.type === "move") assert.equal(change.dir, "closer");
    const planted = { ...TERRACE, volumes: [...TERRACE.volumes, piece("plant-1", "plant", [0.8, 0, 0.4], [0.4, 0.5, 0.4])] };
    const added = changeBetween(TERRACE, planted);
    assert.equal(added.type, "add");
    if (added.type === "add") assert.equal(added.kind, "plant");
    assert.equal(changeBetween(TERRACE, TERRACE).type, "none");
    const table = TERRACE.volumes.find(volume => volume.kind === "table")!;
    const nudged = nudgePiece(TERRACE, table.id, "near");
    assert.notDeepEqual(nudged.volumes.find(volume => volume.id === table.id)!.pos, table.pos);
  });

  it("builds two suggestions from the current scene", () => {
    const terrace = suggestions(TERRACE);
    const kitchen = suggestions(KITCHEN);
    assert.equal(terrace.length, 2);
    assert.equal(kitchen.length, 2);
    assert.equal(terrace[0].type, "closer");
    assert.equal(terrace[0].kind, "person");
    assert.equal(terrace[1].type, "add");
    assert.equal(terrace[1].kind, "plant");
    assert.equal(kitchen[1].type, "add");
    assert.equal(kitchen[1].kind, "chair");
    if (kitchen[1].type === "add") assert.equal(kitchen[1].near, "fridge");
    assert.notDeepEqual(terrace, kitchen);
    assert.equal(listedVolumes(TERRACE).some(volume => volume.kind === "railing"), false);
  });
});
