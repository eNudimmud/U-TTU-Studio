import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Repérage 3D : tout le réseau est simulé (tuiles synthétiques, relief plat, géocodeur), rien ne sort du poste.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } });

const TILE = readFileSync("e2e/fixtures/reperage-tile.pbf");
const TERRAIN = readFileSync("e2e/fixtures/reperage-terrain.png");
const JPG = readFileSync("public/og.jpg");
// One real swissBUILDINGS3D tile of Lausanne (swisstopo, OGD, « © swisstopo »), 12 KB, Draco.
const SWISS = readFileSync("e2e/fixtures/swissbuildings-lausanne.b3dm");
const SWISS_ROOT = "https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/20260520/";
const ALL_CH = [0.10, 0.79, 0.19, 0.84, 0, 5000];
const TILE_REGION = [0.115794, 0.811893, 0.115833, 0.811911, 473, 504];

async function offline(page: Page) {
  const outside: string[] = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => { outside.push(route.request().url()); return route.abort("blockedbyclient"); });
  await page.route("https://tiles.openfreemap.org/planet", route => route.fulfill({ json: { tiles: ["https://tiles.openfreemap.org/planet/fixture/{z}/{x}/{y}.pbf"], maxzoom: 14 }, headers: { "access-control-allow-origin": "*" } }));
  await page.route("https://tiles.openfreemap.org/planet/fixture/**", route => route.fulfill({ body: TILE, contentType: "application/x-protobuf", headers: { "access-control-allow-origin": "*" } }));
  await page.route("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/**", route => route.fulfill({ body: TERRAIN, contentType: "image/png", headers: { "access-control-allow-origin": "*" } }));
  await page.route("https://wmts.geo.admin.ch/**", route => route.fulfill({ body: JPG, contentType: "image/jpeg", headers: { "access-control-allow-origin": "*" } }));
  await page.route("https://api3.geo.admin.ch/rest/services/profile.json**", route => {
    const url = new URL(route.request().url());
    let coords: number[][] = [];
    try { coords = (JSON.parse(url.searchParams.get("geom") || "{}") as { coordinates?: number[][] }).coordinates ?? []; } catch { coords = []; }
    const count = Math.max(2, Math.min(24, Number(url.searchParams.get("nb_points")) || coords.length));
    const start = coords[0];
    const end = coords[coords.length - 1] ?? start;
    const body = start && end ? Array.from({ length: count }, (_, index) => {
      const t = count === 1 ? 0 : index / (count - 1);
      const easting = start[0] + (end[0] - start[0]) * t;
      const northing = start[1] + (end[1] - start[1]) * t;
      return { alts: { DTM2: 430 + (easting - start[0]) / 12 }, easting, northing };
    }) : [];
    return route.fulfill({ json: body, headers: { "access-control-allow-origin": "*" } });
  });
  await page.route("**/photon.komoot.io/api/**", route => route.fulfill({ json: { features: [{ geometry: { coordinates: [6.6326, 46.5206] }, properties: { name: "Place d'essai", city: "Lausanne", country: "Suisse" } }] }, headers: { "access-control-allow-origin": "*" } }));
  await page.route("**/api.panoramax.xyz/api/**", route => route.fulfill({ json: { type: "FeatureCollection", features: [], instances: [] }, headers: { "access-control-allow-origin": "*" } }));
  const cors = { "access-control-allow-origin": "*" };
  await page.route("**/commons.wikimedia.org/w/api.php**", route => route.fulfill({ json: { batchcomplete: "", query: { geosearch: [], pages: [] } }, headers: cors }));
  await page.route("**/api.kartaview.org/**", route => route.fulfill({ json: { status: { apiCode: 600 }, result: { data: [] } }, headers: cors }));
  await page.route(`${SWISS_ROOT}tileset.json`, route => route.fulfill({ json: { asset: { version: "1.0" }, root: { boundingVolume: { region: ALL_CH }, children: [{ boundingVolume: { region: ALL_CH }, content: { uri: "fixture/tileset.json" } }] } }, headers: cors }));
  await page.route(`${SWISS_ROOT}fixture/tileset.json`, route => route.fulfill({ json: { asset: { version: "1.0" }, root: { boundingVolume: { region: ALL_CH }, children: [{ boundingVolume: { region: TILE_REGION }, geometricError: 0, content: { uri: "11/305/723.b3dm" } }] } }, headers: cors }));
  await page.route(`${SWISS_ROOT}fixture/11/305/723.b3dm`, route => route.fulfill({ body: SWISS, contentType: "application/octet-stream", headers: cors }));
  return outside;
}

const SHEET = "Un vrai lieu en décor";
const SEARCH = "Une adresse, une place, une ville";

async function openSheet(page: Page) {
  // DÉCOR is retired (PR B): the same sheet opens from the « Repérer un lieu » tool.
  await page.goto("/studio#outils/reperage");
  await page.locator("[data-rep3d-open]").click();
  const sheet = page.getByRole("dialog", { name: SHEET });
  await expect(sheet).toBeVisible();
  return sheet;
}

async function find(page: Page, text: string) {
  const search = page.getByRole("dialog", { name: SHEET }).getByRole("searchbox", { name: SEARCH });
  await search.fill(text);
  await search.press("Enter");
}

async function uniqueButtonLabels(page: Page) {
  const labels = await page.locator(".u-rep3d[data-rep3d-step='2'] button").evaluateAll(buttons => buttons.flatMap(button => {
    const box = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    if (box.width < 1 || box.height < 1 || style.visibility === "hidden" || style.display === "none") return [];
    const label = (button.textContent || "").replace(/\s+/g, " ").trim();
    return label ? [label] : [];
  }));
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  const dupes = [...counts.entries()].filter(([, count]) => count > 1).map(([label]) => label);
  expect(dupes).toEqual([]);
}

async function chipsClearOfFooter(page: Page) {
  const foot = await page.locator(".u-rv-foot").boundingBox();
  const framing = await page.locator("[data-framing=large]").boundingBox();
  const morning = await page.locator("[data-moment]").first().boundingBox();
  const light = await page.locator(".u-rv-light").boundingBox();
  expect(foot && framing && morning && light).toBeTruthy();
  expect(framing!.y + framing!.height).toBeLessThanOrEqual(foot!.y);
  expect(morning!.y + morning!.height).toBeLessThanOrEqual(foot!.y);
  expect(light!.y + light!.height).toBeLessThanOrEqual(foot!.y);
}

