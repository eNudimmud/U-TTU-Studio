import test from "node:test";
import assert from "node:assert/strict";
import { WORKFLOWS } from "../src/lib/workflow-import/catalog.gen.ts";
import { workflowQuote } from "../src/lib/workflow-import/quote.ts";

// Audit 22.11 P1-3: an « Images » field that reaches no node only changed the quote, never the result.
test("no imported tool shows an image count that its graph cannot make", () => {
  for (const item of WORKFLOWS) {
    const field = item.inputs.find(input => input.key === "images");
    if (!field) continue;
    assert.ok((item.slots ?? []).some(slot => slot.key === "images"), `${item.id}: « images » reaches no node`);
  }
});

test("the seven tools that make one picture are quoted for one picture", () => {
  const one = { "contact-sheet": 26, "contact-step-1": 61, "product-swap": 34, "product-in-hand": 34, "color-line-art": 34, thumbnail: 26, "script-to-shots": 323 } as const;
  for (const [id, credits] of Object.entries(one)) {
    const item = WORKFLOWS.find(entry => entry.id === id);
    assert.ok(item, id);
    assert.equal(workflowQuote(item!)?.credits, credits, id);
  }
});
