// Atelier d'import, B10: draft a credits-only tool for a new Router model JD ticked.
//
//   node --experimental-strip-types --no-warnings scripts/router-draft.ts <owner/model> [--out draft.md]
//
// Refused unless `router:<owner/model>` is ticked in the register (B7 lock). Reads the public
// schema on docs.comfy.org (free) and writes a French draft; registers nothing in the app.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assertValidated, readRegister } from "../src/lib/workflow-import/validation.ts";
import { closestTools, requestSchema, routerDraft, routerFields } from "../src/lib/workflow-import/router-draft.ts";
import type { UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const id = args.find((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--"));
const outAt = args.indexOf("--out");
if (!id || !/^[a-z0-9-]+\/[^\s]+$/i.test(id)) {
  console.error("usage: router-draft.ts <owner/model> [--out draft.md]");
  process.exit(2);
}
assertValidated(readRegister(JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/registre.json"), "utf8"))), { kind: "router", name: id });
const snapshot = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;
const record = snapshot.router.find(item => item.id === id) ?? { id, inputModalities: [], outputModalities: [], schemaSha: "" };
const response = await fetch(`https://docs.comfy.org/router-schemas/${id}.json`);
if (!response.ok) throw new Error(`schema ${id}: HTTP ${response.status}`);
const { creditRoutes } = await import("../src/lib/router/catalog.ts");
const text = routerDraft(record, routerFields(requestSchema(await response.json())), closestTools(record, creditRoutes(), snapshot.router));
if (outAt >= 0 && args[outAt + 1]) writeFileSync(args[outAt + 1], text);
else process.stdout.write(text);
