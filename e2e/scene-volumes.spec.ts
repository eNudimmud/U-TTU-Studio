import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

// Invented volumes. The browser stub answers /api/volumes from the text the screen posts.
// Nothing is sent to the Comfy Router, OpenAI, or fal.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

const DIR = "docs/preuves/scene-volumes";
const TERRACE = "un toit en terrasse la nuit, deux chaises, une table, quelqu'un debout près du garde-corps";
const KITCHEN = {
  en: "a small kitchen, a fridge on the left, a person at the sink",
  de: "Eine kleine Küche, ein Kühlschrank links, eine Person am Spülbecken",
  es: "Una cocina pequeña, una nevera a la izquierda, una persona en el fregadero",
} as const;

const SHEET: Record<string, string> = {
  fr: "Un vrai lieu en décor",
  en: "A real place as your set",
  de: "Ein echter Ort als Kulisse",
  es: "Un lugar real como decorado",
};

type Vol = { id: string; name: string; kind: string; shape: string; pos: [number, number, number]; size: [number, number, number]; rotY: number };
type Scene = { label: string; night: boolean; volumes: Vol[] };
const vol = (id: string, kind: string, shape: string, pos: [number, number, number], size: [number, number, number]): Vol => ({ id, name: kind, kind, shape, pos, size, rotY: 0 });

const TERRACE_SCENE: Scene = {
  label: "un toit en terrasse la nuit",
  night: true,
  volumes: [
    vol("ground", "ground", "box", [0, -0.21, 0], [4.4, 0.42, 3.8]),
    vol("parapet-n", "parapet", "box", [0, 0, 1.8], [4.4, 0.35, 0.16]),
    vol("parapet-e", "parapet", "box", [2.1, 0, 0], [0.16, 0.35, 3.8]),
    vol("parapet-w", "parapet", "box", [-2.1, 0, 0], [0.16, 0.35, 3.8]),
    vol("rail-n", "railing", "box", [0, 0, 1.8], [4.2, 1.05, 0.06]),
    vol("rail-e", "railing", "box", [2.1, 0, 0], [0.06, 1.05, 3.6]),
    vol("rail-w", "railing", "box", [-2.1, 0, 0], [0.06, 1.05, 3.6]),
    vol("table-1", "table", "table", [0, 0, -0.2], [1.35, 0.74, 1.35]),
    vol("chair-1", "chair", "chair", [-1.05, 0, -0.2], [0.5, 0.9, 0.5]),
    vol("chair-2", "chair", "chair", [1.05, 0, -0.2], [0.5, 0.9, 0.5]),
    vol("person-1", "person", "person", [0.15, 0, 1.15], [0.5, 1.75, 0.4]),
  ],
};

function kitchenScene(text: string): Scene {
  const label = /Küche/.test(text) ? "Eine kleine Küche" : /cocina/.test(text) ? "Una cocina pequeña" : "a small kitchen";
  return {
    label,
    night: false,
    volumes: [
      vol("ground", "ground", "box", [0, -0.04, 0], [4.2, 0.08, 3.6]),
      vol("shell-wall-b", "wall", "box", [0, 0, 1.7], [4.2, 2.5, 0.12]),
      vol("shell-wall-l", "wall", "box", [-2.05, 0, 0], [0.12, 2.5, 3.6]),
      vol("shell-wall-r", "wall", "box", [2.05, 0, 0], [0.12, 2.5, 3.6]),
      vol("fridge-1", "fridge", "box", [-1.3, 0, 0.85], [0.9, 1.9, 0.72]),
      vol("sink-1", "sink", "box", [0.2, 0, 1.15], [1.4, 0.95, 0.65]),
      vol("person-1", "person", "person", [0.2, 0, 0.15], [0.5, 1.75, 0.4]),
    ],
  };
}

const BAKERY: Scene = {
  label: "a bakery at dawn",
  night: false,
  volumes: [
    vol("ground", "ground", "box", [0, -0.04, 0], [4, 0.08, 3.2]),
    vol("oven-1", "oven", "box", [-1.2, 0, 0.8], [0.9, 1.4, 0.8]),
    vol("cat-1", "cat", "box", [0.7, 0, 0.7], [0.45, 0.35, 0.7]),
  ],
};

function modelText(body: { text?: string; scene?: Scene }): string {
  const text = body.text ?? "";
  if (text.includes("diamant")) return JSON.stringify(body.scene ?? {});
  if (/plante|plant|Pflanze|planta/i.test(text) && body.scene) {
    const scene = structuredClone(body.scene);
    scene.volumes.push(vol("plant-1", "plant", "box", [0.85, 0, -0.15], [0.4, 0.55, 0.4]));
    return JSON.stringify(scene);
  }
  if (/rapproche|closer|näher|acerca|Move the person/i.test(text) && body.scene) {
    const kind = /table|Tisch|mesa/i.test(text) ? "table" : "person";
    const scene = structuredClone(body.scene);
    for (const item of scene.volumes) if (item.kind === kind) item.pos = [item.pos[0], item.pos[1], item.pos[2] - 0.55];
    return JSON.stringify(scene);
  }
  if (/bakery|boulangerie/i.test(text)) return JSON.stringify(BAKERY);
  if (/toit|terrasse/i.test(text)) return JSON.stringify(TERRACE_SCENE);
  if (/kitchen|Küche|cocina/i.test(text)) return JSON.stringify(kitchenScene(text));
  if (text.includes("__invalid__")) return "{";
  return "not-json";
}

function changeOf(before: Scene | undefined, after: Scene): { type: string; kind?: string; index?: number; dir?: string } {
  if (!before) return { type: "add", kind: "ground", index: 1 };
  const previous = new Map(before.volumes.map(volume => [volume.id, volume]));
  const next = new Map(after.volumes.map(volume => [volume.id, volume]));
  const indexOf = (volumes: Vol[], volume: Vol) => volumes.filter(item => item.kind === volume.kind).findIndex(item => item.id === volume.id) + 1;
  for (const volume of after.volumes) if (!previous.has(volume.id)) return { type: "add", kind: volume.kind, index: indexOf(after.volumes, volume) };
  for (const volume of before.volumes) if (!next.has(volume.id)) return { type: "remove", kind: volume.kind, index: indexOf(before.volumes, volume) };
  for (const volume of after.volumes) {
    const was = previous.get(volume.id);
    if (!was) continue;
    const dx = volume.pos[0] - was.pos[0];
    const dz = volume.pos[2] - was.pos[2];
    if (Math.hypot(dx, dz) > 0.04) {
      const dir = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? "left" : "right") : (dz < 0 ? "closer" : "farther");
      return { type: "move", kind: volume.kind, index: indexOf(after.volumes, volume), dir };
    }
  }
  return { type: "none" };
}

function accepted(raw: string): Scene | null {
  try {
    const scene = JSON.parse(raw) as Scene;
    if (!scene?.label || typeof scene.night !== "boolean" || !scene.volumes?.some(volume => volume.kind === "ground")) return null;
    return scene;
  } catch {
    return null;
  }
}

async function installStub(page: Page, posted: { text?: string; scene?: Scene }[]) {
  await page.route("**/api/volumes", async route => {
    if (route.request().headers()["x-volume-fixture"]) throw new Error("the screen must not send a fixture header");
    const body = route.request().postDataJSON() as { text?: string; scene?: Scene };
    posted.push(body);
    const scene = accepted(modelText(body));
    if (!scene) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, reason: "invalid", change: { type: "invalid" } }) });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, scene, change: changeOf(body.scene, scene) }),
    });
  });
}

test.beforeAll(() => mkdirSync(DIR, { recursive: true }));
async function openTool(page: Page, locale: "fr" | "en" | "de" | "es") {
  await page.addInitScript(value => localStorage.setItem("u-ttu-locale", value), locale);
  await page.context().addCookies([{ name: "u-ttu-locale", value: locale, url: "http://127.0.0.1:3000" }]);
  const banned: string[] = [];
  page.on("request", request => {
    if (/fal\.ai|api\.fal\.run|openai\.com|anthropic\.com|api\.comfy\.org/i.test(request.url())) banned.push(request.url());
  });
  const posted: { text?: string; scene?: Scene }[] = [];
  await installStub(page, posted);
  await page.goto("about:blank");
  await page.goto("/studio#outils/reperage");
  await page.locator("[data-rep3d-open]").click();
  const sheet = page.getByRole("dialog", { name: SHEET[locale] });
  await expect(sheet).toBeVisible();
  return { sheet, banned, posted };
}

async function shot(page: Page, name: string) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  await page.screenshot({ path: `${DIR}/${name}.png` });
}

async function build(page: Page, text: string) {
  await page.locator("[data-invent-text]").fill(text);
  await page.locator("[data-invent-build]").click();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  if (await page.locator("[data-volume-replace]").count()) await page.locator("[data-volume-replace]").click();
  await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "work", { timeout: 20_000 });
  await expect(page.locator("[data-volume-stage]")).toHaveAttribute("data-volume-ready", "1", { timeout: 20_000 });
}

const TERRACE_WIDE = { person: 120, table: 100 };
const TERRACE_NARROW = { person: 70, table: 55 };
const KITCHEN_WIDE = { person: 120, sink: 90 };
const KITCHEN_NARROW = { person: 70, sink: 48 };

async function expectFrame(stage: Locator, floors: { person: number; sink?: number; table?: number }) {
  await expect.poll(async () => {
    const span = Number(await stage.getAttribute("data-span"));
    const person = Number(await stage.getAttribute("data-person-px"));
    const sink = Number(await stage.getAttribute("data-sink-px"));
    const fridge = Number(await stage.getAttribute("data-fridge-px"));
    const table = Number(await stage.getAttribute("data-table-px"));
    const sinkOk = floors.sink === undefined || (sink >= floors.sink && fridge >= floors.sink);
    const tableOk = floors.table === undefined || table >= floors.table;
    return span > 0.6 && span < 0.88 && person >= floors.person && sinkOk && tableOk;
  }).toBe(true);
}

async function expectBadgeOneLine(page: Page) {
  const lines = await page.locator("[data-comfy-badge] span").evaluate(node => node.getClientRects().length);
  expect(lines).toBe(1);
}

async function expectClearOfFooter(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const scroller = document.querySelector(".u-rv-body")?.getBoundingClientRect();
    if (!foot || !scroller) return "missing";
    const nodes = [...document.querySelectorAll("[data-volume-piece], [data-volume-act], [data-volume-input], [data-volume-bubble='last']")];
    for (const node of nodes) {
      const box = node.getBoundingClientRect();
      const top = Math.max(box.top, scroller.top);
      const bottom = Math.min(box.bottom, scroller.bottom);
      if (bottom - top < 2) continue;
      const limit = Math.min(scroller.bottom, foot.top);
      if (box.bottom > limit + 1) {
        return node.getAttribute("data-volume-piece") || node.getAttribute("data-volume-act") || node.tagName;
      }
    }
    return "";
  });
  expect(hit).toBe("");
}

async function expectUnderHeader(page: Page) {
  const fit = await page.evaluate(() => {
    const top = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const title = document.querySelector(".u-vol-head h1")?.getBoundingClientRect();
    const stage = document.querySelector(".u-vol-stage")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    const input = document.querySelector("[data-volume-input]")?.getBoundingClientRect();
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    if (!top || !title || !stage || !list || !input || !foot) return false;
    return title.top >= top.bottom - 1 && stage.top >= top.bottom - 1 && list.top >= top.bottom - 1
      && input.bottom <= foot.top + 1;
  });
  expect(fit).toBe(true);
}

test("a description outside the chips builds that scene, in French and English", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet, banned, posted } = await openTool(page, "fr");
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Transforme un lieu, ou une idée, en décor");
  await expect(sheet.locator("[data-invent-free]")).toHaveCount(0);
  await expect(sheet.locator("[data-volume-estimate]").first()).toContainText(/crédit/);
  await expect(sheet.getByText("Gratuit")).toHaveCount(0);
  await expect(sheet.locator("footer")).toHaveCount(0);
  await expect(sheet.locator("[data-rep3d-file]")).toHaveCount(1);
  await shot(page, "fr-1280-empty");

  await build(page, "une boulangerie à l'aube, un four à gauche et un chat sur le comptoir");
  await expect(sheet.locator("[data-volume-piece='oven']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-piece='cat']")).toHaveCount(1);
  expect(posted.some(item => (item.text ?? "").includes("boulangerie"))).toBe(true);
  await expect(sheet.locator("[data-volume-piece='car']")).toHaveCount(0);
  await expect(sheet.locator("[data-volume-label]")).toHaveText("a bakery at dawn");
  await sheet.locator("[data-rep3d-lead='back']").click();
  await expect(sheet).toHaveAttribute("data-invent", "form");

  await sheet.locator("[data-invent-chip='alley']").click();
  await expect(sheet.locator("[data-invent-text]")).toHaveValue(/ruelle/);
  await expect(sheet).toHaveAttribute("data-invent", "form");

  await sheet.locator("[data-invent-text]").fill(TERRACE);
  await expect(sheet.locator("[data-volume-estimate]").first()).toContainText(/crédit/);
  await expect(sheet.locator("[data-invent-build]")).toHaveClass(/u-rv-primary/);
  await expect(sheet.locator("[data-invent-build]")).toBeEnabled();
  await shot(page, "fr-1280-typed");
  await sheet.locator("[data-invent-build]").click();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  if (await sheet.locator("[data-volume-replace]").count()) await sheet.locator("[data-volume-replace]").click();
  await expect(sheet).toHaveAttribute("data-invent", "work");
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-volume-ready", "1", { timeout: 20_000 });
  await expect(sheet.locator("[data-volume-piece='car']")).toHaveCount(0);
  await expect(sheet.locator("[data-volume-piece='table']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-piece='chair']")).toHaveCount(2);
  await expect(sheet.locator("[data-volume-piece='person']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-label]")).toHaveText("un toit en terrasse la nuit");
  await expect(sheet.locator("[data-volume-label]")).not.toContainText("…");
  const stage = sheet.locator("[data-volume-stage]");
  await expect(stage).toHaveAttribute("data-night", "1");
  await expect(stage).toHaveAttribute("data-indoor", "0");
  await expectFrame(stage, TERRACE_WIDE);
  await expectUnderHeader(page);
  await expect(sheet.locator("[data-volume-suggest]")).toHaveCount(2);
  const suggestions = await sheet.locator("[data-volume-suggest]").allTextContents();
  expect(suggestions.join(" | ")).not.toBe("Rapproche le personnage | Ajoute un lampadaire à droite");
  await expect(sheet.locator("[data-volume-hint]")).toContainText("objet");
  await expectDesktopFrame(page, "rest");
  await expectChatWhole(page);
  await shot(page, "fr-1280-built");
  expect(banned).toEqual([]);
});

