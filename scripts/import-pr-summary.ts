// Atelier d'import, B8: the French summary of an import PR for one workflow.
//
//   node --experimental-strip-types --no-warnings scripts/import-pr-summary.ts <workflow-id> [--shots dir] [--out pr.md]
//
// Screenshots first (no Comfy call, the card is opened, not run):
//   ATELIER_CARD=<card> ATELIER_SHOTS=dir npx playwright test e2e/atelier-capture.spec.ts --project=desktop --project=mobile

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { GRAPH_GAPS } from "../src/lib/workflow-import/gaps.gen.ts";
import { WORKFLOW_JOBS } from "../src/lib/workflow-import/jobs.ts";
import { routerTwins, templateLicence } from "../src/lib/workflow-import/licence.ts";
import { suggestAttachment } from "../src/lib/workflow-import/attach.ts";
import { prSummary } from "../src/lib/workflow-import/pr-summary.ts";
import type { UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (flag: string) => { const at = args.indexOf(flag); return at >= 0 ? args[at + 1] : undefined; };
const id = args.find((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--"));
const manifest = WORKFLOWS.find(item => item.id === id);
if (!manifest) {
  console.error(`usage: import-pr-summary.ts <workflow-id> [--shots dir] [--out pr.md] — unknown id ${id ?? ""}`);
  process.exit(2);
}
const folder = join(root, "src/workflows", manifest.group, manifest.id);
const graph = JSON.parse(readFileSync(join(folder, "graph.api.json"), "utf8"));
const catalog = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/comfy-nodes.json"), "utf8")) as { nodes: Record<string, { pack: string }> };
const apiClasses = new Set(Object.entries(catalog.nodes).filter(([, spec]) => spec.pack === "api").map(([type]) => type));
const snapshot = JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/snapshot.json"), "utf8")) as UpstreamSnapshot;
const record = snapshot.templates.find(item => item.name === manifest.template);
const job = WORKFLOW_JOBS.find(item => item.models.includes(manifest.id));
// The draft header (B3) lists what is still to read; a hand-written manifest has none.
const header = readFileSync(join(folder, "manifest.ts"), "utf8").split("\n").filter(line => line.startsWith("//   - ")).map(line => line.slice(7));
const review = header.filter(line => !line.startsWith("rattachement proposé") && !line.startsWith("licence :") && !line.startsWith("jumeau Router"));
const shotsDir = option("--shots");
const card = job ? { id: job.id, title: job.title.fr, route: job.intent ?? job.id } : null;
const shots = shotsDir && card ? ["desktop", "mobile"].map(project => join(shotsDir, `${card.route}-${project}.png`)).filter(existsSync) : [];
const text = prSummary({
  manifest,
  card,
  gaps: GRAPH_GAPS[manifest.id] ?? [],
  licence: templateLicence(record ?? { openSource: null }, graph, apiClasses),
  attach: job ? undefined : suggestAttachment(manifest, WORKFLOW_JOBS, WORKFLOWS).verdict,
  twin: routerTwins(manifest.template, snapshot.router.map(item => item.id))[0],
  review,
  shots,
});
const out = option("--out");
if (out) writeFileSync(out, text);
else process.stdout.write(text);
