import assert from "node:assert/strict";
import test from "node:test";
import { lireStoryboard, storyboardVide, tousLesPlans, type Storyboard } from "../src/lib/storyboard/storyboard.ts";
import {
  consultDirection, directionJson, editDecision, emptyDirectionBook, readDirectionBook, rebakeBoard, removeDecision,
  type DirectionBook, type DirectionInput,
} from "../src/lib/storyweave/direction.ts";

const NOW = "2026-11-22T12:00:00.000Z";
const FIRST = "Ils se parlent dans le wagon.";
const SECOND = "Au café, le dialogue reprend.";
const LISTEN = "Sur celle qui écoute";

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

function listen(text: string, suffix: string, book: DirectionBook, board: Storyboard | null) {
  const asked = consultDirection(input({ text, suffix: `${suffix}q`, book, board }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") throw new Error("question");
  return consultDirection(input({ text: LISTEN, suffix, book: asked.book, board }));
}

test("deux dialogues sur l’écoute proposent une préférence, et seule la confirmation la garde", () => {
  const first = listen(FIRST, "a", emptyDirectionBook(), null);
  assert.equal(first.kind, "apply");
  if (first.kind !== "apply") return;
  assert.equal(first.book.pending, null);
  assert.equal(first.book.decisions.some(item => item.scope === "project"), false);
  assert.match(tousLesPlans(first.board)[0]!.action, /écoute/);
  assert.doesNotMatch(tousLesPlans(first.board)[0]!.promptManuel ?? "", /person who listens/);

  const second = listen(SECOND, "b", first.book, first.board);
  assert.equal(second.kind, "apply");
  if (second.kind !== "apply") return;
  assert.match(second.reply, /deux dialogues précédents/);
  assert.equal(second.book.pending?.topic, "preference");
  assert.equal(second.book.decisions.some(item => !item.replacedBy && item.constraint.kind === "preference"), false);

  const yes = consultDirection(input({ text: "Oui, pour ce film", suffix: "yes", book: second.book, board: second.board }));
  assert.equal(yes.kind, "apply");
  if (yes.kind !== "apply") return;
  const preference = yes.book.decisions.find(item => item.constraint.kind === "preference" && !item.replacedBy);
  assert.equal(preference?.status, "confirmed");
  assert.equal(preference?.origin, "creator");
  assert.equal(preference?.scope, "project");
  assert.match(tousLesPlans(yes.board)[0]!.promptManuel ?? "", /Stay on the person who listens/);

  const third = consultDirection(input({ text: "Le soir, le dialogue continue.", suffix: "c", book: yes.book, board: yes.board }));
  assert.equal(third.kind, "apply");
  if (third.kind !== "apply") return;
  assert.equal(third.book.pending, null);
  assert.match(tousLesPlans(third.board).at(-1)?.action ?? "", /écoute/);
  assert.match(tousLesPlans(third.board).at(-1)?.promptManuel ?? "", /Stay on the person who listens/);

  const opened = readDirectionBook(directionJson(third.book));
  assert.ok(opened);
  assert.equal(opened?.decisions.some(item => item.constraint.kind === "preference" && !item.replacedBy), true);
  const id = preference?.id ?? "";
  const edited = editDecision(opened ?? third.book, id, "Rester sur celle qui écoute, un peu plus longtemps.", NOW);
  const removed = removeDecision(edited, id, NOW);
  const cleared = rebakeBoard(third.board, removed);
  assert.equal(removed.decisions.find(item => item.id === id)?.replacedBy, "removed");
  assert.doesNotMatch(tousLesPlans(cleared)[0]!.promptManuel ?? "", /Stay on the person who listens/);
});

test("un refus ne devient pas une préférence, et un rejet de prise non plus", () => {
  const first = listen(FIRST, "n1", emptyDirectionBook(), null);
  if (first.kind !== "apply") return;
  const second = listen(SECOND, "n2", first.book, first.board);
  if (second.kind !== "apply") return;
  const no = consultDirection(input({ text: "Pas pour tout le film", suffix: "no", book: second.book, board: second.board }));
  assert.equal(no.kind, "apply");
  if (no.kind !== "apply") return;
  assert.equal(no.book.pending, null);
  assert.equal(no.book.decisions.some(item => item.constraint.kind === "preference"), false);
  assert.ok(no.book.declined.includes("listener"));

  const again = listen("Dans la rue, un autre dialogue.", "n3", no.book, no.board);
  assert.equal(again.kind, "apply");
  if (again.kind !== "apply") return;
  assert.equal(again.book.pending, null);

  const rejected = consultDirection(input({
    text: "Le visage est mauvais, je rejette la prise.",
    suffix: "rej",
    book: again.book,
    board: again.board,
  }));
  assert.equal(rejected.kind, "pass");

  const old = readDirectionBook(JSON.stringify({ schema: 1, decisions: [], pending: null }));
  assert.deepEqual(old?.declined, []);
  assert.equal(lireStoryboard(JSON.stringify(storyboardVide({ id: "ancien", titre: "Ancien", idee: "Une rue.", now: NOW })))?.id, "ancien");
});
