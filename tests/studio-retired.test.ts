import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retiredHref, STEP_TARGET } from "../src/lib/studio-retired.ts";
import { studioTarget } from "../src/lib/coffre/target.ts";
import { STUDIO_SECTIONS } from "../src/lib/studio-sections.ts";
import { TAB_HASH } from "../src/lib/studio-route.ts";

const NEVER = /storyboard|storyweave|#(personnage|scene|decor|prise|montage|finaliser|lora)\b|step=/i;

test("each retired step opens its Tools address: Characters, Places, Shots, Montage, Finish", () => {
  assert.deepEqual(STEP_TARGET, { cast: "outils/cast", set: "outils/set", shoot: "outils/video", edit: "outils/montage", finish: "outils/finish" });
  const table: [string, string][] = [
    ["#personnage", "#outils/cast"], ["#lora", "#outils/cast"], ["#rôle", "#outils/cast"], ["#cast", "#outils/cast"], ["#look", "#outils/cast"], ["#photos", "#outils/cast"], ["#fiches", "#outils/cast"],
    ["#scene", "#outils/set"], ["#decor", "#outils/set"], ["#d%C3%A9cor", "#outils/set"], ["#lieu", "#outils/set"], ["#plateau", "#outils/set"], ["#place", "#outils/set"],
    ["#prise", "#outils/video"], ["#take", "#outils/video"], ["#plan", "#outils/video"], ["#Take", "#outils/video"],
    ["#montage", "#outils/montage"], ["#edit", "#outils/montage"], ["#monter", "#outils/montage"],
    ["#finaliser", "#outils/finish"], ["#finish", "#outils/finish"],
  ];
  for (const [from, to] of table) assert.equal(retiredHref(from, ""), to, from);
});

test("?step=, ?plan= and ?take= are retired too; the project and the universe stay", () => {
  assert.equal(retiredHref("", "?step=prise"), "#outils/video");
  assert.equal(retiredHref("", "?project=atelier&step=montage&u=anime"), "?project=atelier&u=anime#outils/montage");
  assert.equal(retiredHref("", "?project=film&plan=p1"), "?project=film#outils/video");
  assert.equal(retiredHref("", "?take=t1"), "#outils/video");
  // What a redirect writes is never retired again: no loop on the server, which never sees the #hash.
  for (const search of ["?step=prise&project=a", "?plan=p1", "?take=t1&u=anime", "?step=look&geste=x"]) {
    const moved = retiredHref("", search)!;
    assert.equal(retiredHref("", moved.split("#")[0]), null, search);
  }
  // The hash wins over ?step=, as it always did.
  assert.equal(retiredHref("#scene", "?step=prise"), "#outils/set");
  assert.equal(retiredHref("#inconnu", "?step=finaliser"), "#outils/finish");
});

test("live addresses are left alone", () => {
  for (const hash of ["", "#", "#outils", "#outils/tous", "#outils/video", "#outils/montage", "#outils/img-klein", "#creer", "#compte", "#contenu"]) {
    assert.equal(retiredHref(hash, ""), null, hash);
  }
  assert.equal(retiredHref("#outils/img-klein", "?step=prise"), null);
  assert.equal(retiredHref("", "?step=outils"), null);
  assert.equal(retiredHref("#%E0", ""), null);
});

test("a gesture opens its tool when one exists, else its section; the library opens /mon-studio", () => {
  const tools: Record<string, string> = { "prise-plan": "vid-ltx-image" };
  const lookup = (id: string) => tools[id] ?? null;
  assert.equal(retiredHref("#personnage", "?geste=prise-plan", lookup), "#outils/vid-ltx-image");
  assert.equal(retiredHref("#scene", "?geste=inconnu&project=a", lookup), "?project=a#outils/set");
  assert.equal(retiredHref("#sphere", "?project=a"), "/mon-studio?project=a");
  assert.equal(retiredHref("#bibliothèque", ""), "/mon-studio");
});

test("no retired address, creation target or universe door leads to StoryWeave or a pipeline step", () => {
  for (const hash of ["#personnage", "#scene", "#prise", "#montage", "#finaliser", "#look", "#sphere"]) assert.doesNotMatch(retiredHref(hash, "?step=prise")!, NEVER);
  for (const kind of ["personnage", "lieu", "prise", "sequence", "plan", "asset"] as const) {
    const href = studioTarget(kind, "id avec & accents é", "film-b", true);
    assert.doesNotMatch(href, NEVER, kind);
    assert.doesNotMatch(href, /\/studio\/legacy/);
    const url = new URL(href, "https://studio.test");
    assert.equal(url.searchParams.get("demo"), "1");
    assert.equal(url.searchParams.get("project"), "film-b");
  }
  assert.equal(studioTarget("personnage", "lea", null), "/mon-studio?type=personnages&item=lea");
  assert.equal(studioTarget("lieu", "quai", "p"), "/mon-studio?project=p&type=lieux&item=quai");
  assert.equal(studioTarget("prise", "t1", null), "/studio#outils/video");
  assert.equal(studioTarget("asset", "a1", "p"), "/studio?project=p&asset=a1#outils/montage");
  assert.deepEqual(STUDIO_SECTIONS.map(item => item.href), ["/studio?u=cinema", "/studio?u=anime"]);
  for (const hash of Object.values(TAB_HASH)) assert.match(hash, /^outils(\/|$)/);
});

test("the task bell, the bar's « Open » and the palette never point at a retired step", () => {
  const top = readFileSync("src/components/app/top-bar.tsx", "utf8");
  assert.doesNotMatch(top, /#prise|#scene|#personnage|#finaliser/);
  const fil = readFileSync("src/components/app/barre-fil.tsx", "utf8");
  assert.doesNotMatch(fil, /"#prise"|PRISE_HANDOFF_KEY/);
  assert.match(fil, /VIDEO_TOOL = "vid-ltx-image"/);
});
