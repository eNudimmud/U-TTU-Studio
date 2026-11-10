import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { simulateComfy } from "./helpers/film2-comfy";

// StoryWeave is the public /storyboard. ?storyboard=sw still opens it. The agent is mocked.
// No paid POST leaves the test, and nothing calls a job-cancel route.

const OUT = process.env.SW_CAPTURES || join("test-results", "storyweave-captures");
const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1024, height: 600 },
  { width: 1280, height: 800 },
] as const;
const FREE = /gratuit|\bfree\b|kostenlos|gratis/i;

function answerFor(prompt: string): string {
  const project = /"projectId":"([^"]+)"/.exec(prompt)?.[1] ?? "atelier";
  const board = /"storyboardId":"([^"]+)"/.exec(prompt)?.[1] ?? "board";
  const shotIds = [...prompt.matchAll(/"shotId":"([^"]+)"/g)].map(match => match[1]!);
  if (prompt.includes("Rewrite the spoken line") && shotIds[0]) {
    return JSON.stringify({
      creativeGoal: "Rewrite", expectedResult: "A new line.", rationale: "The visitor asked for a rewrite.",
      operations: [{ kind: "shot.patch", target: { projectId: project, storyboardId: board, shotId: shotIds[0], expectedRevision: 0 }, patch: { dialogue: { type: "voixoff", qui: null, texte: "A later hour." } } }],
      unresolved: [],
    });
  }
  const first = { titre: "Opening street", action: "Wide on the street at night.", duree: 8, cadrage: "large", camera: "approche", dialogue: { type: "voixoff", qui: null, texte: "Morning can wait." } };
  const second = { titre: "The gate", action: "Someone opens the gate.", duree: 5, cadrage: "moyen", camera: "fixe", dialogue: { type: "replique", qui: "Kai", texte: "This way." } };
  return JSON.stringify({
    creativeGoal: "Night walk", expectedResult: "Two shots, with a line to keep or rewrite.", rationale: "From the request.",
    operations: [{ kind: "storyboard.create", scope: { projectId: project, storyboardId: board }, shots: [first, second] }],
    unresolved: [],
  });
}

async function mockAgent(page: Page) {
  const answers = new Map<string, string>();
  const posts: string[] = [];
  const cancels: string[] = [];
  page.on("request", request => {
    const url = request.url();
    if (/cancel|interrupt/i.test(url)) cancels.push(`${request.method()} ${url}`);
    if (request.method() === "POST" && /fal\.ai|cloud\.comfy\.org/i.test(url)) posts.push(url);
  });
  await page.route(/\/api\/prompt$/, async route => {
    const graph = (route.request().postDataJSON()?.prompt ?? {}) as Record<string, { class_type?: string; inputs?: { prompt?: string } }>;
    const node = Object.values(graph).find(item => item?.class_type === "TextGenerate");
    if (!node) return route.fallback();
    const id = `sw-text-${answers.size + 1}`;
    answers.set(id, answerFor(String(node.inputs?.prompt ?? "")));
    return route.fulfill({ json: { prompt_id: id, node_errors: {} } });
  });
  await page.route(/\/api\/job\/([^/]+)\/status$/, async route => {
    const id = /job\/([^/]+)\/status/.exec(route.request().url())?.[1] ?? "";
    if (!answers.has(id)) return route.fallback();
    return route.fulfill({ json: { status: "success" } });
  });
  await page.route(/\/api\/jobs\/([^/?]+)$/, async route => {
    const id = route.request().url().split("/").pop()?.split("?")[0] ?? "";
    const text = answers.get(id);
    if (!text) return route.fallback();
    return route.fulfill({ json: { status: "success", outputs: { "3": { text: [text] } } } });
  });
  return { posts, cancels, answers };
}

