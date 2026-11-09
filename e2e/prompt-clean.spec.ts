import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

// The served glossary and its scripts never carry an illustration scene, and Copy gives a pure treatment.
const scenes = Object.values(JSON.parse(readFileSync("docs/production/style-illustrations.json", "utf8")) as Record<string, { setting: string; movement: string }>)
  .flatMap(s => [s.setting, s.movement]).map(t => t.slice(0, 40));
// « hand-drawn », « hand-inked » are media, so a hyphen-joined word does not count.
const SCENE = /(?<![\w-])(woman|man|hall|lake|jacket|suitcase|cart|bag|stone|kite|harbou?r|rust|mustard|overalls|metal|leather|fabric|cloth|skin|faces?|hands?|armou?r|costumes?)(?![\w-])/i;

test("the served glossary page and its scripts carry no illustration scene", async ({ page, request }) => {
  await page.goto("/glossary?cat=cinema");
  const html = await (await request.get("/glossary?cat=cinema")).text();
  const scripts = await page.evaluate(() => [...document.querySelectorAll<HTMLScriptElement>("script[src]")].map(s => s.src));
  const bodies = [html, ...(await Promise.all(scripts.map(async src => (await request.get(src)).text())))];
  for (const body of bodies) for (const scene of scenes) expect(body.includes(scene), scene).toBe(false);
});

for (const universe of ["cinema", "anime"] as const) {
  test(`Copy on a ${universe} style card gives a treatment only`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/glossary?u=${universe}&cat=${universe}`);
    const cards = page.locator("[data-glossary-copy]");
    await expect(cards.first()).toBeVisible();
    for (let i = 0; i < 4; i++) {
      await cards.nth(i).click();
      const text = await page.evaluate(() => navigator.clipboard.readText());
      expect(text).toContain("Palette:");
      expect(text.replace(/Preserve the existing subjects[^.]*\.[^.]*\./, "")).not.toMatch(SCENE);
    }
    for (const blurb of await page.locator(".g-blurb").allInnerTexts()) expect(blurb).not.toMatch(SCENE);
  });
}