test("drag moves the piece and the gold mark is a cross on the floor", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const stage = sheet.locator("[data-volume-stage]");
  await sheet.locator("[data-volume-piece='table']").click();
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe("");
  const before = await stage.getAttribute("data-pos");
  const box = await stage.boundingBox();
  expect(box).toBeTruthy();
  const selX = Number(await stage.getAttribute("data-sel-x"));
  const selY = Number(await stage.getAttribute("data-sel-y"));
  const startX = box!.x + selX * box!.width;
  const startY = box!.y + selY * box!.height;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 70, startY + 24, { steps: 8 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  expect(Number(await stage.getAttribute("data-gizmo-y"))).toBeLessThan(0.2);
  await shot(page, "fr-1280-dragged");
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-gizmo", "");
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe(before);

  await sheet.locator("[data-volume-piece='person']").click();
  await expect.poll(async () => stage.getAttribute("data-head-y")).not.toBe("0");
  const person = await stage.boundingBox();
  const px = Number(await stage.getAttribute("data-sel-x"));
  const py = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(person!.x + px * person!.width, person!.y + py * person!.height);
  await page.mouse.down();
  await page.mouse.move(person!.x + px * person!.width + 30, person!.y + py * person!.height + 16, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  expect(Number(await stage.getAttribute("data-gizmo-y"))).toBeLessThan(0.2);
  expect(Number(await stage.getAttribute("data-head-y"))).toBeGreaterThan(1);
  await page.mouse.up();

  for (const kind of ["chair", "fridge"] as const) {
    if (await sheet.locator(`[data-volume-piece='${kind}']`).count()) {
      await sheet.locator(`[data-volume-piece='${kind}']`).first().click();
      const host = await stage.boundingBox();
      const x = Number(await stage.getAttribute("data-sel-x"));
      const y = Number(await stage.getAttribute("data-sel-y"));
      await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
      await page.mouse.down();
      await page.mouse.move(host!.x + x * host!.width + 24, host!.y + y * host!.height + 12, { steps: 3 });
      await expect(stage).toHaveAttribute("data-gizmo", "cross");
      expect(Number(await stage.getAttribute("data-head-y"))).toBeGreaterThan(0.4);
      await page.mouse.up();
    }
  }

  const cam = await stage.getAttribute("data-cam");
  const cornerX = box!.x + 18;
  const cornerY = box!.y + 18;
  await page.mouse.move(cornerX, cornerY);
  await page.mouse.down();
  await page.mouse.move(cornerX + 90, cornerY + 20, { steps: 6 });
  const pointer = await stage.getAttribute("data-pointer");
  await page.mouse.up();
  if (pointer === "orbit") expect(await stage.getAttribute("data-cam")).not.toBe(cam);
});

test("a correction updates the scene, and an unclear sentence does not", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet, posted } = await openTool(page, "fr");
  await build(page, TERRACE);
  const before = await sheet.locator("[data-volume-piece]").allTextContents();
  await sheet.locator("[data-volume-suggest='closer']").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expectChatWhole(page);
  await expectExchange(page);
  await shot(page, "fr-1280-msg-1");
  await expect(sheet.locator("[data-volume-suggest]")).toHaveCount(2);
  const afterMove = (await sheet.locator("[data-volume-suggest]").allTextContents()).join(" ");
  expect(afterMove).not.toContain("lampadaire");
  await sheet.locator("[data-volume-input]").fill("Ajoute une plante près de la table");
  await expect(sheet.locator("[data-volume-input]")).toHaveValue(/plante/);
  await sheet.locator("[data-volume-send]").click();
  expect(posted.some(item => (item.text ?? "").includes("plante"))).toBe(true);
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1, { timeout: 15_000 });
  await sheet.locator("[data-volume-piece='table']").click();
  await expectChatWhole(page);
  await expectExchange(page);
  await shot(page, "fr-1280-msg-2");
  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-bubble='you-last']")).toHaveText(/rapproche la table/);
  await sheet.locator("[data-volume-piece='table']").click();
  await expectExchange(page);
  await expectChatWhole(page);
  await shot(page, "fr-1280-msg-3");
  const next = (await sheet.locator("[data-volume-suggest]").allTextContents()).join(" | ");
  expect(next).not.toBe(afterMove);
  await expectUnderHeader(page);
  await shot(page, "fr-1280-corrected");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await expectExchange(page);
  await shot(page, "fr-1280-five");

  const kept = await sheet.locator("[data-volume-piece]").allTextContents();
  await sheet.locator("[data-volume-input]").fill("fais pleuvoir des diamants");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("pas compris", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-piece]")).toHaveText(kept);
  expect(await sheet.locator("[data-volume-piece='plant']").count()).toBe(1);
  expect(before.join(",")).not.toBe((await sheet.locator("[data-volume-piece]").allTextContents()).join(","));

  await sheet.locator("[data-volume-input]").fill("__invalid__");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("pas pu lire", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1);
  await expect(sheet.locator("[data-volume-label]")).not.toHaveText("vide");
  await expect(sheet).not.toContainText("fal");
  await expect(sheet).not.toContainText("Mira");
  await expect(sheet).not.toContainText("AAA");

  for (const kind of ["box", "lamp", "car"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(1);
  }
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded-exchange");
  await sheet.locator("[data-volume-piece='car']").click();
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded-exchange-last");
});

test("the workshop fits at 390 and the last exchange stays above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await shot(page, "fr-390-empty");
  await sheet.locator("[data-invent-text]").fill(TERRACE);
  await sheet.locator("[data-volume-estimate]").first().scrollIntoViewIfNeeded();
  await shot(page, "fr-390-typed");
  await build(page, TERRACE);
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(width.scroll).toBe(390);
  expect(width.inner).toBe(390);
  await expectBadgeOneLine(page);
  await expectFrame(sheet.locator("[data-volume-stage]"), TERRACE_NARROW);
  await expectClearOfFooter(page);
  await shot(page, "fr-390-built");
  await page.evaluate(() => {
    const scroller = document.querySelector(".u-rv-body");
    const bar = document.querySelector(".u-rv-foot");
    const last = document.querySelector("[data-volume-bubble='last']");
    const you = document.querySelector("[data-volume-bubble='you-last']");
    const field = document.querySelector("[data-volume-input]");
    if (!(scroller instanceof HTMLElement) || !bar || !last || !field) return;
    const limit = bar.getBoundingClientRect().top - 16;
    const bottom = Math.max(last.getBoundingClientRect().bottom, field.getBoundingClientRect().bottom, you?.getBoundingClientRect().bottom ?? 0);
    if (bottom > limit) scroller.scrollTop += bottom - limit + 2;
  });
  const pad = await page.evaluate(() => {
    const body = document.querySelector(".u-rv-body");
    const bar = document.querySelector(".u-rv-foot");
    if (!(body instanceof HTMLElement) || !bar) return 0;
    return parseFloat(getComputedStyle(body).paddingBottom) - bar.getBoundingClientRect().height;
  });
  expect(pad).toBeGreaterThanOrEqual(16);
  await expectAboveFooter(page);

  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expectAboveFooter(page);
  await shot(page, "fr-390-corrected");
  const still = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(still).toBe(390);

  await sheet.locator("[data-volume-piece='table']").click();
  await sheet.locator("[data-volume-act='remove']").scrollIntoViewIfNeeded();
  const narrowActs = await sheet.locator("[data-volume-act]").evaluateAll(nodes => {
    const card = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    if (!card || !foot) return "missing";
    for (const node of nodes) {
      const box = node.getBoundingClientRect();
      if (box.height < 44) return "short";
      if (box.top < card.top - 1 || box.bottom > card.bottom + 1 || box.right > card.right + 1) return "card";
      if (box.bottom > foot.top + 1) return "foot";
    }
    return "";
  });
  expect(narrowActs).toBe("");
  const stage = sheet.locator("[data-volume-stage]");
  await stage.scrollIntoViewIfNeeded();
  await expect.poll(async () => stage.getAttribute("data-pos")).not.toBe("");
  const host = await stage.boundingBox();
  const x = Number(await stage.getAttribute("data-sel-x"));
  const y = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
  await page.mouse.down();
  await page.mouse.move(host!.x + x * host!.width + 36, host!.y + y * host!.height + 16, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  await expectClearOfFooter(page);
  await shot(page, "fr-390-dragged");
  await page.mouse.up();
  await sheet.locator("[data-volume-next]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2", { timeout: 20_000 });
  await expect(sheet).toHaveAttribute("data-invent", "camera");
  const hint = sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  await expectFrame(sheet.locator("[data-rep3d-stage]"), TERRACE_NARROW);
  await shot(page, "fr-390-handoff");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("at 1280 the actions stay on one line and the handoff opens the camera", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const stageBox = await sheet.locator(".u-vol-stage").boundingBox();
  const listBox = await sheet.locator("[data-volume-piece='table']").boundingBox();
  expect(stageBox && listBox).toBeTruthy();
  expect(listBox!.x).toBeGreaterThan(stageBox!.x + stageBox!.width - 8);
  await sheet.locator("[data-volume-piece='table']").click();
  await expectList(page, { pieces: "all", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await shot(page, "fr-1280-add-open");
  await sheet.locator("[data-volume-add]").click();
  const acts = sheet.locator("[data-volume-act]");
  await expect(acts).toHaveCount(7);
  const boxes = await acts.evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { y: Math.round(box.y), right: box.x + box.width, text: node.textContent || "" };
  }));
  const card = await sheet.locator(".u-vol-acts").boundingBox();
  expect(card).toBeTruthy();
  for (const item of boxes) {
    expect(Math.abs(item.y - boxes[0].y)).toBeLessThanOrEqual(2);
    expect(item.right).toBeLessThanOrEqual(card!.x + card!.width + 1);
  }
  expect(boxes.some(item => item.text.includes("Enlever"))).toBe(true);
  await sheet.locator("[data-volume-add]").click();
  await sheet.locator("[data-volume-add-kind='plant']").click();
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(1);
  await sheet.locator("[data-volume-piece='table']").click();
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await shot(page, "fr-1280-selected");
  for (const kind of ["box", "lamp", "car"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(1);
  }
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await sheet.locator("[data-volume-piece='table']").click();
  const row = await sheet.locator("[data-volume-act]").evaluateAll(nodes => {
    const card = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    if (!card) return "missing";
    const boxes = nodes.map(node => node.getBoundingClientRect());
    if (Math.max(...boxes.map(box => box.y)) - Math.min(...boxes.map(box => box.y)) > 2) return "wrapped";
    if (!nodes.some(node => node.textContent?.includes("Enlever"))) return "remove";
    for (const box of boxes) {
      if (box.bottom > card.bottom + 1 || box.right > card.right + 1 || box.top < card.top - 1 || box.left < card.left - 1) return "clipped";
      if (box.height < 44) return "short";
    }
    return "";
  });
  expect(row).toBe("");
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await sheet.locator("[data-volume-piece='car']").click();
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded-last");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded");
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectList(page, { pieces: "rows", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded-closed");
  await sheet.locator("[data-volume-piece='car']").click();
  await expectList(page, { pieces: "rows", acts: "line", maxCard: 640 });
  await expectChatWhole(page);
  await shot(page, "fr-1280-crowded-closed-last");
  for (const kind of ["box", "lamp", "car"] as const) {
    await sheet.locator(`[data-volume-piece='${kind}']`).click();
    await sheet.locator("[data-volume-act='remove']").click();
    await expect(sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(0);
  }

  const foot = await sheet.locator(".u-rv-foot").boundingBox();
  const input = await sheet.locator("[data-volume-input]").boundingBox();
  expect(input!.y + input!.height).toBeLessThanOrEqual(foot!.y);

  await sheet.locator("[data-volume-next]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2", { timeout: 20_000 });
  await expect(sheet).toHaveAttribute("data-invent", "camera");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready");
  await expect(sheet.locator("[data-rep3d-stage]")).toHaveAttribute("data-volume-dist", /^(?:[4-9]|1[0-4])$/, { timeout: 5_000 });
  await expect(sheet.locator("[data-rep3d-place]")).toContainText("un toit en terrasse la nuit");
  await expect(sheet.locator("[data-rep3d-capture]")).toBeVisible();
  const hint = sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  const intro = sheet.locator("[data-rep3d-intro-dismiss]");
  if (await intro.count()) await intro.click();
  await expectFrame(sheet.locator("[data-rep3d-stage]"), TERRACE_WIDE);
  await shot(page, "fr-1280-handoff");

  await sheet.locator("[data-rep3d-lead='back']").click();
  await expect(sheet).toHaveAttribute("data-invent", "work");
  await expect(sheet.locator("[data-volume-piece='table']")).toHaveCount(1);
});

test("English, German and Spanish use the same tool", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const english = await openTool(page, "en");
  await expect(english.sheet.getByRole("heading", { level: 1 })).toHaveText("Turn a place, or an idea, into a set");
  await shot(page, "en-1280-empty");
  await english.sheet.locator("[data-invent-text]").fill(KITCHEN.en);
  await expect(english.sheet.locator("[data-volume-estimate]").first()).toContainText(/credit/);
  await expect(english.sheet.getByText("Free", { exact: true })).toHaveCount(0);
  await shot(page, "en-1280-typed");
  await build(page, KITCHEN.en);
  await expect(english.sheet.locator("[data-volume-piece='fridge']")).toHaveCount(1);
  expect(english.posted.some(item => (item.text ?? "").includes("small kitchen"))).toBe(true);
  await expect(english.sheet.locator("[data-volume-piece='sink']")).toHaveCount(1);
  await expect(english.sheet.locator("[data-volume-piece='person']")).toHaveCount(1);
  await expect(english.sheet.locator("[data-volume-piece='car']")).toHaveCount(0);
  const stage = english.sheet.locator("[data-volume-stage]");
  await expect(stage).toHaveAttribute("data-indoor", "1");
  await expect(stage).toHaveAttribute("data-night", "0");
  await expectFrame(stage, KITCHEN_WIDE);
  await expect(english.sheet.locator("[data-volume-hint]")).toContainText("object");
  await expectDesktopFrame(page, "rest");
  await expectChatWhole(page);
  await expect(english.sheet.locator("[data-volume-label]")).toHaveText("a small kitchen");
  for (const kind of ["plant", "chair", "table", "lamp"] as const) {
    await english.sheet.locator("[data-volume-add]").click();
    await english.sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(english.sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(1);
  }
  await english.sheet.locator("[data-volume-add]").click();
  await expect(english.sheet.locator("[data-volume-piece]")).toHaveCount(7);
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await shot(page, "en-1280-crowded-quiet");
  await english.sheet.locator("[data-volume-piece='lamp']").click();
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectChatWhole(page);
  await shot(page, "en-1280-crowded-quiet-last");
  for (const kind of ["lamp", "table", "chair", "plant"] as const) {
    await english.sheet.locator(`[data-volume-piece='${kind}']`).click();
    await english.sheet.locator("[data-volume-act='remove']").click();
    await expect(english.sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(0);
  }
  await english.sheet.locator("[data-volume-add]").click();
  await expect(english.sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  const ideas = (await english.sheet.locator("[data-volume-suggest]").allTextContents()).join(" | ");
  expect(ideas).not.toContain("lamp post");
  expect(ideas).toContain("fridge");
  await shot(page, "en-1280-built");
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  const host = await stage.boundingBox();
  const x = Number(await stage.getAttribute("data-sel-x"));
  const y = Number(await stage.getAttribute("data-sel-y"));
  await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
  await page.mouse.down();
  await page.mouse.move(host!.x + x * host!.width + 36, host!.y + y * host!.height + 12, { steps: 4 });
  await expect(stage).toHaveAttribute("data-gizmo", "cross");
  await shot(page, "en-1280-dragged");
  await page.mouse.up();
  await english.sheet.locator("[data-volume-input]").fill("Move the person closer");
  await english.sheet.locator("[data-volume-send]").click();
  await expect(english.sheet.locator("[data-volume-bubble='last']")).toContainText("moved", { timeout: 15_000 });
  await english.sheet.locator("[data-volume-input]").fill("Add a plant by the fridge");
  await english.sheet.locator("[data-volume-send]").click();
  await expect(english.sheet.locator("[data-volume-piece='plant']")).toHaveCount(1, { timeout: 15_000 });
  await expect(english.sheet.locator("[data-volume-bubble='you-last']")).toContainText("Add a plant by the fridge");
  await expectExchange(page);
  await expectChatWhole(page);
  await expectUnderHeader(page);
  await shot(page, "en-1280-corrected");
  for (const kind of ["chair", "table", "lamp"] as const) {
    await english.sheet.locator("[data-volume-add]").click();
    await english.sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(english.sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(1);
  }
  await english.sheet.locator("[data-volume-add]").click();
  await expect(english.sheet.locator("[data-volume-piece]")).toHaveCount(7);
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await english.sheet.locator("[data-volume-piece='lamp']").click();
  await expectList(page, { chips: true, pieces: "rows", acts: "line", maxCard: 640 });
  await expectChatWhole(page);
  await shot(page, "en-1280-crowded");
  for (const kind of ["lamp", "table", "chair"] as const) {
    await english.sheet.locator(`[data-volume-piece='${kind}']`).click();
    await english.sheet.locator("[data-volume-act='remove']").click();
    await expect(english.sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(0);
  }
  await english.sheet.locator("[data-volume-next]").click();
  await expect(english.sheet).toHaveAttribute("data-rep3d-step", "2");
  await expect(english.sheet.locator("[data-rep3d-capture]")).toHaveText("Next: create the set");
  const hint = english.sheet.locator("[data-rep3d-hint]");
  if (await hint.count()) await hint.click();
  await expectFrame(english.sheet.locator("[data-rep3d-stage]"), KITCHEN_WIDE);
  await shot(page, "en-1280-handoff");

  await page.setViewportSize({ width: 390, height: 844 });
  const narrow = await openTool(page, "en");
  await shot(page, "en-390-empty");
  await narrow.sheet.locator("[data-invent-text]").fill(KITCHEN.en);
  await narrow.sheet.locator("[data-volume-estimate]").first().scrollIntoViewIfNeeded();
  await shot(page, "en-390-typed");
  await build(page, KITCHEN.en);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expectBadgeOneLine(page);
  await expectFrame(narrow.sheet.locator("[data-volume-stage]"), KITCHEN_NARROW);
  await expectClearOfFooter(page);
  await expect(narrow.sheet.locator("[data-volume-hint]")).toContainText("object");
  await shot(page, "en-390-built");
  await narrow.sheet.locator("[data-volume-piece='person']").click();
  const narrowStage = narrow.sheet.locator("[data-volume-stage]");
  await narrowStage.scrollIntoViewIfNeeded();
  await expect.poll(async () => narrowStage.getAttribute("data-pos")).not.toBe("");
  const narrowHost = await narrowStage.boundingBox();
  const nx = Number(await narrowStage.getAttribute("data-sel-x"));
  const ny = Number(await narrowStage.getAttribute("data-sel-y"));
  await page.mouse.move(narrowHost!.x + nx * narrowHost!.width, narrowHost!.y + ny * narrowHost!.height);
  await page.mouse.down();
  await page.mouse.move(narrowHost!.x + nx * narrowHost!.width + 28, narrowHost!.y + ny * narrowHost!.height + 12, { steps: 4 });
  await expect(narrowStage).toHaveAttribute("data-gizmo", "cross");
  await expectClearOfFooter(page);
  await shot(page, "en-390-dragged");
  await page.mouse.up();
  await narrow.sheet.locator("[data-volume-input]").fill("Move the person closer");
  await narrow.sheet.locator("[data-volume-send]").click();
  await expect(narrow.sheet.locator("[data-volume-bubble='last']")).toContainText("moved", { timeout: 15_000 });
  await shot(page, "en-390-corrected");
  await narrow.sheet.locator("[data-volume-next]").click();
  await expect(narrow.sheet).toHaveAttribute("data-rep3d-step", "2");
  await expectFrame(narrow.sheet.locator("[data-rep3d-stage]"), KITCHEN_NARROW);
  await shot(page, "en-390-handoff");

  for (const locale of ["de", "es"] as const) {
    for (const size of [{ width: 1280, height: 800, tag: "1280" }, { width: 390, height: 844, tag: "390" }] as const) {
      await page.setViewportSize(size);
      const opened = await openTool(page, locale);
      await opened.sheet.locator("[data-invent-text]").fill(KITCHEN[locale]);
      await build(page, KITCHEN[locale]);
      await expect(opened.sheet.locator("[data-volume-piece='fridge']")).toHaveCount(1);
      await expect(opened.sheet.locator("[data-volume-piece='sink']")).toHaveCount(1);
      const hint = locale === "de" ? "Objekt" : "objeto";
      await expect(opened.sheet.locator("[data-volume-hint]")).toContainText(hint);
      if (size.tag === "390") {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
        await expectBadgeOneLine(page);
        await expectClearOfFooter(page);
      }
      await expectFrame(opened.sheet.locator("[data-volume-stage]"), size.tag === "390" ? KITCHEN_NARROW : KITCHEN_WIDE);
      const html = await opened.sheet.locator(".u-vol-screen").evaluate(node => node.innerHTML);
      expect(html).not.toMatch(/\bfal\b|fal\.ai|model_provider|\bMira\b|\bAAA\b|\bmodel\b/i);
      await shot(page, `${locale}-${size.tag}-built`);
    }
  }
});

test("Uttu’s lines follow the language and the typed line stays", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet, banned } = await openTool(page, "fr");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-input]").fill("Ajoute une plante près de la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("ajouté", { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-piece='chair']").first()).toContainText("Chaise");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectChatWhole(page);
  await shot(page, "fr-1280-five-msg");
  const langs = page.locator(".u-rv-langs");
  await langs.getByRole("button", { name: "EN" }).click();
  await expect(page.locator("[data-volume-bubble='last']")).toContainText("added");
  await expect(page.locator("[data-volume-bubble='you-last']")).toContainText("Ajoute une plante près de la table");
  await expect(page.locator("[data-volume-bubble='uttu']").first()).toContainText("Drag an object");
  await expect(page.locator("[data-volume-suggest]").first()).toContainText(/Move|Add/);
  await expect(page.locator("[data-volume-piece='chair']").first()).toContainText("Chair");
  await expect(page.locator("[data-volume-piece='plant']")).toContainText("Plant");
  await expect(page.locator("[data-volume-more]")).toContainText(/object/i);
  await page.locator("[data-volume-piece='table']").click();
  await expectDesktopFrame(page, "acts");
  await expectChatWhole(page);
  await expectExchange(page);
  await shot(page, "fr-1280-lang-en");
  await langs.getByRole("button", { name: "FR" }).click();
  await expect(page.locator("[data-volume-bubble='last']")).toContainText("ajouté");
  await expect(page.locator("[data-volume-more]")).toContainText(/objet/);
  await expectChatWhole(page);
  await expectExchange(page);
  await expect(page.locator("[data-volume-bubble='you-last']")).toContainText("Ajoute une plante près de la table");
  await langs.getByRole("button", { name: "DE" }).click();
  await expect(page.locator("[data-volume-bubble='uttu']").first()).toContainText("Zieh ein Objekt");
  await expect(page.locator("[data-volume-bubble='last']")).toContainText("hinzugefügt");
  await expect(page.locator("[data-volume-more]")).toContainText(/Objekt/);
  await langs.getByRole("button", { name: "ES" }).click();
  await expect(page.locator("[data-volume-bubble='uttu']").first()).toContainText("Arrastra un objeto");
  await expect(page.locator("[data-volume-bubble='last']")).toContainText("añadido");
  await expect(page.locator("[data-volume-more]")).toContainText(/objeto/);
  await expect(page.locator("[data-volume-bubble='you-last']")).toContainText("Ajoute une plante près de la table");
  expect(banned).toEqual([]);
});

test("at 390 the open list stays below the header and the field stays above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-add]").click();
  await expectOpenList(page);
  await shot(page, "fr-390-add-unselected");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectOpenList(page);
  await shot(page, "fr-390-add-first");
  await sheet.locator("[data-volume-add]").click();
  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await sheet.locator("[data-volume-piece='table']").click();
  await expectList(page, { chips: true, pieces: "all", viewport: true, acts: "wrap" });
  await expectOpenList(page);
  await shot(page, "fr-390-add");
  await scrollExchange(page);
  await expectAboveFooter(page);
  await shot(page, "fr-390-add-exchange");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.setViewportSize({ width: 390, height: 844 });
  const english = await openTool(page, "en");
  await build(page, KITCHEN.en);
  await english.sheet.locator("[data-volume-add]").click();
  await expectOpenList(page);
  await shot(page, "en-390-add-unselected");
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  await expectOpenList(page);
  await shot(page, "en-390-add-first");
  await english.sheet.locator("[data-volume-add]").click();
  await english.sheet.locator("[data-volume-input]").fill("Move the person closer");
  await english.sheet.locator("[data-volume-send]").click();
  await expect(english.sheet.locator("[data-volume-bubble='last']")).toContainText("moved", { timeout: 15_000 });
  await english.sheet.locator("[data-volume-add]").click();
  await english.sheet.locator("[data-volume-piece='fridge']").click();
  await expectList(page, { chips: true, pieces: "all", viewport: true, acts: "wrap" });
  await expectOpenList(page);
  await shot(page, "en-390-add");
  await scrollExchange(page);
  await expectAboveFooter(page);
  await shot(page, "en-390-add-exchange");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("a long open list at 390 keeps both action rows above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet, banned, posted } = await openTool(page, "fr");
  await build(page, TERRACE);
  for (const kind of ["wall", "car", "lamp", "plant", "box"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(sheet.locator(`[data-volume-piece='${kind}']`)).toHaveCount(1);
  }
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(9);
  await sheet.locator("[data-volume-add]").click();
  await sheet.locator("[data-volume-piece='table']").first().click();
  await expectLongList(page);
  await shot(page, "fr-390-long-add");
  for (const kind of ["chair", "person", "table"] as const) {
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
    await sheet.locator("[data-volume-add]").click();
  }
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(12);
  await sheet.locator("[data-volume-piece='table']").first().click();
  await expectLongList(page);
  await shot(page, "fr-390-long-crowded");
  await sheet.locator("[data-volume-piece]").last().click();
  await expectLongList(page);
  await shot(page, "fr-390-long-crowded-last");
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await sheet.locator("[data-volume-piece='table']").first().click();
  await expectLongList(page);
  await shot(page, "fr-390-long-closed");
  await page.locator("[data-volume-add]").click();
  for (const kind of ["chair", "person"] as const) {
    await page.locator(`[data-volume-add-kind='${kind}']`).click();
    await page.locator("[data-volume-add]").click();
  }
  await expect(page.locator("[data-volume-piece]")).toHaveCount(14);
  await page.locator("[data-volume-piece]").first().click();
  await expectLongList(page);
  const langs = page.locator(".u-rv-langs");
  const addButton = page.locator("[data-volume-add]");
  for (const [name, file, word] of [["EN", "en", "object"], ["DE", "de", "Objekt"], ["ES", "es", "objeto"]] as const) {
    await langs.getByRole("button", { name }).click();
    if (await addButton.getAttribute("aria-expanded") !== "true") await addButton.click();
    await expect(addButton).toHaveAttribute("aria-expanded", "true");
    await page.locator("[data-volume-piece]").first().click();
    await expectLongList(page);
    const overflows = await page.evaluate(() => {
      const pane = document.querySelector(".u-vol-pieces");
      return pane instanceof HTMLElement && pane.scrollHeight > pane.clientHeight + 1;
    });
    if (overflows) await expect(page.locator("[data-volume-more]")).toContainText(new RegExp(word, "i"));
    await shot(page, `${file}-390-long-add`);
  }
  await langs.getByRole("button", { name: "FR" }).click();
  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expectSentAboveFooter(page);
  await shot(page, "fr-390-long-exchange");
  expect(posted.filter(item => item.text && !/toit en terrasse|rapproche la table/.test(item.text)).length).toBe(0);
  expect(banned).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("a closed long list at 390 keeps every action and the title out of the bars", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  for (const kind of ["wall", "car", "lamp", "plant", "box"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
  }
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(9);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await sheet.locator("[data-volume-piece='table']").first().click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectClosedFrame(page);
  await shot(page, "fr-390-closed-selected");
  for (const kind of ["chair", "person", "table"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
  }
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(12);
  await page.locator(".u-rv-langs").getByRole("button", { name: "EN" }).click();
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await page.locator("[data-volume-piece='table']").first().click();
  await expect(page.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectClosedFrame(page);
  await shot(page, "en-390-closed-selected");
});

test("a real send on a capped 390 list keeps the exchange above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet, banned, posted } = await openTool(page, "fr");
  await build(page, TERRACE);
  for (const kind of ["wall", "car", "lamp", "plant", "box", "chair", "person", "table"] as const) {
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator(`[data-volume-add-kind='${kind}']`).click();
  }
  await sheet.locator("[data-volume-add]").click();
  await sheet.locator("[data-volume-piece='table']").first().click();
  await sheet.locator("[data-volume-input]").fill("rapproche la table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText("déplacé", { timeout: 15_000 });
  await expectSentAboveFooter(page);
  await shot(page, "fr-390-real-send");
  expect(posted.filter(item => item.text && !/toit en terrasse|rapproche la table/.test(item.text)).length).toBe(0);
  expect(banned).toEqual([]);
});

test("the German and Spanish labels stay off Ajouter at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "de");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-add]").click();
  await page.addStyleTag({ content: ".u-rv-body{overflow-y:scroll !important;scrollbar-gutter:stable !important;}" });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  const gutter = await page.evaluate(() => {
    const scroller = document.querySelector(".u-rv-body");
    return scroller instanceof HTMLElement ? scroller.offsetWidth - scroller.clientWidth : 0;
  });
  expect(gutter).toBeGreaterThanOrEqual(12);
  await expect(page.locator("#u-vol-pieces")).toContainText(/platziert/i);
  await expectLabelBesideAdd(page);
  await shot(page, "de-390-label-classic");
  await page.locator(".u-rv-langs").getByRole("button", { name: "ES" }).click();
  await expect(page.locator("#u-vol-pieces")).toContainText(/colocado/i);
  if (await page.locator("[data-volume-add]").getAttribute("aria-expanded") !== "true") await page.locator("[data-volume-add]").click();
  await expectLabelBesideAdd(page);
  await shot(page, "es-390-label-classic");
  await page.addStyleTag({ content: ".u-rv-body{overflow-y:auto !important;scrollbar-gutter:auto !important;}" });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
  await expect(page.locator("#u-vol-pieces")).toContainText(/colocado/i);
  await expectLabelBesideAdd(page);
  await shot(page, "es-390-label");
  await page.locator(".u-rv-langs").getByRole("button", { name: "DE" }).click();
  await expect(page.locator("#u-vol-pieces")).toContainText(/platziert/i);
  await expectLabelBesideAdd(page);
  await shot(page, "de-390-label");
});

test("a closed list that fits ends under the last action, with no empty band", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const english = await openTool(page, "en");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box"]);
  await expect(page.locator("[data-volume-piece]")).toHaveCount(9);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await english.sheet.locator("[data-volume-piece='table']").first().click();
  await expect(page.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectCardEndsAtActs(page);
  await shot(page, "en-390-closed-9-top0-table");
  const spanish = await openTool(page, "es");
  await build(page, TERRACE);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await spanish.sheet.locator("[data-volume-piece='table']").first().click();
  await expectCardEndsAtActs(page);
  await shot(page, "es-390-closed-4-table");
});

test("choosing another piece on a closed list does not cut the chat", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box"]);
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(9);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await sheet.locator("[data-volume-piece='table']").first().click();
  await sheet.locator("[data-volume-piece='chair']").first().click();
  await expect(sheet.locator("[data-volume-piece='chair']").first()).toHaveAttribute("aria-pressed", "true");
  await expectChatUncut(page);
  await expectCardEndsAtActs(page);
  await shot(page, "fr-390-closed-9-reselect-chair");
});

test("selecting after a short scroll keeps the list header below the bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box", "chair", "person", "table"]);
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(12);
  const before = await wheelUntilLabelHides(page);
  expect(before).toBeGreaterThan(160);
  await sheet.locator("[data-volume-piece='table']").first().click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectCardEndsAtActs(page);
  await expectChatUncut(page);
  await shot(page, "en-390-closed-12-wheel-table");
});

test("a send that adds a piece keeps the actions inside the card and the exchange above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet, banned, posted } = await openTool(page, "en");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box", "chair", "person", "table", "wall", "car"]);
  await expect(sheet.locator("[data-volume-piece]")).toHaveCount(14);
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await sheet.locator("[data-volume-piece='table']").first().click();
  await sheet.locator("[data-volume-input]").fill("Add a plant near the table");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-piece='plant']")).toHaveCount(2, { timeout: 15_000 });
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText(/added|plant/i, { timeout: 15_000 });
  await expectSentAboveFooter(page);
  await expectActsInsideCard(page);
  await shot(page, "en-390-send-14-plant");
  expect(posted.filter(item => item.text && !/toit en terrasse|Add a plant near the table/.test(item.text)).length).toBe(0);
  expect(banned).toEqual([]);
});

