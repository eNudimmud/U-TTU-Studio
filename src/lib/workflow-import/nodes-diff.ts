// Atelier d'import, B6: what a new ComfyUI release changes for the studio — node classes added
// or removed, required inputs added, and which imported graphs gain or lose a gap.

import type { CatalogInput, NodeCatalog } from "./ui-to-api.ts";

export interface NodesDiff {
  added: string[];
  removed: string[];
  /** Classes whose inputs changed; a required input is marked « (obligatoire) ». */
  changed: { name: string; plus: string[]; minus: string[] }[];
}

/** Every input, dynamic-combo children included as `model[option].name`. */
function flatInputs(inputs: readonly CatalogInput[], prefix = ""): string[] {
  return inputs.flatMap(input => [
    `${prefix}${input.name}${input.optional ? "" : " (obligatoire)"}`,
    ...Object.entries(input.children ?? {}).flatMap(([option, children]) => flatInputs(children, `${prefix}${input.name}[${option}].`)),
  ]);
}
const names = (spec: NodeCatalog["nodes"][string]) => flatInputs(spec.inputs ?? []).sort();

export function diffNodes(before: NodeCatalog, after: NodeCatalog): NodesDiff {
  const old = before.nodes;
  const next = after.nodes;
  const added = Object.keys(next).filter(name => !(name in old)).sort();
  const removed = Object.keys(old).filter(name => !(name in next)).sort();
  const changed = Object.keys(next).filter(name => name in old).sort().flatMap(name => {
    const was = new Set(names(old[name]));
    const now = new Set(names(next[name]));
    const plus = [...now].filter(input => !was.has(input));
    const minus = [...was].filter(input => !now.has(input));
    return plus.length || minus.length ? [{ name, plus, minus }] : [];
  });
  return { added, removed, changed };
}

/** `Class: +a, -b`, shortened to counts and three examples past six inputs. */
export function changeLine(item: NodesDiff["changed"][number]): string {
  const all = [...item.plus.map(name => `+${name}`), ...item.minus.map(name => `-${name}`)];
  if (all.length <= 6) return `${item.name}: ${all.join(", ")}`;
  return `${item.name}: ${item.plus.length} entrée(s) ajoutée(s), ${item.minus.length} perdue(s) (ex. ${all.slice(0, 3).join(", ")})`;
}

/** Classes used by imported graphs that lose an input: the vendored list would refuse graphs Comfy still runs. */
export function lostInputs(diff: NodesDiff, used: ReadonlySet<string>): string[] {
  return [
    ...diff.removed.filter(name => used.has(name)).map(name => `${name}: classe retirée`),
    ...diff.changed.filter(item => used.has(item.name) && item.minus.length).map(changeLine),
  ];
}

export interface GapsDiff {
  /** Workflow ids that had no gap and now have one: their card disappears until fixed. */
  broken: { id: string; gaps: string[] }[];
  /** Workflow ids whose gaps are all gone: their card can come back. */
  fixed: string[];
}

export function diffGaps(before: Record<string, readonly string[]>, after: Record<string, readonly string[]>): GapsDiff {
  const broken = Object.keys(after).filter(id => (before[id] ?? []).length === 0 && after[id].length > 0).sort().map(id => ({ id, gaps: [...after[id]] }));
  const fixed = Object.keys(after).filter(id => (before[id] ?? []).length > 0 && after[id].length === 0).sort();
  return { broken, fixed };
}

/** French note for the PR and the Vault. */
export function nodesNote(from: string, to: string, nodes: NodesDiff, gaps: GapsDiff): string {
  const list = (items: string[]) => (items.length ? items.map(item => `  - ${item}`).join("\n") : "  - aucun");
  return [
    `# Nœuds ComfyUI : ${from.slice(0, 7)} → ${to.slice(0, 7)}`,
    "",
    `- Classes nouvelles : ${nodes.added.length}`,
    list(nodes.added),
    `- Classes retirées : ${nodes.removed.length}`,
    list(nodes.removed),
    `- Classes dont les entrées changent : ${nodes.changed.length}`,
    list(nodes.changed.map(changeLine)),
    `- Cartes qui perdent leur graphe (nouveau trou) : ${gaps.broken.length}`,
    list(gaps.broken.map(item => `${item.id} : ${item.gaps.join(", ")}`)),
    `- Cartes réparées (plus aucun trou) : ${gaps.fixed.length}`,
    list(gaps.fixed),
    "",
  ].join("\n");
}
