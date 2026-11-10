import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shellAlias } from "../src/lib/studio-alias.ts";

test("cinema and anime routes land on the shell step and keep the project", () => {
  assert.equal(shellAlias("cinema", null, {}), "/studio?u=cinema&step=personnage#personnage");
  assert.equal(shellAlias("anime", "cast", {}), "/studio?u=anime&step=personnage#personnage");
  assert.equal(shellAlias("cinema", "set", { project: "atelier" }), "/studio?project=atelier&u=cinema&step=decor#decor");
  assert.equal(shellAlias("anime", "shoot", { project: "atelier", plan: "p1" }), "/studio?project=atelier&plan=p1&u=anime&step=prise#prise");
  assert.equal(shellAlias("cinema", "edit", { project: "atelier", job: "j7" }), "/studio?project=atelier&job=j7&u=cinema&step=montage#montage");
  assert.equal(shellAlias("anime", "finish", {}), "/studio?u=anime&step=finaliser#finaliser");
  assert.equal(shellAlias("nope", "cast", {}), null);
  assert.equal(shellAlias("cinema", "inconnu", {}), null);
});

test("prompts open the library, a qualified tool opens #outils, and the link context stays", () => {
  assert.equal(shellAlias("cinema", "prompts", { source: "shared" }), "/glossary?source=shared&u=cinema");
  assert.equal(shellAlias("anime", "bible", { source: "shared" }), "/studio?source=shared&u=anime&step=personnage&bible=1#personnage");
  assert.equal(
    shellAlias("cinema", "cast", { project: "atelier" }, "ret-detourer"),
    "/studio?project=atelier&u=cinema&step=outils#outils/ret-detourer",
  );
  assert.equal(shellAlias("anime", "shoot", {}, "../secret"), null);
  assert.equal(shellAlias("cinema", "shoot", { u: "anime", step: "montage", project: "atelier" }), "/studio?project=atelier&u=cinema&step=prise#prise");
});

test("the shell still calls the film stages and the old section pages only redirect", () => {
  const app = readFileSync("src/components/app/studio-app.tsx", "utf8");
  assert.match(app, /FilmPlans/);
  assert.match(app, /FilmMontage/);
  assert.match(app, /FilmFinish/);
  assert.match(app, /CastStage/);
  assert.match(app, /DecorStage/);
  assert.doesNotMatch(readFileSync("src/components/app/top-bar.tsx", "utf8"), /data-top-film/);
  assert.doesNotMatch(readFileSync("src/components/app/studio-nav.tsx", "utf8"), /id: "film"/);
  assert.match(readFileSync("src/app/studio/[section]/[step]/page.tsx", "utf8"), /shellAlias/);
  assert.match(readFileSync("src/components/app/shell-row.tsx", "utf8"), /PromptLibrary/);
  assert.doesNotMatch(readFileSync("src/app/studio/[section]/[step]/page.tsx", "utf8"), /ProductionStudio/);
});