test("the German chat title stays clear of the footer when Add is open", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "de");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-add]").click();
  await expect(sheet.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#u-vol-pieces")).toContainText(/platziert/i);
  await expectChatTitleClear(page);
  await shot(page, "de-390-four-addopen-unsel");
});

test("selecting Table with Add open does not cut the chat", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const failures: string[] = [];
  for (const [locale, name] of [["en", "EN"], ["es", "ES"], ["fr", "FR"], ["de", "DE"]] as const) {
    const { sheet } = await openTool(page, locale);
    await build(page, TERRACE);
    await expect(sheet.locator("[data-volume-piece]")).toHaveCount(4);
    const add = sheet.locator("[data-volume-add]");
    await add.click();
    await expect(add).toHaveAttribute("aria-expanded", "true");
    await sheet.locator("[data-volume-piece='table']").first().click();
    await expect(sheet.locator("[data-volume-piece='table']").first()).toHaveAttribute("aria-pressed", "true");
    await expect(add).toHaveAttribute("aria-expanded", "true");
    const cut = await chatCutReport(page);
    const gap = await listChatGap(page);
    const acts = await actsReport(page);
    const place = await openSelectedReport(page);
    if (cut || gap || acts) failures.push(`${name} cut=${cut || "-"} gap=${gap || "-"} acts=${acts || "-"} ${place}`);
    else await shot(page, `${locale}-390-addopen-4-table`);
  }
  expect(failures).toEqual([]);
});

test("closing Add after a selection does not cut the chat", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const failures: string[] = [];
  for (const [locale, name] of [["fr", "FR"], ["de", "DE"], ["en", "EN"]] as const) {
    const { sheet } = await openTool(page, locale);
    await build(page, TERRACE);
    await addKinds(page, ["wall", "car", "lamp", "plant", "box"]);
    await expect(sheet.locator("[data-volume-piece]")).toHaveCount(9);
    const add = sheet.locator("[data-volume-add]");
    await add.click();
    await expect(add).toHaveAttribute("aria-expanded", "true");
    await sheet.locator("[data-volume-piece='table']").first().click();
    await expect(sheet.locator("[data-volume-piece='table']").first()).toHaveAttribute("aria-pressed", "true");
    await add.click();
    await expect(add).toHaveAttribute("aria-expanded", "false");
    const cut = await chatCutReport(page);
    const acts = await actsReport(page);
    if (cut || acts) failures.push(`${name} cut=${cut || "-"} acts=${acts || "-"}`);
    else await shot(page, `${locale}-390-addopen-9-close`);
  }
  expect(failures).toEqual([]);
});

test("a closed selected card keeps the normal gap under the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const spanish = await openTool(page, "es");
  await build(page, TERRACE);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await spanish.sheet.locator("[data-volume-piece='table']").first().click();
  await expect(page.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectCardEndsAtActs(page);
  const gaps: string[] = [];
  const spanishGap = await listChatGap(page);
  const spanishCut = await chatCutReport(page);
  if (spanishGap || spanishCut) gaps.push(`ES ${spanishGap || "-"} ${spanishCut || "-"}`);
  else await shot(page, "es-390-closed-4-gap");
  const french = await openTool(page, "fr");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box"]);
  await expect(french.sheet.locator("[data-volume-piece]")).toHaveCount(9);
  await page.locator(".u-rv-body").evaluate(node => { (node as HTMLElement).scrollTop = 0; });
  await french.sheet.locator("[data-volume-piece='table']").first().click();
  await expect(page.locator("[data-volume-add]")).toHaveAttribute("aria-expanded", "false");
  await expectCardEndsAtActs(page);
  const frenchGap = await listChatGap(page);
  const frenchCut = await chatCutReport(page);
  if (frenchGap || frenchCut) gaps.push(`FR ${frenchGap || "-"} ${frenchCut || "-"}`);
  else await shot(page, "fr-390-closed-9-gap");
  expect(gaps).toEqual([]);
});

