import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { tousLesPlans } from "../src/lib/storyboard/storyboard.ts";
import { asDuration, DIRECTION_SYSTEM, visiblePrompt } from "../src/lib/storyweave/direction-schema.ts";
import { consultDirection, directionRequest, emptyDirectionBook, type DirectionInput } from "../src/lib/storyweave/direction.ts";
import { runDirectionRead } from "../src/lib/storyweave/direction-read.ts";

const NOW = "2026-11-23T12:00:00.000Z";

function input(text: string, suffix: string, extra: Partial<DirectionInput> = {}): DirectionInput {
  return {
    locale: "en", text, suffix, book: emptyDirectionBook(), board: null, now: NOW, format: "paysage",
    brief: { idee: "", logline: "", scenario: "" }, references: [], ...extra,
  };
}

function shot(beat: number, action: string, prompt: string, duration: number, framing: "large" | "moyen" | "serre" | "detail" = "moyen") {
  return { beat, title: action.slice(0, 40), action, framing, duration, sound: "", prompt };
}

const BENCH = "Close-up of a watch on a wooden bench at night, the glass catching a street lamp.";
const STREET = "Wide view of an empty wet street, a dark bench at the side.";

test("un spot de 10 secondes garde le découpage du modèle, pas les phrases du brief", () => {
  const text = "Vidéo de 10 secondes. A watch lies on a bench at 3 a.m. The street is empty. Seul son : un tic-tac.";
  const asked = directionRequest(input(text, "spot"));
  const payload = JSON.parse(asked.user) as { shots: unknown[]; targetSeconds: number };
  assert.deepEqual(payload.shots, []);
  assert.equal(payload.targetSeconds, 10);
  const cut = consultDirection(input(text, "spot"), JSON.stringify({
    stance: "decide",
    reply: "Deux plans de 5 secondes.",
    decision: {
      id: "spot", label: "Le spot", content: "Le spot dure 10 secondes", effect: "", status: "delegated", origin: "uttu", scope: "scene",
      gaze: { topic: "gaze", choice: "listener" }, withholds: null,
      impacts: [
        shot(0, "Vidéo de 10 secondes", "A title card on black.", 5, "large"),
        shot(1, "A watch lies on a bench at 3 a.m.", BENCH, 5, "serre"),
        shot(2, "The street is empty.", STREET, 5, "large"),
        shot(3, "Seul son : un tic-tac", "A clock on a wall.", 5, "detail"),
      ],
    },
  }));
  assert.equal(cut.kind, "apply");
  if (cut.kind !== "apply") return;
  const plans = tousLesPlans(cut.board);
  assert.equal(plans.length, 2);
  assert.equal(plans.reduce((sum, plan) => sum + plan.duree, 0), 10);
  assert.match(plans[0]!.action, /3 a\.m\./);
  assert.doesNotMatch(plans.map(plan => plan.action).join("\n"), /Vidéo de 10|Seul son|^m$|3 a$/);
  for (const plan of plans) {
    assert.match(plan.promptManuel ?? "", /\b(the|a|of)\b/);
    assert.notEqual(plan.promptManuel, "Medium shot.");
    assert.doesNotMatch(plan.promptManuel ?? "", /[éèêëàâäùûüôöîïç]/);
  }
  assert.equal(cut.book.decisions.find(item => !item.replacedBy)?.constraint.kind === "staging" && cut.book.decisions.find(item => !item.replacedBy)?.constraint.kind === "staging" && (cut.book.decisions.find(item => !item.replacedBy)?.constraint as { gaze: unknown }).gaze, null);
});

