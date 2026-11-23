// « Salut Uttu » on an empty board. prepareIntent itself accepts that line (qualification,
// simulated Comfy, nothing posted): the same call returns INTENT_PREPARED on 598e5abf and on
// main after #373–#401. The failure is older. A greeting or a question is not a film, so the
// turn answers it instead of calling prepareIntent. A real film line still prepares.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { VaultEntry, VaultStore } from "../src/lib/coffre/store.ts";
import { createCinemaController, type CinemaClient, type ControllerPorts } from "../src/lib/cinema/controller.ts";
import { cinemaMetaPath, emptyMeta, metaJson, noLock, projectFiles } from "../src/lib/cinema/journal.ts";
import type { StorageLike } from "../src/lib/cinema/types.ts";
import { cheminJson, storyboardJson } from "../src/lib/storyboard/storyboard.ts";
import { agentReading, shellForStory } from "../src/lib/storyboard/u11-agent.ts";
import { storyweaveFailure, utteranceKind } from "../src/lib/storyweave/talk.ts";

const PROJECT = "atelier";
const NOW = new Date("2026-11-23T02:00:00Z");

function memory(): StorageLike {
  const map = new Map<string, string>();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, removeItem: key => { map.delete(key); } };
}
function memoryVault(): VaultStore {
  const map = new Map<string, VaultEntry>();
  return { list: async () => [...map.values()], get: async path => map.get(path) ?? null, put: async entry => { map.set(entry.path, { ...entry }); }, remove: async path => { map.delete(path); } };
}

describe("Salut Uttu on an empty board", () => {
  it("prepareIntent accepts the line and does not post", async () => {
    const calls: string[] = [];
    const client = {
      async user() { calls.push("user"); return { id: "acct-1" }; },
      async submit() { calls.push("submit"); return "job-0123456789"; },
      async status() { return "success"; },
      async job() { return { status: "success", outputs: {} }; },
    } as CinemaClient;
    const references = Array.from({ length: 9 }, (_, index) => ({
      referenceId: `r${index}`, category: (index % 2 ? "decor" : "cast") as "cast" | "decor", name: `Ref ${index}`, locked: false,
    }));
    const reading = agentReading("Salut Uttu", references.map(item => ({ id: item.referenceId, category: item.category, name: item.name, description: "" })));
    const shell = shellForStory("Salut Uttu", reading, { format: "paysage", rendu: "fidele", suffix: "k3f9ab", now: NOW.toISOString() });
    assert.equal(shell.sequences.length, 0);
    const vault = memoryVault();
    const ports: ControllerPorts = {
      storage: memory(), vault, lock: noLock, paidLocks: { request: async (_name, _options, fn) => fn({}) }, sessionId: "tab-1",
      client: () => client, now: () => NOW, uuid: () => "00000000-0000-4000-8000-000000000001", seed: () => 7,
      trancheCapCredits: 10, campaign: { capCredits: 300, priorCredits: 0 }, balance: async () => null,
      projectAvailable: async () => true, openWeightsMode: true, purpose: "demo",
    };
    const files = projectFiles(vault, PROJECT);
    await files.put({ path: cheminJson(shell.id), text: storyboardJson(shell), updatedAt: 0 });
    await files.put({ path: cinemaMetaPath(shell.id), text: metaJson(emptyMeta(shell.id)), updatedAt: 0 });
    const prepared = await createCinemaController(ports).prepareIntent({
      scope: { projectId: PROJECT, storyboardId: shell.id }, locale: "fr", selectedShotId: null,
      userText: reading.userText, locks: {}, references, capabilities: [], purpose: "qualification", estimate: null,
    });
    assert.equal(prepared.ok, true);
    assert.equal(prepared.code, "INTENT_PREPARED");
    assert.equal(prepared.data?.context.shots.length, 0);
    assert.deepEqual(calls, ["user"]);
  });

  it("a greeting or a question is talk, and an order or a story stays a film", () => {
    for (const line of ["Salut Uttu", "Salut Uttu !", "Hello Uttu", "Bonjour", "Hallo", "Hola", "Merci", "Thanks", "Who are you?", "Qui es-tu ?", "Comment vas-tu ?", "Was ist ein Storyboard?", "¿Quién eres?"]) {
      assert.equal(utteranceKind(line), "talk", line);
    }
    for (const line of [
      "A quiet walk at night, one line at the gate.",
      "Ajoute un plan où il pleut",
      "Salut, ajoute un plan",
      "Peux-tu ajouter un plan de nuit ?",
      "Can you add a shot of the rain?",
      "Écris le film d'une pluie sur le quai",
    ]) {
      assert.equal(utteranceKind(line), "film", line);
    }
  });

  it("the console line keeps the controller code the screen does not show", () => {
    assert.equal(storyweaveFailure("prepareIntent", "PROJECT_UNAVAILABLE", [{ code: "PROJECT_UNAVAILABLE", detail: ".uttu/sb-missing.json" }]), "[storyweave] prepareIntent PROJECT_UNAVAILABLE (.uttu/sb-missing.json)");
    assert.equal(storyweaveFailure("prepareIntent", "WORKFLOW_UNQUALIFIED"), "[storyweave] prepareIntent WORKFLOW_UNQUALIFIED");
    assert.equal(storyweaveFailure("submitIntent", "ACCOUNT_UNAVAILABLE", [{ detail: "no id" }]), "[storyweave] submitIntent ACCOUNT_UNAVAILABLE (no id)");
  });
});