test("undo and redo restore a drag, a nudge and an added piece, and resume keeps them", async ({ page }) => {
  const positions = () => page.locator("[data-volume-piece]").evaluateAll(nodes => nodes.map(node => `${node.getAttribute("data-volume-piece")}:${node.getAttribute("data-pos")}`).sort().join("|"));
  for (const [locale, width, height, tag] of [["fr", 390, 844, "390"], ["en", 1280, 800, "1280"], ["fr", 1280, 800, "1280"], ["en", 390, 844, "390"]] as const) {
    await page.setViewportSize({ width, height });
    const { sheet, banned, posted } = await openTool(page, locale);
    await build(page, TERRACE);
    const undo = sheet.locator("[data-volume-undo]");
    const redo = sheet.locator("[data-volume-redo]");
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();
    const box = await undo.boundingBox();
    expect(box && box.width >= 44 && box.height >= 44).toBe(true);
    const original = await positions();
    const sent = posted.length;
    const stage = sheet.locator("[data-volume-stage]");
    await sheet.locator("[data-volume-piece='table']").click();
    const host = await stage.boundingBox();
    const selX = Number(await stage.getAttribute("data-sel-x"));
    const selY = Number(await stage.getAttribute("data-sel-y"));
    await page.mouse.move(host!.x + selX * host!.width, host!.y + selY * host!.height);
    await page.mouse.down();
    await page.mouse.move(host!.x + selX * host!.width + 48, host!.y + selY * host!.height + 20, { steps: 6 });
    await page.mouse.up();
    await expect.poll(positions).not.toBe(original);
    await sheet.locator("[data-volume-act='left']").click();
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator("[data-volume-add-kind='wall']").click();
    await expect(sheet.locator("[data-volume-piece='wall']")).toHaveCount(1);
    expect(posted.length).toBe(sent);
    for (let step = 0; step < 3; step += 1) await undo.click();
    await expect.poll(positions).toBe(original);
    await expect(sheet.locator("[data-volume-piece='wall']")).toHaveCount(0);
    await redo.click();
    await expect.poll(positions).not.toBe(original);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("u-ttu-blockout-v1"))).toBeTruthy();
    if (locale === "fr" || locale === "en") await shot(page, `${locale}-${tag}-undo`);
    expect(banned).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet, banned } = await openTool(page, "en");
  await build(page, TERRACE);
  const kept = await positions();
  await sheet.locator("[data-volume-piece='table']").click();
  await sheet.locator("[data-volume-act='right']").click();
  await expect.poll(positions).not.toBe(kept);
  const edited = await positions();
  const tablePos = await page.locator("[data-volume-piece='table']").getAttribute("data-pos");
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem("u-ttu-blockout-v1");
    if (!raw) return "";
    const table = (JSON.parse(raw).scene.volumes as { kind: string; pos: number[] }[]).find(volume => volume.kind === "table");
    return table ? `${table.pos[0]},${table.pos[2]}` : "";
  })).toBe(tablePos);
  await page.reload();
  await page.locator("[data-rep3d-open]").click();
  await expect(page.locator("[data-volume-resume]")).toBeVisible();
  await shot(page, "en-390-resume-offer");
  await page.locator("[data-volume-resume]").click();
  await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "work");
  await expect.poll(positions).toBe(edited);
  await shot(page, "en-390-resume");
  for (const [name, word] of [["FR", "Annuler"], ["DE", "Rückgängig"], ["ES", "Deshacer"]] as const) {
    await page.locator(".u-rv-langs").getByRole("button", { name }).click();
    const undo = page.locator("[data-volume-undo]");
    await expect(undo).toHaveText(word);
    const fit = await undo.evaluate(node => node.scrollWidth <= node.clientWidth + 1 && node.getBoundingClientRect().height >= 44);
    expect(fit).toBe(true);
  }
  expect(banned).toEqual([]);
});

test("a ring drag, a typed width and a duplicate stay on the device", async ({ page }) => {
  const proof = async (locale: "fr" | "en", width: number, height: number, file: string) => {
    await page.setViewportSize({ width, height });
    const { sheet, posted, banned } = await openTool(page, locale);
    await build(page, TERRACE);
    const before = posted.length;
    await sheet.locator("[data-volume-piece='table']").first().click();
    const stage = page.locator("[data-volume-stage]");
    await expect(stage).toHaveAttribute("data-volume-ready", "1");
    await expect(stage).toHaveAttribute("data-grid", "0.5");
    const host = await stage.boundingBox();
    const hx = Number(await stage.getAttribute("data-ring-x"));
    const hy = Number(await stage.getAttribute("data-ring-y"));
    const ax = Number(await stage.getAttribute("data-ring90-x"));
    const ay = Number(await stage.getAttribute("data-ring90-y"));
    const ringOnCanvas = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) instanceof HTMLCanvasElement, { x: host!.x + hx * host!.width, y: host!.y + hy * host!.height });
    if (width >= 1100) {
      expect(ringOnCanvas, `ring ${hx},${hy}`).toBe(true);
      await page.mouse.move(host!.x + hx * host!.width, host!.y + hy * host!.height);
      await page.mouse.down();
      await page.mouse.move(host!.x + ax * host!.width, host!.y + ay * host!.height, { steps: 10 });
      await page.mouse.up();
      const rot = Number(await sheet.locator("[data-volume-piece='table']").first().getAttribute("data-rot"));
      expect(Math.abs(rot - 90)).toBeLessThanOrEqual(0.5);
    } else {
      await sheet.locator("[data-volume-turn='15']").click();
      await sheet.locator("[data-volume-turn='15']").click();
      await sheet.locator("[data-volume-turn='15']").click();
      await sheet.locator("[data-volume-turn='15']").click();
      await sheet.locator("[data-volume-turn='15']").click();
      await sheet.locator("[data-volume-turn='15']").click();
      await expect(sheet.locator("[data-volume-piece='table']").first()).toHaveAttribute("data-rot", "90");
    }
    const widthField = sheet.locator("[data-volume-dim='w']");
    await widthField.fill("2.40");
    await expect(sheet.locator("[data-volume-piece='table']").first()).toHaveAttribute("data-size", /^2\.4,/);
    const turn = sheet.locator("[data-volume-turn='15']");
    const turnBox = await turn.boundingBox();
    expect(turnBox!.width).toBeGreaterThanOrEqual(44);
    expect(turnBox!.height).toBeGreaterThanOrEqual(44);
    await sheet.locator("[data-volume-duplicate]").click();
    await expect(sheet.locator("[data-volume-piece='table']")).toHaveCount(2);
    expect(posted.length).toBe(before);
    expect(banned).toEqual([]);
    await shot(page, file);
  };
  await proof("en", 1280, 800, "en-1280-precise");
  await proof("fr", 1280, 800, "fr-1280-precise");
  await proof("en", 390, 844, "en-390-precise");
  await proof("fr", 390, 844, "fr-390-precise");
});

test("the wheel zooms and the top view drags a piece on the plan", async ({ page }) => {
  const distance = async (stage: ReturnType<Page["locator"]>) => {
    const cam = (await stage.getAttribute("data-cam")) ?? "";
    return cam;
  };
  const prove = async (locale: "en" | "fr", width: number, height: number, file: string) => {
    await page.setViewportSize({ width, height });
    const { sheet, posted, banned } = await openTool(page, locale);
    await build(page, TERRACE);
    const before = posted.length;
    const stage = page.locator("[data-volume-stage]");
    await expect(stage).toHaveAttribute("data-volume-ready", "1");
    await sheet.locator("[data-volume-piece='table']").first().click();
    if (width >= 1100) {
      const start = await distance(stage);
      await stage.locator("canvas").dispatchEvent("wheel", { deltaY: -480, bubbles: true, cancelable: true });
      const zoomed = await distance(stage);
      expect(zoomed).not.toBe(start);
      expect(zoomed.split(",").map(Number).every(value => Number.isFinite(value))).toBe(true);
    } else {
      const start = await distance(stage);
      const zoom = sheet.locator("[data-volume-zoom='in']");
      const box = await zoom.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await zoom.click();
      expect(await distance(stage)).not.toBe(start);
    }
    const place = await sheet.locator("[data-volume-piece='table']").first().getAttribute("data-pos");
    await sheet.locator("[data-volume-view]").click();
    await expect(stage).toHaveAttribute("data-view", "top");
    await expect(stage).toHaveAttribute("data-up", "0,0,-1");
    await expect(sheet.locator("[data-volume-plan]")).toBeVisible();
    await expect(stage.locator("[data-volume-scalebar]")).toBeVisible();
    const host = await stage.boundingBox();
    const x = Number(await stage.getAttribute("data-sel-x"));
    const y = Number(await stage.getAttribute("data-sel-y"));
    if (width >= 1100 && x > 0.05 && x < 0.95 && y > 0.2 && y < 0.85) {
      await page.mouse.move(host!.x + x * host!.width, host!.y + y * host!.height);
      await page.mouse.down();
      await page.mouse.move(host!.x + Math.min(0.92, x + 0.12) * host!.width, host!.y + y * host!.height, { steps: 8 });
      await page.mouse.up();
      expect(await sheet.locator("[data-volume-piece='table']").first().getAttribute("data-pos")).not.toBe(place);
    }
    expect(posted.length).toBe(before);
    expect(banned).toEqual([]);
    await shot(page, file);
  };
  await prove("en", 1280, 800, "en-1280-top");
  await prove("fr", 1280, 800, "fr-1280-top");
  await prove("en", 390, 844, "en-390-top");
  await prove("fr", 390, 844, "fr-390-top");
});

test("a person sits on a nearby chair and the face marker turns", async ({ page }) => {
  const prove = async (locale: "en" | "fr", width: number, height: number, file: string) => {
    await page.setViewportSize({ width, height });
    const { sheet, posted, banned } = await openTool(page, locale);
    await build(page, TERRACE);
    const before = posted.length;
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator("[data-volume-add-kind='person']").click();
    const person = sheet.locator("[data-volume-piece='person']").last();
    await person.click();
    await expect(person).toHaveAttribute("data-pose", "stand");
    await sheet.locator("[data-volume-dim='x']").fill("1.05");
    await sheet.locator("[data-volume-dim='z']").fill("-0.2");
    await sheet.locator("[data-volume-pose='sit']").click();
    await expect(person).toHaveAttribute("data-pose", "sit");
    await expect(person).toHaveAttribute("data-pos", "1.05,-0.2");
    await sheet.locator("[data-volume-turn='15']").click();
    await sheet.locator("[data-volume-turn='15']").click();
    const rot = Number(await person.getAttribute("data-rot"));
    expect(rot).toBeGreaterThanOrEqual(29);
    expect(rot).toBeLessThanOrEqual(31);
    expect(posted.length).toBe(before);
    expect(banned).toEqual([]);
    await shot(page, file);
  };
  await prove("en", 1280, 800, "en-1280-pose");
  await prove("fr", 1280, 800, "fr-1280-pose");
  await prove("en", 390, 844, "en-390-pose");
  await prove("fr", 390, 844, "fr-390-pose");
});

test("a camera at 85 mm letterboxes 2.39 and the framing changes the picture", async ({ page }) => {
  const prove = async (locale: "en" | "fr", width: number, height: number, file: string) => {
    await page.setViewportSize({ width, height });
    const { sheet, posted, banned } = await openTool(page, locale);
    await build(page, TERRACE);
    const before = posted.length;
    await sheet.locator("[data-volume-tab='cameras']").click();
    await sheet.locator("[data-volume-add-camera]").click();
    await sheet.locator("[data-volume-focal='85']").click();
    await expect(sheet.locator("[data-volume-camera]")).toHaveAttribute("data-focal", "85");
    await sheet.locator("[data-volume-aspect]").selectOption("2.39");
    await sheet.locator("[data-volume-look]").click();
    const matte = sheet.locator("[data-volume-matte]");
    await expect(matte).toBeVisible();
    await expect(sheet.locator("[data-volume-thirds]")).toBeVisible();
    const box = await matte.boundingBox();
    expect(box).toBeTruthy();
    expect(Math.abs(box!.width / box!.height - 2.39)).toBeLessThanOrEqual(0.02);
    expect(posted.length).toBe(before);
    expect(banned).toEqual([]);
    await shot(page, file);
    await sheet.locator("[data-volume-next]").click();
    await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "camera", { timeout: 20_000 });
    await expect(page.locator("[data-rep3d-state]")).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
    const stage = page.locator("[data-rep3d-stage]");
    const beforeShot = await stage.screenshot();
    await expect(page.locator("[data-cam='lat']")).toHaveCount(0);
    await expect(page.locator("[data-cam='lon']")).toHaveCount(0);
    await expect(page.locator("[data-rep3d-credits]")).toHaveCount(0);
    await expect(page.locator("[data-framing='sol']")).toContainText(locale === "fr" ? "Contre-plongée" : "Low angle");
    await expect(page.locator("[data-framing='moyen']")).toContainText(locale === "fr" ? "À hauteur des yeux" : "Eye level");
    await expect(page.locator("[data-framing='large']")).toContainText(locale === "fr" ? "Plongée" : "High angle");
    await page.locator("[data-framing='large']").click();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
    const afterShot = await stage.screenshot();
    let diff = 0;
    const samples = Math.min(beforeShot.length, afterShot.length);
    for (let i = 0; i < samples; i += 17) if (beforeShot[i] !== afterShot[i]) diff += 1;
    expect(diff).toBeGreaterThan(40);
    await page.locator("[data-rep3d-capture]").click();
    await expect(page.locator("[data-capture-done]")).toHaveAttribute("data-capture-w", "1536", { timeout: 20_000 });
    await expect(page.locator("[data-capture-done]")).toHaveAttribute("data-capture-h", "640");
    expect(banned).toEqual([]);
  };
  await prove("en", 1280, 800, "en-1280-lens");
  await prove("fr", 1280, 800, "fr-1280-lens");
  await prove("en", 390, 844, "en-390-lens");
  await prove("fr", 390, 844, "fr-390-lens");
});

function near(a: string | null, b: string | null): boolean {
  const left = (a ?? "").split(",").map(Number);
  const right = (b ?? "").split(",").map(Number);
  if (left.length !== 3 || right.length !== 3 || left.some(value => !Number.isFinite(value)) || right.some(value => !Number.isFinite(value))) return false;
  return left.every((value, index) => Math.abs(value - right[index]) < 0.2);
}

async function matteGrid(page: Page, stage: Locator): Promise<number[]> {
  const matte = stage.locator("[data-volume-matte]");
  const stageBox = await stage.boundingBox();
  const matteBox = await matte.boundingBox();
  if (!stageBox || !matteBox) return [];
  const png = await stage.screenshot();
  return page.evaluate(async ({ bytes, sw, sh, mx, my, mw, mh, sx, sy }) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const scaleX = bitmap.width / sw;
    const scaleY = bitmap.height / sh;
    const x = Math.max(0, Math.round((mx - sx) * scaleX));
    const y = Math.max(0, Math.round((my - sy) * scaleY));
    const w = Math.max(1, Math.min(bitmap.width - x, Math.round(mw * scaleX)));
    const h = Math.max(1, Math.min(bitmap.height - y, Math.round(mh * scaleY)));
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 20;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];
    ctx.drawImage(bitmap, x, y, w, h, 0, 0, 48, 20);
    const data = ctx.getImageData(0, 0, 48, 20).data;
    const tones: number[] = [];
    for (let i = 0; i < data.length; i += 4) tones.push((data[i] + data[i + 1] + data[i + 2]) / 765);
    return tones;
  }, { bytes: Array.from(png), sw: stageBox.width, sh: stageBox.height, mx: matteBox.x, my: matteBox.y, mw: matteBox.width, mh: matteBox.height, sx: stageBox.x, sy: stageBox.y });
}

async function toneGrid(page: Page, locator: Locator): Promise<number[]> {
  const png = await locator.screenshot();
  return page.evaluate(async (bytes: number[]) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];
    ctx.drawImage(bitmap, 0, 0, 24, 16);
    const data = ctx.getImageData(0, 0, 24, 16).data;
    const tones: number[] = [];
    for (let i = 0; i < data.length; i += 4) tones.push((data[i] + data[i + 1] + data[i + 2]) / 765);
    return tones;
  }, Array.from(png));
}

function toneGap(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 1;
  let gap = 0;
  for (let i = 0; i < n; i += 1) gap += Math.abs(a[i] - b[i]);
  return gap / n;
}

function toneShape(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 1;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i += 1) { sumA += a[i]; sumB += b[i]; }
  const midA = sumA / n;
  const midB = sumB / n;
  let gap = 0;
  for (let i = 0; i < n; i += 1) gap += Math.abs(a[i] - midA - (b[i] - midB));
  return gap / n;
}

