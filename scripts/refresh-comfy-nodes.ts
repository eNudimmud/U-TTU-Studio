// Atelier d'import, B6: refresh comfy-nodes.json from a ComfyUI release, then gaps.gen.ts.
//
//   node --experimental-strip-types --no-warnings scripts/refresh-comfy-nodes.ts [--ref v0.46.0] [--note out.md] [--force]
//
// Public GitHub only (shallow clone in /tmp): no Comfy account, no credits. Without --ref, the
// latest release. Prints what changed and which cards gain or lose a gap. Guard: when a class an
// imported graph uses loses an input (often the vendor parser missing a new code shape, not Comfy
// removing it), the old list is kept and the script exits 1; --force writes anyway.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { diffGaps, diffNodes, lostInputs, nodesNote } from "../src/lib/workflow-import/nodes-diff.ts";
import type { NodeCatalog } from "../src/lib/workflow-import/ui-to-api.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (flag: string) => { const at = args.indexOf(flag); return at >= 0 ? args[at + 1] : undefined; };
const nodesFile = join(root, "src/lib/workflow-import/comfy-nodes.json");
const gapsFile = join(root, "src/lib/workflow-import/gaps.gen.ts");

async function latestRelease(): Promise<string> {
  const response = await fetch("https://api.github.com/repos/Comfy-Org/ComfyUI/releases/latest", { headers: { accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`GitHub releases ${response.status}`);
  return ((await response.json()) as { tag_name: string }).tag_name;
}

function readGaps(): Record<string, readonly string[]> {
  const text = readFileSync(gapsFile, "utf8");
  return JSON.parse(`{${text.slice(text.indexOf("{") + 1, text.lastIndexOf("}")).replace(/,\s*$/, "")}}`);
}

const ref = option("--ref") ?? await latestRelease();
const checkout = `/tmp/comfyui-${ref}`;
if (!existsSync(checkout)) execFileSync("git", ["-c", "advice.detachedHead=false", "clone", "--quiet", "--depth", "1", "--branch", ref, "https://github.com/Comfy-Org/ComfyUI", checkout], { stdio: "inherit" });
const sha = execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const before = JSON.parse(readFileSync(nodesFile, "utf8")) as NodeCatalog & { sha: string };
const gapsBefore = readGaps();
const fresh = `/tmp/comfy-nodes-${ref}.json`;
execFileSync("python3", [join(root, "scripts/vendor-comfy-nodes.py"), checkout, fresh, sha], { stdio: "inherit" });
const after = JSON.parse(readFileSync(fresh, "utf8")) as NodeCatalog;
const nodes = diffNodes(before, after);
const used = new Set(WORKFLOWS.flatMap(item => Object.values(JSON.parse(readFileSync(join(root, "src/workflows", item.group, item.id, "graph.api.json"), "utf8")) as Record<string, { class_type: string }>).map(node => node.class_type)));
const lost = lostInputs(nodes, used);
if (lost.length && !args.includes("--force")) {
  const note = `${nodesNote(before.sha, sha, nodes, { broken: [], fixed: [] })}\n## Refusé : comfy-nodes.json garde ${before.sha.slice(0, 7)}\n\nDes classes utilisées par les graphes importés perdent une entrée (souvent le lecteur de vendor-comfy-nodes.py qui ne suit pas une nouvelle forme de code, pas Comfy qui la retire) :\n${lost.map(line => `  - ${line}`).join("\n")}\n`;
  const out = option("--note");
  if (out) writeFileSync(out, note);
  process.stdout.write(`${ref}\n${note}`);
  process.exit(1);
}
writeFileSync(nodesFile, readFileSync(fresh, "utf8"));
execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(root, "scripts/write-workflow-gaps.ts")], { stdio: "inherit" });
const note = nodesNote(before.sha, sha, nodes, diffGaps(gapsBefore, readGaps()));
const out = option("--note");
if (out) writeFileSync(out, note);
process.stdout.write(`${ref}\n${note}`);
