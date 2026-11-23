import { expect, test, type Page } from "@playwright/test";
import { allowSubscribedUniverse } from "./helpers/universe-subscription";

// Two skins, one DOM. Comfy is never called. The render ground stays a flat colour.

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1024, height: 600 },
  { width: 1280, height: 800 },
] as const;

test.beforeEach(async ({ page }) => {
  await allowSubscribedUniverse(page);
});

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
    } else {
      expect(skin.bg).toBe("#f4efe4");
      expect(skin.accent).toBe("#c43737");
      expect(skin.lineStrong).toBe("#1c1814");
      expect(skin.ground).toContain("radial-gradient");
      expect(skin.ground).not.toMatch(/url\(/);
    }
    await expect(page.locator("[data-storyboard-entry]")).toBeVisible();
    expect(skin.canvas).toBe("none");
    expect(skin.overflow).toBeLessThanOrEqual(1);
    await expect(page.locator("[data-prompt-card]")).toHaveCount(0);
    await expect(page.locator("[data-universes]")).toBeVisible();
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const tight = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>("[data-section], [data-studio-guide], [data-promptotheque], [data-film-nav-to], .u-primary, .u-prompt-card-go")];
        const small = nodes.filter(node => {
          const box = node.getBoundingClientRect();
          const shown = getComputedStyle(node).display !== "none" && box.width > 0 && box.height > 0;
          return shown && (box.width < 44 || box.height < 44);
        }).map(node => node.getAttribute("data-section") || node.getAttribute("data-studio-guide") || node.getAttribute("data-promptotheque") || node.className);
        return { small, overflow: document.documentElement.scrollWidth - innerWidth };
      });
      expect(tight.small, `${universe} ${size.width}×${size.height}`).toEqual([]);
      expect(tight.overflow).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const universe of ["cinema", "anime"] as const) {
    await page.goto(`/studio?u=${universe}`);
    await expect(page.locator(".u-app")).toHaveAttribute("data-universe", universe);
    await expect(page.locator("[data-section=cinema]")).toContainText("Prise de vues réelles");
    await expect(page.locator("[data-section=cinema]")).toContainText("abonnement Comfy Cloud");
    await expect(page.locator("[data-section=cinema]")).not.toContainText(/\bCGI\b/);
    await expect(page.locator("[data-section=cinema]")).not.toContainText("Klein");
    await expect(page.locator("[data-section=anime]")).toContainText("Animation");
    await expect(page.locator("[data-section=anime]")).toContainText("abonnement Comfy Cloud");
    await expect(page.locator("[data-section=anime]")).not.toContainText("LTX-2.5");
    await expect(page.locator("[data-section=anime]")).not.toContainText("ANIME Studio");
    await expect(page.locator(".u-topbar [data-universe-pick], [data-shell-row] [data-universe-pick]")).toHaveCount(0);
    await expect(page.locator("[data-entry-link]")).toBeVisible();
  }
  await expect(page.locator("body")).not.toContainText(/\bAAA\b/);
});

/** Visible structure of the studio. Model names and the active skin are the only allowed differences. */
function studioShape() {
  const model = /\b(?:LTX-2\.[35]|SeedVR2|Wan 2\.2|AniSora|Real-ESRGAN(?: anime)?|Klein|FLUX(?:\.3)?(?: Klein)?|Qwen(?:-Edit)?|MiniMax(?: H3)?|FastH3)\b/g;
  const norm = (value: string) => value.replace(/\s+/g, " ").trim().replace(model, "MODEL").replace(/≈\s*[\d\s.,]+/g, "≈ N");
  const rows: string[] = [];
  const root = document.querySelector(".u-app");
  const walk = (el: Element) => {
    for (const child of el.children) {
      if (child.classList.contains("u-outil-thumb")) {
        rows.push("thumb");
        continue;
      }
      const shown = getComputedStyle(child).display !== "none" && getComputedStyle(child).visibility !== "hidden" ? "v" : "h";
      const own = [...child.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent ?? "").join("");
      const data = [...child.attributes]
        .filter(attr => attr.name.startsWith("data-") && attr.name !== "data-universe")
        .map(attr => `${attr.name}${attr.value ? `=${attr.value}` : ""}`)
        .sort()
        .join(" ");
      rows.push([shown, child.tagName.toLowerCase(), child.getAttribute("role") ?? "", norm(child.getAttribute("aria-label") ?? ""), data, norm(own)].join("|"));
      walk(child);
    }
  };
  if (root) walk(root);
  return {
    rows,
    tools: [...document.querySelectorAll("[data-tools-category], [data-task]")].map(node => node.getAttribute("data-tools-category") ?? node.getAttribute("data-task")),
  };
}