test("the tool dock leaves the whole stage clear", async ({ page }) => {
  for (const [width, height] of [[1280, 800], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    const { sheet } = await openTool(page, "fr");
    await build(page, TERRACE);
    await sheet.locator("[data-volume-piece='table']").first().click();
    const canvas = page.locator("[data-volume-stage] canvas");
    await canvas.evaluate(node => {
      const scroller = document.querySelector(".u-rv-body");
      const head = document.querySelector(".u-rv-top");
      if (!(scroller instanceof HTMLElement) || !(head instanceof HTMLElement)) return;
      const top = head.getBoundingClientRect().bottom - node.getBoundingClientRect().top;
      scroller.scrollTop -= top - 8;
    });
    const hit = await canvas.evaluate(canvas => {
      const box = canvas.getBoundingClientRect();
      const bad: string[] = [];
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 9; col += 1) {
          const node = document.elementFromPoint(box.left + ((col + 0.5) / 9) * box.width, box.top + ((row + 0.5) / 7) * box.height);
          if (node?.tagName !== "CANVAS") bad.push(`${col},${row}:${node?.tagName ?? "none"}`);
        }
      }
      return { bad, stageH: box.height, top: box.top, left: box.left, width: box.width };
    });
    expect(hit.bad).toEqual([]);
    if (width === 1280) expect(hit.stageH).toBeGreaterThanOrEqual(520);
    const dock = sheet.locator(".u-vol-dock");
    const cut = await dock.evaluate(node => {
      const edge = node.getBoundingClientRect();
      return [...node.querySelectorAll("button, input, label")].filter(item => {
        const box = item.getBoundingClientRect();
        return box.width > 0 && (box.left < edge.left - 1 || box.right > edge.right + 1 || box.bottom - box.top < 44);
      }).length;
    });
    expect(cut).toBe(0);
  }
});

test("a shot thumbnail follows its camera", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='cameras']").click();
  await sheet.locator("[data-volume-add-camera]").click();
  await sheet.locator("[data-volume-aspect]").selectOption("2.39");
  await sheet.locator("[data-volume-tab='shots']").click();
  const size = await sheet.locator("[data-volume-shot] img").evaluate(node => {
    const image = node as HTMLImageElement;
    return { w: image.naturalWidth, h: image.naturalHeight };
  });
  expect(size.w).toBe(320);
  expect(size.h).toBe(134);
});

test("undo puts a camera change back", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='cameras']").click();
  await sheet.locator("[data-volume-add-camera]").click();
  await expect(sheet.locator("[data-volume-shot], [data-volume-camera]").first()).toBeVisible();
  await sheet.locator("[data-volume-focal='85']").click();
  await expect(sheet.locator("[data-volume-camera]")).toHaveAttribute("data-focal", "85");
  await sheet.locator("[data-volume-undo]").click();
  await expect(sheet.locator("[data-volume-camera]")).toHaveAttribute("data-focal", "35");
  await sheet.locator("[data-volume-focal='85']").click();
  await page.keyboard.press("Control+z");
  await expect(sheet.locator("[data-volume-camera]")).toHaveAttribute("data-focal", "35");
  await sheet.locator("[data-volume-tab='shots']").click();
  const name = sheet.locator("[data-volume-shot-name]");
  await name.fill("Close");
  await name.blur();
  await expect(name).toHaveValue("Close");
  await page.keyboard.press("Control+z");
  await expect(name).not.toHaveValue("Close");
});

test("top view keeps the cameras and their wedges in frame", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='cameras']").click();
  await sheet.locator("[data-volume-add-camera]").click();
  await sheet.locator("[data-volume-view]").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-view", "top");
  const png = await sheet.locator("[data-volume-stage] canvas").screenshot();
  const gold = await page.evaluate(async (raw: number[]) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(raw)]));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return 0;
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 170 && data[i + 1] > 140 && data[i] > data[i + 2] + 30) count += 1;
    return count;
  }, Array.from(png));
  expect(gold).toBeGreaterThan(2);
  await sheet.locator("[data-volume-frame]").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-view", "top");
});

test("a new camera looks at the set, and the next one stands somewhere else", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='cameras']").click();
  await sheet.locator("[data-volume-add-camera]").click();
  const first = await sheet.locator("[data-volume-stage]").getAttribute("data-pos");
  await sheet.locator("[data-volume-focal='85']").click();
  await sheet.locator("[data-volume-aspect]").selectOption("2.39");
  await sheet.locator("[data-volume-look]").click();
  const tones = await toneGrid(page, sheet.locator("[data-volume-stage]"));
  const sky = (tones[0] + tones[23] + tones[tones.length - 1]) / 3;
  const set = tones.filter(tone => Math.abs(tone - sky) > 0.06).length / tones.length;
  expect(set).toBeGreaterThan(0.08);
  await sheet.locator("[data-volume-look]").click();
  await sheet.locator("[data-volume-add-camera]").click();
  const second = await sheet.locator("[data-volume-stage]").getAttribute("data-pos");
  expect(second).not.toBe(first);
});

test("the board plan draws the set and the cameras", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='shots']").click();
  await sheet.locator("[data-volume-add-shot]").click();
  const [download] = await Promise.all([page.waitForEvent("download"), sheet.locator("[data-volume-export='board']").click()]);
  const bytes = Array.from(readFileSync(await download.path()));
  const marks = await page.evaluate(async (raw: number[]) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(raw)]));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { footprints: 0, wedge: 0 };
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(1040, 48, 456, 700).data;
    let footprints = 0;
    let wedge = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 42 && data[i + 1] === 49 && data[i + 2] === 64) footprints += 1;
      if (data[i] > 200 && data[i + 1] > 200 && data[i + 2] > 200 && data[i + 3] < 200) wedge += 1;
    }
    return { footprints, wedge };
  }, bytes);
  expect(marks.footprints).toBeGreaterThan(400);
});

test("framing presets change the invented picture", async ({ page }) => {
  const differ = async (withCamera: boolean) => {
    const { sheet } = await openTool(page, "fr");
    await build(page, TERRACE);
    if (withCamera) {
      await sheet.locator("[data-volume-tab='cameras']").click();
      await sheet.locator("[data-volume-add-camera]").click();
    }
    await sheet.locator("[data-volume-next]").click();
    await expect(page.locator("[data-rep3d-state]")).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
    const stage = page.locator("[data-rep3d-stage]");
    const take = async (id: string) => {
      await page.locator(`[data-framing='${id}']`).click();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
      return toneGrid(page, stage);
    };
    const high = await take("large");
    const eye = await take("moyen");
    const low = await take("sol");
    expect(toneGap(high, eye)).toBeGreaterThan(0.05);
    expect(toneGap(eye, low)).toBeGreaterThan(0.05);
    expect(toneGap(high, low)).toBeGreaterThan(0.05);
  };
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    await differ(false);
    await differ(true);
  }
});

test("rendering a shot shows that camera, not the automatic frame", async ({ page }, info) => {
  info.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet, banned } = await openTool(page, "fr");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-lights]").click();
  await sheet.locator("[data-volume-light='dusk']").click();
  await sheet.locator("[data-volume-lights]").click();
  const shoot = async (focal: string, tilt: string) => {
    await sheet.locator("[data-volume-tab='cameras']").click();
    if (await sheet.locator("[data-volume-camera]").count() === 0) await sheet.locator("[data-volume-add-camera]").click();
    else await sheet.locator("[data-volume-camera]").first().click();
    await sheet.locator(`[data-volume-focal='${focal}']`).click();
    await sheet.locator("[data-volume-aspect]").selectOption("2.39");
    await sheet.locator("[data-volume-tilt]").fill(tilt);
    await sheet.locator("[data-volume-tilt]").blur();
    await sheet.locator("[data-volume-look]").click();
    await expect(sheet.locator("[data-volume-stage] [data-volume-matte]")).toBeVisible();
    const looked = await matteGrid(page, sheet.locator("[data-volume-stage]"));
    const eye = await sheet.locator("[data-volume-stage]").getAttribute("data-cam");
    await sheet.locator("[data-volume-tab='shots']").click();
    await sheet.locator("[data-volume-render]").click();
    await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "camera", { timeout: 20_000 });
    await expect(page.locator("[data-rep3d-state]")).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
    const hint = page.locator("[data-rep3d-hint]");
    if (await hint.count()) await hint.click();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))));
    const stage = page.locator("[data-rep3d-stage]");
    const rendered = await matteGrid(page, stage);
    return { looked, rendered, eye, shown: await stage.getAttribute("data-eye"), sun: await stage.getAttribute("data-sun"), fov: await stage.getAttribute("data-volume-fov") };
  };
  const wide = await shoot("24", "-18");
  expect(wide.sun).toMatch(/^dusk,/);
  expect(near(wide.eye, wide.shown)).toBe(true);
  expect(toneShape(wide.looked, wide.rendered)).toBeLessThan(0.06);
  expect(toneGap(wide.looked, wide.rendered)).toBeLessThan(0.16);
  await page.locator("[data-rep3d-capture]").click();
  await expect(page.locator("[data-capture-done]")).toHaveAttribute("data-capture-h", "640", { timeout: 90_000 });
  await expect(page.locator("[data-rep3d-create]")).toContainText(/crédit/i);
  await page.locator("[data-rep3d-lead='back']").click();
  await page.locator("[data-rep3d-lead='back']").click();
  await expect(sheet.locator("[data-volume-stage]")).toBeVisible();
  const tight = await shoot("85", "0");
  expect(near(tight.eye, tight.shown)).toBe(true);
  expect(toneShape(tight.looked, tight.rendered)).toBeLessThan(0.06);
  expect(toneGap(tight.looked, tight.rendered)).toBeLessThan(0.16);
  expect(Number(wide.fov)).toBeGreaterThan(Number(tight.fov) + 8);
  expect(toneGap(wide.rendered, tight.rendered)).toBeGreaterThan(0.05);
  expect(toneShape(wide.rendered, tight.rendered)).toBeGreaterThan(0.05);
  expect(banned).toEqual([]);
});

test("three shots stay after a round trip, and the board, the scene and the passes download", async ({ page }, info) => {
  info.setTimeout(240_000);
  const prove = async (locale: "en" | "fr", width: number, height: number, file: string, render: boolean) => {
    await page.setViewportSize({ width, height });
    const { sheet, posted, banned } = await openTool(page, locale);
    await build(page, TERRACE);
    const before = posted.length;
    await sheet.locator("[data-volume-tab='shots']").click();
    await sheet.locator("[data-volume-add-shot]").click();
    await sheet.locator("[data-volume-add-shot]").click();
    await sheet.locator("[data-volume-add-shot]").click();
    const shots = sheet.locator("[data-volume-shot]");
    await expect(shots).toHaveCount(3);
    await expect(shots.first()).toContainText(/35 mm/);
    const first = await shots.first().getAttribute("data-volume-shot");
    await shots.first().locator("[data-volume-shot-move='down']").click();
    await expect(shots.nth(1)).toHaveAttribute("data-volume-shot", first ?? "");
    const grab = async (locator: ReturnType<typeof sheet.locator>) => {
      const [download] = await Promise.all([page.waitForEvent("download"), locator.click()]);
      const path = info.outputPath(`${locale}-${width}-${download.suggestedFilename()}`);
      await download.saveAs(path);
      return readFileSync(path);
    };
    const board = await grab(sheet.locator("[data-volume-export='board']"));
    expect(board.length).toBeGreaterThan(1000);
    expect(board.readUInt32BE(16)).toBe(1536);
    expect(board.readUInt32BE(20)).toBe(864);
    const glb = await grab(sheet.locator("[data-volume-export='glb']"));
    expect(glb.subarray(0, 4).toString()).toBe("glTF");
    const normal = await grab(shots.nth(1).locator("[data-volume-export='normal']"));
    const mask = await grab(shots.nth(1).locator("[data-volume-export='mask']"));
    expect(normal.readUInt32BE(16)).toBe(1536);
    expect(normal.readUInt32BE(20)).toBe(864);
    expect(mask.readUInt32BE(16)).toBe(1536);
    expect(mask.readUInt32BE(20)).toBe(864);
    expect(posted.length).toBe(before);
    expect(banned).toEqual([]);
    await sheet.locator("[data-volume-pane='shots']").evaluate(node => {
      node.scrollTop = 0;
      node.querySelectorAll(".u-vol-camrow, .u-vol-shotlist").forEach(row => { row.scrollTop = 0; row.scrollLeft = 0; });
      const scroller = node.closest(".u-rv-body") ?? document.scrollingElement;
      if (scroller) scroller.scrollTop = 0;
    });
    await shot(page, file);
    await sheet.locator("[data-volume-next]").click();
    await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "camera", { timeout: 20_000 });
    await page.locator("[data-rep3d-lead='back']").click();
    await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "work");
    await sheet.locator("[data-volume-tab='shots']").click();
    await expect(sheet.locator("[data-volume-shot]")).toHaveCount(3);
    if (render) {
      await sheet.locator("[data-volume-shot]").nth(1).locator("[data-volume-render]").click();
      await expect(page.locator(".u-rep3d")).toHaveAttribute("data-invent", "camera", { timeout: 20_000 });
      const keep = page.locator("[data-rep3d-capture]");
      await expect(keep).toBeEnabled({ timeout: 20_000 });
      await keep.click();
      await expect(page.locator("[data-capture-done]")).toBeVisible({ timeout: 90_000 });
      await expect(page.locator("[data-rep3d-create]")).toContainText(/credit|crédit/i);
    }
    expect(banned).toEqual([]);
  };
  await prove("en", 1280, 800, "en-1280-shots", true);
  await prove("fr", 1280, 800, "fr-1280-shots", false);
  await prove("en", 390, 844, "en-390-shots", false);
  await prove("fr", 390, 844, "fr-390-shots", false);
});

test("at 390 a drag starts on the canvas and one undo puts the piece back", async ({ page }) => {
  for (const locale of ["en", "fr", "de", "es"] as const) {
    await page.setViewportSize({ width: 390, height: 844 });
    const { sheet } = await openTool(page, locale);
    await build(page, TERRACE);
    await sheet.locator("[data-volume-piece='table']").click();
    const host = sheet.locator("[data-volume-stage]");
    await expect(host).not.toHaveAttribute("data-sel-x", "");
    await host.evaluate(node => {
      const scroller = node.closest(".u-rv-body");
      const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      if (scroller instanceof HTMLElement) scroller.scrollTop += node.getBoundingClientRect().top - (head + 8);
    });
    const point = await host.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const x = rect.left + Number(node.getAttribute("data-sel-x")) * rect.width;
      const y = rect.top + Number(node.getAttribute("data-sel-y")) * rect.height;
      const hit = document.elementFromPoint(x, y);
      return { x, y, canvas: hit instanceof HTMLCanvasElement };
    });
    expect(point.canvas).toBe(true);
    if (locale === "en" || locale === "fr") await shot(page, `${locale}-390-canvas-clear`);
    const before = await host.getAttribute("data-pos");
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.mouse.move(point.x + 36, point.y + 16, { steps: 4 });
    await page.mouse.up();
    await expect(host).not.toHaveAttribute("data-pos", before ?? "");
    await sheet.locator("[data-volume-undo]").click();
    await expect(host).toHaveAttribute("data-pos", before ?? "");
    await expect(sheet.locator("[data-volume-undo]")).toBeDisabled();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  const wide = await openTool(page, "en");
  await build(page, TERRACE);
  await wide.sheet.locator("[data-volume-piece='table']").click();
  const left = await wide.sheet.locator("[data-volume-act='left']").boundingBox();
  expect(left!.width).toBeGreaterThanOrEqual(44);
  expect(left!.height).toBeGreaterThanOrEqual(44);
  await shot(page, "en-1280-canvas-clear");
  await page.getByRole("button", { name: "FR", exact: true }).click();
  await shot(page, "fr-1280-canvas-clear");
});

test("undo, redo and a tab leave every chat row whole at 390", async ({ page }) => {
  const whole = async () => {
    const cut = await page.evaluate(() => {
      const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      const rows = [...document.querySelectorAll(".u-vol-chat .u-rv-label, .u-vol-chat [data-volume-bubble], .u-vol-chat .u-vol-chips, .u-vol-chat [data-volume-estimate], .u-vol-chat .u-vol-compose")];
      const add = document.querySelector("[data-volume-add]")?.getBoundingClientRect();
      return {
        rows: rows.filter(node => {
          const box = node.getBoundingClientRect();
          return box.height > 8 && box.width > 8 && box.top < foot - 1 && box.bottom > foot + 1;
        }).map(node => (node.textContent ?? "").slice(0, 48)),
        addTop: add ? Math.round((add.top - head) * 10) / 10 : 0,
      };
    });
    expect(cut.rows).toEqual([]);
    if (cut.addTop !== 0) expect(cut.addTop).toBeGreaterThanOrEqual(0);
  };
  for (const locale of ["fr", "de", "es"] as const) {
    await page.setViewportSize({ width: 390, height: 844 });
    const { sheet } = await openTool(page, locale);
    await build(page, TERRACE);
    await sheet.locator("[data-volume-piece='table']").click();
    await sheet.locator("[data-volume-act='left']").click();
    await whole();
    await sheet.locator("[data-volume-undo]").click();
    await whole();
    await sheet.locator("[data-volume-redo]").click();
    await whole();
    await sheet.locator("[data-volume-tab='cameras']").click();
    await whole();
    await sheet.locator("[data-volume-tab='objects']").click();
    await whole();
    await sheet.locator("[data-volume-add]").click();
    await sheet.locator("[data-volume-add-kind='wall']").click();
    await sheet.locator("[data-volume-undo]").click();
    await whole();
  }
});

