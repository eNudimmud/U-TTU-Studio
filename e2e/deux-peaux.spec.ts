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
      const read = (name: string) => style.getPropertyValue(name).trim();
      return {
        accent: read("--accent"),
        bg: read("--bg"),
        surface: read("--surface"),
        line: read("--line"),
        lineStrong: read("--line-strong"),
        fg: read("--fg"),
        onAccent: read("--on-accent"),
        ground: ground.backgroundImage,
        canvas: canvasStyle?.backgroundImage ?? "none",
        openBg: openStyle?.backgroundColor ?? "",
        openOpacity: openStyle?.opacity ?? "",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (universe === "cinema") {
      expect(skin.bg).toBe("#0f0f11");
      expect(skin.surface).toBe("#17171a");
      expect(skin.line).toBe("#26262b");
      expect(skin.lineStrong).toBe("#3a3a41");
      expect(skin.fg).toBe("#ededf0");
      expect(skin.accent).toBe("#c9a75b");
      expect(skin.onAccent).toBe("#17130a");
      expect(skin.ground).toBe("none");
      expect(skin.openBg).toBe("rgb(237, 237, 240)");
    } else {
      expect(skin.bg).toBe("#f4efe4");
      expect(skin.accent).toBe("#c43737");
      expect(skin.lineStrong).toBe("#1c1814");
      expect(skin.ground).toContain("radial-gradient");
      expect(skin.ground).not.toMatch(/url\(/);
      expect(skin.openBg).toBe("rgb(196, 55, 55)");
    }
    expect(skin.canvas).toBe("none");
    expect(skin.openOpacity).toBe("1");
    expect(skin.overflow).toBeLessThanOrEqual(1);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const tight = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>("[data-universe-pick], [data-studio-guide], [data-promptotheque], [data-fil-confirm], [data-film-nav-to], .u-primary, .u-prompt-card-go")];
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
  await expect(page.locator("[data-section=cinema]")).toContainText("CGI photoréaliste");
  await expect(page.locator("[data-section=cinema]")).not.toContainText("LTX-2.5");
  await page.goto("/studio?u=anime");
  await expect(page.locator(".u-app")).toHaveAttribute("data-universe", "anime");
  await expect(page.locator("[data-section=anime]")).toContainText("AniSora");
  await expect(page.locator("[data-section=anime]")).toContainText("Real-ESRGAN");
  await expect(page.locator("body")).not.toContainText(/\bAAA\b/);
});
