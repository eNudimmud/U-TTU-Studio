import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createTemplateWarm, panelGenerates, type TemplateId } from "../src/lib/render/template-warm.ts";

function delayed<T>(value: T, ms: number): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), ms));
}

test("a warmed template is already resolved, so building the graph does not wait", async () => {
  let loads = 0;
  const warm = createTemplateWarm({
    still: () => delayed(null, 1),
    run: () => delayed(null, 1),
    video: () => delayed(null, 1),
    suite: () => delayed(null, 1),
    mesh: () => delayed(null, 1),
    bubble: () => delayed(null, 1),
    graphs: () => {
      loads += 1;
      return delayed({ outilGraph: () => ({ class_type: "SaveImage" }) }, 40);
    },
  } as Record<TemplateId, () => Promise<unknown>>);

  await warm.warm("graphs");
  const started = performance.now();
  const loaded = warm.take<{ outilGraph: () => { class_type: string } }>("graphs");
  assert.equal(loaded instanceof Promise, false, "the click path must not receive a fresh import promise");
  const api = loaded instanceof Promise ? await loaded : loaded;
  const graph = api.outilGraph();
  assert.equal(graph.class_type, "SaveImage");
  assert.ok(performance.now() - started < 15, "building the request waited on the chunk");
  await warm.warm("graphs");
  assert.equal(loads, 1, "the chunk stays cached for the session");
});

test("the studio reads a settled template before it awaits one", () => {
  const session = readFileSync("src/components/app/studio-session.tsx", "utf8");
  assert.match(session, /templateNow/);
  assert.doesNotMatch(session, /await import\("@\/lib\/outils\/graphs"\)/);
  assert.doesNotMatch(session, /await import\("@\/lib\/creation\/still"\)/);
  assert.doesNotMatch(session, /await import\("@\/lib\/render\/run"\)/);
  const app = readFileSync("src/components/app/studio-app.tsx", "utf8");
  assert.match(app, /prefetchPanel\(/);
  const rail = readFileSync("src/components/storyweave/sound-desk.tsx", "utf8");
  assert.match(rail, /prefetchPanel\("storyweave"\)/);
});

test("Comfy graphs warm on a tool sheet or a stage, never on the Story home or a Tools list", () => {
  const isTool = (id: string) => id === "img-klein";
  assert.equal(panelGenerates("outils", null, isTool), false, "Story home");
  assert.equal(panelGenerates("outils", "make-image", isTool), false, "a Tools category");
  assert.equal(panelGenerates("outils", "img-klein", isTool), true, "a tool sheet");
  assert.equal(panelGenerates("montage", null, isTool), true, "a stage");
  const app = readFileSync("src/components/app/studio-app.tsx", "utf8");
  assert.match(app, /if \(generates\) prefetchPanel\(section\)/);
});
