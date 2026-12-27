import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("the guide works without a key and the retired service has no entry point", async ({ page, request }) => {
  await page.route("**/api/generate", route => route.fulfill({ json: { local: true, configured: false } }));
  await page.goto("/studio");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await page.getByRole("button", { name: "Créer", exact: true }).click();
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
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.locator("#model").selectOption("kling45");
  await expect(page.getByText(/API bêta/)).toBeVisible();
  await page.getByRole("button", { name: "Terminé" }).click();
  await expect(page.getByRole("button", { name: "Copier", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.locator("#model").selectOption("trellis");
  await expect(page.getByText("Local", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Terminé" }).click();
  await expect(page.getByRole("button", { name: "Créer", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Cinéma", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
  await page.reload();
  await expect(page.locator("#prompt")).toHaveValue("Scène cinéma");
});

test("edit a library suggestion, cancel, confirm once and download the fixture through Next", async ({ page }) => {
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
  await page.locator(".open-library").click();
  const tiles = page.locator(".grid:visible .tile");
  await expect(tiles.first()).toBeVisible();
  const rowGap = await tiles.evaluateAll(items => {
    const boxes = items.map(item => item.getBoundingClientRect());
    const next = boxes.find(box => box.top > boxes[0].top)!;
    return next.top - Math.max(...boxes.filter(box => box.top === boxes[0].top).map(box => box.bottom));
  });
  expect(rowGap).toBeGreaterThanOrEqual(0);
  await page.getByRole("searchbox").fill("plan d'ensemble");
  await page.getByRole("button", { name: "Aperçu · Plan d'ensemble", exact: true }).click();
  await expect(page.locator("#prompt")).toHaveValue("Un bateau sur le lac.");
  await page.getByRole("button", { name: "Ajouter au texte" }).click();
  await expect(page.locator("#prompt")).toHaveValue(/Un bateau sur le lac\.\nWide shot:/);
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Quality" }).click();
  await page.getByRole("button", { name: "3:2" }).click();
  await page.getByRole("button", { name: "Terminé" }).click();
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

test("the three workspaces start empty, provide distinct directions and never attach a gallery image", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", r => { if (r.method() === "POST") posts.push(r.url()); });
  await page.goto("/");
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  for (const [name, tools] of [
    ["Cinéma", ["Cadrage", "Optique", "Lumière", "Retouche"]],
    ["Anime", ["Trait", "Palette", "Expression", "Mouvement"]],
    ["3D", ["Forme", "Matière", "Finition", "Vues"]],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    const prompt = page.locator("#prompt");
    await expect(prompt).toHaveValue("");
    await expect(page.locator(".panel, .directions, #model")).toHaveCount(0);
    await expect(page.locator("main .primary")).toHaveCount(1);
    await expect(page.locator("main .primary")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".showcase img")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Exemple suivant" }).click();
    await expect(prompt).toHaveValue("");
    await page.getByRole("button", { name: "Masquer les exemples" }).click();
    await expect(page.locator(".showcase")).toHaveCount(0);
    await page.getByRole("button", { name: "Afficher les exemples" }).click();
    await prompt.fill(name + " · libre");
    const dialog = page.getByRole("dialog");
    await page.locator(".showcase .picture").click();
    await expect(dialog.getByText("Ajouter au texte")).toBeVisible();
    await dialog.getByRole("button", { name: "Fermer" }).click();
    await expect(prompt).toHaveValue(name + " · libre");
    await page.getByRole("button", { name: "Outils", exact: true }).click();
    await expect(page.locator(".directions button")).toHaveText([...tools]);
    const last = tools[2];
    await page.locator(".directions").getByRole("button", { name: last }).click();
    await expect(dialog.getByRole("button", { name: last, pressed: true })).toBeVisible();
    await dialog.locator(".tile").first().click();
    await expect(prompt).toHaveValue(name + " · libre");
    await dialog.getByRole("button", { name: "Ajouter au texte" }).click();
    await expect(prompt).toHaveValue(new RegExp("^" + name + " · libre\\n.+"));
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
  await page.getByRole("button", { name: "Outils", exact: true }).click();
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
  await page.getByRole("button", { name: "Quitter la retouche" }).click();
  await expect(page.locator("#prompt")).toHaveValue("Mon film");
  await page.locator("#prompt").fill("refus de test");
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await dialog.getByRole("button", { name: /Confirmer ·/ }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Solde BFL insuffisant");
  expect(JSON.parse(requests[2]).edit).toBeUndefined();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage).length)).toBeLessThan(1024);
  expect(external).toEqual([]);
});
