import { expect, test } from "@playwright/test";

// Two skins, one DOM. Comfy is never called. The render ground stays a flat colour.

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1024, height: 600 },
  { width: 1280, height: 800 },
] as const;

test("cinéma et anime habillent le même écran, sans image de fond", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the test sets every window itself");
  test.setTimeout(120_000);
  for (const universe of ["cinema", "anime"] as const) {
    await page.goto(`/studio?u=${universe}`);
    const shell = page.locator(".u-app");
    await expect(shell).toHaveAttribute("data-universe", universe);
    const skin = await shell.evaluate(el => {
      const style = getComputedStyle(el);
      const ground = getComputedStyle(el, "::before");
      const canvas = document.querySelector(".u-home-canvas");
      const canvasStyle = canvas ? getComputedStyle(canvas) : null;
      const open = document.querySelector(".u-prompt-card-go");
      const openStyle = open ? getComputedStyle(open) : null;
      return {
        accent: style.getPropertyValue("--accent").trim(),
        bg: style.getPropertyValue("--bg").trim(),
        ground: ground.backgroundImage,
        canvas: canvasStyle?.backgroundImage ?? "none",
        openBg: openStyle?.backgroundColor ?? "",
        openOpacity: openStyle?.opacity ?? "",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(skin.accent).toBe(universe === "anime" ? "#c43737" : "#c9a75b");
    expect(skin.bg).toBe(universe === "anime" ? "#f4efe4" : "#100e0c");
    expect(skin.ground).not.toMatch(/url\(/);
    if (universe === "cinema") expect(skin.ground).toBe("none");
    else expect(skin.ground).toContain("radial-gradient");
    expect(skin.canvas).toBe("none");
    expect(skin.openOpacity).toBe("1");
    expect(skin.openBg).toBe(universe === "anime" ? "rgb(196, 55, 55)" : "rgb(201, 167, 91)");
    expect(skin.overflow).toBeLessThanOrEqual(1);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const tight = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>("[data-universe-pick], [data-studio-guide], [data-promptotheque], [data-fil-confirm], .u-primary, .u-prompt-card-go")];
        const small = nodes.filter(node => {
          const box = node.getBoundingClientRect();
          const shown = getComputedStyle(node).display !== "none" && box.width > 0 && box.height > 0;
          return shown && (box.width < 44 || box.height < 44);
        }).map(node => node.getAttribute("data-universe-pick") || node.getAttribute("data-studio-guide") || node.className);
        return { small, overflow: document.documentElement.scrollWidth - innerWidth };
      });
      expect(tight.small, `${universe} ${size.width}×${size.height}`).toEqual([]);
      expect(tight.overflow).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/studio?u=cinema");
  await expect(page.locator("[data-section=cinema]")).toContainText("LTX-2.5");
  await expect(page.locator("[data-section=cinema]")).toContainText("SeedVR2");
  await page.goto("/studio?u=anime");
  await expect(page.locator(".u-app")).toHaveAttribute("data-universe", "anime");
  await expect(page.locator("[data-section=anime]")).toContainText("AniSora");
  await expect(page.locator("[data-section=anime]")).toContainText("Real-ESRGAN");
  await expect(page.locator("body")).not.toContainText(/\bAAA\b/);
});
