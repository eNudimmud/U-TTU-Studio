// Atelier d'import, B1: write a dated record of what Comfy publishes (templates, Router models,
// ComfyUI releases). Public sources only, no Comfy account, no credit.
//
//   node --experimental-strip-types --no-warnings scripts/upstream-snapshot.ts [out.json] [--no-schemas]
//
// Default output: src/lib/workflow-import/upstream/snapshot.json. `--no-schemas` skips the
// per-model Router schema reads (about 320 small GETs) and keeps the previous hashes empty.

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  releasesFromGitHub, routerIdsFromLlms, routerRecord, templateShasFromTree, templatesFromIndex,
  type RouterRecord, type UpstreamSnapshot,
} from "../src/lib/workflow-import/upstream.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const out = args.find(arg => !arg.startsWith("--")) ?? join(root, "src/lib/workflow-import/upstream/snapshot.json");
const withSchemas = !args.includes("--no-schemas");

const REPO = "Comfy-Org/workflow_templates";
const LLMS = "https://docs.comfy.org/llms.txt";
const RELEASES = "https://api.github.com/repos/Comfy-Org/ComfyUI/releases?per_page=20";
const github = { accept: "application/vnd.github+json", "user-agent": "u-ttu-studio-atelier" };

async function json(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url} → ${response.status}`);
  return response.json();
}

const branch = await json(`https://api.github.com/repos/${REPO}/branches/main`, github) as { commit?: { sha?: string } };
const commit = branch.commit?.sha ?? null;
if (!commit) throw new Error("workflow_templates: main branch has no commit sha");
const index = await json(`https://raw.githubusercontent.com/${REPO}/${commit}/templates/index.json`);
const tree = await json(`https://api.github.com/repos/${REPO}/git/trees/${commit}?recursive=1`, github);
const templates = templatesFromIndex(index, templateShasFromTree(tree));

const llms = await (await fetch(LLMS)).text();
const ids = routerIdsFromLlms(llms);
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
const router: RouterRecord[] = [];
const queue = [...ids];
async function worker() {
  for (let id = queue.shift(); id; id = queue.shift()) {
    if (!withSchemas) { router.push({ id, inputModalities: [], outputModalities: [], schemaSha: null }); continue; }
    try {
      router.push(routerRecord(id, await json(`https://docs.comfy.org/router-schemas/${id}.json`), sha));
    } catch (error) {
      console.error(`schema ${id}: ${(error as Error).message}`);
      router.push({ id, inputModalities: [], outputModalities: [], schemaSha: null });
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
router.sort((a, b) => a.id.localeCompare(b.id));

const comfyui = releasesFromGitHub(await json(RELEASES, github));

const snapshot: UpstreamSnapshot = {
  version: 1,
  takenAt: new Date().toISOString(),
  sources: { templatesCommit: commit, routerList: LLMS, releases: RELEASES },
  templates,
  router,
  comfyui,
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(snapshot, null, 1)}\n`);
console.log(`${out}: ${templates.length} templates (commit ${commit.slice(0, 7)}), ${router.length} Router models, ${comfyui.length} ComfyUI releases`);
