import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleVolumes } from "../src/lib/volumes/handle.ts";
import { revise, nudgePiece } from "../src/lib/volumes/edit.ts";
import { interpret } from "../src/lib/volumes/interpret.ts";
import { acceptScene, listedVolumes } from "../src/lib/volumes/schema.ts";
import { suggestions } from "../src/lib/volumes/suggest.ts";

const TERRACE = "un toit en terrasse la nuit, deux chaises, une table, quelqu'un debout près du garde-corps";
const KITCHEN = "a small kitchen, a fridge on the left, a person at the sink";
const KITCHEN_DE = "Eine kleine Küche, ein Kühlschrank links, eine Person am Spülbecken";
const KITCHEN_ES = "Una cocina pequeña, una nevera a la izquierda, una persona en el fregadero";

function kinds(text: string): string[] {
  return [...new Set(interpret(text).volumes.map(volume => volume.kind))].sort();
}

function ofKind(text: string, kind: string) {
  return interpret(text).volumes.filter(volume => volume.kind === kind);
}

describe("scène en volumes", () => {
  it("reads a roof terrace from the words, not a default alley", () => {
    const scene = interpret(TERRACE);
    assert.equal(scene.night, true);
    assert.equal(scene.label, "un toit en terrasse la nuit");
    assert.equal(scene.label.includes("…"), false);
    assert.equal(ofKind(TERRACE, "chair").length, 2);
    assert.equal(ofKind(TERRACE, "table").length, 1);
    assert.equal(ofKind(TERRACE, "person").length, 1);
    assert.ok(ofKind(TERRACE, "railing").length >= 1);
    assert.equal(ofKind(TERRACE, "car").length, 0);
    assert.equal(ofKind(TERRACE, "ground").length, 1);
    const table = ofKind(TERRACE, "table")[0];
    const person = ofKind(TERRACE, "person")[0];
    assert.ok(person.pos[2] > table.pos[2], "the person stands further back than the table");
    const rail = ofKind(TERRACE, "railing").sort((a, b) => b.pos[2] - a.pos[2])[0];
    const distance = Math.hypot(person.pos[0] - rail.pos[0], person.pos[2] - rail.pos[2]);
    assert.ok(distance < 2.2, `person near the rail, was ${distance}`);
  });

  it("puts a fridge on the left and a person at the sink", () => {
    for (const text of [KITCHEN, KITCHEN_DE, KITCHEN_ES]) {
      const scene = interpret(text);
      assert.equal(scene.night, false, text);
      const fridge = scene.volumes.find(volume => volume.kind === "fridge");
      const sink = scene.volumes.find(volume => volume.kind === "sink");
      const person = scene.volumes.find(volume => volume.kind === "person");
      assert.ok(fridge && sink && person, text);
      assert.ok(fridge.pos[0] < sink.pos[0], text);
      assert.ok(fridge.pos[0] < 0, text);
      assert.ok(Math.hypot(person.pos[0] - sink.pos[0], person.pos[2] - sink.pos[2]) < 1.8, text);
      assert.ok(scene.volumes.some(volume => volume.kind === "wall"), text);
      assert.equal(scene.volumes.filter(volume => volume.kind === "car").length, 0);
    }
    assert.notDeepEqual(kinds(TERRACE), kinds(KITCHEN));
  });

  it("rejects invalid JSON and does not invent a scene", () => {
    assert.equal(acceptScene("not json").ok, false);
    assert.equal(acceptScene('{"label":"x","night":false,"volumes":[]}').ok, false);
    assert.equal(acceptScene('{"label":"x","night":false,"volumes":[{"id":"a","name":"A","kind":"box","shape":"box","pos":[0,0,0],"size":[1,1,1],"rotY":0}]}').ok, false);
    const scene = interpret(KITCHEN);
    assert.equal(acceptScene(JSON.stringify(scene)).ok, true);
  });

  it("moves, adds, removes and resizes the named piece, and leaves the rest", () => {
    const scene = interpret(KITCHEN);
    const before = scene.volumes.find(volume => volume.kind === "person")!;
    const moved = revise(scene, "Move the person closer");
    assert.equal(moved.change.type, "move");
    const person = moved.scene.volumes.find(volume => volume.kind === "person")!;
    assert.ok(person.pos[2] < before.pos[2]);
    assert.equal(moved.scene.volumes.length, scene.volumes.length);

    const planted = revise(moved.scene, "Add a plant by the fridge");
    assert.equal(planted.change.type, "add");
    assert.equal(planted.change.kind, "plant");
    assert.ok(planted.scene.volumes.some(volume => volume.kind === "plant"));

    const removed = revise(planted.scene, "enlève l'évier");
    assert.equal(removed.change.type, "remove");
    assert.equal(removed.change.kind, "sink");
    assert.equal(removed.scene.volumes.some(volume => volume.kind === "sink"), false);
    assert.ok(removed.scene.volumes.some(volume => volume.kind === "fridge"));

    const grown = revise(scene, "rends le frigo plus grand");
    assert.equal(grown.change.type, "resize");
    const fridge = grown.scene.volumes.find(volume => volume.kind === "fridge")!;
    const original = scene.volumes.find(volume => volume.kind === "fridge")!;
    assert.ok(fridge.size[1] > original.size[1]);
  });

  it("says when a sentence is not a change, and keeps the scene", () => {
    const scene = interpret(TERRACE);
    const same = revise(scene, "fais pleuvoir des diamants");
    assert.equal(same.change.type, "none");
    assert.deepEqual(same.scene, scene);
    const nudged = nudgePiece(scene, scene.volumes.find(volume => volume.kind === "table")!.id, "near");
    assert.notDeepEqual(nudged.volumes.find(volume => volume.kind === "table")!.pos, scene.volumes.find(volume => volume.kind === "table")!.pos);
  });

  it("builds two suggestions from the current scene", () => {
    const terrace = suggestions(interpret(TERRACE));
    const kitchen = suggestions(interpret(KITCHEN));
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
    assert.equal(listedVolumes(interpret(TERRACE)).some(volume => volume.kind === "railing"), false);
    const without = revise(interpret(TERRACE), "enlève le personnage");
    const again = suggestions(without.scene);
    assert.notEqual(again[0].kind, "person");
  });

  it("the text route validates and never names a model", async () => {
    const response = await handleVolumes(new Request("http://local/api/volumes", {
      method: "POST",
      body: JSON.stringify({ text: KITCHEN }),
    }));
    const body = await response.json() as Record<string, unknown>;
    assert.equal(body.ok, true);
    assert.equal(body.billed, false);
    assert.equal("model" in body, false);
    assert.equal("fal" in body, false);
    assert.equal("model_provider" in body, false);
    const bad = await handleVolumes(new Request("http://local/api/volumes", {
      method: "POST",
      body: JSON.stringify({ text: "nope", scene: { label: "", night: false, volumes: [] } }),
    }));
    const refused = await bad.json() as { ok: boolean; change: { type: string }; scene?: unknown };
    assert.equal(refused.ok, false);
    assert.equal(refused.change.type, "invalid");
    assert.equal(refused.scene, undefined);
  });
});
