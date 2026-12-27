import { matrix } from "./matrix.ts";
import { scenarios, type Scenario } from "./selection.ts";

const name = process.argv[2];
if (!Object.hasOwn(scenarios, name)) {
  console.error("Usage: node registry/cli.ts cinema|anime|3d");
  process.exitCode = 1;
} else {
  console.table(matrix(name as Scenario));
}