test("day, dusk and night change the grey render and the export", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  const day = await toneGrid(page, sheet.locator("[data-volume-stage]"));
  await sheet.locator("[data-volume-lights]").click();
  await sheet.locator("[data-volume-light='dusk']").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-light", /dusk/);
  const dusk = await toneGrid(page, sheet.locator("[data-volume-stage]"));
  expect(toneGap(day, dusk)).toBeGreaterThan(0.02);
  await sheet.locator("[data-volume-light='night']").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-light", /night/);
  await sheet.locator("[data-volume-azimuth]").fill("20");
  await sheet.locator("[data-volume-azimuth]").blur();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-light", /night,20/);
  await sheet.locator("[data-volume-lights]").click();
  await sheet.locator("[data-volume-tab='shots']").click();
  await sheet.locator("[data-volume-add-shot]").click();
  const [download] = await Promise.all([page.waitForEvent("download"), sheet.locator("[data-volume-export='color']").click()]);
  const png = readFileSync(await download.path());
  expect(png.readUInt32BE(16)).toBe(1536);
  expect(png.readUInt32BE(20)).toBe(864);
});

test("a wall drawn on the plan keeps its metres and its openings", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-draw='wall']").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-view", "top");
  const canvas = sheet.locator("[data-volume-canvas]");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("no canvas");
  await canvas.click({ position: { x: box.width * 0.2, y: box.height * 0.45 } });
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-draw", "wall-start");
  await canvas.click({ position: { x: box.width * 0.8, y: box.height * 0.45 } });
  const wall = sheet.locator("[data-volume-piece='wall']");
  await expect(wall).toBeVisible();
  const size = (await wall.getAttribute("data-size")) ?? "";
  const length = Number(size.split(",")[0]);
  expect(length).toBeGreaterThan(1);
  expect(length).toBeLessThan(30);
  await expect(wall).toHaveAttribute("aria-pressed", "true");
  await sheet.locator("[data-volume-opening='door']").click();
  await sheet.locator("[data-volume-opening='window']").click();
  await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-openings", "door,window");
});

test("top view selection hooks use the plan camera", async ({ page }) => {
  for (const [width, height] of [[1280, 800], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    const { sheet } = await openTool(page, "en");
    await build(page, TERRACE);
    await sheet.locator("[data-volume-piece='table']").first().click();
    await sheet.locator("[data-volume-view]").click();
    await expect(sheet.locator("[data-volume-stage]")).toHaveAttribute("data-view", "top");
    const stage = sheet.locator("[data-volume-stage]");
    const y = Number(await stage.getAttribute("data-sel-y"));
    const ring = Number(await stage.getAttribute("data-ring-y"));
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(0.85);
    expect(ring).toBeGreaterThan(0);
    expect(ring).toBeLessThan(1);
  }
});

test("a shot exports colour, depth, lines and its camera", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await sheet.locator("[data-volume-tab='cameras']").click();
  await sheet.locator("[data-volume-add-camera]").click();
  await sheet.locator("[data-volume-aspect]").selectOption("2.39");
  await sheet.locator("[data-volume-tab='shots']").click();
  const grab = async (name: string) => {
    const [download] = await Promise.all([page.waitForEvent("download"), sheet.locator(`[data-volume-export='${name}']`).click()]);
    return readFileSync(await download.path());
  };
  for (const name of ["color", "depth", "lines"]) {
    const png = await grab(name);
    expect(png.readUInt32BE(16)).toBe(1536);
    expect(png.readUInt32BE(20)).toBe(640);
  }
  const file = JSON.parse((await grab("camera")).toString()) as { focalMm: number; aspect: string };
  expect(file.aspect).toBe("2.39");
  expect(file.focalMm).toBe(35);
});

test("rows stay whole at a phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  const whole = async (selector: string) => {
    const box = await sheet.locator(selector).first().evaluate(node => {
      const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? window.innerHeight;
      const rect = node.getBoundingClientRect();
      const cuts = rect.height > 8 && ((rect.top < foot - 1 && rect.bottom > foot + 1) || (rect.top < head - 1 && rect.bottom > head + 1));
      return cuts;
    });
    expect(box).toBe(false);
  };
  await sheet.locator("[data-volume-piece='table']").first().click();
  await whole(".u-vol-acts");
  await sheet.locator("[data-volume-tab='cameras']").click();
  await whole("[data-volume-add-camera]");
  await sheet.locator("[data-volume-add-camera]").click();
  await whole("[data-volume-thirds-toggle]");
  await sheet.locator("[data-volume-tab='shots']").click();
  await whole("[data-volume-add-shot]");
  await sheet.locator("[data-volume-next]").click();
  await expect(page.locator("[data-rep3d-state]")).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await whole("[data-framing='moyen']");
});

test("resume after a reload sits below the header", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openTool(page, "fr");
  await build(page, TERRACE);
  await page.waitForFunction(() => localStorage.getItem("u-ttu-blockout-v1"));
  await page.reload();
  const { sheet } = await openTool(page, "fr");
  const resume = sheet.locator("[data-volume-resume]");
  await expect(resume).toBeVisible();
  await page.waitForFunction(() => {
    const offer = document.querySelector("[data-volume-resume]");
    const head = document.querySelector(".u-rv-top");
    if (!(offer instanceof HTMLElement) || !(head instanceof HTMLElement)) return false;
    return offer.getBoundingClientRect().top >= head.getBoundingClientRect().bottom - 1;
  });
});

test("a saved scene is offered whole, with its name, and a new build asks first", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "fr");
  await build(page, TERRACE);
  await sheet.locator("[data-rep3d-lead='back']").click();
  await expect(sheet).toHaveAttribute("data-invent", "form");
  const resume = sheet.locator("[data-volume-resume]");
  await expect(resume).toBeVisible();
  await expect(resume).toContainText("un toit en terrasse la nuit");
  const box = await resume.boundingBox();
  const text = await sheet.locator("[data-invent-text]").boundingBox();
  expect(box).toBeTruthy();
  expect(text).toBeTruthy();
  expect(box!.y).toBeGreaterThan(40);
  expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  expect(box!.y).toBeLessThan(text!.y);
  await shot(page, "fr-390-resume-top");
  await sheet.locator("[data-invent-build]").click();
  await expect(sheet.locator("[data-volume-replace]")).toBeVisible();
  await sheet.locator("[data-volume-keep]").click();
  await expect(resume).toBeVisible();
  await expect(sheet).toHaveAttribute("data-invent", "form");
});

test("switching language after a send keeps the field above the footer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { sheet } = await openTool(page, "en");
  await build(page, TERRACE);
  await addKinds(page, ["wall", "car", "lamp", "plant", "box"]);
  await sheet.locator("[data-volume-piece='table']").first().click();
  await sheet.locator("[data-volume-input]").fill("Move the table closer");
  await sheet.locator("[data-volume-send]").click();
  await expect(sheet.locator("[data-volume-bubble='last']")).toContainText(/moved|closer/i, { timeout: 15_000 });
  await expectSentAboveFooter(page);
  await page.locator(".u-rv-langs").getByRole("button", { name: "FR" }).click();
  await expect(page.locator("[data-volume-send]")).toHaveText(/Envoyer/);
  await expectSentAboveFooter(page);
  await shot(page, "fr-390-send-locale");
});

async function addKinds(page: Page, kinds: readonly string[]) {
  for (const kind of kinds) {
    const add = page.locator("[data-volume-add]");
    if (await add.getAttribute("aria-expanded") !== "true") await add.click();
    await page.locator(`[data-volume-add-kind='${kind}']`).click();
    await expect(page.locator(`[data-volume-piece='${kind}']`).last()).toBeVisible();
  }
  const add = page.locator("[data-volume-add]");
  if (await add.getAttribute("aria-expanded") === "true") await add.click();
  await expect(add).toHaveAttribute("aria-expanded", "false");
}

async function wheelUntilLabelHides(page: Page) {
  const body = page.locator(".u-rv-body");
  const box = await body.boundingBox();
  if (!box) return 0;
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 360));
  let top = 0;
  for (let step = 0; step < 24; step += 1) {
    const state = await page.evaluate(() => {
      const label = document.getElementById("u-vol-pieces")?.getBoundingClientRect();
      const head = document.querySelector(".u-rv-top")?.getBoundingClientRect().bottom ?? 0;
      const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
      const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect().top ?? 0;
      const scroller = document.querySelector(".u-rv-body");
      return {
        scroll: scroller instanceof HTMLElement ? Math.round(scroller.scrollTop) : 0,
        hidden: !!label && label.top < head - 4 && !!list && list.bottom < foot - 8,
      };
    });
    top = state.scroll;
    if (state.hidden) break;
    await page.mouse.wheel(0, 70);
  }
  return top;
}

async function expectCardEndsAtActs(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const label = document.getElementById("u-vol-pieces");
    const add = document.querySelector("[data-volume-add]");
    const title = document.querySelector(".u-rv-place");
    const stage = document.querySelector(".u-vol-stage");
    if (!foot || !head || !(list instanceof HTMLElement) || !(label instanceof HTMLElement) || !(add instanceof HTMLElement) || !(title instanceof HTMLElement) || !(stage instanceof HTMLElement)) return JSON.stringify({ problems: "missing" });
    const problems: string[] = [];
    const listBox = list.getBoundingClientRect();
    const labelBox = label.getBoundingClientRect();
    const addBox = add.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const straddles = (box: DOMRect, edge: number) => box.height > 2 && box.top < edge - 1 && box.bottom > edge + 1;
    if (straddles(titleBox, head.bottom)) problems.push(`title-${titleBox.top.toFixed(1)}-${titleBox.bottom.toFixed(1)}`);
    if (straddles(stageBox, head.bottom)) problems.push(`stage-${stageBox.top.toFixed(1)}-${stageBox.bottom.toFixed(1)}`);
    if (labelBox.top < head.bottom - 1 || labelBox.bottom > foot.top + 1) problems.push(`label-${labelBox.top.toFixed(1)}-${labelBox.bottom.toFixed(1)}`);
    if (addBox.top < head.bottom - 1 || addBox.height < 43) problems.push(`add-${addBox.top.toFixed(1)}-${addBox.bottom.toFixed(1)}`);
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    if (acts.length < 7) problems.push("acts-missing");
    let last = 0;
    for (const node of acts) {
      const box = node.getBoundingClientRect();
      last = Math.max(last, box.bottom);
      const seenFoot = Math.min(box.bottom, foot.top) - Math.max(box.top, head.bottom);
      const seenCard = Math.min(box.bottom, listBox.bottom) - Math.max(box.top, listBox.top);
      const footRatio = box.height < 1 ? 0 : Math.max(0, seenFoot) / box.height;
      const cardRatio = box.height < 1 ? 0 : Math.max(0, seenCard) / box.height;
      if (footRatio < 0.99 || cardRatio < 0.99) problems.push(`act-${node.getAttribute("data-volume-act")}-${footRatio.toFixed(2)}-${cardRatio.toFixed(2)}`);
    }
    const band = listBox.bottom - last;
    if (last > 0 && (band < 8 || band > 28)) problems.push(`band-${band.toFixed(1)}`);
    if (listBox.bottom > foot.top + 1) problems.push(`list-foot-${listBox.bottom.toFixed(1)}`);
    return JSON.stringify({ problems: problems.join(" "), band: Number(band.toFixed(1)), list: `${listBox.top.toFixed(1)}-${listBox.bottom.toFixed(1)}`, header: Number(head.bottom.toFixed(1)), footer: Number(foot.top.toFixed(1)) });
  });
  const parsed = JSON.parse(hit) as { problems: string };
  expect(parsed.problems).toBe("");
}

async function listChatGap(page: Page) {
  return page.evaluate(() => {
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const chat = document.querySelector(".u-vol-chat");
    const fold = document.querySelector("[data-volume-fold]");
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const scroller = document.querySelector(".u-rv-body");
    if (!(list instanceof HTMLElement) || !(chat instanceof HTMLElement) || !(fold instanceof HTMLElement) || !foot || !(scroller instanceof HTMLElement)) return "missing";
    const listBox = list.getBoundingClientRect();
    const chatBox = chat.getBoundingClientRect();
    const foldBox = fold.getBoundingClientRect();
    const gap = chatBox.top - listBox.bottom;
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    const last = acts.reduce((edge, node) => Math.max(edge, node.getBoundingClientRect().bottom), 0);
    const band = last > 0 ? listBox.bottom - last : -1;
    if (gap < 10 || gap > 18) return `gap-${gap.toFixed(1)} band-${band.toFixed(1)} fold-${foldBox.height.toFixed(1)} scroll-${Math.round(scroller.scrollTop)} foot-${foot.top.toFixed(1)} list-${listBox.bottom.toFixed(1)} chat-${chatBox.top.toFixed(1)}`;
    return "";
  });
}

async function expectListChatGap(page: Page) {
  expect(await listChatGap(page)).toBe("");
}

async function actsReport(page: Page) {
  return page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const label = document.getElementById("u-vol-pieces");
    const add = document.querySelector("[data-volume-add]");
    const scroller = document.querySelector(".u-rv-body");
    if (!foot || !head || !(list instanceof HTMLElement) || !(label instanceof HTMLElement) || !(add instanceof HTMLElement) || !(scroller instanceof HTMLElement)) return "missing";
    const problems: string[] = [];
    const listBox = list.getBoundingClientRect();
    const labelBox = label.getBoundingClientRect();
    const addBox = add.getBoundingClientRect();
    if (labelBox.top < head.bottom - 1) problems.push(`label-${labelBox.top.toFixed(1)}-${labelBox.bottom.toFixed(1)}`);
    if (addBox.top < head.bottom - 1 || addBox.height < 43) problems.push(`add-${addBox.top.toFixed(1)}-${addBox.bottom.toFixed(1)}`);
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    if (acts.length < 7) problems.push("acts-missing");
    for (const node of acts) {
      const box = node.getBoundingClientRect();
      const seen = Math.min(box.bottom, foot.top) - Math.max(box.top, head.bottom);
      const ratio = box.height < 1 ? 0 : Math.max(0, seen) / box.height;
      if (ratio < 0.99 || box.bottom > listBox.bottom + 1) problems.push(`act-${node.getAttribute("data-volume-act")}-${ratio.toFixed(2)}-${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`);
    }
    if (problems.length) problems.push(`scroll-${Math.round(scroller.scrollTop)} head-${head.bottom.toFixed(1)} foot-${foot.top.toFixed(1)} list-${listBox.top.toFixed(1)}-${listBox.bottom.toFixed(1)}`);
    return problems.join(" ");
  });
}

async function expectActsAboveFooter(page: Page) {
  expect(await actsReport(page)).toBe("");
}

async function chatCutReport(page: Page) {
  return page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    if (!foot) return "missing";
    const problems: string[] = [];
    const nodes = [...document.querySelectorAll<HTMLElement>(".u-vol-chat > .u-rv-label, [data-volume-bubble], [data-volume-suggest], [data-volume-estimate], [data-volume-input], [data-volume-send]")];
    for (const node of nodes) {
      const box = node.getBoundingClientRect();
      if (box.height < 8 || box.width < 8) continue;
      if (box.top < foot.top - 1 && box.bottom > foot.top + 1) {
        const name = node.id || node.getAttribute("data-volume-bubble") || node.getAttribute("data-volume-suggest") || node.getAttribute("data-volume-estimate") || node.getAttribute("data-volume-input") || "send";
        problems.push(`cut-${name}-${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`);
      }
    }
    return problems.join(" ");
  });
}

async function expectChatUncut(page: Page) {
  expect(await chatCutReport(page)).toBe("");
}

async function openSelectedReport(page: Page) {
  return page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const chat = document.querySelector(".u-vol-chat");
    const bubble = document.querySelector("[data-volume-bubble='uttu'], [data-volume-bubble='last']");
    const label = document.querySelector(".u-vol-chat > .u-rv-label");
    const name = bubble?.querySelector("b");
    if (!foot || !head || !(list instanceof HTMLElement) || !(chat instanceof HTMLElement) || !(bubble instanceof HTMLElement) || !(label instanceof HTMLElement) || !(name instanceof HTMLElement)) return "missing";
    const box = (node: Element) => {
      const rect = node.getBoundingClientRect();
      return `${rect.top.toFixed(1)}-${rect.bottom.toFixed(1)}`;
    };
    return `head-${head.bottom.toFixed(1)} foot-${foot.top.toFixed(1)} list-${box(list)} chat-${box(chat)} title-${box(label)} bubble-${box(bubble)} uttu-${box(name)}`;
  });
}