async function stageMeetsMoves(page: Page) {
  await page.locator("[data-rep3d-intro-dismiss]").click();
  await expect(page.locator("[data-rep3d-intro]")).toHaveCount(0);
  const stage = await page.locator(".u-rv-stage").boundingBox();
  const craft = await page.locator(".u-rv-craft").boundingBox();
  const moves = await page.locator(".u-rv-moves").boundingBox();
  const foot = await page.locator(".u-rv-foot").boundingBox();
  expect(stage && craft && moves && foot).toBeTruthy();
  expect(Math.abs(stage!.y - craft!.y)).toBeLessThanOrEqual(24);
  expect(moves!.y).toBeGreaterThanOrEqual(0);
  expect(moves!.y + moves!.height).toBeLessThanOrEqual(800);
  expect(moves!.y + moves!.height).toBeLessThanOrEqual(foot!.y);
}

async function tall(page: Page, selectors: string[]) {
  for (const sel of selectors) {
    const box = await page.locator(sel).first().boundingBox();
    expect(box, sel).toBeTruthy();
    expect(box!.height, sel).toBeGreaterThanOrEqual(44);
    expect(box!.width, sel).toBeGreaterThanOrEqual(44);
  }
}

// Four reusable street photos spread over the place (Panoramax, CC BY-SA, ~45 m apart), and one 360° sphere at the spot.
const PNX = "https://panoramax.openstreetmap.fr/images/";
function pnx(n: number, dLon: number, fov = 70) {
  const id = `0f1e2d3c-4b5a-4968-8776-65544332211${n}`;
  const href = `${PNX}p${n}/sd.jpg`;
  return { type: "Feature", id, geometry: { type: "Point", coordinates: [6.6326 + dLon, 46.5206] }, links: [],
    properties: { license: "CC-BY-SA-4.0", "geovisio:producer": `Ada Rue ${n}`, "view:azimuth": 90, "pers:interior_orientation": { field_of_view: fov } },
    assets: { sd: { href }, thumb: { href } } };
}
async function streetPhotos(page: Page) {
  const jpg = readFileSync("public/og.jpg");
  await page.route("**/api.panoramax.xyz/api/search**", route => route.fulfill({ json: { type: "FeatureCollection", features: [pnx(1, 0.0006), pnx(2, 0.0012), pnx(3, 0.0018), pnx(4, 0.0030), pnx(5, 0.0001, 360)] }, headers: { "access-control-allow-origin": "*" } }));
  await page.route(`${PNX}**`, route => route.fulfill({ body: jpg, contentType: "image/jpeg", headers: { "access-control-allow-origin": "*" } }));
}

