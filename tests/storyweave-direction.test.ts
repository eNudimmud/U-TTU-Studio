import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lireStoryboard, storyboardVide, tousLesPlans, type PlanSB, type Storyboard } from "../src/lib/storyboard/storyboard.ts";
import { createCinemaController, type ControllerPorts } from "../src/lib/cinema/controller.ts";
import { readLedger } from "../src/lib/cinema/spend-ledger.ts";
import { noLock } from "../src/lib/cinema/journal.ts";
import type { StorageLike } from "../src/lib/cinema/types.ts";
import { graphVerdict } from "../src/lib/cinema/workflow-policy.ts";
import { directionGraph } from "../src/lib/storyweave/direction-model.ts";
import { DIRECTION_SYSTEM } from "../src/lib/storyweave/direction-schema.ts";
import { simulateDirection } from "../src/lib/storyweave/direction-sim.ts";
import {
  consultDirection, cutSummary, directionJson, directionPath, directionRequest, editDecision, emptyDirectionBook,
  promptWithDirection, readDirectionBook, rebakeBoard, removeDecision, undirectedBoard,
  type DirectionBook, type DirectionInput, type DirectionLocale, type DirectionOutcome,
} from "../src/lib/storyweave/direction.ts";

const NOW = "2026-11-23T08:00:00.000Z";
const FORBIDDEN = /\b(train|gare|frère|frere|wagon|bahnhof|bruder)\b/i;
const APPARATUS = /\b(audience|viewer|spectateur|zuschauer|espectador|reverse shot|contrechamp|camera|lens|appareil|hidden|hors champ|does not see)\b/i;

interface Brief {
  id: string;
  locale: DirectionLocale;
  ambiguous: string;
  precise: string;
  question: RegExp;
}

