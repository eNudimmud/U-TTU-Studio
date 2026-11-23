// Atelier d'import, B7: JD's Monday validation sheet and the dated register behind the lock.
//
//   node --experimental-strip-types --no-warnings scripts/upstream-validation.ts candidats <avant.json> <après.json> [--out candidats.json]
//     seed candidates from two B1 records (new templates, new Router models); the triage fills job, licence, why, estimate
//   ... upstream-validation.ts fiche <candidats.json> [--date AAAA-MM-JJ] [--out fiche.md]
//     the sheet JD reads: refused while a listed candidate still has a field « à compléter »
//   ... upstream-validation.ts appliquer <fiche.md> [--date AAAA-MM-JJ]
//     read JD's ticks and append them, dated, to src/lib/workflow-import/upstream/registre.json
//   ... upstream-validation.ts statut <template:nom | router:id>
//   ... upstream-validation.ts alertes <avant.json> <après.json> [--out alertes.md]
//     B9: imported templates removed or changed, Router models in use removed, published shutdowns
//
// Nothing here fetches, imports or spends. The import scripts refuse any candidate not ticked.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { diffSnapshots, type UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";
import {
  applyFiche, candidatesFromDiff, ficheMarkdown, latestDecisions, readFiche, readRegister, type Candidate,
} from "../src/lib/workflow-import/validation.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const registerFile = join(root, "src/lib/workflow-import/upstream/registre.json");
const [command, ...rest] = process.argv.slice(2);
const files = rest.filter((arg, index) => !arg.startsWith("--") && !rest[index - 1]?.startsWith("--"));
const option = (flag: string) => { const at = rest.indexOf(flag); return at >= 0 ? rest[at + 1] : undefined; };
const zurichToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
const date = option("--date") ?? zurichToday();
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const register = () => readRegister(read(registerFile));
const emit = (text: string) => { const out = option("--out"); if (out) writeFileSync(out, text); else process.stdout.write(text); };

function usage(): never {
  console.error("usage: upstream-validation.ts candidats <avant> <après> | fiche <candidats.json> | appliquer <fiche.md> | statut <clé> | alertes <avant> <après>");
  process.exit(2);
}

if (command === "candidats" && files.length === 2) {
  const after = read(files[1]) as UpstreamSnapshot;
  const diff = diffSnapshots(read(files[0]) as UpstreamSnapshot, after);
  // B5: the Router list of the newer record finds credits-only twins of new partner templates.
  emit(`${JSON.stringify(candidatesFromDiff(diff, after.router.map(item => item.id)), null, 2)}\n`);
} else if (command === "fiche" && files.length === 1) {
  emit(ficheMarkdown(date, read(files[0]) as Candidate[], register()));
} else if (command === "appliquer" && files.length === 1) {
  const sheet = readFiche(readFileSync(files[0], "utf8"));
  const next = applyFiche(register(), sheet, date);
  writeFileSync(registerFile, `${JSON.stringify(next, null, 2)}\n`);
  const count = (decision: string) => sheet.choices.filter(choice => choice.decision === decision).length;
  console.log(`fiche ${sheet.fiche} : ${count("coché")} coché(s), ${count("en attente")} en attente, ${count("écarté")} écarté(s) — registre mis à jour (${date})`);
} else if (command === "statut" && files.length === 1) {
  const entry = latestDecisions(register()).get(files[0]);
  console.log(entry ? `${files[0]} : ${entry.decision} le ${entry.date} (fiche ${entry.fiche})` : `${files[0]} : absent du registre`);
} else if (command === "alertes" && files.length === 2) {
  const { WORKFLOWS } = await import("../src/lib/workflow-import/catalog.gen.ts");
  const { creditModels } = await import("../src/lib/router/catalog.ts");
  const { ROUTER_MODEL } = await import("../src/lib/agent/uttu-comfy.ts");
  const { alertsMarkdown, retirementAlerts } = await import("../src/lib/workflow-import/retirements.ts");
  const diff = diffSnapshots(read(files[0]) as UpstreamSnapshot, read(files[1]) as UpstreamSnapshot);
  emit(alertsMarkdown(retirementAlerts(diff, WORKFLOWS, [...creditModels(), ROUTER_MODEL], date)));
} else {
  usage();
}