test("lieu réel → vue : une question par écran, une vue 3D, trois hauteurs, crédits derrière ©", async ({ page }, info) => {
  const outside = await offline(page);
  const sheet = await openSheet(page);
  await expect(sheet).toHaveAttribute("data-rep3d-state", "search");
  await expect(sheet).toHaveAttribute("data-rep3d-step", "1");
  // Screen 1: what guides the set (view + photos; no fake « result » tile), the question, one action.
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Transforme un lieu, ou une idée, en décor");
  await expect(sheet.locator("[data-rep3d-example] .u-rv-eq-tile")).toHaveCount(2);
  await expect(sheet.locator("[data-rep3d-example-note]")).toHaveText("Ta vue 3D et les photos du lieu guident le décor créé.");
  await expect(sheet.getByRole("searchbox", { name: SEARCH })).toBeFocused();
  await expect(sheet.locator("footer")).toHaveCount(0);
  await expect(sheet.getByText(/PRISE|DÉCOR|cr\./)).toHaveCount(0);
  await find(page, "Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2");
  await expect(sheet.locator("[data-rep3d-lead]")).toBeEnabled();
  await sheet.screenshot({ path: `test-results/shots/reperage-lausanne-${info.project.name}.png` });
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Choisis ta vue");
  await expect(page.locator("[data-rep3d-place]")).toContainText("Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-roofs", "ready", { timeout: 20_000 });

  // One base look, no style sliders. The camera is typed in the six number fields.
  await expect(sheet).toHaveAttribute("data-look", "volumes");
  await expect(sheet.locator("[data-look-pick], input[type=range], output, [data-sun]")).toHaveCount(0);
  // The six camera fields stay unit-less. Move amounts and Uttu's line may say 90°.
  await expect(sheet.locator("[data-rep3d-numbers]")).not.toContainText(/°|mm\b|bâtiments/);
  await expect(page.locator("[data-rep3d-hint]")).toBeVisible();
  const moves = await page.locator(".u-rv-moves").boundingBox();
  const stageBox = await page.locator(".u-rv-stage").boundingBox();
  const moveBox = await page.locator("[data-move=pan]").boundingBox();
  const foot = await page.locator(".u-rv-foot").boundingBox();
  expect(moves && stageBox && moveBox && foot).toBeTruthy();
  if (info.project.name === "desktop") {
    expect(moves!.y).toBeGreaterThanOrEqual(0);
    expect(moves!.y + moves!.height).toBeLessThanOrEqual(800);
    expect(moves!.y + moves!.height).toBeLessThanOrEqual(foot!.y);
    expect(moveBox!.x).toBeGreaterThan(stageBox!.x + stageBox!.width * 0.45);
    await chipsClearOfFooter(page);
  } else {
    expect(moveBox!.y).toBeGreaterThan(stageBox!.y);
  }
  await page.locator("[data-move=pan]").click();
  await expect(page.locator("[data-move-apply]")).toHaveText("Appliquer ce mouvement");
  await expect(page.locator("[data-uttu-apply]")).toHaveText("Prendre l’idée d’Uttu");
  await uniqueButtonLabels(page);
  await page.locator("[data-rep3d-advanced]").click();
  await expect(page.locator("[data-rep3d-numbers]")).toBeVisible();
  await expect(page.locator("[data-rep3d-new-shot]")).toHaveCount(0);
  await expect(page.locator("[data-rep3d-blocked]")).toBeVisible();
  await expect(page.locator("[data-rep3d-key]")).toHaveText("Garder cette position de caméra");
  await expect(page.locator("[data-rep3d-capture]")).toHaveText("Ensuite : crée le décor");
  await tall(page, ["[data-framing=large]", "[data-framing=moyen]", "[data-framing=sol]", "[data-rep3d-credits]", "[data-rep3d-capture]", "[data-rep3d-lead]", "[data-rep3d-key]", "[data-cam=heading]", "[data-move=pan]", "[data-move=dutch]", "[data-rep3d-export]", "[data-uttu-apply]", "[data-uttu-later]", "[data-ease=easeInOut]", "[data-rep3d-advanced]", "[data-rep3d-intro-dismiss]"]);
  if (info.project.name === "desktop") await stageMeetsMoves(page);
  await expect(page.locator("[data-rep3d-numbers] input")).toHaveCount(6);
  await expect(page.locator("[data-framing=moyen]")).toHaveAttribute("aria-pressed", "true");
  const height = page.locator("[data-cam=height]");
  await height.fill("0");
  await height.blur();
  await expect(sheet).toHaveAttribute("data-rep3d-clearance", "ground");
  await expect(page.locator("[data-rep3d-capture]")).toBeDisabled();
  await page.locator("[data-framing=moyen]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-clearance", "clear");

  // Credits sit behind ©; Escape shuts the card first, then the sheet.
  await page.locator("[data-rep3d-credits]").click();
  const credit = page.locator("[data-rep3d-credit]");
  await expect(credit).toContainText("© contributeurs OpenStreetMap");
  await expect(credit).toContainText("OpenFreeMap");
  await expect(credit).toContainText("Terrain Tiles");
  await expect(credit).toContainText("swissBUILDINGS3D 3.0 © swisstopo");
  await expect(credit).not.toContainText(/google/i);
  await page.keyboard.press("Escape");
  await expect(credit).toBeHidden();
  await expect(sheet).toBeVisible();

  // « Fais glisser pour tourner » is true: one plain drag turns the view.
  const canvas = page.locator(".u-rep3d-canvas");
  const angle = async (name: "heading" | "pitch") => Number(await sheet.getAttribute(`data-rep3d-${name}`));
  // Les rangées moment et saison allongent l'écran. Après ©, le centre géométrique
  // de la vue passe sous l'en-tête : on glisse un point qui est vraiment sur l'image.
  await canvas.evaluate(el => el.scrollIntoView({ block: "center", inline: "center" }));
  const box = await canvas.boundingBox();
  const header = await page.locator(".u-rv-top").boundingBox();
  const viewH = page.viewportSize()!.height;
  const top = Math.max(box!.y, (header ? header.y + header.height : 0) + 12);
  const bottom = Math.min(box!.y + box!.height, viewH - 12);
  const cx = box!.x + box!.width / 2, cy = top + Math.max(0, bottom - top) / 2;
  const start = await angle("heading");
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 120, cy, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => angle("heading")).not.toBe(start);
  await expect(page.locator("[data-rep3d-hint]")).toHaveCount(0);

  // Two fingers: a twist only turns, a vertical drag only tilts.
  const fingers = async (from: [number, number][], to: [number, number][]) => {
    await canvas.evaluate((el, { from, to }) => {
      const b = el.getBoundingClientRect();
      const fire = (type: string, id: number, x: number, y: number) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", isPrimary: id === 11, clientX: b.left + x, clientY: b.top + y, bubbles: true, cancelable: true }));
      const original = el.setPointerCapture.bind(el);
      el.setPointerCapture = (id: number) => { try { original(id); } catch { /* synthetic pointer */ } };
      const release = el.releasePointerCapture.bind(el);
      el.releasePointerCapture = (id: number) => { try { release(id); } catch { /* synthetic pointer */ } };
      from.forEach(([x, y], i) => fire("pointerdown", 11 + i, x, y));
      for (let step = 1; step <= 10; step += 1) to.forEach(([x, y], i) => fire("pointermove", 11 + i, from[i][0] + (x - from[i][0]) * step / 10, from[i][1] + (y - from[i][1]) * step / 10));
      to.forEach(([x, y], i) => fire("pointerup", 11 + i, x, y));
    }, { from, to });
  };
  const w = box!.width / 2, h = box!.height / 2;
  const before = { cap: await angle("heading"), tilt: await angle("pitch") };
  const r = 60, a = 30 * Math.PI / 180;
  await fingers([[w - r, h], [w + r, h]], [[w - r * Math.cos(a), h + r * Math.sin(a)], [w + r * Math.cos(a), h - r * Math.sin(a)]]);
  await expect.poll(() => angle("heading")).not.toBe(before.cap);
  const turned = { cap: await angle("heading"), tilt: await angle("pitch") };
  expect(Math.abs(turned.tilt - before.tilt)).toBeLessThanOrEqual(1);
  await fingers([[w - 50, h + 40], [w + 50, h + 40]], [[w - 50, h - 30], [w + 50, h - 30]]);
  await expect.poll(() => angle("pitch")).not.toBe(turned.tilt);
  expect(Math.abs((((await angle("heading")) - turned.cap + 540) % 360) - 180)).toBeLessThanOrEqual(1);

  // Three heights. « Au sol » stands above head height and looks almost level.
  await page.locator("[data-framing=sol]").click();
  await expect(sheet).toHaveAttribute("data-street", "1");
  await expect(page.locator("[data-framing=sol]")).toHaveAttribute("aria-pressed", "true");
  expect(await sheet.getAttribute("data-rep3d-height").then(Number)).toBeGreaterThan(3);
  expect(Math.abs(await angle("pitch"))).toBeLessThanOrEqual(12);
  await page.locator("[data-framing=large]").click();
  await expect(sheet).toHaveAttribute("data-street", "0");
  await page.locator("[data-framing=moyen]").click();

  await page.locator("[data-rep3d-capture]").click();
  // Screen 3: no street photo here, and none is needed: view + place go straight to the décor.
  await expect(sheet).toHaveAttribute("data-rep3d-step", "3", { timeout: 20_000 });
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Crée ton décor");
  await expect(page.locator("[data-capture-done] img")).toHaveCount(1);
  await expect(page.locator("[data-rep3d-refs]")).toHaveAttribute("data-rep3d-refs", "0");
  await expect(page.locator("[data-rep3d-direct]")).toHaveText("Ton décor suit ta vue et ce lieu.");
  await expect(page.locator("[data-rep3d-tags] li").first()).toHaveText("Lausanne");
  await expect(page.locator("[data-rep3d-create]")).toBeEnabled();
  await expect(page.locator("[data-rep3d-create]")).toHaveText("Créer le décor · ≈ 13 crédits estimés · Abonnement Cloud + crédits");
  // « Affiner » (facultatif): your words and photos of the place, side by side, usable together.
  await expect(page.locator("[data-rep3d-refine] h2")).toContainText("Affiner");
  await expect(page.locator("[data-rep3d-refine] h2")).toContainText("facultatif");
  await expect(page.getByLabel("Décris ce que tu veux")).toHaveValue("");
  await expect(page.locator("[data-rep3d-idea]")).toHaveText(["Coucher de soleil", "Sous la neige", "Brume du matin"]);
  await expect(page.locator("[data-rep3d-change-photos]")).toContainText("Ajouter des photos du lieu");
  // « Ajouter des photos du lieu »: import first, no old décor and no 3D capture in the list.
  await page.locator("[data-rep3d-change-photos]").click();
  const picker = page.locator("[data-rep3d-picker]");
  await expect(picker.locator("li").first().locator("[data-rep3d-pick=import]")).toHaveCount(1);
  await expect(picker.locator("[data-rep3d-pool]")).toHaveCount(0);
  await expect(picker.locator("[data-rep3d-rue=none]")).toBeVisible();
  await page.locator("[data-rep3d-pick-ok]").click();
  // Options stay shut; no « bientôt » control inside (nothing is offered that does not work).
  await expect(page.locator("[data-rep3d-name]")).toBeHidden();
  await page.locator("[data-rep3d-more] > summary").click();
  await expect(page.locator("[data-rep3d-name]")).toHaveValue("Place d'essai");
  await expect(page.locator("[data-strict=strict]")).toHaveCount(0);
  await expect(sheet).not.toContainText("bientôt");
  await tall(page, ["[data-rep3d-change-photos]", "[data-ambiance=nuit]", "[data-rep3d-more] > summary", "[data-rep3d-lead]"]);
  // ← goes back one screen, × closes.
  await page.locator("[data-rep3d-lead=back]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "2");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();

  // The view is a free capture, filed as a place.
  await expect(page.locator("[data-repere-2d], .maplibregl-canvas, [data-creer-decor]")).toHaveCount(0);
  // Back on the « Repérer un lieu » tool page (DÉCOR is retired, PR B).
  await expect(page.locator("[data-reperage-tool]")).toHaveCount(1);
  expect(outside).toEqual([]);
});