async function expectActsInsideCard(page: Page) {
  const hit = await page.evaluate(() => {
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    if (!(list instanceof HTMLElement)) return "missing";
    const listBox = list.getBoundingClientRect();
    const problems: string[] = [];
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    if (acts.length < 7) problems.push("acts-missing");
    for (const node of acts) {
      const box = node.getBoundingClientRect();
      const seen = Math.min(box.bottom, listBox.bottom) - Math.max(box.top, listBox.top);
      const ratio = box.height < 1 ? 0 : Math.max(0, seen) / box.height;
      if (ratio < 0.99 || box.bottom > listBox.bottom + 1) problems.push(`act-${node.getAttribute("data-volume-act")}-${ratio.toFixed(3)}-gap-${(listBox.bottom - box.bottom).toFixed(1)}`);
    }
    const pane = document.querySelector(".u-vol-pieces");
    const paneNote = pane instanceof HTMLElement ? `pane-${Math.round(pane.clientHeight)}/${Math.round(pane.scrollHeight)}-${getComputedStyle(pane).overflowY}` : "pane-missing";
    return problems.length ? `${problems.join(" ")} ${paneNote}` : "";
  });
  expect(hit).toBe("");
}

async function expectChatTitleClear(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const title = document.getElementById("u-vol-chat");
    if (!foot || !(title instanceof HTMLElement)) return "missing";
    const box = title.getBoundingClientRect();
    if (box.height < 8) return "short";
    if (box.top < foot.top - 1 && box.bottom > foot.top + 1) return `cut-${box.top.toFixed(1)}-${box.bottom.toFixed(1)}-foot-${foot.top.toFixed(1)}`;
    return "";
  });
  expect(hit).toBe("");
}

async function expectSentAboveFooter(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const scroller = document.querySelector(".u-rv-body");
    const send = document.querySelector("[data-volume-send]");
    const nodes = [...document.querySelectorAll<HTMLElement>("[data-volume-bubble='you-last'], [data-volume-bubble='last'], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")];
    if (!foot || !head || !(scroller instanceof HTMLElement) || !(send instanceof HTMLElement) || nodes.length < 4) return JSON.stringify({ problems: "missing" });
    const problems: string[] = [];
    const chips = nodes.filter(node => node.hasAttribute("data-volume-suggest"));
    if (chips.length < 2) problems.push("chips");
    for (const node of [...nodes, send]) {
      const box = node.getBoundingClientRect();
      const name = node.hasAttribute("data-volume-bubble") ? node.getAttribute("data-volume-bubble") : node.hasAttribute("data-volume-suggest") ? node.getAttribute("data-volume-suggest") : node.hasAttribute("data-volume-estimate") ? "estimate" : node.hasAttribute("data-volume-input") ? "field" : "send";
      if (box.height < (node.hasAttribute("data-volume-estimate") ? 14 : 43)) problems.push(`short-${name}`);
      if (box.top < head.bottom - 1 || box.bottom > foot.top + 1) problems.push(`out-${name}-${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`);
    }
    return JSON.stringify({
      problems: problems.join(" "),
      scroll: Math.round(scroller.scrollTop),
      footer: Number(foot.top.toFixed(1)),
      boxes: [...nodes, send].map(node => {
        const box = node.getBoundingClientRect();
        const name = node.hasAttribute("data-volume-bubble") ? node.getAttribute("data-volume-bubble") : node.hasAttribute("data-volume-suggest") ? node.getAttribute("data-volume-suggest") : node.hasAttribute("data-volume-estimate") ? "estimate" : node.hasAttribute("data-volume-input") ? "field" : "send";
        return `${name}:${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`;
      }).join(","),
    });
  });
  const parsed = JSON.parse(hit) as { problems: string };
  expect(parsed.problems).toBe("");
}

async function expectClosedFrame(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const title = document.querySelector(".u-rv-place");
    const stage = document.querySelector(".u-vol-stage");
    const add = document.querySelector("[data-volume-add]");
    if (!foot || !head || !(list instanceof HTMLElement) || !(title instanceof HTMLElement) || !(stage instanceof HTMLElement) || !(add instanceof HTMLElement)) return JSON.stringify({ problems: "missing" });
    const problems: string[] = [];
    const straddles = (box: DOMRect, edge: number) => box.height > 2 && box.top < edge - 1 && box.bottom > edge + 1;
    const titleBox = title.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    if (straddles(titleBox, head.bottom)) problems.push(`title-${titleBox.top.toFixed(1)}-${titleBox.bottom.toFixed(1)}`);
    if (straddles(stageBox, head.bottom)) problems.push(`stage-${stageBox.top.toFixed(1)}-${stageBox.bottom.toFixed(1)}`);
    if (listBox.top < head.bottom - 1) problems.push(`list-head-${listBox.top.toFixed(1)}`);
    if (listBox.bottom > foot.top + 1) problems.push(`list-foot-${listBox.bottom.toFixed(1)}`);
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    if (acts.length < 7) problems.push("acts-missing");
    for (const node of acts) {
      const box = node.getBoundingClientRect();
      const seen = Math.min(box.bottom, foot.top) - Math.max(box.top, head.bottom);
      const ratio = box.height < 1 ? 0 : Math.max(0, seen) / box.height;
      if (ratio < 0.99 || box.bottom > listBox.bottom + 1 || box.top < listBox.top - 1) problems.push(`act-${node.getAttribute("data-volume-act")}-${ratio.toFixed(2)}`);
    }
    const addBox = add.getBoundingClientRect();
    if (addBox.height < 43 || add.scrollWidth > add.clientWidth + 1) problems.push(`add-${Math.round(addBox.height)}x${Math.round(addBox.width)}`);
    return JSON.stringify({
      problems: problems.join(" "),
      header: Number(head.bottom.toFixed(1)),
      footer: Number(foot.top.toFixed(1)),
      title: `${titleBox.top.toFixed(1)}-${titleBox.bottom.toFixed(1)}`,
      stage: `${stageBox.top.toFixed(1)}-${stageBox.bottom.toFixed(1)}`,
      list: `${listBox.top.toFixed(1)}-${listBox.bottom.toFixed(1)}`,
      acts: acts.map(node => {
        const box = node.getBoundingClientRect();
        return `${node.getAttribute("data-volume-act")}:${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`;
      }).join(","),
    });
  });
  const parsed = JSON.parse(hit) as { problems: string };
  expect(parsed.problems).toBe("");
}

async function expectLabelBesideAdd(page: Page) {
  const hit = await page.evaluate(() => {
    const label = document.getElementById("u-vol-pieces");
    const add = document.querySelector("[data-volume-add]");
    if (!(label instanceof HTMLElement) || !(add instanceof HTMLElement)) return JSON.stringify({ problems: "missing" });
    const problems: string[] = [];
    const labelBox = label.getBoundingClientRect();
    const addBox = add.getBoundingClientRect();
    const title = document.querySelector(".u-rv-place")?.getBoundingClientRect();
    const listBox = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    if (label.scrollWidth > label.clientWidth + 1) problems.push(`label-cut-${label.scrollWidth}/${label.clientWidth}`);
    if (addBox.height < 43 || add.scrollWidth > add.clientWidth + 1) problems.push(`add-${Math.round(addBox.height)}x${Math.round(addBox.width)}`);
    const across = Math.min(labelBox.right, addBox.right) - Math.max(labelBox.left, addBox.left);
    const down = Math.min(labelBox.bottom, addBox.bottom) - Math.max(labelBox.top, addBox.top);
    if (across > 0.5 && down > 0.5) problems.push(`overlap-${across.toFixed(1)}`);
    return JSON.stringify({
      problems: problems.join(" "),
      label: `${label.scrollWidth}/${label.clientWidth}`,
      labelBox: `${labelBox.top.toFixed(1)}-${labelBox.bottom.toFixed(1)} ${labelBox.left.toFixed(1)}-${labelBox.right.toFixed(1)}`,
      add: `${Math.round(addBox.height)}x${Math.round(addBox.width)} ${addBox.top.toFixed(1)}-${addBox.bottom.toFixed(1)} ${addBox.left.toFixed(1)}-${addBox.right.toFixed(1)}`,
      title: title ? `${title.top.toFixed(1)}-${title.bottom.toFixed(1)}` : "",
      list: listBox ? `${listBox.top.toFixed(1)}-${listBox.bottom.toFixed(1)}` : "",
    });
  });
  const parsed = JSON.parse(hit) as { problems: string };
  expect(parsed.problems).toBe("");
}

async function scrollExchange(page: Page) {
  await page.evaluate(() => {
    const scroller = document.querySelector(".u-rv-body");
    const bar = document.querySelector(".u-rv-foot");
    const nodes = [...document.querySelectorAll("[data-volume-bubble='you-last'], [data-volume-bubble='last'], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")];
    if (!(scroller instanceof HTMLElement) || !bar || !nodes.length) return;
    const limit = bar.getBoundingClientRect().top - 8;
    const top = scroller.getBoundingClientRect().top + 1;
    const lowest = Math.max(...nodes.map(node => node.getBoundingClientRect().bottom));
    if (lowest > limit) scroller.scrollTop += lowest - limit + 2;
    const highest = Math.min(...nodes.map(node => node.getBoundingClientRect().top));
    const spare = limit - Math.max(...nodes.map(node => node.getBoundingClientRect().bottom));
    if (highest < top && spare > 1) scroller.scrollTop -= Math.min(top - highest, spare);
  });
}

async function expectDesktopFrame(page: Page, mode: "acts" | "rest") {
  const hit = await page.evaluate(mode => {
    const stage = document.querySelector(".u-vol-stage")?.getBoundingClientRect();
    const card = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    const pieces = [...document.querySelectorAll("[data-volume-piece]")].map(node => node.getBoundingClientRect());
    const acts = document.querySelector(".u-vol-acts")?.getBoundingClientRect();
    const hint = document.querySelector("[data-volume-hint]");
    if (!stage || !card || !pieces.length || !hint) return "missing";
    if (card.width > 640.5) return `wide-${Math.round(card.width)}`;
    if (stage.width < 540) return `stage-w-${Math.round(stage.width)}`;
    if (stage.height < 520 || stage.height > 620) return `stage-h-${Math.round(stage.height)}`;
    const longHint = /tourner la vue|turn the view|Ansicht zu drehen|girar la vista/.test(hint.textContent ?? "");
    if (longHint && hint.getClientRects().length !== 1) return `hint-${hint.getClientRects().length}`;
    const pane = document.querySelector(".u-vol-pieces");
    const paneBox = pane?.getBoundingClientRect();
    const scrolling = pane instanceof HTMLElement && pane.scrollHeight > pane.clientHeight + 1;
    const last = pieces.reduce((low, box) => box.bottom > low.bottom ? box : low);
    if (mode === "acts") {
      if (!acts || !paneBox) return "acts";
      const gap = acts.top - (scrolling ? paneBox.bottom : last.bottom);
      if (gap > 16) return `gap-acts-${Math.round(gap)}`;
    } else if (card.bottom - last.bottom > 24) {
      return `gap-card-${Math.round(card.bottom - last.bottom)}`;
    }
    return "";
  }, mode);
  expect(hit).toBe("");
}

async function expectBubblesClear(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    if (!foot) return "missing";
    for (const node of document.querySelectorAll("[data-volume-bubble]")) {
      const box = node.getBoundingClientRect();
      if (box.height < 2) continue;
      if (box.top < foot.top - 1 && box.bottom > foot.top + 1) return "cut";
    }
    return "";
  });
  expect(hit).toBe("");
}

async function expectList(page: Page, options: { chips?: boolean; pieces: "all" | "rows"; viewport?: boolean; acts?: "line" | "wrap"; maxCard?: number }) {
  const hit = await page.evaluate(options => {
    const card = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const pieces = document.querySelector(".u-vol-pieces");
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const body = document.querySelector(".u-rv-body")?.getBoundingClientRect();
    if (!(card instanceof HTMLElement) || !(pieces instanceof HTMLElement) || !foot || !body) return "missing";
    if (options.maxCard && card.getBoundingClientRect().width > options.maxCard + 0.5) return `wide-${Math.round(card.getBoundingClientRect().width)}`;
    const shown = (node: Element, viewport: boolean) => {
      const box = node.getBoundingClientRect();
      const host = card.getBoundingClientRect();
      if (box.height < 40 || box.width < 16) return false;
      if (box.top < host.top - 1 || box.bottom > host.bottom + 1 || box.left < host.left - 1 || box.right > host.right + 1) return false;
      let parent = node.parentElement;
      while (parent && parent !== card) {
        const style = getComputedStyle(parent);
        if (/auto|hidden|scroll/.test(`${style.overflowX}${style.overflowY}`)) {
          const pane = parent.getBoundingClientRect();
          if (box.top < pane.top - 1 || box.bottom > pane.bottom + 1 || box.left < pane.left - 1 || box.right > pane.right + 1) return false;
        }
        parent = parent.parentElement;
      }
      if (viewport && (box.top < body.top - 1 || box.bottom > foot.top + 1)) return false;
      return true;
    };
    if (options.chips) {
      const chips = [...card.querySelectorAll("[data-volume-add-kind]")];
      if (chips.length < 8) return "chips";
      for (const node of chips) if (!shown(node, !!options.viewport)) return `chip-${node.getAttribute("data-volume-add-kind")}`;
    }
    const all = [...card.querySelectorAll("[data-volume-piece]")];
    const visible = all.filter(node => shown(node, !!options.viewport));
    const acts = [...card.querySelectorAll("[data-volume-act]")];
    const actsOk = () => {
      if (!acts.length || !acts.every(node => shown(node, !!options.viewport))) return "acts";
      if (options.acts === "line") {
        const tops = acts.map(node => Math.round(node.getBoundingClientRect().top));
        if (Math.max(...tops) - Math.min(...tops) > 2) return "wrapped";
      }
      if (!acts.some(node => /Enlever|Remove|Entfernen|Quitar/.test(node.textContent ?? ""))) return "remove";
      return "";
    };
    if (visible.length === all.length) return actsOk();
    if (options.pieces === "all" || pieces.scrollHeight <= pieces.clientHeight + 1) return "pieces";
    const chat = document.querySelector(".u-vol-chat")?.getBoundingClientRect();
    const side = document.querySelector(".u-vol-side")?.getBoundingClientRect();
    const host = card.getBoundingClientRect();
    if (chat && side && chat.bottom < side.bottom - 24 && host.bottom < chat.top - 20) return "unused";
    if (chat && Math.abs(chat.top - host.bottom) > 16) return "gap-chat";
    const rows = new Set(visible.map(node => Math.round(node.getBoundingClientRect().top)));
    if (rows.size < 1) return "rows-0";
    const selected = card.querySelector("[data-volume-piece][aria-pressed='true']");
    if (!(selected instanceof HTMLElement) || !shown(selected, !!options.viewport)) return "selected";
    return actsOk();
  }, options);
  expect(hit).toBe("");
}

async function expectAboveFooter(page: Page) {
  const fit = await page.evaluate(() => {
    const bar = document.querySelector(".u-rv-foot");
    const scroller = document.querySelector(".u-rv-body");
    const nodes = [...document.querySelectorAll("[data-volume-bubble='you-last'], [data-volume-bubble='last'], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")];
    if (!bar || !scroller || nodes.length < 4) return false;
    const limit = bar.getBoundingClientRect().top - 1;
    const top = scroller.getBoundingClientRect().top - 1;
    return nodes.every(node => {
      const box = node.getBoundingClientRect();
      return box.height >= 14 && box.top >= top && box.bottom <= limit;
    });
  });
  expect(fit).toBe(true);
}

