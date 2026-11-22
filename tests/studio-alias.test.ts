import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { shellAlias } from "../src/lib/studio-alias.ts";

test("cinema and anime routes land on Tools, never on a pipeline step, and keep the project", () => {
  assert.equal(shellAlias("cinema", null, {}), "/studio?u=cinema");
  assert.equal(shellAlias("anime", "cast", {}), "/studio?u=anime#outils/make-image");
  assert.equal(shellAlias("cinema", "set", { project: "atelier" }), "/studio?project=atelier&u=cinema#outils/3d");
  assert.equal(shellAlias("anime", "shoot", { project: "atelier", plan: "p1" }), "/studio?project=atelier&u=anime#outils/make-video");
  assert.equal(shellAlias("cinema", "edit", { project: "atelier", job: "j7" }), "/studio?project=atelier&job=j7&u=cinema#outils/montage");
  assert.equal(shellAlias("anime", "finish", {}), "/studio?u=anime#outils/fix-image");
  assert.equal(shellAlias("nope", "cast", {}), null);
  assert.equal(shellAlias("cinema", "inconnu", {}), null);
  for (const step of ["cast", "set", "shoot", "edit", "finish"]) assert.doesNotMatch(shellAlias("cinema", step, {})!, /step=|#(personnage|decor|prise|montage|finaliser)$|storyboard|storyweave/i);
});

test("prompts open the library, a qualified tool opens #outils, and the link context stays", () => {
  assert.equal(shellAlias("cinema", "prompts", { source: "shared" }), "/glossary?source=shared&u=cinema");
  assert.equal(shellAlias("anime", "bible", { source: "shared" }), "/studio?source=shared&u=anime&bible=1#outils/make-image");
  assert.equal(
    shellAlias("cinema", "cast", { project: "atelier" }, "ret-detourer"),
    "/studio?project=atelier&u=cinema#outils/ret-detourer",
  );
  assert.equal(shellAlias("anime", "shoot", {}, "../secret"), null);
  assert.equal(shellAlias("cinema", "shoot", { u: "anime", step: "montage", project: "atelier" }), "/studio?project=atelier&u=cinema#outils/make-video");
});

test("the shell holds Tools and the Montage tool only, and the old section pages only redirect", () => {
  const app = readFileSync("src/components/app/studio-app.tsx", "utf8");
  assert.match(app, /FilmMontage/);
  for (const gone of ["FilmPlans", "FilmFinish", "CastStage", "DecorStage"]) assert.doesNotMatch(app, new RegExp(gone));
  for (const gone of ["stage-screens", "film/film-plans", "film/film-finish", "step-tools", "geste-picker"]) assert.equal(existsSync(`src/components/app/${gone}.tsx`), false, gone);
  assert.doesNotMatch(readFileSync("src/components/app/top-bar.tsx", "utf8"), /data-top-film/);
  assert.doesNotMatch(readFileSync("src/components/app/studio-nav.tsx", "utf8"), /id: "film"/);
  assert.match(readFileSync("src/app/studio/[section]/[step]/page.tsx", "utf8"), /shellAlias/);
  for (const page of ["src/app/studio/[section]/page.tsx", "src/app/studio/[section]/[step]/page.tsx", "src/app/studio/[section]/[step]/[tool]/page.tsx", "src/app/studio/cgi/page.tsx", "src/app/studio/legacy/page.tsx"]) {
    assert.match(readFileSync(page, "utf8"), /permanentRedirect\(/, page);
  }
  assert.match(readFileSync("src/components/app/shell-row.tsx", "utf8"), /PromptLibrary/);
  assert.doesNotMatch(readFileSync("src/app/studio/[section]/[step]/page.tsx", "utf8"), /ProductionStudio/);
});
