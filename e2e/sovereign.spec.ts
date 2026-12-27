import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("the guide works without a key and the retired service has no entry point", async ({ page, request }) => {
  await page.route("**/api/generate", route => route.fulfill({ json: { local: true, configured: false } }));
  await page.goto("/studio");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await page.getByRole("button", { name: "Configurer la clé", exact: true }).click();
  const guide = page.getByRole("dialog");
  await expect(guide).toContainText("BFL_API_KEY");
  await guide.getByRole("button", { name: "Hermes MCP" }).click();
  await expect(guide).toContainText("hermes mcp add bfl");
  await expect(guide).toContainText("studio_tools_list");
  await expect(guide).toContainText("Aucun téléversement");
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
  for (const path of ["/comfy-embed", "/api/prompt", "/api/router", "/api/view", "/studio-agent/chat", "/storyboard", "/login"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  }
  expect((await request.post("/api/prompt", { data: {} })).status()).toBe(404);
});

test("each space keeps its own prompt and unavailable cards cannot trigger a fallback", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await page.locator("#prompt").fill("Scène cinéma");
  await page.getByRole("button", { name: "Anime", exact: true }).click();
  await expect(page.locator(".model-name span")).toHaveText("Seedream 5.5");
  await expect(page.locator(".status")).toContainText("Brouillon uniquement");
  await page.getByRole("button", { name: "Vidéo", exact: true }).click();
  await page.locator("#model").selectOption("kling45/");
  await expect(page.locator(".model-name span")).toHaveText("Kling 4.5 Preview");
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByText(/API bêta/)).toBeVisible();
  await page.getByRole("button", { name: "Terminé" }).click();
  await expect(page.getByRole("button", { name: "Copier le texte", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await page.locator("#model").selectOption("trellis/");
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByText("Local", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Terminé" }).click();
  await expect(page.getByRole("button", { name: "Créer", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Cinéma", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
  await page.reload();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
});

test("select a style, cancel, confirm once and download the fixture through Next", async ({ page }) => {
  let submissions = 0;
  const external: string[] = [];
  page.on("request", r => {
    if (r.url().endsWith("/api/generate") && r.method() === "POST") submissions++;
    if (r.url().startsWith("http") && !r.url().startsWith("http://127.0.0.1:3108/")) external.push(r.url());
  });
  await page.goto("/");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#prompt").fill("Un bateau sur le lac.");
  await page.getByRole("button", {name:"Style"}).click();
  await page.getByRole("button", {name:"Plan large"}).click();
  await expect(page.locator("#prompt")).toHaveValue("Un bateau sur le lac.");
  await page.getByRole("button", { name: "Ajouter au texte" }).click();
  await expect(page.locator("#prompt")).toHaveValue("Un bateau sur le lac.\nPlan large.");
  await page.locator("#model").selectOption("flux31/quality");
  await page.getByRole("combobox", { name: "Format" }).selectOption("3:2");
  await expect(page.locator(".status")).toContainText("0,030 USD");
  const generate = page.getByRole("button", { name: "Créer", exact: true });
  await generate.click();
  await expect(page.getByRole("dialog")).toContainText("0,030 USD");
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  expect(submissions).toBe(0);
  await generate.click();
  await page.getByRole("button", { name: /Confirmer ·/ }).dblclick();
  const link = page.getByRole("link", { name: "Télécharger le PNG" });
  await expect(link).toBeVisible();
  await expect(page.locator(".showcase")).toHaveCount(0);
  await expect(page.locator(".result .picture img")).toHaveCSS("object-fit", "contain");
  await page.locator("#model").selectOption("banana/");
  await expect(link).toHaveCount(0);
  await expect(page.locator(".status")).toContainText("non connecté");
  await page.locator("#model").selectOption("flux31/quality");
  await expect(page.locator(".result span")).toContainText("Quality · 3:2");
  const event = page.waitForEvent("download");
  await link.click();
  const file = await event;
  expect(await readFile(await file.path())).toEqual(await readFile("public/brand/icon-v3-192.png"));
  expect(submissions).toBe(1);
  expect(external).toEqual([]);
  await page.locator("#prompt").fill("refus de test");
  await generate.click();
  await page.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Solde BFL insuffisant");
  expect(submissions).toBe(2);
  await expect(link).toBeVisible();
});

test("empty, well identified tools, visible price and no example or hidden prompt", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", r => { if (r.method() === "POST") posts.push(r.url()); });
  await page.goto("/");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  for (const [name, tools, defaultModel, style] of [
    ["Cinéma", ["Image", "Retouche", "Recadrer", "Vidéo"], "FLUX 3.1 Fast", "Gros plan"],
    ["Anime", ["Dessin", "Palette", "Recadrer", "Vidéo"], "Seedream 5.5", "Crayon fin"],
    ["3D", ["Objet 3D", "Vues", "Recadrer"], "Meshy 7.5", "Bois patiné"],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".toolstrip button")).toHaveText([...tools]);
    await expect(page.locator("main img,main video,.panel")).toHaveCount(0);
    await expect(page.locator("main .primary")).toHaveCount(1);
    await expect(page.locator("main .primary")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".model-name span")).toHaveText(defaultModel);
    await expect(page.locator(".model-name span")).toBeInViewport({ratio:1});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const prompt = page.locator("#prompt");
    await expect(prompt).toHaveValue("");
    await prompt.fill(name + " · libre");
    const dialog = page.getByRole("dialog");
    await page.getByRole("button", {name:"Style"}).click();
    await dialog.getByRole("button", { name: style }).click();
    await dialog.getByRole("button", { name: "Fermer" }).click();
    await expect(prompt).toHaveValue(name + " · libre");
    if (name !== "3D") {
      await page.getByRole("button", {name:"Vidéo",exact:true}).click();
      await expect(prompt).toHaveValue("");
      await expect(page.locator(".status")).toContainText("non connecté");
      await expect(page.locator("#model option")).not.toContainText(["FLUX"]);
      await prompt.fill("Un mouvement de caméra");
      await page.getByRole("button", {name:tools[0],exact:true}).click();
      await expect(prompt).toHaveValue(name + " · libre");
    }
  }
  expect(posts).toEqual([]);
});

test("photo and mask stay local until confirmation, cancellation and changing context cannot leak either", async ({ page }) => {
  const requests: string[] = [];
  const external: string[] = [];
  page.on("request", r => {
    if (r.url().startsWith("http") && !r.url().startsWith("http://127.0.0.1:3108/")) external.push(r.url());
    if (r.method() === "POST") requests.push(r.postData() || "");
  });
  await page.goto("/");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await page.locator("#prompt").fill("Mon film");
  await page.getByRole("button", { name: "Retouche", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("");
  await page.locator("#prompt").fill("Retoucher la zone");
  const check = page.getByRole("button", { name: "Retoucher", exact: true });
  await expect(check).toBeDisabled();
  const file = page.locator('input[type="file"]');
  await file.setInputFiles({ name: "invalide.png", mimeType: "image/png", buffer: Buffer.from("invalid") });
  await expect(page.getByRole("main").getByRole("alert")).toContainText("illisible");
  await file.setInputFiles("public/brand/icon-v3-512.png");
  const layer = page.locator("canvas");
  await expect(layer).toBeVisible();
  if (page.viewportSize()!.height >= 800) {
    await expect(check).toBeInViewport({ ratio: 1 });
    await expect(layer).toBeInViewport({ ratio: 1 });
  }
  await expect(check).toBeDisabled();
  await layer.click();
  await expect(check).toBeEnabled();
  const undo = page.getByRole("button", { name: "Annuler le dernier trait" });
  await undo.click();
  await expect(check).toBeDisabled();
  await layer.click();
  await expect(page.getByRole("link", { name: "Exporter le masque" })).toBeVisible();
  await check.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByAltText("Photo entière à envoyer")).toBeVisible();
  await expect(dialog.getByAltText("Zone à modifier")).toBeVisible();
  await expect(dialog).toContainText("0,015 USD");
  await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(requests).toHaveLength(0);
  await check.click();
  await dialog.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(page.getByRole("link", { name: "Télécharger le PNG" })).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]).not.toContain("icon-v3");
  const { edit } = JSON.parse(requests[0]);
  expect(edit.area).toBe("painted");
  expect(Buffer.from(edit.mask, "base64")[256 * 512 + 256]).toBe(255);
  expect(Buffer.from(edit.mask, "base64")[0]).toBe(0);
  await expect(page.locator("main .result")).toBeVisible();
  await page.getByRole("button", { name: "Voir la photo" }).click();
  await page.getByRole("button", { name: "Image entière" }).click();
  await page.locator("#prompt").fill("Retoucher la photo");
  await check.click();
  await expect(dialog).toContainText("sans masque");
  await expect(dialog.getByAltText("Zone à modifier")).toHaveCount(0);
  await dialog.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(check).toBeEnabled();
  expect(requests).toHaveLength(2);
  const whole = JSON.parse(requests[1]).edit;
  expect(whole.area).toBe("whole");
  expect(whole.mask).toBeUndefined();
  expect(whole.rgba === edit.rgba).toBe(true);
  await page.getByRole("button", { name: "Voir la photo" }).click();
  await page.getByRole("button", { name: "Retirer la photo" }).click();
  await expect(check).toBeDisabled();
  await page.getByRole("button", { name: "Image", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("Mon film");
  await page.locator("#prompt").fill("refus de test");
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await dialog.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Solde BFL insuffisant");
  expect(JSON.parse(requests[2]).edit).toBeUndefined();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage).length)).toBeLessThan(1024);
  expect(external).toEqual([]);
});

test("a hosted preview can crop, sample colours and compose a sheet, all without sending a photo", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", r => {
    if (r.method() === "POST" || (r.url().startsWith("http") && !r.url().startsWith("http://127.0.0.1:3108/"))) requests.push(r.url());
  });
  await page.route("**/api/generate", route => route.fulfill({ json: { local: false, configured: false } }));
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("Installer le studio")).toBeVisible();
  await expect(page.locator(".status")).toContainText("clé BFL");
  await page.locator("#prompt").fill("Un port");
  await expect(button("Copier le texte")).toBeVisible();
  await page.locator("#model").selectOption("flux31/quality");
  await expect(page.locator(".status")).toContainText("0,030 USD");
  await button("Installer le studio").click();
  await expect(page.getByRole("dialog")).toContainText("npm run dev");
  await page.keyboard.press("Escape");
  const file = "public/exemples/vignettes/multiview-mesh@2x.webp";
  const input = page.locator('input[type="file"]');
  async function exportFile(name: string, width: number, height: number) {
    const event = page.waitForEvent("download");
    await button("Exporter le PNG").click();
    const download = await event;
    expect(download.suggestedFilename()).toBe("uttu-" + name + ".png");
    const bytes = await readFile(await download.path());
    expect(bytes.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([width,height]);
    return bytes;
  }
  await button("Recadrer").click();
  await expect(page.locator("#model")).toHaveCount(0);
  await input.setInputFiles(file);
  await button("1:1").click();
  const before = await exportFile("recadrage", 800, 800);
  await page.locator(".crop-window").press("ArrowRight");
  const after = await exportFile("recadrage", 800, 800);
  expect(after.equals(before)).toBe(false);
  await button("Anime").click();
  await button("Palette").click();
  await input.setInputFiles(file);
  await expect(page.locator(".swatches span").first()).toHaveText(/^#[0-9A-F]{6}$/);
  const count = await page.locator(".swatches span").count();
  await exportFile("palette", count * 320, 400);
  await button("3D").click();
  await button("Vues").click();
  async function add(side: string, file: string) {
    const pick = page.waitForEvent("filechooser");
    await button("Ajouter · " + side).click();
    await (await pick).setFiles(file);
    await expect(button("Retirer · " + side)).toBeVisible();
  }
  await add("Dos", "public/brand/icon-v3-512.png");
  await expect(button("Exporter le PNG")).toHaveCount(0);
  await add("Face", file);
  await exportFile("vues",2048,1088);
  await button("Retirer · Face").click();
  await expect(button("Exporter le PNG")).toHaveCount(0);
  await button("Cinéma").click();
  await expect(page.locator(".crop-window")).toHaveCount(0);
  await button("Image").click();
  await expect(page.locator("main img")).toHaveCount(0);
  await expect(page.locator(".model-name span")).toHaveText("FLUX 3.1 Quality");
  await expect(page.locator("#prompt")).toHaveValue("Un port");
  expect(await page.evaluate(() => JSON.stringify(sessionStorage).length)).toBeLessThan(1024);
  expect(requests).toEqual([]);
});