/** Shared geometry: one selected border, and no film door. */
function homeGeometry() {
  const pressed = document.querySelector("button.u-section-door.u-universe-card[aria-pressed='true']");
  const card = pressed ? getComputedStyle(pressed) : null;
  const app = document.querySelector(".u-app");
  const probe = document.createElement("span");
  probe.style.color = "var(--accent)";
  app?.append(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  return {
    outline: card?.outlineStyle ?? "",
    border: card?.borderTopWidth ?? "",
    accentBorder: card ? card.borderTopColor === accent : false,
    film: (() => {
      const node = document.querySelector("[data-entry-film]");
      if (!node) return { opacity: 0, inView: false, h: 0 };
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      const opacity = Number(style.opacity);
      const shown = style.display !== "none" && style.visibility !== "hidden" && opacity > 0 && box.width > 0 && box.height > 0;
      const inView = shown && box.top >= 0 && box.left >= 0 && box.bottom <= window.innerHeight && box.right <= window.innerWidth;
      return { opacity, inView, h: Math.round(box.height) };
    })(),
  };
}

async function settled(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForFunction(() => {
    if (document.querySelector("[data-splash], [data-early]")) return false;
    const option = document.querySelector(".u-lang option");
    if (!option) return false;
    const langReady = window.innerWidth < 800 ? option.textContent === "FR" : option.textContent === "Français";
    const credits = [...document.querySelectorAll("button")].find(node => (node.getAttribute("aria-label") ?? "").includes("crédit"));
    return langReady && Boolean(credits) && !(credits?.getAttribute("aria-label") ?? "").includes("lecture");
  });
}

test("les deux peaux ont les mêmes éléments, rôles et libellés", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the test sets every window itself");
  test.setTimeout(120_000);
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    const shapes = [];
    for (const universe of ["cinema", "anime"] as const) {
      await page.goto(`/studio?u=${universe}`);
      await settled(page);
      await expect(page.locator(".u-app")).toHaveAttribute("data-universe", universe);
      await expect(page.locator(`[data-section=${universe}]`)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("[data-entry-link]")).toHaveCount(1);
      shapes.push(await page.evaluate(studioShape));
      const geometry = await page.evaluate(homeGeometry);
      expect(geometry.outline, universe).toBe("none");
      expect(geometry.border, universe).toBe("0px");
      expect(geometry.accentBorder, universe).toBe(false);
      const door = await page.locator("[data-storyboard-entry] .u-primary").boundingBox();
      expect(door!.height, universe).toBeGreaterThanOrEqual(44);
      expect(door!.width, universe).toBeGreaterThanOrEqual(44);
      await expect(page.locator("[data-universes]")).toBeVisible();
    }
    expect(shapes[1], `empty home ${size.width}×${size.height}`).toEqual(shapes[0]);
  }

  // The Tools page: no composer any more, the same elements in both skins.
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    const shapes = [];
    const films = [];
    for (const universe of ["cinema", "anime"] as const) {
      await page.goto(`/studio?u=${universe}#outils/tous`);
      await settled(page);
      await expect(page.locator("[data-entry-link]")).toHaveCount(0);
      await expect(page.locator("[data-barre]")).toHaveCount(0);
      shapes.push(await page.evaluate(studioShape));
      const geometry = await page.evaluate(homeGeometry);
      // The old film door (Cast/Set/Shoot/Edit chips) left the home with the pipeline.
      expect(geometry.film, `${universe} ${size.width}`).toEqual({ opacity: 0, inView: false, h: 0 });
      films.push(geometry.film);
    }
    expect(shapes[1], `tools ${size.width}×${size.height}`).toEqual(shapes[0]);
    expect(films[1], `tools film door ${size.width}×${size.height}`).toEqual(films[0]);
  }
});
