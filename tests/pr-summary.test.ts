import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { priceText, prSummary } from "../src/lib/workflow-import/pr-summary.ts";

const layers = WORKFLOWS.find(item => item.id === "seedream-layers")!;

test("the summary tells JD what the card does, where, path, price, licence, shots and what is open", () => {
  const md = prSummary({
    manifest: layers,
    card: { id: "separate-layers", title: "Séparer les calques", route: "separate-layers" },
    gaps: [], licence: "nœud partenaire : conditions du fournisseur", review: [], shots: ["a-desktop.png", "a-mobile.png"],
    twin: "bytedance/seedream-5-0",
  });
  assert.match(md, new RegExp(`^## ${layers.title.fr}\\n\\n\\*\\*Ce que fait la carte :\\*\\* ${layers.line.fr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  assert.match(md, /- Où elle apparaît : carte « Séparer les calques » \(`\/studio#outils\/separate-layers`\)/);
  assert.match(md, /- Chemin : Abonnement Cloud \+ crédits — jumeau Router en crédits seuls : `bytedance\/seedream-5-0` \(à vérifier\)/);
  assert.match(md, /- Prix : ≈ \d+(\.\d+)? crédits estimés pour le calque \(estimation, pas une mesure\)/);
  assert.match(md, /### Captures\n\n- a-desktop\.png\n- a-mobile\.png/);
  assert.match(md, /### Reste à faire\n\n- rien/);
  assert.match(md, /Rien n'est fusionné sans l'OK de JD\.\n$/);
});

test("a draft not attached, with a gap and no price, lists everything still open and no shots", () => {
  const md = prSummary({ manifest: { ...layers, price: { source: "unavailable" } }, card: null, gaps: ["missing:3.size"], licence: null, attach: "nouvelle carte : aucune carte n'a la forme audio→mesh", review: ["traductions à relire"], shots: [] });
  assert.match(md, /- Où elle apparaît : pas encore rattachée/);
  assert.match(md, /- Prix : pas encore de prix : la carte reste cachée \(aucun crédit dépensé\)/);
  assert.match(md, /- Licence : à lire/);
  assert.match(md, /- Rattachement proposé : nouvelle carte/);
  assert.match(md, /- aucune \(la carte n'est pas visible : prix ou trou\)/);
  assert.match(md, /- rattacher à une carte de jobs\.ts\n- trou du graphe : missing:3\.size \(la carte reste cachée\)\n- traductions à relire/);
});

test("price lines: a range, per unit, and never shown as measured", () => {
  assert.equal(priceText({ source: "estimate_credits", unit: "second", credits: 2, high: 4 }), "≈ 2 à 4 crédits estimés pour la seconde (estimation, pas une mesure)");
  assert.equal(priceText({ source: "estimate_credits", unit: "frames", credits: 3, per: 81 }), "≈ 3 crédits estimés pour 81 images (estimation, pas une mesure)");
});