test("un spot de 10 secondes en trois plans devient deux plans de 5, sans refus", () => {
  const text = "Vidéo de 10 secondes. Three quick views of a watch.";
  const bad = consultDirection(input(text, "rhythm"), JSON.stringify({
    stance: "decide", reply: "Trois plans courts.",
    decision: {
      id: "bad", label: "Court", content: "Trois plans", effect: "", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [
        shot(0, "The watch face", "Close-up of a watch face, the second hand still.", 3, "serre"),
        shot(1, "The bench", "Close-up of the wooden bench under the watch.", 3, "detail"),
        shot(2, "The street", STREET, 4, "large"),
      ],
    },
  }));
  assert.equal(bad.kind, "apply");
  if (bad.kind !== "apply") return;
  const plans = tousLesPlans(bad.board);
  assert.deepEqual(plans.map(plan => plan.duree), [5, 5]);
  assert.match(bad.reply, /10 seconds/);
  assert.match(bad.reply, /2 × 5/);
  assert.doesNotMatch(bad.reply, /Trois plans courts/);
  assert.equal(asDuration(3), null);
  assert.equal(asDuration(4), null);
  assert.equal(asDuration(7), null);
  assert.equal(asDuration(5), 5);
  const oil = consultDirection(input("Un anuncio de 10 segundos. Aceite de oliva sobre la mesa.", "oil", { locale: "es" }), JSON.stringify({
    stance: "decide", reply: "Tres planos.", targetSeconds: 15,
    decision: {
      id: "oil", label: "Aceite", content: "Tres planos", effect: "", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [
        shot(0, "La botella", "Close-up of a green glass bottle of olive oil, the neck catching the light.", 5, "serre"),
        shot(1, "El chorro", "Close-up of a thin stream of olive oil falling into a white bowl.", 8, "detail"),
        shot(2, "La mesa", "Wide view of a wooden table, the bottle and the bowl at one end.", 10, "large"),
      ],
    },
  }));
  assert.equal(oil.kind, "apply");
  if (oil.kind !== "apply") return;
  assert.deepEqual(tousLesPlans(oil.board).map(plan => plan.duree), [5, 5]);
  assert.match(oil.reply, /10 segundos/);
  assert.doesNotMatch(oil.reply, /15/);
});

test("ce qui est caché n'est dans aucun plan", () => {
  const hidden = consultDirection(input("Rain on the glass. Someone sings in the next room.", "hide"), JSON.stringify({
    stance: "decide", reply: "On ne le voit pas.",
    decision: {
      id: "hide", label: "Hors champ", content: "The former lover stays unseen", effect: "", status: "confirmed", origin: "creator", scope: "scene",
      gaze: null, withholds: "the former lover",
      impacts: [
        shot(0, "The former lover sings by the window", "The former lover sings by the window, a red coat.", 5, "moyen"),
        shot(1, "Rain hits the glass", "Rain hits the glass of a dark window.", 5, "serre"),
      ],
    },
  }));
  assert.equal(hidden.kind, "apply");
  if (hidden.kind !== "apply") return;
  const plans = tousLesPlans(hidden.board);
  assert.ok(plans.length >= 1);
  const picture = plans.map(plan => `${plan.action} ${plan.promptManuel ?? ""} ${plan.titre}`).join("\n");
  assert.doesNotMatch(picture, /former lover/i);
  assert.match(picture, /Rain hits the glass/);
});