async function expectWholePieces(page: Page) {
  const hit = await page.evaluate(() => {
    const pane = document.querySelector(".u-vol-pieces");
    if (!(pane instanceof HTMLElement)) return "missing";
    const wide = window.matchMedia("(min-width: 1100px)").matches;
    const host = pane.getBoundingClientRect();
    if (wide) {
      const acts = document.querySelector(".u-vol-acts")?.getBoundingClientRect();
      let lastFull = -1;
      for (const node of pane.querySelectorAll("[data-volume-piece]")) {
        const box = node.getBoundingClientRect();
        const seen = Math.min(box.bottom, host.bottom) - Math.max(box.top, host.top);
        if (seen <= 0.5) continue;
        if (seen < 43 || box.top < host.top - 1 || box.bottom > host.bottom + 1) return `sliver-${Math.round(seen)}`;
        if (box.bottom > lastFull) lastFull = box.bottom;
      }
      if (pane.scrollHeight > pane.clientHeight + 1) {
        if (getComputedStyle(pane).overflowY !== "scroll") return "scrollbar";
        const selected = pane.querySelector("[aria-pressed='true']");
        if (selected instanceof HTMLElement) {
          const box = selected.getBoundingClientRect();
          if (box.height < 43 || box.top < host.top - 1 || box.bottom > host.bottom + 1) return "selected";
        }
      }
      if (acts && lastFull > 0) {
        const gap = acts.top - lastFull;
        if (gap > 16) return `gap-${Math.round(gap)}`;
      }
    }
    const cue = document.querySelector("[data-volume-more]");
    const overflows = pane.scrollHeight > pane.clientHeight + 1;
    if (!overflows) return cue ? "cue-extra" : "";
    if (!(cue instanceof HTMLElement)) return "cue";
    const cueStyle = getComputedStyle(cue);
    const cueBox = cue.getBoundingClientRect();
    if (cueStyle.display === "none" || cueStyle.visibility === "hidden" || Number(cueStyle.opacity) < 0.5) return "cue-hidden";
    if (cueBox.width < 24 || cueBox.height < 10) return "cue-box";
    const card = document.querySelector(".u-vol-panel:not(.u-vol-chat)")?.getBoundingClientRect();
    if (!card || cueBox.top < card.top - 1 || cueBox.left < card.left - 1 || cueBox.right > card.right + 1 || cueBox.bottom > host.top + 1) return "cue-place";
    const probe = document.elementFromPoint(cueBox.left + Math.min(16, cueBox.width / 2), cueBox.top + cueBox.height / 2);
    if (!probe || (probe !== cue && !cue.contains(probe))) return "cue-paint";
    const nums = (cue.textContent ?? "").match(/\d+/g)?.map(Number) ?? [];
    const total = pane.querySelectorAll("[data-volume-piece]").length;
    const shown = [...pane.querySelectorAll("[data-volume-piece]")].filter(node => {
      const box = node.getBoundingClientRect();
      return box.height >= 43 && box.top >= host.top - 1 && box.bottom <= host.bottom + 1;
    }).length;
    if (shown >= total || !nums.includes(shown) || !nums.includes(total)) return `cue-count-${(cue.textContent ?? "").trim()}-${shown}/${total}`;
    for (const node of pane.querySelectorAll("[data-volume-piece]")) {
      const box = node.getBoundingClientRect();
      const visibleTop = Math.max(box.top, host.top);
      const visibleBottom = Math.min(box.bottom, host.bottom);
      if (visibleBottom - visibleTop < 1) continue;
      const overlapX = Math.min(cueBox.right, box.right) - Math.max(cueBox.left, box.left);
      const overlapY = Math.min(cueBox.bottom, visibleBottom) - Math.max(cueBox.top, visibleTop);
      if (overlapX > 1 && overlapY > 1) return "cue-cover";
    }
    const label = document.getElementById("u-vol-pieces");
    const add = document.querySelector("[data-volume-add]");
    if (label instanceof HTMLElement && add instanceof HTMLElement && cue instanceof HTMLElement) {
      const labelBox = label.getBoundingClientRect();
      const addBox = add.getBoundingClientRect();
      if (label.scrollWidth > label.clientWidth + 1) return "label-cut";
      if (addBox.height < 43 || add.scrollWidth > add.clientWidth + 1) return "add-cut";
      const sameLine = cueBox.top >= labelBox.top - 1 && cueBox.bottom <= labelBox.bottom + 1;
      const row = cue.parentElement?.parentElement?.getBoundingClientRect().width ?? 0;
      const need = label.scrollWidth + cue.scrollWidth + add.scrollWidth + 24;
      if (need <= row + 1 && !sameLine) return "cue-wrap";
      if (need > row + 1 && sameLine) return "cue-inline";
    }
    return "";
  });
  expect(hit).toBe("");
}

async function expectChatWhole(page: Page) {
  const hit = await page.evaluate(() => {
    const chat = document.querySelector(".u-vol-chat");
    const chatBox = chat?.getBoundingClientRect();
    if (!(chat instanceof HTMLElement) || !chatBox) return "missing";
    const inside = (box: DOMRect) => box.top >= chatBox.top - 1 && box.bottom <= chatBox.bottom + 1 && box.left >= chatBox.left - 1 && box.right <= chatBox.right + 1;
    const overlap = (box: DOMRect, host: DOMRect) => Math.min(box.bottom, host.bottom) - Math.max(box.top, host.top);
    const suggests = [...document.querySelectorAll("[data-volume-suggest]")];
    if (suggests.length < 2) return "suggests";
    const wrap = chat.querySelector(".u-vol-chips")?.getBoundingClientRect();
    for (const node of suggests) {
      const box = node.getBoundingClientRect();
      const seen = Math.min(overlap(box, chatBox), wrap ? overlap(box, wrap) : box.height);
      if (seen < 43.5) return `suggest-${Math.round(seen)}`;
    }
    const estimate = document.querySelector(".u-vol-chat [data-volume-estimate]")?.getBoundingClientRect();
    if (!estimate || estimate.height < 14) return `estimate-${Math.round(estimate?.height ?? 0)}`;
    if (!inside(estimate)) return "estimate-out";
    const field = document.querySelector("[data-volume-input]")?.getBoundingClientRect();
    const send = document.querySelector("[data-volume-send]")?.getBoundingClientRect();
    if (!field || !send || field.height < 44 || send.height < 44) return "field";
    if (!inside(field) || !inside(send)) return "field-out";
    const slack = chatBox.bottom - Math.max(field.bottom, send.bottom);
    if (slack > 28) return `hole-${Math.round(slack)}`;
    const log = document.querySelector(".u-vol-log")?.getBoundingClientRect();
    const you = document.querySelector("[data-volume-bubble='you-last']")?.getBoundingClientRect();
    const uttu = document.querySelector("[data-volume-bubble='last']")?.getBoundingClientRect();
    if (log && you && (you.top < log.top - 1 || you.bottom > log.bottom + 1)) return "you";
    if (log && uttu && (uttu.top < log.top - 1 || uttu.bottom > log.bottom + 1)) return "uttu";
    return "";
  });
  expect(hit).toBe("");
  await expectWholePieces(page);
}

async function expectLongList(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const pane = document.querySelector(".u-vol-pieces");
    const label = document.getElementById("u-vol-pieces");
    const add = document.querySelector("[data-volume-add]");
    if (!foot || !head || !(list instanceof HTMLElement) || !(pane instanceof HTMLElement) || !(label instanceof HTMLElement) || !(add instanceof HTMLElement)) return "missing";
    const listBox = list.getBoundingClientRect();
    const problems: string[] = [];
    const frameTop = head.bottom;
    const frameBottom = foot.top;
    if (listBox.top < frameTop - 1) problems.push(`list-head-${listBox.top.toFixed(1)}`);
    if (listBox.bottom > frameBottom + 1) problems.push(`list-foot-${listBox.bottom.toFixed(1)}`);
    if (listBox.height > frameBottom - frameTop + 1) problems.push(`list-tall-${Math.round(listBox.height)}`);
    if (frameBottom - listBox.bottom > 100) problems.push(`band-${Math.round(frameBottom - listBox.bottom)}`);
    for (const node of document.querySelectorAll(".u-vol-chat .u-rv-label, .u-vol-chat [data-volume-bubble], .u-vol-chat [data-volume-suggest], .u-vol-chat [data-volume-estimate], .u-vol-chat [data-volume-input], .u-vol-chat [data-volume-send]")) {
      const box = node.getBoundingClientRect();
      if (box.height > 2 && box.top < frameBottom - 1 && box.bottom > frameBottom + 1) problems.push("chat-slice");
    }
    const cover = (box: DOMRect) => {
      const seen = Math.min(box.bottom, frameBottom) - Math.max(box.top, frameTop);
      return box.height < 1 ? 0 : Math.max(0, seen) / box.height;
    };
    const acts = [...list.querySelectorAll<HTMLElement>("[data-volume-act]")];
    if (acts.length < 7) problems.push("acts-missing");
    for (const node of acts) {
      const box = node.getBoundingClientRect();
      const ratio = cover(box);
      if (ratio < 0.99 || box.bottom > listBox.bottom + 1 || box.top < listBox.top - 1) problems.push(`act-${node.getAttribute("data-volume-act")}-${ratio.toFixed(2)}`);
    }
    for (const node of list.querySelectorAll<HTMLElement>("[data-volume-add-kind]")) {
      const box = node.getBoundingClientRect();
      if (cover(box) < 0.99 || box.bottom > listBox.bottom + 1 || box.top < listBox.top - 1) problems.push(`chip-${node.getAttribute("data-volume-add-kind")}`);
    }
    const host = pane.getBoundingClientRect();
    let lastFull = -1;
    for (const node of pane.querySelectorAll<HTMLElement>("[data-volume-piece]")) {
      const box = node.getBoundingClientRect();
      const seen = Math.min(box.bottom, host.bottom) - Math.max(box.top, host.top);
      if (seen <= 0.5) continue;
      if (seen < 43 || box.top < host.top - 1 || box.bottom > host.bottom + 1) problems.push(`sliver-${Math.round(seen)}`);
      else if (box.bottom > lastFull) lastFull = box.bottom;
    }
    const selected = pane.querySelector<HTMLElement>("[aria-pressed='true']");
    if (selected) {
      const box = selected.getBoundingClientRect();
      if (box.height < 43 || box.top < host.top - 1 || box.bottom > host.bottom + 1) problems.push("selected");
    }
    const actBox = list.querySelector(".u-vol-acts")?.getBoundingClientRect();
    if (actBox && lastFull > 0) {
      const gap = actBox.top - lastFull;
      if (gap > 16 || gap < 2) problems.push(`gap-${Math.round(gap)}`);
    }
    const addBox = add.getBoundingClientRect();
    const labelBox = label.getBoundingClientRect();
    if (label.scrollWidth > label.clientWidth + 1) problems.push(`label-cut-${label.scrollWidth}/${label.clientWidth}`);
    if (addBox.height < 43 || add.scrollWidth > add.clientWidth + 1) problems.push(`add-${Math.round(addBox.height)}x${Math.round(addBox.width)}`);
    const cue = document.querySelector<HTMLElement>("[data-volume-more]");
    const overflows = pane.scrollHeight > pane.clientHeight + 1;
    const cueBox = cue?.getBoundingClientRect();
    const cueHit = cueBox ? document.elementFromPoint(cueBox.left + Math.min(16, cueBox.width / 2), cueBox.top + cueBox.height / 2) : null;
    const cueVisible = Boolean(cue && cueBox && cueHit && (cueHit === cue || cue.contains(cueHit)));
    if (!overflows && (listBox.bottom > frameBottom + 1 || [...pane.querySelectorAll("[data-volume-piece]")].some(node => node.getBoundingClientRect().bottom > frameBottom + 1))) problems.push("cue");
    if (!overflows && cueVisible) problems.push("cue-extra");
    if (overflows) {
      if (!cueVisible || !cue || !cueBox) problems.push("cue");
      else {
        const cueStyle = getComputedStyle(cue);
        if (cueStyle.display === "none" || cueStyle.visibility === "hidden" || Number(cueStyle.opacity) < 0.5) problems.push("cue-hidden");
        if (getComputedStyle(pane).overflowY !== "scroll") problems.push("scrollbar");
        const nums = (cue.textContent ?? "").match(/\d+/g)?.map(Number) ?? [];
        const total = pane.querySelectorAll("[data-volume-piece]").length;
        const shown = [...pane.querySelectorAll<HTMLElement>("[data-volume-piece]")].filter(node => {
          const box = node.getBoundingClientRect();
          return box.height >= 43 && box.top >= host.top - 1 && box.bottom <= host.bottom + 1;
        }).length;
        if (shown >= total || !nums.includes(shown) || !nums.includes(total)) problems.push(`cue-count-${(cue.textContent ?? "").trim()}-${shown}/${total}`);
        const sameLine = cueBox.top >= labelBox.top - 1 && cueBox.bottom <= labelBox.bottom + 1;
        const rowEl = cue.parentElement?.parentElement;
        const row = rowEl instanceof HTMLElement ? rowEl.clientWidth : listBox.width;
        const need = label.scrollWidth + cue.scrollWidth + add.offsetWidth + 24;
        const labelBeside = label.scrollWidth + add.offsetWidth + 8 <= row + 0.5;
        if (labelBeside && need <= row + 1 && !sameLine) problems.push("cue-wrap");
        if (labelBeside && need > row + 1 && sameLine) problems.push("cue-inline");
        if (labelBeside && need > row + 1 && Math.abs(addBox.top - labelBox.top) > 2) problems.push("add-row");
        if (!labelBeside && addBox.bottom > labelBox.top + 1) problems.push("add-row");
        if (!labelBeside && cueBox.top < labelBox.bottom - 1) problems.push("cue-under");
        if (cueBox.bottom > host.top + 1) problems.push("cue-place");
      }
    }
    const actRows = acts.map(node => {
      const box = node.getBoundingClientRect();
      return `${node.getAttribute("data-volume-act")}:${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`;
    }).join(",");
    return JSON.stringify({
      problems: problems.join(" "),
      header: Number(frameTop.toFixed(1)),
      footer: Number(frameBottom.toFixed(1)),
      list: `${listBox.top.toFixed(1)}-${listBox.bottom.toFixed(1)} h${listBox.height.toFixed(1)}`,
      acts: actRows,
      pane: `${[...pane.querySelectorAll("[data-volume-piece]")].filter(node => {
        const box = node.getBoundingClientRect();
        return box.height >= 43 && box.top >= host.top - 1 && box.bottom <= host.bottom + 1;
      }).length}/${pane.querySelectorAll("[data-volume-piece]").length} c${pane.clientHeight}/s${pane.scrollHeight}`,
      cue: cue ? (cue.textContent ?? "").trim() : "",
      label: `${label.scrollWidth}/${label.clientWidth}`,
      add: `${Math.round(addBox.height)}x${Math.round(addBox.width)}`,
    });
  });
  const parsed = JSON.parse(hit) as { problems: string };
  expect(parsed.problems).toBe("");
}

async function expectOpenList(page: Page) {
  const hit = await page.evaluate(() => {
    const foot = document.querySelector(".u-rv-foot")?.getBoundingClientRect();
    const head = document.querySelector(".u-rv-top")?.getBoundingClientRect();
    const list = document.querySelector(".u-vol-panel:not(.u-vol-chat)");
    const listBox = list?.getBoundingClientRect();
    const fold = document.querySelector("[data-volume-fold]");
    const stage = document.querySelector(".u-vol-stage")?.getBoundingClientRect();
    const title = document.querySelector(".u-vol-head")?.getBoundingClientRect();
    if (!foot || !head || !listBox || !(fold instanceof HTMLElement) || !stage || !title || !(list instanceof HTMLElement)) return "missing";
    if (getComputedStyle(fold).display !== "none") return "fold-shown";
    const foldBox = fold.getBoundingClientRect();
    if (foldBox.height > 16) return `fold-${Math.round(foldBox.height)}`;
    const band = foot.top - listBox.bottom;
    if (band > 40) {
      const filled = [...document.querySelectorAll(".u-vol-chat [data-volume-bubble], .u-vol-chat [data-volume-suggest], .u-vol-chat [data-volume-estimate], .u-vol-chat [data-volume-input], .u-vol-chat .u-rv-label")].some(node => {
        const box = node.getBoundingClientRect();
        return box.height > 4 && box.top < foot.top - 1 && box.bottom > listBox.bottom + 1;
      });
      if (!filled) return `band-${Math.round(band)}`;
    }
    if (listBox.top < head.bottom - 1) return "list-head";
    if (listBox.bottom > foot.top + 1) return "list-foot";
    const cuts = (box: DOMRect, edge: number) => box.height > 2 && box.top < edge - 1 && box.bottom > edge + 1;
    if (cuts(title, head.bottom) || cuts(title, foot.top)) return "title";
    if (cuts(stage, head.bottom) || cuts(stage, foot.top)) return "stage-cut";
    for (const node of document.querySelectorAll("[data-volume-bubble], [data-volume-suggest], [data-volume-estimate], [data-volume-input]")) {
      const box = node.getBoundingClientRect();
      if (cuts(box, foot.top) || cuts(box, head.bottom)) {
        return "sliced";
      }
    }
    for (const node of list.querySelectorAll("[data-volume-add-kind], [data-volume-piece], [data-volume-act]")) {
      const box = node.getBoundingClientRect();
      if (box.top < head.bottom - 1 || box.bottom > foot.top + 1 || box.bottom > listBox.bottom + 1 || box.top < listBox.top - 1) {
        return `out-${node.getAttribute("data-volume-add-kind") || node.getAttribute("data-volume-piece") || node.getAttribute("data-volume-act")}`;
      }
    }
    const available = foot.top - head.bottom;
    const need = title.height + stage.height + listBox.height + 28;
    const picked = list.querySelector("[aria-pressed='true']");
    if (!picked && need <= available + 8 && (title.top < head.bottom - 1 || title.bottom > foot.top + 1)) return "title-under";
    if (need <= available + 8 && (stage.top < head.bottom - 1 || stage.bottom > foot.top + 1)) return "stage";
    if (document.documentElement.scrollWidth !== 390) return `wide-${document.documentElement.scrollWidth}`;
    return "";
  });
  expect(hit).toBe("");
}

async function expectExchange(page: Page) {
  const hit = await page.evaluate(() => {
    const log = document.querySelector(".u-vol-log")?.getBoundingClientRect();
    const card = document.querySelector(".u-vol-chat")?.getBoundingClientRect();
    const box = log && log.height > 8 ? log : card;
    if (!box) return "missing";
    const you = document.querySelector("[data-volume-bubble='you-last']")?.getBoundingClientRect();
    const uttu = document.querySelector("[data-volume-bubble='last']")?.getBoundingClientRect();
    if (!you || !uttu) return "missing-bubbles";
    if (you.top < box.top - 1 || you.bottom > box.bottom + 1) return "you";
    if (uttu.top < box.top - 1 || uttu.bottom > box.bottom + 1) return "uttu";
    for (const node of document.querySelectorAll("[data-volume-bubble]")) {
      const bubble = node.getBoundingClientRect();
      const seen = bubble.bottom > box.top + 1 && bubble.top < box.bottom - 1;
      if (seen && bubble.top < box.top - 1) return "sliced";
    }
    return "";
  });
  expect(hit).toBe("");
}
