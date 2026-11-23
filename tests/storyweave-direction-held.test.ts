import assert from "node:assert/strict";
import test from "node:test";
import { tousLesPlans } from "../src/lib/storyboard/storyboard.ts";
import { simulateDirection } from "../src/lib/storyweave/direction-sim.ts";
import {
  consultDirection, cutSummary, directionRequest, emptyDirectionBook, undirectedBoard,
  type DirectionInput, type DirectionLocale, type DirectionOutcome,
} from "../src/lib/storyweave/direction.ts";

// Four briefs kept out of the implementation. They are read here for the first time.

const NOW = "2026-11-23T18:00:00.000Z";

const HELD = [
  {
    id: "bloc",
    locale: "fr" as DirectionLocale,
    ambiguous: "Au bloc, avant l'anesthésie, le chirurgien parle doucement. Le patient ne répond pas.",
    precise: "Au bloc, avant l'anesthésie, le chirurgien parle doucement. Le patient ne répond pas. On reste sur la personne qui écoute.",
    question: /personne qui/,
  },
  {
    id: "verdict",
    locale: "en" as DirectionLocale,
    ambiguous: "The judge reads the verdict. The defendant sits still.",
    precise: "The judge reads the verdict. The defendant sits still. We only see the reaction.",
    question: /viewer|reaction/,
  },
  {
    id: "nebel",
    locale: "de" as DirectionLocale,
    ambiguous: "Das Boot liegt im Nebel. Irgendwo blinkt ein Licht.",
    precise: "Das Boot liegt im Nebel. Irgendwo blinkt ein Licht. Die Quelle bleibt außerhalb. Wir sehen nur ihr Gesicht.",
    question: /außerhalb|Bild/,
  },
  {
    id: "salsa",
    locale: "es" as DirectionLocale,
    ambiguous: "Una cocinera prepara la salsa. La cuchara gira en la olla.",
    precise: "Una cocinera prepara la salsa. La cuchara gira en la olla. Primer plano de la salsa.",
    question: /objeto|plano/,
  },
];

function input(patch: Partial<DirectionInput> & Pick<DirectionInput, "text" | "suffix">): DirectionInput {
  return {
    locale: "fr",
    brief: { idee: "", logline: "", scenario: "" },
    references: [],
    book: emptyDirectionBook(),
    board: null,
    now: NOW,
    format: "paysage",
    ...patch,
  };
}

function turn(value: DirectionInput): DirectionOutcome {
  const local = consultDirection(value);
  if (local.kind !== "pass") return local;
  return consultDirection(value, simulateDirection(directionRequest(value).user));
}

for (const brief of HELD) {
  test(`tenu à l'écart ${brief.id}`, () => {
    const precise = turn(input({ text: brief.precise, locale: brief.locale, suffix: `${brief.id}p` }));
    const before = undirectedBoard(brief.ambiguous, { now: NOW, suffix: `${brief.id}b` });
    const asked = turn(input({ text: brief.ambiguous, locale: brief.locale, suffix: `${brief.id}q` }));
    if (asked.kind === "ask") {
      const chosen = turn(input({ text: asked.question.choices[1]!.label, locale: brief.locale, suffix: `${brief.id}a`, book: asked.book }));
      if (chosen.kind === "apply") {
        assert.notEqual(cutSummary(before), cutSummary(chosen.board));
        for (const plan of tousLesPlans(chosen.board)) assert.doesNotMatch(plan.promptManuel ?? "", /[éèêëàâäùûüôöîïçœß¿¡«»]/);
      }
    }
    assert.equal(precise.kind, "apply");
    if (precise.kind === "apply") assert.equal(precise.book.pending, null);
    assert.equal(asked.kind, "ask", brief.id);
    if (asked.kind === "ask") assert.match(asked.question.text, brief.question);
  });
}