test("repérage 3D sans WebGL : un message clair, pas d'écran noir", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind.includes("webgl")) return null;
      return (original as (...a: unknown[]) => unknown).call(this, kind, ...args);
    } as typeof original;
  });
  await offline(page);
  const sheet = await openSheet(page);
  // Coordinates never reach the geocoder.
  await find(page, "46.5206, 6.6326");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "nogl");
  await expect(sheet.getByRole("alert")).toContainText("n’affiche pas la 3D");
  await expect(page.locator("[data-rep3d-capture]")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("repérage 3D : géocodeur limité, réponse calme et nouvel essai", async ({ page }) => {
  await offline(page);
  await page.route("**/photon.komoot.io/api/**", route => route.fulfill({ status: 429, body: "", headers: { "access-control-allow-origin": "*" } }));
  const sheet = await openSheet(page);
  await find(page, "Tokyo");
  await expect(page.locator("[data-rep3d-search-note]")).toBeVisible();
  // Nothing found: the place-file import shows up next to the note, not before.
  await expect(page.locator("[data-rep3d-file]")).toBeVisible();
  await find(page, "40.758, -73.9855");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
});

// Step 3 with Comfy simulated: nothing leaves the machine and nothing is spent.
async function fakeComfy(page: Page, cloud = true) {
  const graphs: Record<string, { class_type: string; inputs: Record<string, unknown> }>[] = [];
  const uploads: string[] = [];
  await page.addInitScript(() => localStorage.setItem("u-ttu-rendu", JSON.stringify({ mode: "key", key: "audit-fake-key-0123456789" })));
  await page.route(/\/api\/user$/, route => route.fulfill({ json: { id: "reperage" } }));
  await page.route(/\/api\/billing\/usage\/timeseries|customers\/balance/, route => route.fulfill({ json: { summary: { balance: { amount_micros: 500_000_000 } } } }));
  const checks: string[] = [];
  await page.route("**/api/router/customers/cloud-subscription-status", route => {
    checks.push(route.request().method());
    return route.fulfill({ json: { is_active: cloud } });
  });
  await page.route(/\/api\/upload\/image$/, route => {
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    uploads.push(/filename="([^"]+)"/.exec(body)?.[1] ?? "?");
    return route.fulfill({ json: { name: `entree-${uploads.length}.png` } });
  });
  await page.route(/\/api\/prompt$/, route => {
    graphs.push(route.request().postDataJSON()?.prompt ?? {});
    return route.fulfill({ json: { prompt_id: `cadre-job-${graphs.length}`, node_errors: {} } });
  });
  await page.route(/\/api\/job\/[^/]+\/status$/, route => route.fulfill({ json: { status: "success" } }));
  await page.route(/\/api\/jobs\/[^/?]+$/, route => route.fulfill({ json: { status: "success", outputs: { r0_save: { images: [{ filename: "cadre.webp", subfolder: "", type: "output" }] } } } }));
  await page.route(/\/api\/view\?/, route => route.fulfill({ contentType: "image/webp", body: readFileSync("public/exemples/reperage/sf-exemple.webp") }));
  return { graphs, uploads, checks };
}

