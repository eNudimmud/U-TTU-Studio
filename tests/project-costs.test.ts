import test from "node:test";
import assert from "node:assert/strict";
import type { AssetRecord } from "../src/lib/creation/assets.ts";
import { costFileName, costTotals, csvCell, projectCostCsv, type CostLabels } from "../src/lib/creation/project-costs.ts";

const base: AssetRecord = { id: "a", kind: "importe", name: "Affiche", at: "2026-11-20T10:15:00.000Z", prompt: "", geste: "outil-img-seedream", template: "bytedance/seedream-5.5", refs: [], devis: 8.44, cout: 8.4, media: "Projets/p/Assets/a.png", note: "", preview: null, loose: false };
const labels: CostLabels = {
  kind: kind => ({ personnage: "Personnage", decor: "Lieu", plan: "Vidéo", son: "Son", importe: "Fichier" })[kind],
  tool: geste => geste === "outil-img-seedream" ? "Seedream" : "",
  header: ["Date", "Type", "Nom", "Outil", "Modèle", "Devis", "Coût réel", "Fichier"],
  total: "Total",
};

test("totals count real creations only and never invent an unread cost", () => {
  const list = [
    base,
    { ...base, id: "b", kind: "decor" as const, devis: 6, cout: null, at: "2026-11-21T09:00:00.000Z" },
    { ...base, id: "demo-x", cout: 99 },
    { ...base, id: "ex", preview: "/exemples/x.webp", cout: 50 },
  ];
  assert.deepEqual(costTotals(list), { count: 2, real: 8.4, quoted: 14.44, unread: 1 });
});

test("the sheet opens as columns in a French Excel: BOM, semicolons, decimal comma, total line", () => {
  const csv = projectCostCsv([{ ...base, id: "b", at: "2026-11-21T09:00:00.000Z", name: "Décor; nuit", cout: null, devis: 6 }, base], labels, ",");
  assert.ok(csv.startsWith("\uFEFFDate;Type;Nom;Outil;Modèle;Devis;Coût réel;Fichier\r\n"));
  const lines = csv.slice(1).trim().split("\r\n");
  assert.equal(lines.length, 4);
  // Oldest first.
  assert.equal(lines[1], "2026-11-20 10:15;Fichier;Affiche;Seedream;bytedance/seedream-5.5;8,44;8,4;Projets/p/Assets/a.png");
  assert.equal(lines[2], "2026-11-21 09:00;Fichier;\"Décor; nuit\";Seedream;bytedance/seedream-5.5;6;;Projets/p/Assets/a.png");
  assert.equal(lines[3], "Total;;;;;14,44;8,4;");
  assert.ok(projectCostCsv([base], labels, ".").includes(";8.44;8.4;"));
});

test("a name can never become a spreadsheet formula", () => {
  assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(csvCell("+41 79"), "'+41 79");
  assert.equal(csvCell("@cmd"), "'@cmd");
  assert.equal(csvCell("ligne\nsuivante"), "\"ligne\nsuivante\"");
  assert.equal(csvCell("Affiche"), "Affiche");
});

test("the file name keeps the project and the day", () => {
  assert.equal(costFileName("Café Été 2027", new Date("2026-11-22T12:00:00Z")), "couts-cafe-ete-2027-2026-11-22.csv");
  assert.equal(costFileName("", new Date("2026-11-22T12:00:00Z"), "costs"), "costs-projet-2026-11-22.csv");
});
