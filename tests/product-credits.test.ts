import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCT_INSTRUCTION, creditQuote, creditRoute, productBody, routeForRun, seedreamEditCredits } from "../src/lib/router/catalog.ts";
import { TASKS } from "../src/lib/outils/tasks.ts";
import { outilParId } from "../src/lib/outils/catalogue.ts";
import { vignette } from "../src/lib/outils/vignettes.ts";

test("Photo produit has a credits-only option: Seedream 5.5 edit, the photo then the product", () => {
  const route = creditRoute("prod-seedream");
  assert.ok(route);
  assert.equal(route.model, "byteplus/seedream-5-5-261028");
  assert.equal(route.geste, "outil-prod-seedream");
  // Router even when the GPU queue is on: this option never needs a Cloud subscription.
  assert.equal(routeForRun("prod-seedream", true)?.tool, "prod-seedream");
  // Published Router list: 6.03 for the 1.5K still + 2.41 per input image.
  assert.deepEqual(creditQuote("prod-seedream"), seedreamEditCredits(2));
  assert.equal(seedreamEditCredits(2).credits, 10.85);
  assert.equal(outilParId("prod-seedream")?.paire, "produit");
  assert.equal(vignette("prod-seedream"), "/exemples/vignettes/product-swap.webp");
  const card = TASKS.find(task => task.id === "product");
  assert.equal(card?.options[0]?.card, "prod-seedream");
});

test("the body follows the published schema: image is an array of data URIs, prompt leads with the instruction", () => {
  const body = productBody({ prompt: "  on the  table ", aspect: "horizontal", image: "AAAA", mime: "image/png", image2: "BBBB", image2Mime: "image/webp" });
  assert.deepEqual(body.image, ["data:image/png;base64,AAAA", "data:image/webp;base64,BBBB"]);
  assert.equal(body.prompt, `${PRODUCT_INSTRUCTION} on the table`);
  assert.deepEqual({ size: body.size, response_format: body.response_format, output_format: body.output_format, watermark: body.watermark }, { size: "1.5K", response_format: "b64_json", output_format: "png", watermark: false });
  assert.equal(productBody({ prompt: "", aspect: "horizontal", image: "A", image2: "B" }).prompt, PRODUCT_INSTRUCTION);
});

test("three more image cards get a credits-only Seedream option, first in their card", async () => {
  const { SEEDREAM_JOBS, seedreamJobBody } = await import("../src/lib/router/catalog.ts");
  const cards: Record<string, string> = { color: "color-seedream", sheet: "sheet-seedream", thumb: "thumb-seedream" };
  for (const [task, tool] of Object.entries(cards)) {
    assert.equal(TASKS.find(item => item.id === task)?.options[0]?.card, tool, task);
    assert.equal(routeForRun(tool, true)?.model, "byteplus/seedream-5-5-261028", tool);
    assert.deepEqual(creditQuote(tool), seedreamEditCredits(1), tool);
    assert.ok(vignette(tool), tool);
  }
  const color = seedreamJobBody("color-seedream", { prompt: "pastel", aspect: "horizontal", image: "AAAA", mime: "image/png" });
  assert.equal(color.image, "data:image/png;base64,AAAA");
  assert.equal(color.prompt, `${SEEDREAM_JOBS["color-seedream"]} pastel`);
  // The thumbnail's words are its title, quoted, never more than 60 characters.
  const thumb = seedreamJobBody("thumb-seedream", { prompt: 'Le "quai" à minuit ' + "x".repeat(80), aspect: "horizontal", image: "A" });
  assert.match(String(thumb.prompt), /The title "Le 'quai' à minuit x+" in large, bold, readable letters\.$/);
  assert.ok(!String(thumb.prompt).includes("x".repeat(61)));
  assert.equal(seedreamJobBody("sheet-seedream", { prompt: "", aspect: "horizontal", image: "A" }).prompt, SEEDREAM_JOBS["sheet-seedream"]);
});