// « Créer le décor » runs on Comfy Cloud GPUs: the step says so, and an account without an active
// Cloud subscription is told before anything is sent (no 402, nothing uploaded, nothing spent).
test("créer le décor sans abonnement Comfy Cloud : dit avant, rien n'est envoyé", async ({ page }) => {
  await offline(page);
  const comfy = await fakeComfy(page, false);
  const sheet = await openSheet(page);
  await find(page, "Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await page.locator("[data-rep3d-capture]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "3", { timeout: 20_000 });
  await expect(page.locator("[data-rep3d-runs]")).toHaveText("Abonnement Cloud + crédits");
  await page.locator("[data-rep3d-create]").click();
  await expect(page.locator("[data-rep3d-ask-why=cloud]")).toContainText("abonnement Comfy Cloud actif en plus des crédits");
  await expect(page.locator("[data-rep3d-yes]")).toHaveCount(0);
  expect(comfy.checks).toEqual(["GET"]);
  expect(comfy.graphs).toHaveLength(0);
  expect(comfy.uploads).toHaveLength(0);
});

test("crée ton décor en direct : vue + lieu, sans photo, ≈ 13 crédits, un seul rendu Nano Banana 2.1 avec le contexte", async ({ page }) => {
  const outside = await offline(page);
  const comfy = await fakeComfy(page);
  const sheet = await openSheet(page);
  await find(page, "Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await page.locator("[data-framing=sol]").click();
  // The light of the shoot: a winter evening moves the 3D sun and reaches the décor's text.
  await page.locator("[data-saison=hiver]").click();
  await page.locator("[data-moment=soir]").click();
  await expect(page.locator("[data-saison=hiver]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-moment=soir]")).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-rep3d-capture]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "3", { timeout: 20_000 });
  const create = page.locator("[data-rep3d-create]");
  await expect(create).toHaveText("Créer le décor · ≈ 13 crédits estimés · Abonnement Cloud + crédits");
  await expect(page.locator("[data-rep3d-tags] li")).toHaveCount(await page.locator("[data-rep3d-tags] li").count());
  expect(await page.locator("[data-rep3d-tags] li").count()).toBeGreaterThanOrEqual(1);
  expect(await page.locator("[data-rep3d-tags] li").count()).toBeLessThanOrEqual(3);
  await page.locator("[data-rep3d-more] > summary").click();
  await expect(page.locator("[data-ambiance=photos]")).toHaveText("Lumière du jour");
  await tall(page, ["[data-rep3d-create]", "[data-rep3d-change-photos]", "[data-rep3d-idea=neige]", "[data-rep3d-wish]"]);
  // Your words, alone or with an idea: the quote does not move.
  await page.locator("[data-rep3d-wish]").fill("Fin d’après-midi d’automne");
  await page.locator("[data-rep3d-idea=neige]").click();
  await expect(page.locator("[data-rep3d-wish]")).toHaveValue("Fin d’après-midi d’automne, sous la neige");
  await expect(page.locator("[data-rep3d-idea=neige]")).toHaveAttribute("aria-pressed", "true");
  await page.locator("[data-rep3d-idea=brume]").click();
  await page.locator("[data-rep3d-idea=brume]").click();
  await expect(page.locator("[data-rep3d-wish]")).toHaveValue("Fin d’après-midi d’automne, sous la neige");
  await expect(create).toHaveText("Créer le décor · ≈ 13 crédits estimés · Abonnement Cloud + crédits");
  await create.click();
  await expect(page.locator("[data-rep3d-quote]")).toHaveText("≈ 13 crédits estimés, 18 crédits au plus. Environ 20 secondes.");
  await expect(page.locator("[data-rep3d-billing]")).toHaveText("Abonnement Cloud + crédits");
  await page.locator("[data-rep3d-yes]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "4", { timeout: 30_000 });
  expect(comfy.graphs).toHaveLength(1);
  const loads = Object.entries(comfy.graphs[0]).filter(([, node]) => node.class_type === "LoadImage");
  expect(loads).toHaveLength(1);
  // The colour view is the reference Nano Banana 2.1 keeps. No depth map, no Stability Structure.
  expect(comfy.uploads).toEqual(["uttu-cadre-3d.png"]);
  expect(JSON.stringify(comfy.graphs[0])).not.toMatch(/lotus|control-structure|model_provider|fal/i);
  const nano = Object.values(comfy.graphs[0]).find(node => node.class_type === "GeminiNanoBanana2V2");
  expect(nano?.inputs.model).toBe("Gemini Nano Banana 2.1");
  const text = String(nano?.inputs.prompt ?? "");
  expect(text).toContain("Place d'essai, Lausanne, Suisse, as it really looks.");
  expect(text).toMatch(/Seen from (about \d+ m above the ground|street level at eye height)/);
  expect(text).not.toMatch(/camera|lens/);
  expect(text).not.toContain("image 2");
  expect(text).toContain("Fin d’après-midi d’automne, sous la neige.");
  expect(text).toContain("Winter, in pale winter light and colours.");
  expect(text).not.toContain("Natural daylight");
  expect(text.split("\n").at(-1)).toBe("A deserted place; walls and shopfronts are blank, without lettering.");
  expect(outside.filter(url => !/\/api\//.test(url))).toEqual([]);
});

test("affiner avec des photos et un texte : auto-sélection 360° + rues, devis flat, vue 3D en structure et photos en style, puis un plan", async ({ page }) => {
  const outside = await offline(page);
  await streetPhotos(page);
  const comfy = await fakeComfy(page);
  const sheet = await openSheet(page);
  await find(page, "Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await page.locator("[data-rep3d-capture]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "3", { timeout: 20_000 });

  // Auto-pick: 360° of the spot + up to 2 diversified street photos (CADRE_PHOTOS_MAX = 3). The quote stays flat ≈ 13.
  const refs = page.locator("[data-rep3d-refs]");
  await expect(refs).toHaveAttribute("data-rep3d-refs", "3", { timeout: 20_000 });
  const rule = page.locator("[data-rep3d-photos-rule]");
  await expect(rule).toHaveText("Les photos donnent l’apparence ; la 3D garde le cadrage.");
  const ruleBox = await rule.boundingBox();
  expect(ruleBox && ruleBox.x >= 0 && ruleBox.x + ruleBox.width <= page.viewportSize()!.width).toBe(true);
  if (process.env.UTTU_SHOTS) await page.locator("[data-rep3d-photos-card]").screenshot({ path: `${process.env.UTTU_SHOTS}/photos-card-${page.viewportSize()!.width}x${page.viewportSize()!.height}.png` });
  const create = page.locator("[data-rep3d-create]");
  await expect(create).toHaveText("Créer le décor · ≈ 13 crédits estimés · Abonnement Cloud + crédits");

  // « Ajouter des photos du lieu »: pool shows the 360° and the open photos; three already pressed.
  await page.locator("[data-rep3d-change-photos]").click();
  const picker = page.locator("[data-rep3d-picker]");
  await expect(picker.locator("[data-rep3d-pool=rue]")).toHaveCount(4);
  await expect(picker.locator("[data-rep3d-pool][aria-pressed=true]")).toHaveCount(3);
  await expect(picker.locator("[data-rep3d-pool=pano][aria-pressed=true]")).toHaveCount(1);
  await expect(picker.locator(".u-rv-pk-dist").first()).toHaveText(/^\d+ m$/);
  await expect(picker.locator("[data-rep3d-pk-credit]").first()).toContainText("Ada Rue");
  await expect(picker.locator("[data-rep3d-pano]")).toBeVisible();
  await picker.locator("[data-rep3d-pano]").click();
  await expect(page.locator("[data-rep3d-pano-card]")).toBeVisible();
  await tall(page, ["[data-rep3d-pano-other]", "[data-rep3d-pano-keep]"]);
  await page.locator("[data-rep3d-pano-keep]").click();
  await expect(picker).toBeVisible();
  await expect(picker.locator("[data-rep3d-pool][aria-pressed=true]")).toHaveCount(3);
  await expect(create).toContainText("≈ 13 crédits estimés");
  // Swap one auto-picked street photo for an import to exercise the file pick path.
  await picker.locator("[data-rep3d-pool=rue][aria-pressed=true]").first().click();
  await expect(picker.locator("[data-rep3d-pool][aria-pressed=true]")).toHaveCount(2);
  await picker.locator("[data-rep3d-pick=import] input[type=file]").setInputFiles("public/exemples/reperage/sf-rue.webp");
  await expect(picker.locator("[data-rep3d-pool][aria-pressed=true]")).toHaveCount(3);
  await expect(picker.locator("[data-rep3d-pool=rue]").nth(3)).toBeDisabled();
  await expect(page.locator("[data-rep3d-pick-ok]")).toHaveText("Ajouter 3 photos");
  await tall(page, ["[data-rep3d-pool=rue]", "[data-rep3d-pick=import]", "[data-rep3d-pick-ok]", "[data-rep3d-pano]"]);
  await page.locator("[data-rep3d-pick-ok]").click();
  await expect(picker).toBeHidden();
  await expect(refs).toContainText("3 photos du lieu");
  await expect(create).toContainText("≈ 13 crédits estimés");

  // Street photo credits stay one tap away.
  await page.locator("[data-rv-screen='3'] .u-rv-copy").click();
  await expect(page.locator("[data-rep3d-rue-credit]")).toContainText("Ada Rue");
  await expect(page.locator("[data-rep3d-rue-credit]")).toContainText("CC-BY-SA-4.0");
  await page.keyboard.press("Escape");

  await page.locator("[data-rep3d-more] > summary").click();
  await page.locator("[data-ambiance=nuit]").click();
  await page.locator("[data-rep3d-name]").fill("Saint-François nuit");
  await page.locator("[data-rep3d-wish]").fill("Pavés mouillés");
  await expect(create).toContainText("≈ 13 crédits estimés");
  expect(comfy.graphs).toHaveLength(0);

  // Confirmation in plain words, then one Nano Banana 2.1 pass on the colour view.
  await create.click();
  await expect(page.locator("[data-rep3d-quote]")).toHaveText("≈ 13 crédits estimés, 18 crédits au plus. Environ 20 secondes.");
  await expect(page.locator("[data-rep3d-billing]")).toHaveText("Abonnement Cloud + crédits");
  await page.locator("[data-rep3d-yes]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "4", { timeout: 30_000 });
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("Ton décor est prêt");
  await expect(page.locator("[data-rep3d-saved]")).toHaveText("Il est enregistré dans tes décors.");
  await expect(page.locator("[data-rep3d-made] img")).toBeVisible();
  // Above HD: the catalogue's Enlarge, with the décor handed over and its estimate on the label.
  await expect(page.locator("[data-rep3d-size]")).toHaveText("Le décor sort en 1024 × 576. Pour le livrer au-dessus de la HD, agrandis-le en 2K sans rien refaire :");
  const enlarge = page.locator("[data-rep3d-made] [data-suite-item=suite-finaliser-image]");
  await expect(enlarge).toHaveAttribute("href", /#outils\/ret-finaliser$/);
  await expect(enlarge.locator(".u-suite-cost")).toHaveText("≈ 2 crédits estimés");
  await expect(page.locator("[data-rep3d-made] [data-suite-item]")).toHaveCount(1);
  await expect(page.locator("[data-rep3d-to-prise]")).toHaveText("Utiliser dans un plan");
  await expect(page.locator("[data-rep3d-again]")).toHaveText("Refaire");
  await tall(page, ["[data-rep3d-to-prise]", "[data-rep3d-again]"]);

  expect(comfy.graphs).toHaveLength(1);
  const graph = comfy.graphs[0];
  const loads = Object.entries(graph).filter(([, node]) => node.class_type === "LoadImage");
  // The colour view first, then the three photos, all on Nano Banana 2.1.
  expect(loads).toHaveLength(4);
  expect(loads[0][1].inputs.image).toBe("entree-1.png");
  expect(comfy.uploads).toEqual(["uttu-cadre-3d.png", "uttu-lieu-1.jpg", "uttu-lieu-2.jpg", "uttu-lieu-3.jpg"]);
  expect(JSON.stringify(graph)).not.toMatch(/lotus|control-structure|model_provider/i);
  const nano = Object.values(graph).find(node => node.class_type === "GeminiNanoBanana2V2");
  expect(nano?.inputs.model).toBe("Gemini Nano Banana 2.1");
  expect(nano?.inputs["model.images.image_1"]).toEqual([loads[0][0], 0]);
  const text = String(nano?.inputs.prompt ?? "");
  expect(text).toContain("Materials, colours and light as in the reference photos of this place.");
  expect(text).not.toContain("image 2");
  expect(text).toContain("Night");
  expect(text).toContain("Pavés mouillés.");

  // Fiche lieu: the next décor of this place starts from the same seed, ambiance, wish and photos.
  await page.locator("[data-rep3d-again]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "3");
  await expect(page.locator("[data-rep3d-fiche]")).toHaveAttribute("data-rep3d-fiche", "on");
  await expect(page.locator("[data-rep3d-fiche] .u-rv-note")).toContainText("Fiche du lieu : ce lieu a déjà un décor (« Saint-François nuit »).");
  await expect(page.locator("[data-rep3d-fiche-keep]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-rep3d-wish]")).toHaveValue("Pavés mouillés");
  await create.click();
  await page.locator("[data-rep3d-yes]").click();
  await expect(sheet).toHaveAttribute("data-rep3d-step", "4", { timeout: 30_000 });
  expect(comfy.graphs).toHaveLength(2);
  const seedOf = (g: typeof graph) => Object.values(g).find(node => node.class_type === "GeminiNanoBanana2V2")?.inputs.seed;
  expect(typeof seedOf(comfy.graphs[0])).toBe("number");
  expect(seedOf(comfy.graphs[1])).toBe(seedOf(comfy.graphs[0]));
  // The imported file is not kept on the fiche. The next décor keeps the open street and 360° photos, the night and the wish.
  const loadsAgain = Object.entries(comfy.graphs[1]).filter(([, node]) => node.class_type === "LoadImage");
  expect(loadsAgain.length).toBe(loads.length - 1);
  const again = Object.values(comfy.graphs[1]).find(node => node.class_type === "GeminiNanoBanana2V2");
  const againText = String(again?.inputs.prompt ?? "");
  expect(againText).toContain("Night");
  expect(againText).toContain("Pavés mouillés.");

  // « Utiliser dans un plan » closes the sheet with the new décor already chosen.
  await page.locator("[data-rep3d-to-prise]").click();
  await expect(sheet).toBeHidden();
  expect(outside.filter(url => !/\/api\//.test(url))).toEqual([]);
});

test("six parts stay inside the screen at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await offline(page);
  const sheet = await openSheet(page);
  await find(page, "Place d'essai");
  await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
  await expect(page.locator("[data-shot]")).toHaveCount(0);
  await expect(page.locator("[data-rep3d-new-shot]")).toHaveCount(0);
  await page.locator("[data-move=pan]").click();
  await page.locator("[data-move-apply]").click();
  await expect(page.locator("[data-shot]")).toHaveCount(1);
  await expect(page.locator(".u-rv-tl-ruler")).toContainText("2,5");
  const add = page.locator("[data-rep3d-new-shot]");
  const addBox = await add.boundingBox();
  expect(addBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  for (let n = 2; n <= 6; n += 1) {
    await add.click();
    await expect(page.locator("[data-shot]")).toHaveCount(n);
  }
  await expect(add).toBeDisabled();
  const fit = await page.evaluate(() => {
    const main = document.querySelector("main.u-rv-body");
    return {
      doc: document.documentElement.scrollWidth,
      inner: window.innerWidth,
      mainScroll: main instanceof HTMLElement ? main.scrollWidth : 0,
      mainClient: main instanceof HTMLElement ? main.clientWidth : 0,
    };
  });
  expect(fit.doc).toBeLessThanOrEqual(fit.inner);
  expect(fit.mainScroll).toBeLessThanOrEqual(fit.mainClient);
  const segment = await page.locator("[data-shot]").first().boundingBox();
  expect(segment?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test.describe("english camera step", () => {
  test.use({
    locale: "en-GB",
    storageState: {
      cookies: [{ name: "u-ttu-locale", value: "en", domain: "127.0.0.1", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }],
      origins: [{ origin: "http://127.0.0.1:3000", localStorage: [{ name: "u-ttu-locale", value: "en" }] }],
    },
  });

  test("moves are on the first screen and no two buttons share a label", async ({ page }, info) => {
    await offline(page);
    await page.goto("/studio#outils/reperage");
    await page.locator("[data-rep3d-open]").click();
    const sheet = page.getByRole("dialog", { name: "A real place as your set" });
    await expect(sheet).toBeVisible();
    const search = sheet.getByRole("searchbox", { name: "An address, a square, a city" });
    await search.fill("Place d'essai");
    await search.press("Enter");
    await expect(sheet).toHaveAttribute("data-rep3d-state", "ready", { timeout: 20_000 });
    await expect(sheet).toHaveAttribute("data-rep3d-step", "2");
    const moves = await page.locator(".u-rv-moves").boundingBox();
    const stageBox = await page.locator(".u-rv-stage").boundingBox();
    const moveBox = await page.locator("[data-move=pan]").boundingBox();
    const foot = await page.locator(".u-rv-foot").boundingBox();
    expect(moves && stageBox && moveBox && foot).toBeTruthy();
    if (info.project.name === "desktop") {
      expect(moves!.y).toBeGreaterThanOrEqual(0);
      expect(moves!.y + moves!.height).toBeLessThanOrEqual(800);
      expect(moves!.y + moves!.height).toBeLessThanOrEqual(foot!.y);
      expect(moveBox!.x).toBeGreaterThan(stageBox!.x + stageBox!.width * 0.45);
      await chipsClearOfFooter(page);
      await stageMeetsMoves(page);
    } else {
      expect(moveBox!.y).toBeGreaterThan(stageBox!.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await expect(page.locator("[data-rep3d-key]")).toHaveText("Save this camera spot");
    await expect(page.locator("[data-rep3d-capture]")).toHaveText("Next: create the set");
    await page.locator("[data-move=pan]").click();
    await expect(page.locator("[data-move-apply]")).toHaveText("Apply this move");
    await expect(page.locator("[data-uttu-apply]")).toHaveText("Use Uttu's idea");
    await uniqueButtonLabels(page);
  });
});

async function controlsClearFooter(page: Page, label: string) {
  const foot = page.locator(".u-rv-foot");
  const targets = page.locator(".u-rv-body").locator("button, input, summary, video");
  const count = await targets.count();
  for (let i = 0; i < count; i += 1) {
    const el = targets.nth(i);
    if (!(await el.isVisible())) continue;
    await el.evaluate(node => node.scrollIntoView({ block: "nearest", inline: "nearest" }));
    const box = await el.boundingBox();
    const footBox = await foot.boundingBox();
    const name = await el.evaluate(node => (node.getAttribute("data-move") || node.getAttribute("data-moment") || node.getAttribute("data-saison") || node.getAttribute("data-rep3d-advanced") || `${node.tagName} ${(node.textContent || "").replace(/\s+/g, " ").trim()}`).slice(0, 60));
    expect(box, `${label} ${name}`).toBeTruthy();
    expect(footBox, `${label} ${name}`).toBeTruthy();
    expect(box!.y + box!.height, `${label} ${name}`).toBeLessThanOrEqual((footBox!.y) + 0.5);
  }
}

async function footerPad(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector(".u-rv-body");
    const foot = document.querySelector(".u-rv-foot");
    if (!(body instanceof HTMLElement) || !(foot instanceof HTMLElement)) return null;
    return { pad: Number.parseFloat(getComputedStyle(body).paddingBottom), foot: foot.getBoundingClientRect().height };
  });
}

function footerLocales() {
  return [
    { locale: "fr" as const, dialog: "Un vrai lieu en décor", search: "Une adresse, une place, une ville" },
    { locale: "en" as const, dialog: "A real place as your set", search: "An address, a square, a city" },
  ];
}

for (const copy of footerLocales()) {
  test.describe(`footer clearance ${copy.locale}`, () => {
    if (copy.locale === "en") {
      test.use({
        locale: "en-GB",
        storageState: {
          cookies: [{ name: "u-ttu-locale", value: "en", domain: "127.0.0.1", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }],
          origins: [{ origin: "http://127.0.0.1:3000", localStorage: [{ name: "u-ttu-locale", value: "en" }] }],
        },
      });
    }

    test("controls and the guide stay above the footer", async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "this test sets 390, 1024 and 1280 itself");
      test.setTimeout(600_000);
      await offline(page);
      const viewports = [
        { width: 360, height: 740 },
        { width: 390, height: 844 },
        { width: 1024, height: 800 },
        { width: 1280, height: 800 },
      ];
      for (const { width, height } of viewports) {
        await page.setViewportSize({ width, height });
        await page.goto(`/studio?camera=${width}x${height}#outils/reperage`);
        await page.locator("[data-rep3d-open]").click();
        const sheet = page.getByRole("dialog", { name: copy.dialog });
        await expect(sheet).toBeVisible();
        const search = sheet.getByRole("searchbox", { name: copy.search });
        await search.fill("Place d'essai");
        await search.press("Enter");
        await expect(sheet).toHaveAttribute("data-rep3d-step", "2", { timeout: 20_000 });
        await page.locator(".u-rv-body").evaluate(el => { el.scrollTop = 0; });
        const label = `${copy.locale} ${width}`;
        const measured = await footerPad(page);
        expect(measured, label).toBeTruthy();
        expect(measured!.pad, label).toBeGreaterThanOrEqual(measured!.foot + 16 - 0.5);
        await expect(page.locator("[data-rep3d-capture]")).toHaveClass(/u-rv-secondary/);
        await controlsClearFooter(page, `${label} intro`);
        if (width === 390) {
          await page.locator("[data-saison]").last().evaluate(node => node.scrollIntoView({ block: "nearest" }));
          await page.screenshot({ path: `docs/preuves/camera-craft-390-${copy.locale}-seasons.png`, animations: "disabled" });
        }
        await page.locator("[data-rep3d-intro-dismiss]").click();
        await expect(page.locator("[data-rep3d-intro]")).toHaveCount(0);
        await controlsClearFooter(page, `${label} dismissed`);
        await page.locator("[data-move=pan]").click();
        await expect(page.locator("[data-move-apply]")).toBeVisible();
        if (width >= 1024) {
          await expect.poll(async () => {
            const apply = await page.locator("[data-move-apply]").boundingBox();
            const foot = await page.locator(".u-rv-foot").boundingBox();
            const scroller = await page.locator(".u-rv-body").boundingBox();
            return Boolean(apply && foot && scroller && apply.y >= scroller.y && apply.y + apply.height < foot.y);
          }, { timeout: 4_000 }).toBe(true);
          await page.screenshot({ path: `docs/preuves/camera-craft-${width}-${copy.locale}-move-clear.png`, animations: "disabled" });
        }
        await controlsClearFooter(page, `${label} move`);
        await page.locator("[data-move-apply]").click();
        await page.locator("[data-rep3d-export]").click();
        await page.locator("[data-rep3d-next]").waitFor({ timeout: 150_000 });
        await expect.poll(async () => {
          const video = await page.locator("[data-rep3d-guide] video").boundingBox();
          const foot = await page.locator(".u-rv-foot").boundingBox();
          const scroller = await page.locator(".u-rv-body").boundingBox();
          return Boolean(video && foot && scroller && video.height >= 100 && video.y >= scroller.y && video.y + video.height < foot.y);
        }, { timeout: 8_000 }).toBe(true);
        const result = await page.locator("[data-rep3d-result]").boundingBox();
        expect(result, label).toBeTruthy();
        if (width >= 1024) expect(result!.x, label).toBeLessThan(160);
        await page.screenshot({ path: `docs/preuves/camera-craft-${width}-${copy.locale}-guide-clear.png`, animations: "disabled" });
        await controlsClearFooter(page, `${label} exported`);
        await expect(page.locator("[data-rep3d-capture]")).toHaveClass(/u-rv-primary/);
      }
    });
  });
}