async function shot(page: Page, name: string) {
  mkdirSync(OUT, { recursive: true });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => undefined);
  const size = page.viewportSize()!;
  const file = `${size.width}x${size.height}-${name}.png`;
  await page.screenshot({ path: join(OUT, file) });
}

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test("StoryWeave is the public /storyboard and keeps the board behind one toggle", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one browser, viewports set here");
  test.setTimeout(180_000);
  await page.addInitScript(() => localStorage.setItem("u-ttu-locale", "en"));
  await page.context().addCookies([{ name: "u-ttu-locale", value: "en", url: "http://127.0.0.1:3000" }]);
  await simulateComfy(page);
  const agent = await mockAgent(page);

  await page.goto("/storyboard");
  await expect(page.locator("[data-storyweave][data-storyboard-gate='open']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-storyboard-holding]")).toHaveCount(0);
  await expect(page.locator("[data-u11]")).toHaveCount(0);
  await expect(page.locator("[data-sw-alpha]")).toHaveText("Alpha");
  // Cinema and Anime share this shell. Only the accent changes.
  for (const universe of ["cinema", "anime"] as const) {
    await page.goto(`/storyboard?u=${universe}`);
    await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
    await expect(page.locator("[data-sw-alpha]")).toHaveText("Alpha");
    await expect(page.locator("[data-storyboard-holding]")).toHaveCount(0);
    await expect(page.locator(".sw-app")).not.toContainText(/Soon|coming|bientôt|bald|pronto/i);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator("[data-sw-open-panel]").click();
  await expect(page.locator(".sw-app[data-panel='open']")).toBeVisible();
  const typeOf = (selector: string) => page.locator(selector).first().evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  expect(await typeOf(".sw-stats")).toBeGreaterThanOrEqual(14);
  expect(await typeOf(".sw-tc")).toBeGreaterThanOrEqual(14);
  expect(await typeOf(".sw-lbl")).toBeGreaterThanOrEqual(13);
  expect(await typeOf(".sw-ruler")).toBeGreaterThanOrEqual(13);
  await page.locator("[data-sw-script]").click();
  await expect(page.locator("[data-sw-script-empty]")).toBeVisible();
  await expect(page.locator("[data-sw-script-write]")).toBeVisible();
  await page.locator("[data-sw-script-write]").click();
  await expect(page.locator("[data-sw-script-need]")).toContainText(/Write a line/i);
  await page.locator("[data-sw-back]").click();
  await expect(page.locator("[data-sw-script]")).toBeVisible();

  await page.evaluate(async () => {
    const entries = [{ path: ".uttu/projet.json", text: "{\"actif\":\"atelier\"}\n" }, { path: "Projets/atelier/_MOC.md", text: "# Atelier\n" }];
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("uttu-coffre", 1);
      open.onupgradeneeded = () => { if (!open.result.objectStoreNames.contains("files")) open.result.createObjectStore("files", { keyPath: "path" }); };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction("files", "readwrite");
        for (const entry of entries) tx.objectStore("files").put({ ...entry, updatedAt: Date.now() });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/storyboard?storyboard=sw");
  await expect(page.locator("[data-storyweave][data-ready='true']")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-sw-online='true']")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-u11]")).toHaveCount(0);
  await expect(page.locator(".sw-app[data-panel='closed']")).toBeVisible();
  await expect(page.locator("[data-sw-track]")).toHaveCount(0);
  await expect(page.locator("[data-sw-play]")).toHaveCount(0);
  await expect(page.locator(".sw-app")).not.toContainText(FREE);
  await shot(page, "chat");

  const ask = page.locator("[data-sw-ask]");
  await ask.fill("A quiet walk at night, one line at the gate.");
  await page.locator("[data-sw-file='image']").setInputFiles({ name: "reference.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
  await expect(page.locator("[data-sw-ref='image']")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await shot(page, "dialogue-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "dialogue-phone");
  await page.locator("[data-sw-send]").click();
  await expect(page.locator(".sw-you")).toHaveCount(1);
  await expect(page.locator("[data-sw-quote]")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-sw-agent-cost]")).toContainText(/ceiling|credits/i);
  await page.locator("[data-sw-quote-go]").click();
  await expect(page.locator(".sw-u").last()).toContainText(/stores 5 s/, { timeout: 40_000 });
  await expect(page.locator("[data-sw-shot='1']")).toHaveCount(0);
  await page.locator("[data-sw-open-panel]").click();
  await expect(page.locator("[data-sw-shot='1']")).toBeVisible({ timeout: 40_000 });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("[data-sw-play]")).toBeVisible();
  await expect(page.locator("[data-sw-track]")).toHaveCount(3);
  await shot(page, "panel-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".sw-chat")).toBeHidden();
  await shot(page, "panel-phone");

  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect(page.locator("[data-sw-track]")).toHaveCount(3);
    expect(await overflow(page), `overflow ${size.width}x${size.height}`).toBeLessThanOrEqual(1);
    const small = await page.locator("[data-storyweave] :is(button, a, input, textarea, summary):visible").evaluateAll(nodes => nodes
      .filter(node => !(node as HTMLElement).closest(".sw-sr, [aria-hidden='true']"))
      .map(node => {
        const box = node.getBoundingClientRect();
        const type = (node as HTMLInputElement).type;
        return { box, type, label: (node.getAttribute("aria-label") || node.textContent || "").trim().slice(0, 40) };
      })
      .filter(item => item.type !== "file" && item.type !== "checkbox" && item.box.width > 0 && Math.round(Math.min(item.box.width, item.box.height)) < 44)
      .map(item => `${item.label} ${Math.round(item.box.width)}x${Math.round(item.box.height)}`));
    expect(small, `targets ${size.width}x${size.height}`).toEqual([]);
    // Short clips keep a comfortable margin above the 44 px floor.
    const clipWidths = await page.locator("[data-sw-clip]").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
    expect(Math.min(...clipWidths), `clip width ${size.width}x${size.height}`).toBeGreaterThanOrEqual(48);
    if (size.width === 390 || size.width === 1280) {
      const gap = await page.evaluate(() => {
        const label = document.querySelector("[data-sw-ruler-origin]")?.getBoundingClientRect();
        const head = document.querySelector("[data-sw-playhead]")?.getBoundingClientRect();
        if (!label || !head) return -1;
        return Math.round(label.left - head.right);
      });
      expect(gap, `ruler vs playhead ${size.width}`).toBeGreaterThanOrEqual(6);
    }
    await shot(page, "board");
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  // A plain request for a studio tool becomes a card: shared catalogue, estimate, two presses, never sent here.
  await ask.fill("Add some soft piano music under the ending");
  await page.locator("[data-sw-send]").click();
  const card = page.locator("[data-sw-tool-card='son-musique-ouverte']");
  await expect(card).toBeVisible();
  await expect(card.locator("[data-sw-tool-cost]")).toContainText(/≈ \d+ credits estimated.* · ceiling \d+/);
  await card.locator("[data-sw-tool-go]").click();
  await expect(card.locator("[data-sw-tool-go]")).toContainText(/Confirm .*≈ \d+ credits estimated/);
  await shot(page, "tool-card");
  await card.getByRole("button", { name: "Not now" }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator("[data-sw-thinking]")).toHaveCount(0);
  await ask.fill("Change the voice of Kai");
  await page.locator("[data-sw-send]").click();
  const clone = page.locator("[data-sw-tool-card='son-clone']");
  await expect(clone.locator("[data-sw-tool-go]")).toBeDisabled();
  await expect(clone.locator("[data-sw-tool-cost]")).toContainText(/Needs .*recording.*voice to take on/i);
  await clone.getByRole("button", { name: "Not now" }).click();
  // The viewer: the shot under the playhead as the hero.
  await page.locator("[data-sw-full]").click();
  await expect(page.locator("[data-sw-viewer]")).toBeVisible();
  await shot(page, "viewer");
  await page.locator("[data-sw-full]").click();
  await expect(page.locator("[data-sw-viewer]")).toHaveCount(0);
  await page.locator("[data-sw-export]").click();
  await expect(page.locator("[data-sw-export-zip]")).toBeVisible();
  await page.locator("[data-sw-export]").click();
  await expect(page.locator("[data-sw-person='Kai']")).toBeVisible();
  await page.locator("[data-sw-script]").click();
  await expect(page.locator("[data-sw-scene='1']")).toContainText("Morning can wait.");
  await expect(page.locator("[data-sw-rewrite]").first()).toContainText(/ceiling/i);
  await shot(page, "script");
  await page.locator("[data-sw-back]").click();
  await page.locator("[data-sw-audio]").click();
  await expect(page.locator("[data-sw-proposal='son-voix-ouverte']").first()).toContainText(/reference recording/i);
  await expect(page.locator("[data-sw-record]")).toBeDisabled();
  await expect(page.locator("[data-sw-tool='son-musique-ouverte']")).toHaveAttribute("data-sw-tool-state", "pret");
  await expect(page.locator("[data-sw-tool='son-voix']")).toHaveCount(0);
  await expect(page.locator("[data-sw-tools='all']")).not.toContainText(/Hidden while open-weight/i);
  await page.locator("[data-sw-tools='all'] summary").click();
  const toolBoxes = await page.locator("[data-sw-tools='all'] [data-sw-tool]").evaluateAll(nodes => nodes.slice(0, 6).map(node => {
    const button = node.querySelector("button")?.getBoundingClientRect();
    const title = node.querySelector("b")?.getBoundingClientRect();
    const quote = node.querySelector("small")?.textContent ?? "";
    return {
      left: Math.round(button?.left ?? 0),
      right: Math.round(button?.right ?? 0),
      titleTop: Math.round(title?.top ?? 0),
      buttonTop: Math.round(button?.top ?? 0),
      quote,
    };
  }));
  expect(new Set(toolBoxes.map(box => box.left)).size, "launch buttons share a left edge").toBe(1);
  expect(new Set(toolBoxes.map(box => box.right)).size, "launch buttons share a right edge").toBe(1);
  expect(toolBoxes.every(box => box.buttonTop >= box.titleTop), "the button sits under its title").toBe(true);
  expect(toolBoxes.some(box => /≈ \d+ credits estimated/.test(box.quote)), "a quote keeps the estimate line").toBe(true);
  await shot(page, "audio");
  await page.locator("[data-sw-back]").click();
  await page.locator("[data-sw-shot='2']").click();
  await expect(page.locator("[data-sw-film]")).toBeVisible();
  await expect(page.locator("[data-sw-film]")).toContainText(/credits estimated|ceiling|price shown/);
  const shotTools = page.locator("[data-sw-tools='shot']");
  await expect(shotTools).toBeVisible();
  await shotTools.locator("summary").click();
  await expect(shotTools.locator("[data-sw-tool='vid-h3-audio']")).toHaveAttribute("data-sw-tool-state", "pret");
  await expect(shotTools.locator("[data-sw-tool='son-clone']")).toHaveAttribute("data-sw-tool-state", "pret");
  await expect(shotTools.locator("[data-sw-tool='son-transcrire']")).toHaveAttribute("data-sw-tool-state", "bientot");
  await shotTools.locator("summary").click();
  await shot(page, "shot");
  await expect(page.locator(".sw-you")).toHaveCount(3);
  await expect(page.locator(".sw-chip")).toHaveCount(2);
  const posted = agent.answers.size;
  await ask.fill("Leave this thought.");
  await page.locator("[data-sw-send]").click();
  await expect(page.locator("[data-sw-thinking]")).toBeVisible();
  await page.locator("[data-sw-stop]").click();
  await expect(page.locator("[data-sw-thinking]")).toHaveCount(0);
  expect(agent.answers.size, "stop before the quote does not post").toBe(posted);
  expect(agent.cancels, "stop never cancels a job").toEqual([]);
  expect(agent.posts).toEqual([]);

  // Give both shots a picture, as a studio tool would (frame:<shotId> in the edit), from the studio's
  // own public example stills: the captures then show the picture as the hero. Nothing is generated.
  const boardUrl = new URL(page.url());
  await page.evaluate(async () => {
    const id = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() ?? "");
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const open = indexedDB.open("uttu-coffre", 1); open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
    const get = (path: string) => new Promise<{ text?: string } | undefined>(resolve => { const req = db.transaction("files").objectStore("files").get(path); req.onsuccess = () => resolve(req.result); });
    const board = JSON.parse((await get(`Projets/atelier/.uttu/sb-${id}.json`))?.text ?? "{}");
    const shots = (board.sequences ?? []).flatMap((seq: { plans: { id: string }[] }) => seq.plans.map(plan => plan.id));
    const edit = JSON.parse((await get(`Projets/atelier/.uttu/sw-edit-${id}.json`))?.text || "{}");
    edit.sources = edit.sources ?? {};
    const pictures = ["/exemples/apres-decor-texte-640.webp", "/exemples/apres-decor-photo-640.webp"];
    const rows: { path: string; blob?: Blob; text?: string; updatedAt: number }[] = [];
    for (const [index, shotId] of shots.slice(0, 2).entries()) {
      const blob = await (await fetch(pictures[index]!)).blob();
      const path = `Projets/atelier/Assets/sw-frame-${index + 1}.webp`;
      rows.push({ path, blob, updatedAt: Date.now() });
      edit.sources[`frame:${shotId}`] = path;
    }
    rows.push({ path: `Projets/atelier/.uttu/sw-edit-${id}.json`, text: `${JSON.stringify(edit)}\n`, updatedAt: Date.now() });
    await new Promise<void>((resolve, reject) => { const tx = db.transaction("files", "readwrite"); for (const row of rows) tx.objectStore("files").put(row); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
    db.close();
  });
  // Same board, same state, in both universes: only the material and the accent change.
  for (const universe of ["cinema", "anime"] as const) {
    await page.setViewportSize({ width: 1280, height: 800 });
    boardUrl.searchParams.set("storyboard", "sw");
    boardUrl.searchParams.set("u", universe);
    await page.goto(`${boardUrl.pathname}${boardUrl.search}`);
    await expect(page.locator(`[data-storyweave][data-ready='true'][data-universe='${universe}']`)).toBeVisible({ timeout: 60_000 });
    await page.locator("[data-sw-open-panel]").click();
    await expect(page.locator("[data-sw-shot='1']")).toBeVisible({ timeout: 30_000 });
    const rulerGap = await page.evaluate(() => {
      const label = document.querySelector("[data-sw-ruler-origin]")?.getBoundingClientRect();
      const head = document.querySelector("[data-sw-playhead]")?.getBoundingClientRect();
      if (!label || !head) return -1;
      return Math.round(label.left - head.right);
    });
    expect(rulerGap, `ruler vs playhead ${universe}`).toBeGreaterThanOrEqual(6);
    // The conversation on a phone, panel closed, as in Director's first view.
    await page.locator("[data-sw-open-panel]").click();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".sw-app[data-panel='closed']")).toBeVisible();
    await page.waitForTimeout(600);
    await shot(page, `${universe}-conversation`);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const open = page.locator("[data-sw-open-panel]");
      if (await open.isVisible() && await page.locator(".sw-app[data-panel='closed']").count()) await open.click();
      await expect(page.locator("[data-sw-shot='1']")).toBeVisible();
      await page.waitForTimeout(200);
      expect(await overflow(page), `${universe} overflow ${size.width}x${size.height}`).toBeLessThanOrEqual(1);
      await shot(page, `${universe}-board`);
    }
    await expect(page.locator("[data-sw-shot='1'] img")).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator("[data-sw-shot='2']").click();
    await expect(page.locator("[data-sw-film]")).toBeVisible();
    await page.waitForTimeout(400);
    await shot(page, `${universe}-shot`);
    await page.locator("[data-sw-full]").click();
    await expect(page.locator("[data-sw-viewer='image']")).toBeVisible();
    await shot(page, `${universe}-viewer`);
    await page.locator("[data-sw-full]").click();
  }
  expect(agent.cancels).toEqual([]);
  expect(agent.posts).toEqual([]);
});
