import { expect, test } from "@playwright/test";
import { CATEGORIES, CATEGORY_OF_SECTION } from "../src/lib/outils/categories";
import { tasksFor } from "../src/lib/outils/tasks";
import { openTool } from "./helpers/tools-page";
// Tools v2 (variant A): six categories, one row per job, a sheet that picks the model. The e2e build is
// the open-weights one (NEXT_PUBLIC_GPU_QUEUE=on); the credits build lists its own models. Nothing runs:
// opening a tool spends nothing.

const SHOWN = tasksFor(process.env.NEXT_PUBLIC_GPU_QUEUE === "on" ? { openWeightsOnly: true } : { creditsOnly: true });
const count = (category: string) => SHOWN.filter(task => task.category === category).length;

test("home: six category tiles with their counts, no composer", async ({ page }) => {
  await page.goto("/studio#outils/tous");
  const tools = page.locator("[data-studio-entry]:not([data-early]) [data-tools-page]");
  await expect(tools.locator("#u-title")).toHaveText("Outils");
  await expect(tools.locator(".u-tp-ask em")).toHaveText("faire");
  await expect(page.locator("[data-barre]")).toHaveCount(0);
  const shown = CATEGORIES.filter(id => count(id) > 0);
  await expect(tools.locator("[data-tools-category]")).toHaveCount(shown.length);
  for (const id of shown) {
    const tile = tools.locator(`[data-tools-category="${id}"]`);
    await expect(tile).toContainText(`${count(id)} outil`);
    expect((await tile.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  const text = await tools.innerText();
  expect(text).not.toMatch(/\b(fal|Mira|AAA)\b/);
});

test("a tile opens its category; the switch and « Tous les outils » move between them", async ({ page }, info) => {
  await page.goto("/studio#outils/tous");
  const first = CATEGORIES.find(id => count(id) > 0)!;
  await page.locator(`[data-tools-category="${first}"]`).click();
  await expect(page).toHaveURL(new RegExp(`#outils/${first}$`));
  await expect(page.locator(`[data-tools-page="${first}"] [data-task]`)).toHaveCount(count(first));
  for (const row of (await page.locator("[data-task]").all()).slice(0, 4)) {
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(row).toContainText(/≈ .*crédits? estimés?|Abonnement Comfy|Sans crédits/);
  }
  const other = CATEGORIES.find(id => id !== first && count(id) > 0)!;
  const nav = info.project.name === "mobile" ? "data-tools-switch" : "data-tools-side";
  await page.locator(`[${nav}="${other}"]`).click();
  await expect(page).toHaveURL(new RegExp(`#outils/${other}$`));
  await expect(page.locator(`[${nav}="${other}"]`)).toHaveAttribute("aria-current", "page");
  if (info.project.name === "mobile") {
    await page.locator("[data-tools-back]").click();
    await expect(page).toHaveURL(/#outils\/tous$/);
    await expect(page.locator("[data-tools-category]").first()).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`#outils/${info.project.name === "mobile" ? other : first}$`));
});

test("search reaches every job from any view, in any language, and says when nothing matches", async ({ page }) => {
  await page.goto("/studio#outils/sound");
  const search = page.locator("[data-tools-search]");
  await search.fill("detourer");
  await expect(page.locator("[data-tools-results]")).toBeVisible();
  await expect(page.locator("[data-task=remove-bg]")).toBeVisible();
  await search.fill("background");
  await expect(page.locator("[data-task=remove-bg]")).toBeVisible();
  await search.fill("zzzz");
  await expect(page.locator("[data-tools-results=\"0\"]")).toContainText("Aucun outil");
  await page.getByRole("button", { name: "Effacer la recherche" }).click();
  await expect(search).toHaveValue("");
  await expect(page.locator("[data-tools-page=sound] [data-task]")).toHaveCount(count("sound"));
});

test("the sheet lists the models cheapest first and opens the chosen one", async ({ page }) => {
  await page.goto("/studio#outils/tous");
  const task = SHOWN.find(item => item.options.filter(option => option.billing === "credits").length > 1)!;
  await page.locator("[data-tools-search]").fill(task.title.en);
  await page.locator(`[data-task="${task.id}"]`).click();
  const sheet = page.locator(`[data-task-sheet="${task.id}"]`);
  await expect(sheet).toBeVisible();
  await expect(sheet.locator("[data-task-option]")).toHaveCount(task.options.length);
  expect(await sheet.locator("[data-task-option]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-task-option")))).toEqual(task.options.map(option => option.card));
  await expect(sheet.locator("[data-task-option]").first()).toHaveAttribute("aria-checked", "true");
  await expect(sheet.locator(".u-tp-cheap")).toHaveCount(1);
  await expect(sheet).toContainText("Tu vois le devis exact avant toute dépense.");
  for (const option of await sheet.locator("[data-task-option], [data-task-go], .u-tp-x").all()) {
    const box = (await option.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  const second = task.options[1].card;
  await openTool(page, second);
  await expect(page).toHaveURL(/#outils\/[a-z0-9-]+$/);
  await expect(page.locator("[data-tool-panel]")).toBeVisible();
});

test("old section addresses land on the category that holds their tools", async ({ page }) => {
  for (const [section, category] of Object.entries(CATEGORY_OF_SECTION)) {
    await page.goto(`/studio#outils/${section}`);
    await expect(page).toHaveURL(new RegExp(`#outils/${category}$`));
    await expect(page.locator(`[data-tools-page="${category}"]`)).toBeVisible();
  }
  await page.goto("/studio#outils/montage");
  await expect(page).toHaveURL(/#outils\/montage$/);
  await expect(page.locator("[data-tools-page]")).toHaveCount(0);
});