const BRIEFS: Brief[] = [
  { id: "restaurant", locale: "fr", ambiguous: "Une dispute à voix basse. L'un accuse, l'autre encaisse.", precise: "Une dispute à voix basse. L'un accuse, l'autre encaisse. On reste sur la personne qui écoute.", question: /personne qui parle/ },
  { id: "rooftop", locale: "en", ambiguous: "She runs across the roof. Someone is behind her.", precise: "She runs across the roof. One long shot. We only see her. The pursuer stays off-screen.", question: /outside the frame/ },
  { id: "perfume", locale: "fr", ambiguous: "Une pub pour un parfum. Le flacon, puis une femme entre.", precise: "Une pub pour un parfum. On serre sur le flacon.", question: /objet/ },
  { id: "chorus", locale: "en", ambiguous: "An empty kitchen. One chorus. She is dancing.", precise: "An empty kitchen. One chorus. She is dancing. Short cuts, on the beat.", question: /long shot/ },
  { id: "anime", locale: "fr", ambiguous: "Deux rivaux se font face dans la pluie.", precise: "Deux rivaux se font face dans la pluie. On reste sur la personne qui parle.", question: /personne qui parle/ },
  { id: "cellar", locale: "de", ambiguous: "Im Keller geht das Licht aus. Hinter der Tür ist etwas.", precise: "Im Keller geht das Licht aus. Die Quelle bleibt außerhalb. Wir sehen nur ihr Gesicht.", question: /außerhalb/ },
  { id: "bakery", locale: "es", ambiguous: "Un plano de producto para una panadería. El pan sale del horno.", precise: "Un plano de producto para una panadería. El pan sale del horno. Primer plano del pan.", question: /objeto/ },
  { id: "phone", locale: "en", ambiguous: "She takes a phone call in a parked car and she listens.", precise: "She takes a phone call in a parked car. We stay on the person who listens.", question: /person who listens/ },
  { id: "memory", locale: "fr", ambiguous: "Un souvenir. La cuisine. Quelqu'un qu'elle n'arrive pas à nommer.", precise: "Un souvenir. La cuisine. Quelqu'un qu'elle n'arrive pas à nommer. On ne voit que sa réaction.", question: /spectateur/ },
  { id: "lie", locale: "de", ambiguous: "Er sagt die Wahrheit nicht.", precise: "Er sagt die Wahrheit nicht. Der Zuschauer weiß es im selben Moment.", question: /Zuschauer/ },
  { id: "goodbye", locale: "es", ambiguous: "Bajo la lluvia se dicen adiós.", precise: "Bajo la lluvia se dicen adiós. Nos quedamos en la persona que escucha.", question: /escucha/ },
  { id: "dancer", locale: "en", ambiguous: "A dancer alone in the studio, with one song.", precise: "A dancer alone in the studio, with one song. One long shot, no cut.", question: /long shot/ },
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

function englishPicture(plan: PlanSB): void {
  const prompt = plan.promptManuel ?? "";
  assert.equal(prompt.length > 0, true, plan.action);
  assert.doesNotMatch(prompt, /[éèêëàâäùûüôöîïçœß¿¡«»]/, prompt);
  assert.doesNotMatch(prompt, APPARATUS, prompt);
  assert.doesNotMatch(prompt, FORBIDDEN, prompt);
  assert.equal(plan.camera, null);
}

for (const brief of BRIEFS) {
  test(`${brief.id} : un brief précis ne pose pas de question`, () => {
    const out = turn(input({ text: brief.precise, locale: brief.locale, suffix: `${brief.id}p` }));
    assert.equal(out.kind, "apply", brief.id);
    if (out.kind !== "apply") return;
    assert.equal(out.book.pending, null);
    assert.equal(out.book.decisions.some(item => !item.replacedBy), true);
    for (const plan of tousLesPlans(out.board)) englishPicture(plan);
    assert.doesNotMatch(cutSummary(out.board), FORBIDDEN);
  });

  test(`${brief.id} : un brief ambigu pose une seule question, et la réponse change le découpage`, () => {
    const before = undirectedBoard(brief.ambiguous, { now: NOW, suffix: `${brief.id}b` });
    const asked = turn(input({ text: brief.ambiguous, locale: brief.locale, suffix: `${brief.id}q` }));
    assert.equal(asked.kind, "ask", brief.id);
    if (asked.kind !== "ask") return;
    assert.equal(asked.question.choices.length, 2);
    assert.equal((asked.question.text.match(/\?/g) ?? []).length, 1);
    assert.match(asked.question.text, brief.question);
    const [leftChoice, rightChoice] = asked.question.choices;
    const left = turn(input({ text: leftChoice!.label, locale: brief.locale, suffix: `${brief.id}l`, book: asked.book }));
    const right = turn(input({ text: rightChoice!.label, locale: brief.locale, suffix: `${brief.id}r`, book: asked.book }));
    assert.equal(left.kind, "apply");
    assert.equal(right.kind, "apply");
    if (left.kind !== "apply" || right.kind !== "apply") return;
    assert.equal(left.book.pending?.topic === "preference", false);
    assert.notEqual(cutSummary(left.board), cutSummary(right.board));
    assert.notEqual(cutSummary(before), cutSummary(left.board));
    assert.notEqual(cutSummary(before), cutSummary(right.board));
    for (const board of [left.board, right.board]) for (const plan of tousLesPlans(board)) englishPicture(plan);
  });
}

test("une marche sans choix ouvert est décidée, un merci et une prise rejetée passent", () => {
  const quiet = turn(input({ text: "Elle traverse la cour sans un mot.", suffix: "walk" }));
  assert.equal(quiet.kind, "apply");
  if (quiet.kind !== "apply") return;
  assert.equal(quiet.book.pending, null);
  assert.equal(quiet.book.decisions.find(item => !item.replacedBy)?.status, "delegated");
  assert.equal(quiet.book.decisions.find(item => !item.replacedBy)?.origin, "uttu");
  assert.equal(turn(input({ text: "merci", suffix: "thx" })).kind, "pass");
  const asked = turn(input({ text: BRIEFS[0]!.ambiguous, suffix: "rej" }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const rejected = turn(input({ text: "Je rejette cette prise.", suffix: "bad", book: asked.book }));
  assert.equal(rejected.kind, "pass");
  assert.equal(asked.book.pending?.text, asked.question.text);
});

test("le scénario peut porter le choix, et le carnet le note comme venant du texte", () => {
  const out = turn(input({
    text: "La dispute reprend à table.",
    suffix: "script",
    brief: { idee: "", logline: "", scenario: "On reste sur la personne qui écoute." },
  }));
  assert.equal(out.kind, "apply");
  if (out.kind !== "apply") return;
  assert.equal(out.book.pending, null);
  const decision = out.book.decisions.find(item => !item.replacedBy && item.constraint.kind === "staging");
  assert.equal(decision?.origin, "script");
  assert.equal(decision?.constraint.kind === "staging" && decision.constraint.gaze?.choice, "listener");
});

test("une proposition de son reste dans la scène et hors du prompt", () => {
  const scene = turn(input({ text: "Elle traverse la cour sans un mot.", suffix: "room" }));
  assert.equal(scene.kind, "apply");
  if (scene.kind !== "apply") return;
  const sound = turn(input({ text: "Surprends-moi sur le son.", suffix: "son", book: scene.book, board: scene.board }));
  assert.equal(sound.kind, "apply");
  if (sound.kind !== "apply") return;
  const shot = tousLesPlans(sound.board)[0]!;
  const row = sound.book.decisions.find(item => !item.replacedBy && item.constraint.kind === "sound");
  assert.equal(row?.status, "proposed");
  assert.equal(row?.scope, "scene");
  assert.match(shot.son.ambiance, /verre/);
  assert.doesNotMatch(shot.promptManuel ?? "", /verre|silence|salle/i);
  assert.match(shot.action, /cour/);
  const edited = editDecision(sound.book, row!.id, "Un froissement de tissu.", NOW);
  const baked = rebakeBoard(sound.board, edited);
  assert.match(tousLesPlans(baked)[0]!.son.ambiance, /froissement/);
  assert.doesNotMatch(tousLesPlans(baked)[0]!.promptManuel ?? "", /froissement|tissu/);
  const removed = removeDecision(edited, row!.id, NOW);
  assert.equal(tousLesPlans(rebakeBoard(baked, removed))[0]!.son.ambiance, "");
});

test("montrer ce qui est retenu, sans nommer le plan, contredit au lieu de réécrire", () => {
  const asked = turn(input({ text: BRIEFS[8]!.ambiguous, suffix: "memq" }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const held = turn(input({ text: "Seulement la réaction", suffix: "mema", book: asked.book }));
  assert.equal(held.kind, "apply");
  if (held.kind !== "apply") return;
  const clash = turn(input({ text: "Montre-le.", suffix: "clash", book: held.book, board: held.board }));
  assert.equal(clash.kind, "contradict");
  if (clash.kind !== "contradict") return;
  assert.match(clash.reply, /quel plan/);
  assert.equal(clash.book.decisions.filter(item => !item.replacedBy).length, held.book.decisions.filter(item => !item.replacedBy).length);
});

test("nommer le plan permet le reflet, et la prise déjà gardée reste", () => {
  const asked = turn(input({ text: BRIEFS[8]!.ambiguous, suffix: "refq" }));
  if (asked.kind !== "ask") return;
  const held = turn(input({ text: "Seulement la réaction", suffix: "refa", book: asked.book }));
  if (held.kind !== "apply") return;
  const filmed: Storyboard = {
    ...held.board,
    sequences: held.board.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => ({ ...plan, etat: "tourne" as const, planFilmId: "kept-take" })),
    })),
  };
  const revised = turn(input({ text: "Finalement, montre-le dans le reflet de ce plan.", suffix: "rev", book: held.book, board: filmed }));
  assert.equal(revised.kind, "apply");
  if (revised.kind !== "apply") return;
  const shot = tousLesPlans(revised.board)[0]!;
  assert.match(shot.action, /reflet/);
  assert.match(shot.promptManuel ?? "", /second face visible in the glass/);
  assert.doesNotMatch(shot.promptManuel ?? "", APPARATUS);
  assert.equal(shot.etat, "tourne");
  assert.equal(shot.planFilmId, "kept-take");
  assert.match(revised.reply, /prise déjà gardée/);
});

test("le carnet survit à l'export, un JSON cassé n'est pas écrasé, un ancien livre s'ouvre", () => {
  const asked = turn(input({ text: BRIEFS[0]!.ambiguous, suffix: "saveq" }));
  if (asked.kind !== "ask") return;
  const answered = turn(input({ text: asked.question.choices[1]!.label, suffix: "savea", book: asked.book }));
  if (answered.kind !== "apply") return;
  const opened = readDirectionBook(directionJson(answered.book));
  assert.ok(opened);
  assert.equal(opened!.decisions.filter(item => !item.replacedBy).length, answered.book.decisions.filter(item => !item.replacedBy).length);
  assert.equal(directionPath("board-1"), ".uttu/sw-direction-board-1.json");
  assert.equal(readDirectionBook(null)?.decisions.length, 0);
  assert.equal(readDirectionBook("")?.pending, null);
  assert.equal(readDirectionBook("{"), null);
  const legacy = readDirectionBook(JSON.stringify({
    schema: 1,
    decisions: [{
      id: "old", content: "keep the reaction", effect: "keep the reaction", status: "confirmed", origin: "creator", scope: "scene",
      constraint: { kind: "reveal", audience: "reaction-only", who: "the other person" },
      sceneIds: [], shotIds: ["p1"], createdAt: NOW, updatedAt: NOW,
    }],
    pending: null,
    declined: ["listener"],
  }));
  assert.equal(legacy?.decisions[0]?.constraint.kind, "staging");
  assert.equal(legacy?.decisions[0]?.constraint.kind === "staging" && legacy.decisions[0].constraint.withholds?.subject, "the other person");
  assert.deepEqual(legacy?.declined, ["gaze"]);
  const old = storyboardVide({ id: "ancien-projet", titre: "Ancien", idee: "Une rue.", now: NOW });
  assert.equal(lireStoryboard(JSON.stringify(old))?.id, "ancien-projet");
  const shot = tousLesPlans(answered.board)[0]!;
  const sent = promptWithDirection(answered.board, shot, opened);
  assert.match(sent, /person listening/);
  assert.doesNotMatch(sent, APPARATUS);
});

test("le graphe d'intention porte le schéma générique et inscrit la lecture sans toucher au solde", async () => {
  const graph = directionGraph({ system: DIRECTION_SYSTEM, user: "{\"locale\":\"en\",\"text\":\"hello\"}", seed: 3 }, true);
  assert.equal(graphVerdict(graph, true).allowed, true);
  assert.match(JSON.stringify(graph), /TextGenerate/);
  assert.doesNotMatch(DIRECTION_SYSTEM, FORBIDDEN);
  for (const file of ["direction.ts", "direction-schema.ts", "direction-sim.ts", "direction-model.ts"]) {
    assert.doesNotMatch(readFileSync(new URL(`../src/lib/storyweave/${file}`, import.meta.url), "utf8"), FORBIDDEN, file);
  }
  const kept = new Map<string, string>();
  const storage: StorageLike = {
    getItem: key => kept.get(key) ?? null,
    setItem: (key, value) => { kept.set(key, value); },
    removeItem: key => { kept.delete(key); },
  };
  let balances = 0;
  let posts = 0;
  const locks = { request: async (_name: string, _options: unknown, fn: (lock: unknown) => Promise<unknown>) => fn({}) };
  const ports: ControllerPorts = {
    storage, vault: { list: async () => [], get: async () => null, put: async () => undefined, remove: async () => undefined },
    lock: noLock, paidLocks: locks, sessionId: "tab", client: () => ({
      user: async () => ({ id: "acct" }),
      submit: async () => { posts += 1; return "job-direction"; },
      status: async () => "success",
      job: async () => ({ status: "success", outputs: { "3": { text: ["{\"stance\":\"pass\"}"] } } }),
    }) as ControllerPorts["client"] extends () => infer C ? C : never,
    now: () => new Date(NOW), uuid: () => "job-1", seed: () => 1,
    trancheCapCredits: 10, campaign: { capCredits: 300, priorCredits: 0 },
    balance: async () => { balances += 1; return 0; },
    projectAvailable: async () => true, openWeightsMode: true, purpose: "qualification",
  };
  const text = await createCinemaController(ports).completeDirection({ user: "{\"locale\":\"en\",\"text\":\"hello\"}" });
  assert.equal(text?.text, "{\"stance\":\"pass\"}");
  assert.equal(text?.code, "ok");
  assert.equal(posts, 1);
  assert.equal(balances, 0);
  const noted = readLedger(storage).reservations;
  assert.equal(noted.length, 1);
  assert.equal(noted[0]?.state, "settled");
  assert.equal(noted[0]?.trancheId, "storyweave-direction");
  const closed = createCinemaController({ ...ports, paidLocks: null });
  assert.equal(await closed.completeDirection({ user: "{}" }), null);
  assert.equal(posts, 1);
});
