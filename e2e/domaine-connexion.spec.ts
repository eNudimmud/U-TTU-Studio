import { expect, test } from "@playwright/test";

// uttu-studio.app is the public address, but Comfy's login only accepts *.vercel.app (docs/DECISIONS.md, 2026-10-30).
// Chrome forces HTTPS on .app (HSTS preload), so the browser checks use another unauthorized host,
// resolved to the local server: the page really runs on a host Comfy does not allow.
const PUBLIC = "uttu-studio.test";
test.use({ launchOptions: { args: [`--host-resolver-rules=MAP ${PUBLIC} 127.0.0.1`] } });

const AUTHORIZED = "https://u-ttu-studio.vercel.app";
const port = (baseURL: string | undefined) => new URL(baseURL ?? "http://127.0.0.1:3000").port || "80";
const alias = { host: "uttu-studio.app", "x-forwarded-host": "uttu-studio.app", accept: "text/html", "sec-fetch-dest": "document" };

test("public domain: the landing stays, the studio doors open the login-authorized origin", async ({ page, baseURL }) => {
  await page.goto(`http://${PUBLIC}:${port(baseURL)}/`);
  await expect(page).toHaveURL(/^http:\/\/uttu-studio\.test:\d+\/$/);
  const enter = page.locator("[data-enter-studio]");
  await expect(enter).toHaveAttribute("href", `${AUTHORIZED}/studio?uttu_hop=1&uttu_lang=en`);
  await expect(page.locator("[data-read-guide]")).toHaveAttribute("href", "/guide");
  const box = await enter.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("authorized host: the studio doors stay relative", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-enter-studio]")).toHaveAttribute("href", "/studio");
});

test("public domain: /studio and Comfy's login redirect once to the authorized origin", async ({ request }) => {
  for (const path of ["/studio?step=prise", "/cloud/login", "/mon-studio"]) {
    const response = await request.get(path, { headers: alias, maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    const location = new URL(response.headers().location);
    expect(location.origin).toBe(AUTHORIZED);
    expect(location.pathname).toBe(path.split("?")[0]);
    expect(location.searchParams.get("uttu_hop")).toBe("1");
    if (path.includes("step=")) expect(location.searchParams.get("step")).toBe("prise");
  }
  const landing = await request.get("/", { headers: alias, maxRedirects: 0 });
  expect(landing.status()).toBe(200);
});

test("public domain: login pages redirect even without browser headers (curl, link checkers)", async ({ request }) => {
  const bare = { host: "uttu-studio.app", "x-forwarded-host": "uttu-studio.app", accept: "*/*" };
  for (const path of ["/cloud/login", "/cloud", "/oauth/callback", "/login", "/user-select", "/mon-studio", "/studio"]) {
    const response = await request.get(path, { headers: bare, maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    const location = new URL(response.headers().location);
    expect(location.origin, path).toBe(AUTHORIZED);
    expect(location.pathname, path).toBe(path);
  }
  const landing = await request.get("/", { headers: bare, maxRedirects: 0 });
  expect(landing.status()).toBe(200);
});

test("coming back to the public studio with the hop cookie opens it again", async ({ request }) => {
  const headers = { ...alias, cookie: "u-ttu-hop=%2Fstudio", "sec-fetch-site": "cross-site", "sec-fetch-user": "?1", "sec-fetch-dest": "document" };
  const back = await request.get("/studio", { headers, maxRedirects: 0 });
  expect(back.status()).toBe(307);
  const location = new URL(back.headers().location);
  expect(location.origin).toBe(AUTHORIZED);
  expect(location.pathname).toBe("/studio");
  expect(location.searchParams.get("uttu_hop")).toBe("1");
  const bounce = await request.get("/studio?uttu_hop=1", { headers: { ...alias, cookie: "u-ttu-hop=%2Fstudio", "sec-fetch-site": "cross-site", "sec-fetch-dest": "document" }, maxRedirects: 0 });
  expect(bounce.status()).toBe(508);
});

test("a hop that comes straight back shows an explicit error, never a redirect loop", async ({ request, page, baseURL }) => {
  const back = await request.get("/studio?uttu_hop=1", { headers: alias, maxRedirects: 0 });
  expect(back.status()).toBe(508);
  expect(back.headers().location).toBeUndefined();
  expect(await back.text()).toContain("data-loop-retry");

  await page.goto(`http://${PUBLIC}:${port(baseURL)}/studio?uttu_hop=1`);
  await expect(page.getByRole("heading", { name: "The studio couldn't open" })).toBeVisible();
  for (const selector of ["[data-loop-retry]", "[data-loop-home]"]) {
    const box = await page.locator(selector).boundingBox();
    expect(box?.height ?? 0, selector).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator("[data-loop-retry]")).toHaveAttribute("href", `${AUTHORIZED}/studio?uttu_hop=1`);
});

test("authorized origin reached through a hop: one redirect in total, markers dropped, language kept", async ({ request, page }) => {
  // The landing renders in place: no second redirect to the clean URL.
  const land = await request.get("/studio?uttu=1&uttu_hop=1&uttu_lang=de", { maxRedirects: 0 });
  expect(land.status()).toBe(200);
  expect(land.headers()["set-cookie"]).toContain("u-ttu-locale=de");
  expect(await land.text()).toMatch(/<html lang="de"/);
  await page.goto("/studio?uttu=1&uttu_hop=1&uttu_lang=de");
  await expect.poll(() => new URL(page.url()).search).toBe("?uttu=1");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  const studio = await request.get("/studio?demo=1", { maxRedirects: 0 });
  expect(studio.status()).toBe(200);
});
