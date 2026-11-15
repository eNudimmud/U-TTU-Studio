import { expect, test, type Page } from "@playwright/test";
import { simulateComfy } from "./helpers/simulate-comfy";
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
      const open = document.querySelector("[data-home-tools]");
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
    } else {
      expect(skin.bg).toBe("#f4efe4");
      expect(skin.accent).toBe("#c43737");
      expect(skin.lineStrong).toBe("#1c1814");
      expect(skin.ground).toContain("radial-gradient");
      expect(skin.ground).not.toMatch(/url\(/);
    }
    const quotePad = await page.locator(".u-home-glass").evaluate(node => getComputedStyle(node).paddingBottom);
    expect(quotePad).toBe("16px");
    expect(skin.canvas).toBe("none");
    expect(skin.overflow).toBeLessThanOrEqual(1);
    await expect(page.locator("[data-prompt-card]")).toHaveCount(0);
    await expect(page.locator("[data-home-tools]")).toBeVisible();
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const tight = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>("[data-section], [data-studio-guide], [data-promptotheque], [data-fil-confirm], [data-film-nav-to], .u-primary, .u-prompt-card-go")];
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
    await expect(page.locator("[data-section=cinema]")).toContainText("Les modèles du réel sont choisis pour toi");
    await expect(page.locator("[data-section=cinema]")).toContainText("Klein, Qwen, LTX, MiniMax H3, SeedVR2");
    await expect(page.locator("[data-section=cinema]")).not.toContainText(/\bCGI\b/);
    await expect(page.locator("[data-section=cinema]")).not.toContainText("LTX-2.5");
    await expect(page.locator("[data-section=anime]")).toContainText("Les modèles d’animation sont choisis pour toi");
    await expect(page.locator("[data-section=anime]")).toContainText("LTX-2.5");
    await expect(page.locator("[data-section=anime]")).not.toContainText("ANIME Studio");
    await expect(page.locator("[data-universe-pick]")).toHaveCount(0);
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
    tools: [...document.querySelectorAll("[data-outil]")].map(node => node.getAttribute("data-outil")),
  };
}

