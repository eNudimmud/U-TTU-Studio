import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { registry, revision, schemaVersion, specialties, specialists } from "./index.ts";
import { matrix } from "./matrix.ts";
import { describeControls, inspectIntent } from "./selection.ts";
import { feeds, scan } from "./watch.ts";

const doc = new URL("./README.md", import.meta.url);
const [cmd, arg, ...rest] = process.argv.slice(2);
const print = (v: unknown) => console.log(JSON.stringify(v, null, 2));
if (rest.length || (arg && !["explore", "show", "specialists"].includes(cmd))) throw Error("Arguments inattendus");
switch (cmd) {
  case "check":
    if (readFileSync(doc, "utf8") !== matrix()) throw Error("Régénérer la matrice avec node registry/cli.ts matrix");
    print({ revision, schemaVersion, profiles: registry.length, feeds: feeds.length,
      production: registry.filter(p => p.status === "PRODUCTION_READY").length });
    break;
  case "matrix":
    writeFileSync(doc, matrix());
    break;
  case "show": {
    const p = registry.find(p => p.id === arg);
    if (!p) throw Error("Identifiant absent ou inconnu");
    print({ ...p, controls: describeControls(p) });
    break;
  }
  case "specialists": {
    const key = arg ? specialties.parse(arg) : null;
    print(specialists.filter(p => !key || p.specialties.includes(key)).map(p => ({
      id: p.id, name: p.name, specialties: p.specialties, status: p.status,
    })));
    break;
  }
  case "explore": {
    const result = inspectIntent(JSON.parse(arg ?? "{}"));
    print({ ...result, excluded: result.excluded.map(p => ({ id: p.id, reasons: p.reasons })) });
    break;
  }
  case "scan":
  case "watch":
    do {
      const counts = await scan("artifacts/frontier");
      print(counts);
      if (cmd === "scan") {
        if (counts["source-error"]) process.exitCode = 2;
        break;
      }
      await sleep(24 * 60 * 60 * 1000);
    } while (true);
    break;
  default:
    console.log("node registry/cli.ts check | show ID | explore JSON | specialists [groupe] | matrix | scan | watch");
}