test("un index sur un découpage existant vise ce plan, sans décalage", () => {
  const first = consultDirection(input("A red door. A blue chair. A quiet hall.", "idx"), JSON.stringify({
    stance: "decide", reply: "Trois plans.",
    decision: {
      id: "three", label: "Trois", content: "Trois plans", effect: "", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [
        shot(0, "A red door", "Close-up of a red door, the paint worn at the handle.", 5, "serre"),
        shot(1, "A blue chair", "Medium view of a blue chair against a white wall.", 5, "moyen"),
        shot(2, "A quiet hall", "Wide view of a quiet hall, the chair small at the end.", 5, "large"),
      ],
    },
  }));
  assert.equal(first.kind, "apply");
  if (first.kind !== "apply") return;
  const sent = JSON.parse(directionRequest(input("Move the chair", "idx2", { board: first.board, book: first.book })).user) as { shots: { index: number; action: string }[] };
  assert.deepEqual(sent.shots.map(item => item.index), [0, 1, 2]);
  assert.match(sent.shots[1]!.action, /blue chair/);
  const second = consultDirection(input("Move the chair", "idx2", { board: first.board, book: first.book }), JSON.stringify({
    stance: "decide", reply: "La chaise change.",
    decision: {
      id: "chair", label: "Chaise", content: "The chair is turned", effect: "", status: "confirmed", origin: "creator", scope: "shot",
      gaze: null, withholds: null,
      impacts: [shot(1, "The chair is turned toward the door", "Medium view of a blue chair turned toward a red door.", 8, "moyen")],
    },
  }));
  assert.equal(second.kind, "apply");
  if (second.kind !== "apply") return;
  const plans = tousLesPlans(second.board);
  assert.equal(plans.length, 3);
  assert.match(plans[0]!.action, /red door/);
  assert.match(plans[1]!.action, /turned toward the door/);
  assert.equal(plans[1]!.duree, 8);
  assert.match(plans[2]!.action, /quiet hall/);
});