/** Shared geometry: one inset, one selected border, credits on the composer edge. */
function homeGeometry() {
  const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? null;
  const glass = rect(".u-home-glass");
  const field = rect(".u-barre-field textarea");
  const route = rect(".u-barre-route");
  const title = rect("#u-title");
  const chain = document.querySelector(".u-chain.u-steps");
  const board = rect(".u-home-board");
  const pressed = document.querySelector("button.u-section-door.u-universe-card[aria-pressed='true']");
  const card = pressed ? getComputedStyle(pressed) : null;
  const step = rect(".u-chain.u-steps .u-step");
  const connect = document.querySelector(".u-connect-chip .u-secondary");
  const app = document.querySelector(".u-app");
  const probe = document.createElement("span");
  probe.style.color = "var(--accent)";
  app?.append(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  const chainBox = chain?.getBoundingClientRect();
  const inset = (node: DOMRect | null) => {
    if (!node || !glass) return true;
    return Math.round(node.left) >= Math.round(glass.left) + 12 && Math.round(node.right) <= Math.round(glass.right) - 12;
  };
  return {
    pad: glass ? getComputedStyle(document.querySelector(".u-home-glass")!).paddingTop : "",
    routeDelta: field && route ? Math.round(route.left - field.left) : 0,
    edge: title && glass && board ? Math.round(Math.max(title.left, glass.left, board.left) - Math.min(title.left, glass.left, board.left)) : 99,
    chainDelta: title && chain && chainBox ? Math.round(chainBox.left + parseFloat(getComputedStyle(chain).paddingLeft) - title.left) : 99,
    shellDelta: (() => {
      const chip = document.querySelector(".u-shell-btn");
      if (!chip || !title) return 0;
      const box = chip.getBoundingClientRect();
      return box.width > 0 ? Math.round(box.left - title.left) : 0;
    })(),
    outline: card?.outlineStyle ?? "",
    border: card?.borderTopWidth ?? "",
    accentBorder: card ? card.borderTopColor === accent : false,
    stepH: step?.height ?? 0,
    chainInset: chainBox ? Math.round(window.innerWidth - chainBox.right) : 0,
    shellGap: (() => {
      const chip = document.querySelector(".u-shell-btn");
      if (!chip || !chainBox || chip.getBoundingClientRect().width === 0) return 16;
      return Math.round(chip.getBoundingClientRect().top - chainBox.bottom);
    })(),
    lead: (() => {
      const lead = document.querySelector(".u-home-tools .eyebrow");
      const probe = document.createElement("span");
      probe.style.fontFamily = "var(--font-body)";
      document.querySelector(".u-app")?.append(probe);
      const body = getComputedStyle(probe).fontFamily;
      probe.remove();
      if (!lead) return { size: "", family: "", track: 0, weight: "", body };
      const style = getComputedStyle(lead);
      return { size: style.fontSize, family: style.fontFamily, track: parseFloat(style.letterSpacing), weight: style.fontWeight, body };
    })(),
    connectBorder: connect ? getComputedStyle(connect).borderTopWidth : "",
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
    nested: inset(rect(".u-fil-head")) && inset(rect(".u-fil-job")) && inset(rect(".u-fil-user")) && inset(rect(".u-fil-new")),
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
      expect(geometry.pad, universe).toBe("16px");
      expect(geometry.routeDelta, universe).toBe(0);
      expect(geometry.edge, universe).toBeLessThanOrEqual(1);
      expect(Math.abs(geometry.chainDelta), universe).toBeLessThanOrEqual(1);
      expect(Math.abs(geometry.shellDelta), universe).toBeLessThanOrEqual(1);
      expect(geometry.outline, universe).toBe("none");
      expect(geometry.border, universe).toBe("0px");
      expect(geometry.accentBorder, universe).toBe(false);
      expect(geometry.stepH, universe).toBeGreaterThanOrEqual(44);
      expect(geometry.connectBorder, universe).toBe("0px");
      if (size.width <= 480) {
        expect(geometry.chainInset, universe).toBeGreaterThanOrEqual(15);
        expect(geometry.shellGap, universe).toBeGreaterThanOrEqual(8);
      }
      expect(geometry.film.opacity, universe).toBeGreaterThan(0);
      expect(geometry.film.inView, universe).toBe(true);
      expect(geometry.film.h, universe).toBeGreaterThanOrEqual(44);
      await page.locator("[data-home-tools]").click();
      const lead = await page.evaluate(() => {
        const node = document.querySelector(".u-home-tools .eyebrow");
        const probe = document.createElement("span");
        probe.style.fontFamily = "var(--font-body)";
        document.querySelector(".u-app")?.append(probe);
        const body = getComputedStyle(probe).fontFamily;
        probe.remove();
        if (!node) return { size: "", family: "", track: 0, weight: "", body };
        const style = getComputedStyle(node);
        return { size: style.fontSize, family: style.fontFamily, track: parseFloat(style.letterSpacing), weight: style.fontWeight, body };
      });
      expect(lead.size, universe).toBe("12px");
      expect(lead.weight, universe).toBe("600");
      expect(lead.track, universe).toBeGreaterThan(0.5);
      expect(lead.family, universe).toBe(lead.body);
    }
    expect(shapes[1], `empty home ${size.width}×${size.height}`).toEqual(shapes[0]);
  }

  await simulateComfy(page);
  await page.addInitScript(() => {
    for (const key of Object.keys(localStorage)) if (key.startsWith("u-ttu-barre-fil")) localStorage.removeItem(key);
  });
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    const shapes = [];
    const films = [];
    for (const universe of ["cinema", "anime"] as const) {
      await page.goto(`/studio?u=${universe}`);
      await settled(page);
      await expect(page.locator("[data-entry-link]")).toHaveCount(0);
      await page.locator("[data-barre-input]").fill("A quiet quay in the rain, morning light");
      await page.locator("[data-barre-send]").click();
      await expect(page.locator("[data-fil-confirm]")).toBeVisible();
      shapes.push(await page.evaluate(studioShape));
      const geometry = await page.evaluate(homeGeometry);
      expect(geometry.film.opacity, `${universe} ${size.width}`).toBeGreaterThan(0);
      expect(geometry.film.inView, `${universe} ${size.width}`).toBe(true);
      expect(geometry.film.h, universe).toBeGreaterThanOrEqual(44);
      films.push(geometry.film);
      expect(geometry.routeDelta, universe).toBe(0);
      expect(geometry.nested, universe).toBe(true);
      expect(geometry.outline, universe).toBe("none");
      const type = await page.evaluate(() => {
        const label = document.querySelector(".u-home-glass .u-label");
        const cost = document.querySelector(".u-fil-cost");
        const route = document.querySelector(".u-barre-route");
        const limit = document.querySelector(".u-bubble-limit");
        const read = (node: Element | null) => node ? getComputedStyle(node).fontFamily : "";
        const size = (node: Element | null) => node ? parseFloat(getComputedStyle(node).fontSize) : 0;
        return {
          label: size(label),
          costFamily: read(cost),
          routeFamily: read(route),
          limitFamily: read(limit),
          labelFamily: read(label),
        };
      });
      expect(type.label, universe).toBeGreaterThanOrEqual(12);
      expect(type.costFamily, universe).toBe(type.labelFamily);
      expect(type.routeFamily, universe).toBe(type.limitFamily);
    }
    expect(shapes[1], `quote ${size.width}×${size.height}`).toEqual(shapes[0]);
    expect(films[1], `quote film door ${size.width}×${size.height}`).toEqual(films[0]);
  }
});
