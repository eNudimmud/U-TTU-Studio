import assert from "node:assert/strict";
import test from "node:test";
import { tousLesPlans, type Storyboard } from "../src/lib/storyboard/storyboard.ts";
import { simulateDirection } from "../src/lib/storyweave/direction-sim.ts";
import {
  consultDirection, directionJson, directionRequest, emptyDirectionBook, readDirectionBook, removeDecision, rebakeBoard,
  type DirectionBook, type DirectionInput, type DirectionOutcome,
} from "../src/lib/storyweave/direction.ts";

const NOW = "2026-11-23T08:00:00.000Z";
const FIRST = "Une dispute à voix basse au restaurant. L'un parle, l'autre encaisse.";
const SECOND = "Au café, le dialogue reprend.";
const THIRD = "Le soir, un autre dialogue, au comptoir.";
const LISTEN = "Sur la personne qui écoute";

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

function listen(text: string, suffix: string, book: DirectionBook, board: Storyboard | null) {
  const asked = turn(input({ text, suffix: `${suffix}q`, book, board }));
  assert.equal(asked.kind, "ask", text);
  if (asked.kind !== "ask") throw new Error("question");
  assert.match(asked.question.text, /personne qui parle/);
  return turn(input({ text: LISTEN, suffix, book: asked.book, board }));
}

test("deux choix d'écoute proposent une préférence, et seul un oui la garde pour le film", () => {
  const first = listen(FIRST, "a", emptyDirectionBook(), null);
  assert.equal(first.kind, "apply");
  if (first.kind !== "apply") return;
  assert.equal(first.book.pending, null);
  assert.equal(first.book.decisions.some(item => item.scope === "project"), false);
  assert.match(tousLesPlans(first.board)[0]!.action, /écoute/);
  assert.match(tousLesPlans(first.board)[0]!.promptManuel ?? "", /person listening/);

  const second = listen(SECOND, "b", first.book, first.board);
  assert.equal(second.kind, "apply");
  if (second.kind !== "apply") return;
  assert.match(second.reply, /deux choix précédents/);
  assert.equal(second.book.pending?.topic, "preference");
  assert.equal(second.book.decisions.some(item => !item.replacedBy && item.constraint.kind === "preference"), false);

  const yes = turn(input({ text: "Oui, pour ce film", suffix: "yes", book: second.book, board: second.board }));
  assert.equal(yes.kind, "apply");
  if (yes.kind !== "apply") return;
  const preference = yes.book.decisions.find(item => !item.replacedBy && item.constraint.kind === "preference");
  assert.equal(preference?.status, "confirmed");
  assert.equal(preference?.origin, "creator");
  assert.equal(preference?.scope, "project");
  assert.match(yes.reply, /pour ce film/);
  assert.match(tousLesPlans(yes.board)[0]!.promptManuel ?? "", /person listening/);

  const third = turn(input({ text: THIRD, suffix: "c", book: yes.book, board: yes.board }));
  assert.equal(third.kind, "apply");
  if (third.kind !== "apply") return;
  assert.equal(third.book.pending, null);
  assert.match(tousLesPlans(third.board).at(-1)?.promptManuel ?? "", /person listening/);

  const opened = readDirectionBook(directionJson(third.book));
  assert.equal(opened?.decisions.some(item => !item.replacedBy && item.constraint.kind === "preference"), true);
  const removed = removeDecision(opened ?? third.book, preference?.id ?? "", NOW);
  const cleared = rebakeBoard(third.board, removed);
  assert.equal(removed.decisions.find(item => item.id === preference?.id)?.replacedBy, "removed");
  assert.match(tousLesPlans(cleared)[0]!.promptManuel ?? "", /person listening/);
  const again = turn(input({ text: "Le lendemain, le dialogue recommence.", suffix: "d", book: removed, board: cleared }));
  assert.equal(again.kind, "ask");
});

test("un refus ne devient pas une préférence, et un rejet de prise non plus", () => {
  const first = listen(FIRST, "n1", emptyDirectionBook(), null);
  if (first.kind !== "apply") return;
  const second = listen(SECOND, "n2", first.book, first.board);
  if (second.kind !== "apply") return;
  const no = turn(input({ text: "Pas pour tout le film", suffix: "no", book: second.book, board: second.board }));
  assert.equal(no.kind, "apply");
  if (no.kind !== "apply") return;
  assert.equal(no.book.pending, null);
  assert.equal(no.book.declined.includes("gaze"), true);
  assert.equal(no.book.decisions.some(item => !item.replacedBy && item.constraint.kind === "preference"), false);
  assert.match(no.reply, /Pas pour tout le film/);

  const third = turn(input({ text: THIRD, suffix: "n3", book: no.book, board: no.board }));
  assert.equal(third.kind, "ask");
  if (third.kind !== "ask") return;
  const answered = turn(input({ text: LISTEN, suffix: "n3a", book: third.book, board: no.board }));
  assert.equal(answered.kind, "apply");
  if (answered.kind !== "apply") return;
  assert.equal(answered.book.pending, null);
  assert.equal(answered.book.decisions.some(item => item.constraint.kind === "preference"), false);

  const rejected = turn(input({ text: "Je rejette cette prise.", suffix: "bad", book: answered.book, board: answered.board }));
  assert.equal(rejected.kind, "pass");
});
