import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { changeBetween, handleVolumes } from "../src/lib/volumes/handle.ts";
import { nudgePiece } from "../src/lib/volumes/edit.ts";
import { acceptScene, listedVolumes, type VolumeScene } from "../src/lib/volumes/schema.ts";
import { suggestions } from "../src/lib/volumes/suggest.ts";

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

function request(text: string, fixture: string | null, scene?: VolumeScene) {
  return new Request("http://local/api/volumes", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(fixture === null ? {} : { "x-volume-fixture": Buffer.from(fixture, "utf8").toString("base64") }),
    },
    body: JSON.stringify({ text, ...(scene ? { scene } : {}) }),
  });
}

describe("scène en volumes", () => {
  it("a description outside the catalogue becomes the stubbed JSON", async () => {
    const previous = process.env.VOLUMES_TEXT_STUB;
    process.env.VOLUMES_TEXT_STUB = "1";
    const response = await handleVolumes(request("a bakery at dawn, an oven on the left and a cat on the counter", JSON.stringify(BAKERY)));
    const body = await response.json() as { ok: boolean; scene: VolumeScene };
    assert.equal(body.ok, true);
    assert.deepEqual(body.scene.volumes.map(volume => volume.kind).sort(), ["cat", "ground", "oven"]);
    assert.equal(body.scene.label, "a bakery at dawn");
    if (previous === undefined) delete process.env.VOLUMES_TEXT_STUB;
    else process.env.VOLUMES_TEXT_STUB = previous;
  });

  it("invalid model JSON does not invent a scene", async () => {
    const previous = process.env.VOLUMES_TEXT_STUB;
    process.env.VOLUMES_TEXT_STUB = "1";
    const response = await handleVolumes(request("a bakery at dawn, an oven on the left and a cat on the counter", "{"));
    const body = await response.json() as { ok: boolean; scene?: unknown; change: { type: string } };
    assert.equal(body.ok, false);
    assert.equal(body.scene, undefined);
    assert.equal(body.change.type, "invalid");
    assert.equal(acceptScene("not json").ok, false);
    if (previous === undefined) delete process.env.VOLUMES_TEXT_STUB;
    else process.env.VOLUMES_TEXT_STUB = previous;
  });

  it("the live call stays off, and the route never names a model", async () => {
    const previous = process.env.VOLUMES_TEXT_STUB;
    delete process.env.VOLUMES_TEXT_STUB;
    const silent = await handleVolumes(request("a bakery at dawn, an oven and a cat", JSON.stringify(BAKERY)));
    const refused = await silent.json() as { ok: boolean; scene?: unknown };
    assert.equal(refused.ok, false);
    assert.equal(refused.scene, undefined);
    process.env.VOLUMES_TEXT_STUB = "1";
    const response = await handleVolumes(request("a bakery at dawn, an oven and a cat", JSON.stringify(BAKERY)));
    const body = await response.json() as Record<string, unknown>;
    assert.equal("model" in body, false);
    assert.equal("fal" in body, false);
    assert.equal("model_provider" in body, false);
    assert.equal("billed" in body, false);
    const source = readFileSync(new URL("../src/lib/volumes/handle.ts", import.meta.url), "utf8")
      + readFileSync(new URL("../src/lib/volumes/text.ts", import.meta.url), "utf8");
    assert.equal(source.includes("interpret("), false);
    assert.equal(source.includes("revise("), false);
    assert.equal(source.includes("fetch("), false);
    if (previous === undefined) delete process.env.VOLUMES_TEXT_STUB;
    else process.env.VOLUMES_TEXT_STUB = previous;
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
