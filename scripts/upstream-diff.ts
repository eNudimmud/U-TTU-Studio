// Atelier d'import, B1: compare two upstream records and print what is new, changed or gone.
//
//   node --experimental-strip-types --no-warnings scripts/upstream-diff.ts <before.json> <after.json> [--json]
//
// Prints French Markdown for the daily note in the Vault (or JSON with --json). Exit code 0
// either way; nothing is written, nothing is imported.

import { readFileSync } from "node:fs";
import { diffMarkdown, diffSnapshots, type UpstreamSnapshot } from "../src/lib/workflow-import/upstream.ts";

const args = process.argv.slice(2);
const files = args.filter(arg => !arg.startsWith("--"));
if (files.length !== 2) {
  console.error("usage: upstream-diff.ts <before.json> <after.json> [--json]");
  process.exit(2);
}
const read = (file: string) => JSON.parse(readFileSync(file, "utf8")) as UpstreamSnapshot;
const diff = diffSnapshots(read(files[0]), read(files[1]));
console.log(args.includes("--json") ? JSON.stringify(diff, null, 2) : diffMarkdown(diff));
