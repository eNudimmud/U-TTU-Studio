import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { creditRoutes } from "../src/lib/router/catalog.ts";
import { closestTools, requestSchema, routerDraft, routerFields } from "../src/lib/workflow-import/router-draft.ts";
import type { UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";

const root = join(import.meta.dirname, "..");
const snapshot = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;

// Shape of a docs.comfy.org/router-schemas document (veed/clean-audio, 22.11.2026), body behind a $ref.
const doc = {
  openapi: "3.0.2",
  paths: { "/v2/models/veed/clean-audio": { post: { requestBody: { content: { "application/json": { schema: { $ref: "#/components/schemas/Body" } } } } } } },
  components: { schemas: { Body: {
    required: ["audio_url"],
    properties: {
      audio_url: { type: "string", format: "uri" },
      strength: { type: "number", default: 0.874 },
      output_format: { type: "string", enum: ["flac", "mp3"], default: "flac" },
      prompt: { type: "string" },
      image_urls: { type: "array" },
    },
  } } },
};

test("fields from a published schema: required, media read from the name, options and defaults kept", () => {
  const fields = routerFields(requestSchema(doc));
  assert.deepEqual(fields.map(field => [field.name, field.required, field.media]), [
    ["audio_url", true, "audio"], ["strength", false, null], ["output_format", false, null], ["prompt", false, null], ["image_urls", false, "image"],
  ]);
  assert.deepEqual(fields[2].options, ["flac", "mp3"]);
  assert.throws(() => requestSchema({}), /not a Router schema document/);
});

test("the draft: credits only, price « à estimer », a sketch that maps media and prompt, nothing registered", () => {
  const record = { id: "veed/clean-audio", inputModalities: ["audio"], outputModalities: ["audio"], schemaSha: "s" };
  const md = routerDraft(record, routerFields(requestSchema(doc)), []);
  assert.match(md, /^## Modèle Router `veed\/clean-audio`\n\n- Chemin : Crédits seuls \(Comfy Router, sans abonnement Cloud\)/);
  assert.match(md, /- Prix : à estimer \(estimation gratuite\) — jamais inventé/);
  assert.match(md, /"audio_url": input\.audioUrl,/);
  assert.match(md, /"prompt": input\.prompt,/);
  assert.match(md, /"image_urls": input\.imageUrl,/);
  assert.doesNotMatch(md, /"strength"/);
  assert.match(md, /credits: 0, \/\/ à estimer, jamais inventé/);
  assert.match(md, /- Cartes possibles \(mêmes médias\) : aucune : nouvelle carte/);
});

test("closest tools: an existing credit tool's model finds the other tools with the same media, never itself", () => {
  const routes = creditRoutes();
  const byId = new Map(snapshot.router.map(record => [record.id, record]));
  const route = routes.find(item => byId.has(item.model) && routes.some(other => other.model !== item.model && byId.has(other.model)
    && JSON.stringify(byId.get(other.model)!.inputModalities.toSorted()) === JSON.stringify(byId.get(item.model)!.inputModalities.toSorted())
    && JSON.stringify(byId.get(other.model)!.outputModalities.toSorted()) === JSON.stringify(byId.get(item.model)!.outputModalities.toSorted())))!;
  const found = closestTools(byId.get(route.model)!, routes, snapshot.router);
  assert.ok(found.length > 0);
  assert.ok(found.every(line => !line.endsWith(`, ${route.model})`)));
});
