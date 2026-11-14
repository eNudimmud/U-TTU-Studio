import test from "node:test";
import assert from "node:assert/strict";
import { estAbonnement, outilsAbonnement } from "../src/lib/outils/access.ts";
import { intentDe, outilsPublics } from "../src/lib/outils/catalogue.ts";
import { creditRoute } from "../src/lib/router/catalog.ts";

test("subscription workflows have no Router path and stay out of the credits list", () => {
  const credits = new Set(outilsPublics({ creditsOnly: true }).map(tool => intentDe(tool.id)));
  const cloud = outilsAbonnement({ creditsOnly: true });
  assert.ok(cloud.length > 0);
  for (const tool of cloud) {
    assert.equal(credits.has(intentDe(tool.id)), false, tool.id);
    assert.equal(creditRoute(tool.id), null, tool.id);
    assert.equal(estAbonnement(tool.id, { creditsOnly: true }), true);
  }
  assert.equal(outilsAbonnement({ openWeightsOnly: true }).length, 0);
  assert.equal(estAbonnement("img-klein", { creditsOnly: true }), false);
});
