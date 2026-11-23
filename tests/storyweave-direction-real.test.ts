import assert from "node:assert/strict";
import test from "node:test";
import { tousLesPlans } from "../src/lib/storyboard/storyboard.ts";
import { asDuration, DIRECTION_SYSTEM, visiblePrompt } from "../src/lib/storyweave/direction-schema.ts";
import { consultDirection, emptyDirectionBook, type DirectionInput } from "../src/lib/storyweave/direction.ts";
import { directionRouterCredits } from "../src/lib/storyweave/direction-router.ts";
import { messageCredits } from "../src/lib/storyweave/cost.ts";

const NOW = "2026-11-23T12:00:00.000Z";

function input(text: string, suffix: string, book = emptyDirectionBook()): DirectionInput {
  return {
    locale: "en", text, suffix, book, board: null, now: NOW, format: "paysage",
    brief: { idee: "", logline: "", scenario: "" }, references: [],
  };
}

const LOVER = "A former lover sings in the next room. The door stays shut. Rain hits the glass.";

test("en1 : une question sans impacts est posée, et la réponse garde les autres plans", () => {
  const asked = consultDirection(input(LOVER, "en1"), JSON.stringify({
    stance: "ask",
    question: "Should we keep the former lover off-screen, or show them singing?",
    reply: "Should we keep the former lover off-screen, or show them singing?",
    options: [
      { id: "off", label: "Keep them off-screen", content: "The former lover stays behind the door", gaze: "off-screen", withholds: "the former lover", impacts: [] },
      { id: "on", label: "Show them singing", content: "The former lover sings in the room", gaze: "the one who listens", withholds: null, impacts: [] },
    ],
  }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  assert.match(asked.question.text, /off-screen, or show them singing/);
  const chosen = consultDirection(input("Keep them off-screen", "en1a", asked.book));
  assert.equal(chosen.kind, "apply");
  if (chosen.kind !== "apply") return;
  const plans = tousLesPlans(chosen.board);
  assert.equal(plans.length, 3);
  assert.match(plans[0]!.action, /behind the door/);
  assert.match(plans[1]!.action, /door stays shut/);
  assert.match(plans[2]!.action, /Rain hits/);
  const kept = chosen.book.decisions.find(item => !item.replacedBy);
  assert.equal(kept?.constraint.kind, "staging");
  if (kept?.constraint.kind !== "staging") return;
  assert.equal(kept.constraint.withholds?.subject, "the former lover");
  assert.deepEqual(kept.constraint.gaze, { topic: "gaze", choice: "off-screen" });
  const reveal = consultDirection(input("Show the former lover singing.", "en1b", chosen.book), JSON.stringify({
    stance: "decide", clearsWithhold: true, reply: "We see them.",
    decision: { id: "show", label: "Show them", content: "The former lover sings in the room", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [{ beat: 1, action: "The former lover sings in the room" }] },
  }));
  assert.equal(reveal.kind, "contradict");
});

test("en2 : un regard écrit en toutes lettres devient un objet, et la question reste", () => {
  const asked = consultDirection(input("Two people share a table. One talks. The other holds the glass.", "en2"), JSON.stringify({
    stance: "ask",
    question: "Do we stay on the person who listens, or cut to the person who speaks?",
    reply: "Do we stay on the person who listens, or cut to the person who speaks?",
    options: [
      { id: "listen", label: "Stay on the listener", content: "We stay on the person who listens", gaze: "the one who listens", withholds: "the speaker", impacts: [] },
      { id: "speak", label: "Cut to the speaker", content: "We cut to the person who speaks", gaze: "speaker", withholds: null, impacts: [] },
    ],
  }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const chosen = consultDirection(input("Stay on the listener", "en2a", asked.book));
  assert.equal(chosen.kind, "apply");
  if (chosen.kind !== "apply") return;
  assert.equal(tousLesPlans(chosen.board).length, 3);
  const kept = chosen.book.decisions.find(item => !item.replacedBy);
  assert.equal(kept?.constraint.kind, "staging");
  if (kept?.constraint.kind !== "staging") return;
  assert.deepEqual(kept.constraint.gaze, { topic: "gaze", choice: "listener" });
  assert.equal(kept.constraint.withholds?.subject, "the speaker");
});

test("de1 et es1 : un brief neuf garde ses plans, et une durée hors liste est arrondie", () => {
  const german = consultDirection({
    ...input("Im Hof steht ein Wagen. Jemand wartet an der Tür. Das Licht wird schwächer.", "de1"),
    locale: "de",
  }, JSON.stringify({
    stance: "decide",
    reply: "Der Wagen bleibt, kurz.",
    decision: {
      id: "wagen", label: "Wagen", content: "Der Wagen bleibt stehen", effect: "Zwei Sekunden reichen nicht.", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [{ beat: 1, title: "Wagen", action: "Der Wagen bleibt stehen", framing: "large", duration: 2, sound: "", prompt: "Wide shot. Wide view of a yard as the car arrives, its engine starts." }],
    },
  }));
  assert.equal(german.kind, "apply");
  if (german.kind !== "apply") return;
  const de = tousLesPlans(german.board);
  assert.equal(de.length, 3);
  assert.match(de[0]!.action, /Wagen bleibt/);
  assert.match(de[1]!.action, /wartet an der Tür/);
  assert.match(de[2]!.action, /Licht wird/);
  assert.equal(de[0]!.duree, 5);
  assert.equal(de[0]!.promptManuel, "Wide view of a yard as the car arrives.");

  const spanish = consultDirection({
    ...input("Una calle vacía al amanecer. Un coche llega. La puerta se abre.", "es1"),
    locale: "es",
  }, JSON.stringify({
    stance: "decide",
    reply: "El coche entra en siete segundos.",
    decision: {
      id: "coche", label: "Coche", content: "El coche llega despacio", effect: "", status: "delegated", origin: "uttu", scope: "shot",
      gaze: null, withholds: null,
      impacts: [{ beat: 2, action: "El coche llega despacio", framing: "moyen", duration: 7, sound: "", prompt: "Medium shot. Medium view of a street, we hear the engine." }],
    },
  }));
  assert.equal(spanish.kind, "apply");
  if (spanish.kind !== "apply") return;
  const es = tousLesPlans(spanish.board);
  assert.equal(es.length, 3);
  assert.match(es[0]!.action, /calle vacía/);
  assert.match(es[1]!.action, /llega despacio/);
  assert.match(es[2]!.action, /puerta se abre/);
  assert.equal(es[1]!.duree, 8);
  assert.equal(es[1]!.promptManuel, "Medium view of a street.");
});

test("un beat déjà à 0 n'est pas décalé, et les durées libres rejoignent 5, 8 ou 10", () => {
  const kept = consultDirection(input("A red door. A blue chair. A quiet hall.", "zero"), JSON.stringify({
    stance: "decide", reply: "The chair stays.",
    decision: {
      id: "chair", label: "Chair", content: "The chair is blue", effect: "", status: "confirmed", origin: "creator", scope: "shot",
      gaze: { topic: "gaze", choice: "listener" }, withholds: { subject: "the hall" },
      impacts: [
        { beat: 0, action: "The door is red", duration: 10, framing: "large", sound: "", prompt: "" },
        { beat: 1, action: "The chair is blue", duration: 6, framing: "serre", sound: "", prompt: "" },
      ],
    },
  }));
  assert.equal(kept.kind, "apply");
  if (kept.kind !== "apply") return;
  const plans = tousLesPlans(kept.board);
  assert.match(plans[0]!.action, /door is red/);
  assert.equal(plans[0]!.duree, 10);
  assert.match(plans[1]!.action, /chair is blue/);
  assert.equal(plans[1]!.duree, 5);
  assert.equal(asDuration(2), 5);
  assert.equal(asDuration(7), 8);
  assert.equal(asDuration(9), 8);
  assert.equal(asDuration(11), 10);
  assert.equal(asDuration(0), null);
});

test("le prompt d'image ne répète pas le cadrage et ne décrit pas un son", () => {
  const picture = visiblePrompt("Wide shot. Wide view of the street as the car arrives, its engine starts.", "large");
  assert.equal(picture, "Wide view of the street as the car arrives.");
  assert.doesNotMatch(picture, /engine|Wide shot/);
  assert.match(DIRECTION_SYSTEM, /Beats start at 0/);
  assert.match(DIRECTION_SYSTEM, /5, 8 or 10/);
  assert.match(DIRECTION_SYSTEM, /"topic":"gaze"/);
  assert.match(DIRECTION_SYSTEM, /"subject":"the former lover"/);
});

test("le plafond affiché d'une lecture est la sortie maximale au tarif, pas 0,4", () => {
  assert.equal(directionRouterCredits(), 0.2);
  assert.equal(messageCredits(), 0.6);
});
