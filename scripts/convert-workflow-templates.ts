// Fetch the official UI templates and write graph.api.json beside each manifest.
// Source: https://github.com/Comfy-Org/workflow_templates (public templates/*.json).
// This does not call Comfy Cloud or a local Comfy server.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { uiToApi, type NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as NodeCatalog;
const raw = "https://raw.githubusercontent.com/Comfy-Org/workflow_templates/main/templates/";

interface Row {
  id: string;
  template: string;
  group: string;
  file: string;
}

function manifests(): Row[] {
  const text = readFileSync(join(root, "src/lib/workflow-import/catalog.gen.ts"), "utf8");
  const rows: Row[] = [];
  for (const match of text.matchAll(/from "([^"]+manifest\.ts)"/g)) {
    const file = join(root, "src/lib/workflow-import", match[1]);
    const body = readFileSync(file, "utf8");
    const id = body.match(/"id": "([^"]+)"/)?.[1];
    const template = body.match(/"template": "([^"]+)"/)?.[1];
    const group = body.match(/"group": "([^"]+)"/)?.[1];
    if (!id || !template || !group) throw new Error(`manifest ${file}`);
    rows.push({ id, template, group, file });
  }
  return rows;
}

const cache = join("/tmp/wf-ui");
mkdirSync(cache, { recursive: true });

for (const row of manifests()) {
  const cached = join(cache, `${row.template}.json`);
  let workflow: unknown;
  try {
    workflow = JSON.parse(readFileSync(cached, "utf8"));
  } catch {
    const response = await fetch(`${raw}${row.template}.json`);
    if (!response.ok) {
      console.log(`${row.id}\tFETCH ${response.status}`);
      continue;
    }
    const text = await response.text();
    writeFileSync(cached, text);
    workflow = JSON.parse(text);
  }
  const converted = uiToApi(workflow, catalog);
  const dest = join(dirname(row.file), "graph.api.json");
  writeFileSync(dest, `${JSON.stringify(converted.graph, null, 2)}\n`);
  const classes = new Set(Object.values(converted.graph).map(node => node.class_type));
  console.log([
    row.id,
    `nodes=${Object.keys(converted.graph).length}`,
    `classes=${classes.size}`,
    converted.unknown.length ? `unknown=${converted.unknown.join("|")}` : "unknown=0",
    converted.missing.length ? `missing=${converted.missing.join("|")}` : "missing=0",
  ].join("\t"));
}
