import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  applyFiche, assertValidated, candidateKey, candidatesFromDiff, EMPTY_REGISTER, ficheMarkdown, latestDecisions,
  missingFields, NotValidatedError, priceLine, readFiche, readRegister, sheetCandidates, type Candidate, type Register,
} from "../src/lib/workflow-import/validation.ts";
import type { UpstreamDiff } from "../src/lib/workflow-import/upstream.ts";

const root = join(import.meta.dirname, "..");

const bria: Candidate = {
  kind: "template", name: "api_bria_fibo2_t2i", title: "Bria: FIBO 2.0 Text to Image", job: "option de « Créer une image »",
  model: "BRIA FIBO 2.0", path: "Abonnement Cloud + crédits", estimate: 12.07, licence: "nœud partenaire, sorties commerciales selon Bria",
  why: "Texte vers image avec un contrôle JSON fin des objets.", sha: "aaa",
};
const clean: Candidate = {
  kind: "router", name: "veed/clean-audio", title: "Veed Clean Audio", job: "option de « Nettoyer le son »", model: "veed/clean-audio",
  path: "Crédits seuls", estimate: null, licence: "Router (conditions Comfy)", why: "Donne un chemin crédits seuls à une carte qui n'en a pas.", sha: "s1",
};

test("the sheet lists each candidate with the seven fields JD asked for, two boxes, no box ticked", () => {
  const md = ficheMarkdown("2026-11-23", [bria, clean], EMPTY_REGISTER);
  assert.match(md, /^# Fiche de validation — lundi 23\.11\.2026/);
  assert.match(md, /<!-- fiche:2026-11-23 -->/);
  assert.match(md, /Rien n'est converti, importé, mesuré ni proposé en PR sans ton choix\./);
  assert.match(md, /## 1\. `template:api_bria_fibo2_t2i` — Bria: FIBO 2\.0 Text to Image/);
  for (const label of ["Métier / carte visée", "Modèle", "Chemin", "Prix", "Licence", "Pourquoi utile"]) assert.equal(md.split(`- ${label} : `).length, 3, label);
  assert.match(md, /- Chemin : Abonnement Cloud \+ crédits/);
  assert.match(md, /- Chemin : Crédits seuls/);
  assert.match(md, /- Prix : ≈ 12,07 crédits estimés \(estimation gratuite, pas une mesure\)/);
  assert.match(md, /- Prix : estimation gratuite à lire \(rien n'est dépensé\)/);
  assert.equal((md.match(/^- \[ \] Importer$/gm) ?? []).length, 2);
  assert.equal((md.match(/^- \[ \] Écarter$/gm) ?? []).length, 2);
  assert.doesNotMatch(md, /\[x\]/i);
  assert.match(ficheMarkdown("2026-11-30", [], EMPTY_REGISTER), /Aucun candidat cette semaine\./);
  assert.equal(priceLine(5), "≈ 5 crédits estimés (estimation gratuite, pas une mesure)");
});

test("a candidate with a field still « à compléter » cannot reach JD", () => {
  const seeded: Candidate = { ...bria, job: "à compléter", why: " " };
  assert.deepEqual(missingFields(seeded), ["job", "why"]);
  assert.throws(() => ficheMarkdown("2026-11-23", [seeded], EMPTY_REGISTER), /missing fields for template:api_bria_fibo2_t2i \(job, why\)/);
  assert.throws(() => ficheMarkdown("23.11.2026", [bria], EMPTY_REGISTER), /fiche date/);
});

test("JD's ticks: coché, écarté, none = en attente; both ticked is refused; the register is appended and dated", () => {
  const md = ficheMarkdown("2026-11-23", [bria, clean, { ...clean, name: "pika/pika-music", sha: "s2" }], EMPTY_REGISTER)
    .replace("- [ ] Importer", "- [x] Importer")
    .replace(/(router:veed\/clean-audio[\s\S]*?)- \[ \] Écarter/, "$1- [X] Écarter");
  const sheet = readFiche(md);
  assert.equal(sheet.fiche, "2026-11-23");
  assert.deepEqual(sheet.choices, [
    { candidate: "template:api_bria_fibo2_t2i", decision: "coché", sha: "aaa" },
    { candidate: "router:veed/clean-audio", decision: "écarté", sha: "s1" },
    { candidate: "router:pika/pika-music", decision: "en attente", sha: "s2" },
  ]);
  const register = applyFiche(EMPTY_REGISTER, sheet, "2026-11-24");
  assert.equal(register.entries.length, 3);
  assert.ok(register.entries.every(entry => entry.date === "2026-11-24" && entry.fiche === "2026-11-23"));
  assert.throws(() => applyFiche(register, sheet, "2026-11-24"), /already in the register/);
  assert.throws(() => readFiche(md.replace(/(template:api_bria[\s\S]*?)- \[ \] Écarter/, "$1- [x] Écarter")), /both boxes ticked/);
  assert.throws(() => readFiche("## 1. `template:x` — X\n- [x] Importer"), /no <!-- fiche/);
  assert.deepEqual(readRegister(JSON.parse(JSON.stringify(register))), register);
});

test("the next sheet: pending ones come back, validated ones do not, set-aside ones only when their template changed", () => {
  const music = { ...clean, name: "pika/pika-music", sha: "s2" };
  const register: Register = applyFiche(EMPTY_REGISTER, { fiche: "2026-11-23", choices: [
    { candidate: candidateKey(bria), decision: "coché", sha: "aaa" },
    { candidate: candidateKey(clean), decision: "écarté", sha: "s1" },
    { candidate: candidateKey(music), decision: "en attente", sha: "s2" },
  ] }, "2026-11-23");
  const fresh = { ...bria, name: "api_new" };
  assert.deepEqual(sheetCandidates([bria, clean, music, fresh], register).map(candidateKey), ["router:pika/pika-music", "template:api_new"]);
  assert.deepEqual(sheetCandidates([{ ...clean, sha: "s1-changed" }], register).map(candidateKey), ["router:veed/clean-audio"]);
  const md = ficheMarkdown("2026-11-30", [music, { ...clean, sha: "s1-changed" }], register);
  assert.match(md, /Déjà vu : en attente le 2026-11-23/);
  assert.match(md, /Déjà vu : écarté le 2026-11-23 \(le template a changé depuis\)/);
});

test("the lock refuses anything not ticked, and follows the latest decision", () => {
  assert.throws(() => assertValidated(EMPTY_REGISTER, bria), (error: unknown) => error instanceof NotValidatedError && /absent du registre\) : rien n'est importé/.test(error.message));
  const yes = applyFiche(EMPTY_REGISTER, { fiche: "2026-11-23", choices: [{ candidate: candidateKey(bria), decision: "coché", sha: "aaa" }] }, "2026-11-23");
  assert.equal(assertValidated(yes, bria).date, "2026-11-23");
  const then = applyFiche(yes, { fiche: "2026-11-30", choices: [{ candidate: candidateKey(bria), decision: "écarté", sha: "aaa" }] }, "2026-11-30");
  assert.throws(() => assertValidated(then, bria), /écarté le 2026-11-30/);
  assert.equal(latestDecisions(then).get(candidateKey(bria))?.fiche, "2026-11-30");
});

test("a malformed register is refused rather than read as « nothing ticked »", () => {
  assert.throws(() => readRegister({ entries: [] }), /version 1/);
  assert.throws(() => readRegister({ version: 1, entries: [{ candidate: "x", decision: "coché", date: "2026-11-23", fiche: "2026-11-23" }] }), /candidate x/);
  assert.throws(() => readRegister({ version: 1, entries: [{ candidate: "template:x", decision: "oui", date: "2026-11-23", fiche: "2026-11-23" }] }), /decision oui/);
  assert.throws(() => readRegister({ version: 1, entries: [{ candidate: "template:x", decision: "coché", date: "23.11", fiche: "2026-11-23" }] }), /date for template:x/);
});

test("seeding from a B1 diff: templates are « Abonnement Cloud + crédits », Router models « Crédits seuls », the rest à compléter", () => {
  const diff = {
    from: "a", to: "b", comfyui: [],
    templates: { added: [{ name: "t", title: "T", category: "Image", date: null, models: ["M"], tags: [], openSource: true, requiresCustomNodes: [], inputs: [], usage: null, minComfyUIVersion: null, fileSha: "f" }], changed: [], removed: [] },
    router: { added: [{ id: "veed/clean-audio", inputModalities: ["audio"], outputModalities: ["audio"], schemaSha: "s" }], changed: [], removed: [] },
  } satisfies UpstreamDiff;
  const seeded = candidatesFromDiff(diff);
  assert.deepEqual(seeded.map(item => [candidateKey(item), item.path, item.sha]), [["template:t", "Abonnement Cloud + crédits", "f"], ["router:veed/clean-audio", "Crédits seuls", "s"]]);
  assert.deepEqual(missingFields(seeded[0]), ["job", "why"]);
  assert.deepEqual(missingFields(seeded[1]), ["job", "why"]);
});

test("the committed register starts empty: nothing is ticked until JD's first sheet", () => {
  const register = readRegister(JSON.parse(readFileSync(join(root, "src/lib/workflow-import/upstream/registre.json"), "utf8")));
  assert.deepEqual(register, EMPTY_REGISTER);
});
