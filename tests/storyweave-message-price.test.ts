// The price printed for a message counts the extra direction read, and a greeting
// does not post that read. No Comfy call, no credit.
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { perMessageCeiling } from "../src/lib/agent/uttu-comfy.ts";
import { formatEstimate, setCreditLocale } from "../src/lib/credits.ts";
import { LANDING } from "../src/lib/landing/page-copy.ts";
import { agentCost, directionReadCredits, messageCredits } from "../src/lib/storyweave/cost.ts";
import { directionRouterCredits } from "../src/lib/storyweave/direction-router.ts";
import { runDirectionRead } from "../src/lib/storyweave/direction-read.ts";

const LANGS = ["en", "fr", "de", "es"] as const;

describe("the message price counts the direction read", () => {
  it("prints one figure on the home and on the quote", () => {
    const read = directionReadCredits();
    assert.equal(read, directionRouterCredits());
    // max_output_tokens × Router output rate, ceiled to a tenth. Real reads are 0.05–0.10.
    assert.equal(read, 0.2);
    assert.equal(perMessageCeiling(null), 0.4);
    assert.match(readFileSync("src/lib/storyweave/cost.ts", "utf8"), /directionRouterCredits\(\)/);
    const figure = messageCredits();
    assert.equal(figure, 0.6);
    for (const lang of LANGS) {
      const shown = lang === "en" ? figure.toFixed(1) : figure.toFixed(1).replace(".", ",");
      assert.match(LANDING[lang].uttuCost, new RegExp(shown.replace(".", "\\.")), lang);
      assert.match(LANDING[lang].uttuCost, /estim|geschätzt/i, lang);
      const home = JSON.parse(readFileSync(`messages/${lang}.json`, "utf8")) as { uttu: { perMessage: string } };
      assert.match(home.uttu.perMessage, /≈ #/, lang);
      assert.match(home.uttu.perMessage, /estim|geschätzt/i, lang);
      const board = JSON.parse(readFileSync(`messages/storyboard/${lang}.json`, "utf8")) as { storyweave: { estimatedLine: string } };
      assert.match(board.storyweave.estimatedLine, /^≈ \{n\}/, lang);
    }
    const quote = agentCost({ estimatedCredits: null, uncertaintyCredits: null, basis: "unavailable" }, 3);
    assert.equal(quote.kind, "estimated");
    if (quote.kind === "estimated") {
      assert.equal(quote.credits, figure);
      assert.equal(quote.ceiling, 3);
    }
    const measured = agentCost({ estimatedCredits: 1, uncertaintyCredits: 0, basis: "provider" }, 3);
    if (measured.kind === "estimated") assert.equal(measured.credits, 1.2);
    setCreditLocale("fr");
    assert.equal(formatEstimate(figure), "0,6");
    setCreditLocale("en");
    assert.equal(formatEstimate(figure), "0.6");
    assert.match(readFileSync("src/components/app/uttu-free.tsx", "utf8"), /messageCredits\(knowledge\)/);
    assert.match(readFileSync("src/components/storyweave/use-turn.ts", "utf8"), /agentCost\(/);
  });
});

describe("a greeting does not read direction", () => {
  it("« Salut Uttu » posts nothing, and a film line does", async () => {
    let calls = 0;
    const complete = async () => { calls += 1; return "read"; };
    for (const line of ["Salut Uttu", "Salut Uttu !", "Hello Uttu", "Who are you?", "Qui es-tu ?"]) {
      assert.equal(await runDirectionRead(line, true, complete), null, line);
    }
    assert.equal(calls, 0);
    assert.equal(await runDirectionRead("A quiet walk at night, one line at the gate.", false, complete), null);
    assert.equal(calls, 0);
    assert.equal(await runDirectionRead("A quiet walk at night, one line at the gate.", true, complete), "read");
    assert.equal(await runDirectionRead("Salut, ajoute un plan", true, complete), "read");
    assert.equal(calls, 2);
    const turn = readFileSync("src/components/storyweave/use-turn.ts", "utf8");
    assert.match(turn, /if \(readsDirection\(texte\)\)/);
    assert.match(turn, /runDirectionRead\(/);
  });
});
