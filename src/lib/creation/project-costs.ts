// « Coûts du projet » : one CSV line per creation of the project, with the quote shown before the
// run and the real cost read on the balance. Agencies bill per project: this is the sheet they need.
// Nothing is estimated here: an unread cost stays empty and is counted as such.

import type { AssetKind, AssetRecord } from "./assets.ts";

export interface CostLabels {
  kind(kind: AssetKind): string;
  /** The tool's public name for a geste, or "" when it has none. */
  tool(geste: string): string;
  header: readonly [string, string, string, string, string, string, string, string];
  total: string;
}

export interface CostTotals {
  /** Creations counted (examples and public previews never are). */
  count: number;
  /** Sum of the real costs read. */
  real: number;
  /** Sum of the quotes, for the creations that had one. */
  quoted: number;
  /** Creations with no real cost read. */
  unread: number;
}

/** Real creations only: no demo card, no public example. */
export function costAssets(assets: readonly AssetRecord[]): AssetRecord[] {
  return assets.filter(asset => !asset.id.startsWith("demo-") && !asset.preview).sort((a, b) => a.at.localeCompare(b.at));
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function costTotals(assets: readonly AssetRecord[]): CostTotals {
  const list = costAssets(assets);
  let real = 0;
  let quoted = 0;
  let unread = 0;
  for (const asset of list) {
    if (asset.cout === null || !Number.isFinite(asset.cout)) unread += 1;
    else real += asset.cout;
    if (asset.devis !== null && Number.isFinite(asset.devis)) quoted += asset.devis;
  }
  return { count: list.length, real: round2(real), quoted: round2(quoted), unread };
}

/** One CSV cell: quoted when needed, and never read as a formula by a spreadsheet. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function figure(value: number | null, decimal: "," | "."): string {
  if (value === null || !Number.isFinite(value)) return "";
  const text = String(round2(value));
  return decimal === "," ? text.replace(".", ",") : text;
}

/**
 * The sheet: `;` between cells (Excel in French, German and Spanish opens it as columns), a BOM so
 * accents survive, the decimal mark of the language, and a total line at the end.
 */
export function projectCostCsv(assets: readonly AssetRecord[], labels: CostLabels, decimal: "," | "." = ","): string {
  const list = costAssets(assets);
  const rows = list.map(asset => [
    asset.at.slice(0, 16).replace("T", " "),
    labels.kind(asset.kind),
    asset.name,
    labels.tool(asset.geste),
    asset.template,
    figure(asset.devis, decimal),
    figure(asset.cout, decimal),
    asset.media,
  ]);
  const totals = costTotals(assets);
  const total = [labels.total, "", "", "", "", figure(totals.quoted, decimal), figure(totals.real, decimal), ""];
  const lines = [labels.header, ...rows, total].map(row => row.map(cell => csvCell(cell)).join(";"));
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** A file name a client folder can keep: project slug and date. */
export function costFileName(project: string, at = new Date(), prefix = "couts"): string {
  const slug = project.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "projet";
  return `${prefix}-${slug}-${at.toISOString().slice(0, 10)}.csv`;
}
