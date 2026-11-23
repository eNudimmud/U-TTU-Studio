// Fetch the official UI templates and write graph.api.json beside each manifest.
// Source: https://github.com/Comfy-Org/workflow_templates (public templates/*.json).
// This does not call Comfy Cloud or a local Comfy server.
//
//   node --experimental-strip-types --no-warnings scripts/convert-workflow-templates.ts
//     every template that already has a manifest
//   ... scripts/convert-workflow-templates.ts --template <name> --to src/workflows/<group>/<id>
//     one new template, before its manifest exists (atelier d'import, B2), only if JD ticked it (B7)

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { uiToApi, type NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";
import { convertTarget } from "../src/lib/workflow-import/convert-target.ts";
import { PURPOSE_GROUPS } from "../src/lib/workflow-import/schema.ts";
import { readRegister } from "../src/lib/workflow-import/validation.ts";
import { draftManifest, manifestSource, type ApiGraph } from "../src/lib/workflow-import/draft.ts";
import type { TemplateRecord, UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";
import { existsSync } from "node:fs";
import { routerTwins, templateLicence } from "../src/lib/workflow-import/licence.ts";
import { suggestAttachment } from "../src/lib/workflow-import/attach.ts";
import { WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";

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

const rows = manifests();
const target = convertTarget(process.argv.slice(2), {
  templates: rows.map(row => row.template),
  ids: rows.map(row => row.id),
  groups: PURPOSE_GROUPS,
  // B7: a new template converts only when JD ticked it on a validation sheet.
  register: readRegister(JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/registre.json"), "utf8"))),
});
const work: Row[] = target.kind === "existing"
  ? rows
  : [{ id: target.id, template: target.template, group: target.group, file: join(root, target.folder, "manifest.ts") }];

for (const row of work) {
  const cached = join(cache, `${row.template}.json`);
  let workflow: unknown;
  try {
    workflow = JSON.parse(readFileSync(cached, "utf8"));
  } catch {
    const response = await fetch(`${raw}${row.template}.json`);
    if (!response.ok) {
      console.log(`${row.id}\tFETCH ${response.status}`);
      if (target.kind === "new") process.exitCode = 1;
      continue;
    }
    const text = await response.text();
    writeFileSync(cached, text);
    workflow = JSON.parse(text);
  }
  const converted = uiToApi(workflow, catalog);
  mkdirSync(dirname(row.file), { recursive: true });
  const dest = join(dirname(row.file), "graph.api.json");
  writeFileSync(dest, `${JSON.stringify(converted.graph, null, 2)}\n`);
  if (target.kind === "new" && !existsSync(row.file)) {
    // B3: the manifest draft, from the graph and the B1 record of the template; to read before any PR.
    const snapshot = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;
    const record: TemplateRecord = snapshot.templates.find(item => item.name === row.template)
      ?? { name: row.template, title: row.template, category: "", date: null, models: [], tags: [], openSource: null, requiresCustomNodes: [], inputs: [], usage: null, minComfyUIVersion: null, fileSha: null };
    const draft = draftManifest({ template: record, graph: converted.graph as ApiGraph, catalog, group: target.group as never, id: row.id, rank: rows.length + 1 });
    // B5: the licence from the graph, and a Router twin with a credits-only path.
    const apiClasses = new Set(Object.entries(catalog.nodes).filter(([, spec]) => spec.pack === "api").map(([type]) => type));
    const licence = templateLicence(record, converted.graph, apiClasses);
    draft.review.unshift(`licence : ${licence ?? "à lire (rien dans le graphe ni l'index)"}`);
    const twin = routerTwins(row.template, snapshot.router.map(item => item.id))[0];
    if (twin) draft.review.unshift(`jumeau Router probable : ${twin} (crédits seuls, sans abonnement Cloud) : à vérifier, c'est peut-être le meilleur chemin`);
    // B4: which card it joins, or a duplicate to set aside.
    draft.review.unshift(`rattachement proposé : ${suggestAttachment(draft.manifest, WORKFLOW_JOBS, WORKFLOWS).verdict}`);
    writeFileSync(row.file, manifestSource(draft));
    console.log(`${row.id}	brouillon de manifeste écrit, à relire :
${draft.review.map(line => `  - ${line}`).join("\n")}`);
    console.log("ensuite : node scripts/index-workflows.mjs && node --experimental-strip-types --no-warnings scripts/write-workflow-gaps.ts");
  }
  const classes = new Set(Object.values(converted.graph).map(node => node.class_type));
  console.log([
    row.id,
    `nodes=${Object.keys(converted.graph).length}`,
    `classes=${classes.size}`,
    converted.unknown.length ? `unknown=${converted.unknown.join("|")}` : "unknown=0",
    converted.missing.length ? `missing=${converted.missing.join("|")}` : "missing=0",
  ].join("\t"));
}