test("une question dont les deux films different est posée, et la réponse rend tout le découpage", () => {
  const brief = "A watch lies on a bench at 3 a.m.";
  const asked = consultDirection(input(brief, "q"), JSON.stringify({
    stance: "ask",
    question: "Do we stay on the bench, or follow the street?",
    reply: "Do we stay on the bench, or follow the street?",
    options: [
      { id: "bench", label: "Stay on the bench", content: "The watch stays on the bench", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The watch stays on the bench at 3 a.m.", BENCH, 10, "serre")] },
      { id: "street", label: "Follow the street", content: "The street takes the frame", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The street takes the frame", STREET, 10, "large")] },
    ],
  }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const chosen = consultDirection(input("Stay on the bench", "qa", { book: asked.book }));
  assert.equal(chosen.kind, "apply");
  if (chosen.kind !== "apply") return;
  const plans = tousLesPlans(chosen.board);
  assert.equal(plans.length, 1);
  assert.match(plans[0]!.action, /3 a\.m\./);
  assert.equal(plans[0]!.duree, 10);
  assert.match(plans[0]!.promptManuel ?? "", /watch on a wooden bench/);
});

test("une option sans plans finaux rappelle le modèle une fois, au lieu d'inventer le découpage", () => {
  const asked = consultDirection(input("A watch lies on a bench at 3 a.m.", "recall"), JSON.stringify({
    stance: "ask",
    question: "Do we stay on the bench, or follow the street?",
    reply: "Do we stay on the bench, or follow the street?",
    options: [
      { id: "bench", label: "Stay on the bench", content: "The watch stays on the bench", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The watch stays on the bench", "Plan moyen du banc.", 10, "moyen")] },
      { id: "street", label: "Follow the street", content: "The street takes the frame", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The street takes the frame", "Une rue vide.", 10, "large")] },
    ],
  }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const local = consultDirection(input("Stay on the bench", "recall-a", { book: asked.book }));
  assert.equal(local.kind, "pass");
  const recalled = consultDirection(input("Stay on the bench", "recall-b", { book: asked.book }), JSON.stringify({
    stance: "decide", reply: "On reste sur le banc.",
    decision: {
      id: "bench", label: "Stay on the bench", content: "The watch stays on the bench at 3 a.m.", effect: "", status: "confirmed", origin: "creator", scope: "scene",
      gaze: null, withholds: null, impacts: [shot(0, "The watch stays on the bench at 3 a.m.", BENCH, 10, "serre")],
    },
  }));
  assert.equal(recalled.kind, "apply");
  if (recalled.kind !== "apply") return;
  assert.match(tousLesPlans(recalled.board)[0]!.promptManuel ?? "", /wooden bench/);
  assert.notEqual(tousLesPlans(recalled.board)[0]!.promptManuel, "Medium shot.");
});

test("un horloger précis ne pose pas de question, et le regard reste vide", () => {
  const watch = shot(0, "Un horloger règle une montre sur l'établi", "Close-up of hands turning a small gear on a watch, the bench lamp warm.", 10, "serre");
  const out = consultDirection(input("Un horloger règle une montre. La scène est précise.", "watch", { locale: "fr" }), JSON.stringify({
    stance: "ask",
    question: "Est-ce que l'artisan apparaît à la fin ?",
    reply: "Est-ce que l'artisan apparaît à la fin ?",
    options: [
      { id: "yes", label: "Il apparaît", content: "L'artisan apparaît", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: { topic: "gaze", choice: "listener" }, withholds: null, impacts: [watch] },
      { id: "no", label: "Il n'apparaît pas", content: "L'artisan reste dehors", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: { topic: "gaze", choice: "listener" }, withholds: null, impacts: [watch] },
    ],
  }));
  assert.equal(out.kind, "apply");
  if (out.kind !== "apply") return;
  assert.equal(out.book.pending, null);
  const kept = out.book.decisions.find(item => !item.replacedBy);
  assert.equal(kept?.constraint.kind, "staging");
  if (kept?.constraint.kind !== "staging") return;
  assert.equal(kept.constraint.gaze, null);
  assert.match(tousLesPlans(out.board)[0]!.promptManuel ?? "", /small gear/);
  assert.doesNotMatch(DIRECTION_SYSTEM, /"choice":"listener"/);
  assert.match(DIRECTION_SYSTEM, /5, 8 or 10/);
  assert.match(DIRECTION_SYSTEM, /3 a\.m\./);
  assert.equal(visiblePrompt("Medium shot.", "moyen"), "");
  assert.equal(visiblePrompt("Un banc sous la pluie.", "moyen"), "");
  assert.equal(visiblePrompt("Plan moyen du banc.", "moyen"), "");
  assert.equal(visiblePrompt("Une rue vide.", "large"), "");
  assert.match(visiblePrompt("Olive trees emerge through low fog at dawn.", "large"), /Olive trees emerge through low fog at dawn/);
  assert.match(visiblePrompt("Olive trees at dawn beneath low mist.", null), /Olive trees at dawn beneath low mist/);
});

test("la durée du brief se lit en quatre langues, et le chiffre du brief gagne", () => {
  const seconds = (text: string) => JSON.parse(directionRequest(input(text, "len")).user).targetSeconds as number | null;
  assert.equal(seconds("Ein Spot von 15 Sekunden."), 15);
  assert.equal(seconds("Un anuncio de 10 segundos."), 10);
  assert.equal(seconds("A spot of 15 s."), 15);
  assert.equal(seconds('Un film de 15".'), 15);
  assert.equal(seconds("The spot runs 0:15."), 15);
  assert.equal(seconds("A watch lies on a bench at 3 a.m."), null);
  assert.equal(seconds("At 3:00 a.m. the clock stops."), null);
  const stated = consultDirection(input("A green bottle on a wooden table.", "stated"), JSON.stringify({
    stance: "decide", reply: "Ten seconds.", targetSeconds: 10,
    decision: {
      id: "stated", label: "Bottle", content: "One bottle", effect: "", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [
        shot(0, "The bottle", "Close-up of a green glass bottle, the neck catching the light.", 5, "serre"),
        shot(1, "The table", "Wide view of a wooden table, the bottle small at the far end.", 5, "large"),
        shot(2, "The bowl", "Close-up of an empty white bowl beside the bottle.", 5, "detail"),
      ],
    },
  }));
  assert.equal(stated.kind, "apply");
  if (stated.kind !== "apply") return;
  assert.equal(tousLesPlans(stated.board).reduce((sum, plan) => sum + plan.duree, 0), 10);
  assert.match(stated.reply, /10 seconds/);
});

test("deux options presque identiques ne sont pas posées", () => {
  const picture = "Close-up of a woman leaving through a wooden door.";
  const almost = "Close-up of a woman leaving through a wooden door, seen from the room.";
  const option = (id: string, label: string, prompt: string) => ({
    id, label, content: label, effect: "", status: "confirmed", origin: "creator", scope: "scene",
    gaze: null, withholds: null, impacts: [shot(0, "She leaves through the door", prompt, 5, "serre")],
  });
  const asked = consultDirection(input("Ella sale por la puerta.", "es1", { locale: "es" }), JSON.stringify({
    stance: "ask",
    question: "¿Lél la ve salir, o solo la ve el espectador?",
    reply: "¿Lél la ve salir, o solo la ve el espectador?",
    options: [option("seen", "Alguien la ve", picture), option("alone", "Solo el espectador", almost)],
  }));
  assert.equal(asked.kind, "apply");
  if (asked.kind !== "apply") return;
  assert.equal(asked.book.pending, null);
  assert.match(asked.reply, /Decido/);
  assert.match(tousLesPlans(asked.board)[0]!.promptManuel ?? "", /wooden door/);
});

test("le regard est un mot court, pas une phrase", () => {
  const picture = shot(0, "L'un parle, l'autre écoute", "Close-up of a man speaking, another man listening across a small table.", 5, "serre");
  const kept = consultDirection(input("L'un parle, l'autre écoute.", "gaze", { locale: "fr" }), JSON.stringify({
    stance: "decide", reply: "On reste sur celui qui écoute.",
    decision: {
      id: "gaze", label: "Écoute", content: "On reste sur celui qui écoute", effect: "", status: "confirmed", origin: "creator", scope: "scene",
      gaze: "the one who listens, and we stay on that face", withholds: null, impacts: [picture],
    },
  }));
  assert.equal(kept.kind, "apply");
  if (kept.kind !== "apply") return;
  const decision = kept.book.decisions.find(item => !item.replacedBy);
  assert.equal(decision?.constraint.kind, "staging");
  if (decision?.constraint.kind !== "staging") return;
  assert.deepEqual(decision.constraint.gaze, { topic: "gaze", choice: "listener" });
  const dropped = consultDirection(input("L'un parle, l'autre écoute.", "gaze2", { locale: "fr" }), JSON.stringify({
    stance: "decide", reply: "On reste sur le visage.",
    decision: {
      id: "raw", label: "Visage", content: "On reste sur le visage", effect: "", status: "confirmed", origin: "creator", scope: "scene",
      gaze: "we stay on her face the whole time", withholds: null, impacts: [picture],
    },
  }));
  assert.equal(dropped.kind, "apply");
  if (dropped.kind !== "apply") return;
  const raw = dropped.book.decisions.find(item => !item.replacedBy);
  assert.equal(raw?.constraint.kind, "staging");
  if (raw?.constraint.kind !== "staging") return;
  assert.equal(raw.constraint.gaze, null);
  assert.doesNotMatch(JSON.stringify(dropped.book), /whole time/);
});

test("une réponse sans plans finaux appelle le modèle une seconde fois", async () => {
  const asked = consultDirection(input("A watch lies on a bench at 3 a.m.", "again"), JSON.stringify({
    stance: "ask",
    question: "Do we stay on the bench, or follow the street?",
    options: [
      { id: "bench", label: "Stay on the bench", content: "The watch stays on the bench", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The watch stays on the bench", "Plan moyen du banc.", 10, "moyen")] },
      { id: "street", label: "Follow the street", content: "The street takes the frame", effect: "", status: "confirmed", origin: "creator", scope: "scene", gaze: null, withholds: null, impacts: [shot(0, "The street takes the frame", "Une rue vide.", 10, "large")] },
    ],
  }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const local = consultDirection(input("Stay on the bench", "again-a", { book: asked.book }));
  assert.equal(local.kind, "pass");
  let calls = 0;
  const read = await runDirectionRead("Stay on the bench", true, async () => {
    calls += 1;
    return JSON.stringify({
      stance: "decide", reply: "On reste sur le banc.",
      decision: {
        id: "bench", label: "Stay on the bench", content: "The watch stays on the bench at 3 a.m.", effect: "", status: "confirmed", origin: "creator", scope: "scene",
        gaze: null, withholds: null, impacts: [shot(0, "The watch stays on the bench at 3 a.m.", BENCH, 10, "serre")],
      },
    });
  });
  assert.equal(calls, 1);
  assert.equal(typeof read, "string");
  const applied = consultDirection(input("Stay on the bench", "again-b", { book: asked.book }), read);
  assert.equal(applied.kind, "apply");
  const turn = readFileSync("src/components/storyweave/use-turn.ts", "utf8");
  const first = turn.indexOf("consultDirection(input)");
  const call = turn.indexOf("completeDirection(directionRequest(input))");
  const second = turn.indexOf("consultDirection(input, read?.text");
  assert.ok(first >= 0 && call > first && second > call);
});

test("un spot trop court garde le plan de la marque, et ne dit qu'une chose", () => {
  const oil = consultDirection(input("Un anuncio de 10 segundos. Aceite de oliva.", "brand", { locale: "es" }), JSON.stringify({
    stance: "decide",
    reply: "Mantengo los tres planos. No es posible en 10 segundos.",
    targetSeconds: 10,
    decision: {
      id: "brand", label: "Aceite", content: "Tres planos", effect: "Mantengo los tres planos", status: "delegated", origin: "uttu", scope: "scene",
      gaze: null, withholds: null,
      impacts: [
        shot(0, "El olivar", "Olive trees emerge through low fog at dawn.", 5, "large"),
        shot(1, "El chorro", "Olive trees at dawn beneath low mist.", 5, "detail"),
        shot(2, "El logo en la etiqueta", "Close-up of the brand logo on the bottle label.", 10, "serre"),
      ],
    },
  }));
  assert.equal(oil.kind, "apply");
  if (oil.kind !== "apply") return;
  const plans = tousLesPlans(oil.board);
  assert.deepEqual(plans.map(plan => plan.duree), [5, 5]);
  assert.match(plans.map(plan => plan.action).join("\n"), /etiqueta/);
  assert.doesNotMatch(plans.map(plan => plan.action).join("\n"), /chorro/);
  assert.match(oil.reply, /marca/);
  assert.match(oil.reply, /10 segundos/);
  assert.doesNotMatch(oil.reply, /Mantengo los tres|No es posible/);
  assert.equal(oil.reply.split(/[.!?]/).filter(part => part.trim()).length, 1);
});

test("ce qui est caché l'est jusqu'au plan dit, même si les mots changent", () => {
  const hidden = (until: number | null) => consultDirection(input("La casa al anochecer.", until === null ? "film" : "reveal", { locale: "es" }), JSON.stringify({
    stance: "decide", reply: "La madre no se ve.",
    decision: {
      id: "madre", label: "Madre", content: "La madre queda fuera", effect: "", status: "confirmed", origin: "creator", scope: "scene",
      gaze: null, withholds: { subject: "la madre", until },
      impacts: [
        shot(0, "La cocina a oscuras", "A dark kitchen, one chair pulled out.", 5, "large"),
        shot(1, "La mesa puesta", "A set table, two glasses, no one sitting.", 5, "moyen"),
        shot(2, "Madre observando desde la puerta", "Close-up of madre observando desde la puerta, one hand on the frame.", 5, "serre"),
      ],
    },
  }));
  const whole = hidden(null);
  assert.equal(whole.kind, "apply");
  if (whole.kind !== "apply") return;
  assert.equal(tousLesPlans(whole.board).length, 2);
  assert.doesNotMatch(tousLesPlans(whole.board).map(plan => `${plan.action} ${plan.promptManuel ?? ""}`).join("\n"), /madre/i);
  const shown = hidden(2);
  assert.equal(shown.kind, "apply");
  if (shown.kind !== "apply") return;
  const plans = tousLesPlans(shown.board);
  assert.match(plans[plans.length - 1]!.action, /Madre observando desde la puerta/);
  assert.doesNotMatch(plans.slice(0, -1).map(plan => plan.action).join("\n"), /madre/i);
});
