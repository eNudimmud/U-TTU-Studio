/**
 * Atelier d'import, B2: what `scripts/convert-workflow-templates.ts` converts.
 * - no argument: every template that already has a manifest (unchanged behaviour);
 * - `--template <name> --to src/workflows/<group>/<id>`: one template that has no manifest yet,
 *   written as `graph.api.json` in that folder, so the manifest draft can follow. B7: only when
 *   JD ticked it on a validation sheet (`assertValidated`), checked before any fetch or write.
 */
import { assertValidated, type Register } from "./validation.ts";

export type ConvertTarget =
  | { kind: "existing" }
  | { kind: "new"; template: string; folder: string; group: string; id: string };

const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function convertTarget(argv: readonly string[], known: { templates: readonly string[]; ids: readonly string[]; groups: readonly string[]; register: Register }): ConvertTarget {
  if (!argv.length) return { kind: "existing" };
  const value = (flag: string) => {
    const at = argv.indexOf(flag);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  const unknown = argv.filter((arg, index) => arg.startsWith("--") ? arg !== "--template" && arg !== "--to" : argv[index - 1] !== "--template" && argv[index - 1] !== "--to");
  if (unknown.length) throw new Error(`unknown argument: ${unknown.join(" ")}`);
  const template = value("--template");
  const to = value("--to");
  if (!template || !to) throw new Error("usage: --template <name> --to src/workflows/<group>/<id>");
  if (!NAME.test(template)) throw new Error(`template name: ${template}`);
  if (known.templates.includes(template)) throw new Error(`${template} already has a manifest: run without arguments to refresh it`);
  const match = /^src\/workflows\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/.exec(to);
  if (!match || !SLUG.test(match[2])) throw new Error(`--to must be src/workflows/<group>/<id>: ${to}`);
  const [, group, id] = match;
  if (!known.groups.includes(group)) throw new Error(`unknown group ${group} (${known.groups.join(", ")})`);
  if (known.ids.includes(id)) throw new Error(`workflow id ${id} is already used`);
  assertValidated(known.register, { kind: "template", name: template });
  return { kind: "new", template, folder: `src/workflows/${group}/${id}`, group, id };
}
