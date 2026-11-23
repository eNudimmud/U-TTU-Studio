// The price printed for a message counts the extra direction read, and a greeting
// does not post that read. No Comfy call, no credit.
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHARS_PER_TOKEN, MAX_OUTPUT_TOKENS, creditsFor, perMessageCeiling } from "../src/lib/agent/uttu-comfy.ts";
import { formatEstimate, setCreditLocale } from "../src/lib/credits.ts";
import { LANDING } from "../src/lib/landing/page-copy.ts";
import { agentCost, directionReadCredits, messageCredits } from "../src/lib/storyweave/cost.ts";
import { DIRECTION_SYSTEM } from "../src/lib/storyweave/direction-schema.ts";
import { directionRouterBody, directionRouterCredits } from "../src/lib/storyweave/direction-router.ts";
import { runDirectionRead } from "../src/lib/storyweave/direction-read.ts";

const LANGS = ["en", "fr", "de", "es"] as const;

describe("the message price counts the direction read", () => {
  it("prints one figure on the home and on the quote", () => {
    const read = directionReadCredits();
    assert.equal(read, directionRouterCredits());
    // Clipped input at the Router input rate, plus the full output allowance, ceiled to a tenth.
    // A real read reached 0.16. Output alone was 0.2 and did not count the brief.
    assert.equal(read, 0.3);
    assert.equal(perMessageCeiling(null), 0.4);
    assert.match(readFileSync("src/lib/storyweave/cost.ts", "utf8"), /directionRouterCredits\(\)/);
    const huge = JSON.stringify({
      text: "z".repeat(80_000),
      brief: { idee: "i".repeat(20_000), logline: "l".repeat(20_000), scenario: "q".repeat(80_000) },
      decisions: Array.from({ length: 40 }, () => ({ content: "c".repeat(4000), effect: "e".repeat(4000), gaze: { topic: "t".repeat(500), choice: "c".repeat(500) }, withholds: { subject: "s".repeat(4000) } })),
      shots: Array.from({ length: 30 }, () => ({ action: "a".repeat(5000), prompt: "p".repeat(5000), sound: "s".repeat(2000) })),
    });
    const sent = directionRouterBody(DIRECTION_SYSTEM, huge);
    const raw = creditsFor(Math.ceil(JSON.stringify(sent).length / CHARS_PER_TOKEN), MAX_OUTPUT_TOKENS);
    assert.ok(raw <= read, `a clipped read costs ${raw}, above the printed ${read}`);
    assert.ok(raw > 0.16, "the ceiling still covers a full clipped read, above the 0.16 measured");
    const figure = messageCredits();
    assert.equal(figure, 0.7);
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
    if (measured.kind === "estimated") assert.equal(measured.credits, 1.3);
    setCreditLocale("fr");
    assert.equal(formatEstimate(figure), "0,7");
    setCreditLocale("en");
    assert.equal(formatEstimate(figure), "0.7");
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
