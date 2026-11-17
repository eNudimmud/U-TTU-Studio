import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Characters and Places on Tools bring back the CAST / DÉCOR import: your own picture becomes a reusable
// character or place, stored as before, shown in My studio and, once named, in the reference picker.
// No render, no credit, never a link to StoryWeave.

const CASES = [
  { kind: "personnage", shelf: "cast", file: "public/exemples/cast-coursiere.webp", name: "Nadia", library: "personnages", category: "cast" },
  { kind: "decor", shelf: "set", file: "public/exemples/decor-quai-nuit-640.webp", name: "Quai du soir", library: "lieux", category: "decor" },
] as const;

function watch(page: Page) {
  const sent: string[] = [];
  page.on("request", request => { if (request.method() === "POST" && /\/api\/(prompt|upload\/|router\/)/.test(request.url())) sent.push(request.url()); });
  return sent;
}

for (const item of CASES) {
  test(`import your own ${item.kind} from Tools, name it, find it in My studio and in the picker`, async ({ page }) => {
    const sent = watch(page);
    await page.goto(`/studio#outils/${item.shelf}`);
    const card = page.locator(`[data-outils-section="${item.shelf}"] [data-own-import="${item.kind}"]`);
    await expect(card).toBeVisible();
    const box = await card.boundingBox();
    expect(box && box.height >= 44 && box.width >= 44).toBeTruthy();
    await expect(card).toContainText(item.kind === "personnage" ? "Importer un personnage" : "Importer un lieu");
    await expect(card).toContainText("Sans crédits");

    await card.locator("input[type=file]").setInputFiles({ name: "IMG_2041.webp", mimeType: "image/webp", buffer: readFileSync(item.file) });
    const dialog = page.locator(`[data-own-name="${item.kind}"]`);
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByRole("status")).toContainText("Mon studio");
    await dialog.locator("[data-own-name-field]").fill(item.name);
    await dialog.locator("[data-own-name-save]").click();
    await expect(dialog).toHaveAttribute("data-own-saved", "true");
    await expect(dialog.getByRole("status")).toContainText(`Nom gardé : ${item.name}`);
    await expect(dialog.locator("a")).toHaveAttribute("href", `/mon-studio?type=${item.library}`);
    await expect(page.locator('a[href*="storyboard"]', { has: dialog })).toHaveCount(0);
    await expect(dialog.locator('a[href*="storyboard"]')).toHaveCount(0);

    await dialog.locator("[data-own-library]").click();
    await expect(page).toHaveURL(new RegExp(`/mon-studio\\?type=${item.library}$`));
    await expect(page.getByText(item.name).first()).toBeVisible({ timeout: 15_000 });

    await page.goto("/studio#outils/tous");
    await page.locator("[data-barre-plus]").click();
    await page.locator("[data-barre-attach=reference]").click();
    await expect(page.locator("[data-refs-sheet]")).toBeVisible();
    await expect(page.locator(`[data-ref][data-ref-kind="${item.category}"]`).filter({ hasText: item.name })).toHaveCount(1);
    expect(sent).toEqual([]);
  });
}

test("the import cards answer the Tools search and the section filter, in English too", async ({ page, context }) => {
  await context.addCookies([{ name: "u-ttu-locale", value: "en", url: "http://127.0.0.1:3000" }]);
  await page.goto("/studio#outils/cast");
  await page.locator("[data-outils-search]").fill("import");
  await expect(page.locator('[data-own-import="personnage"]')).toContainText("Import a character");
  await expect(page.locator('[data-own-import="decor"]')).toContainText("Import a place");
  await page.locator("[data-outils-search]").fill("");
  await page.locator('[data-clair-fam="set"]').click();
  await expect(page.locator('[data-own-import="decor"]')).toBeVisible();
  await expect(page.locator('[data-own-import="personnage"]')).toHaveCount(0);
});
