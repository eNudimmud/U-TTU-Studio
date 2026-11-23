import assert from "node:assert/strict";
import test from "node:test";
import { vaultPathFromZip } from "../src/lib/coffre/import.ts";
import { lireStoryboard, planVide, storyboardVide, tousLesPlans, type PlanSB, type Storyboard } from "../src/lib/storyboard/storyboard.ts";
import {
  consultDirection, cutSummary, directionJson, editDecision, emptyDirectionBook, promptWithDirection, readDirectionBook, rebakeBoard, removeDecision, undirectedBoard,
  type DirectionBook, type DirectionInput,
} from "../src/lib/storyweave/direction.ts";

const NOW = "2026-11-22T12:00:00.000Z";
const AMBIGUOUS = "Dans le train, elle reconnaît quelqu’un et se fige.";
const ANSWER = "Seulement sa réaction. On découvrira que c’est son frère à la gare. Pour le son, surprends-moi.";
const PRECISE = "Dans le train, elle reconnaît quelqu’un et se fige. On ne voit que sa réaction. On découvre que c’est son frère à la gare.";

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

function hold(board: Storyboard): PlanSB {
  const plan = tousLesPlans(board).find(item => item.id === "p-hold");
  assert.ok(plan, "le plan du wagon existe");
  return plan;
}

test("un brief ambigu pose la question, et la réponse change le découpage et le prompt", () => {
  const before = undirectedBoard(AMBIGUOUS, { now: NOW, suffix: "avant" });
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "q" }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  assert.match(asked.question.text, /spectateur/);
  assert.deepEqual(asked.question.choices.map(choice => choice.id), ["together", "reaction"]);
  assert.equal(asked.book.pending?.topic, "reveal");

  const answered = consultDirection(input({ text: ANSWER, suffix: "a", book: asked.book }));
  assert.equal(answered.kind, "apply");
  if (answered.kind !== "apply") return;
  const active = answered.book.decisions.filter(item => !item.replacedBy);
  assert.equal(active.filter(item => item.status === "confirmed" && item.constraint.kind === "reveal").length, 1);
  assert.equal(active.filter(item => item.status === "delegated" && item.constraint.kind === "sound-scope").length, 1);
  assert.equal(active.filter(item => item.status === "proposed" && item.constraint.kind === "sound").length, 1);
  assert.equal(active.some(item => item.scope === "project"), false);
  assert.match(answered.reply, /wagon/);
  assert.match(answered.reply, /annonce du prochain arrêt/);
  assert.match(answered.reply, /frère/);

  const train = hold(answered.board);
  const station = tousLesPlans(answered.board).find(item => item.id === "p-reveal");
  assert.equal(train.cadrage, "serre");
  assert.match(train.action, /Pas de contrechamp/);
  assert.equal(train.son.ambiance.length > 0, true);
  assert.match(train.promptManuel ?? "", /The audience does not see who she recognizes\. No reverse shot\./);
  assert.doesNotMatch(train.promptManuel ?? "", /frère|caché|gare|Stay on her|hidden until/);
  assert.match(answered.book.decisions.find(item => item.constraint.kind === "reveal")?.content ?? "", /frère/);
  assert.equal(tousLesPlans(answered.board).some(item => item.id === "p-reverse"), false);
  assert.ok(station);
  assert.match(station.action, /première fois/);
  assert.equal(station.son.ambiance, "");
  assert.equal(answered.board.musique, "");

  const beforePrompt = before.sequences[0]!.plans[0]!.promptManuel;
  assert.equal(beforePrompt, null);
  assert.equal(before.sequences[0]!.plans[0]!.cadrage, "moyen");
  assert.notEqual(cutSummary(before), cutSummary(answered.board));
  console.log("\n--- découpage avant la réponse ---\n" + cutSummary(before));
  console.log("\n--- découpage après la réponse ---\n" + cutSummary(answered.board));
});

test("un brief déjà précis n’pose pas la question", () => {
  const direct = consultDirection(input({ text: PRECISE, suffix: "p" }));
  assert.equal(direct.kind, "apply");
  if (direct.kind !== "apply") return;
  assert.equal(direct.book.pending, null);
  assert.match(hold(direct.board).action, /Pas de contrechamp/);
  assert.match(hold(direct.board).promptManuel ?? "", /No reverse shot/);

  const fromScript = consultDirection(input({
    text: AMBIGUOUS,
    suffix: "s",
    brief: { idee: "", logline: "", scenario: "À la gare, on découvre que c’est son frère." },
  }));
  assert.equal(fromScript.kind, "apply");
  if (fromScript.kind !== "apply") return;
  assert.equal(fromScript.book.decisions.find(item => item.constraint.kind === "reveal")?.origin, "script");
  assert.equal(fromScript.book.pending, null);
});

test("une délégation partielle autorise le son et garde la décision visuelle", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "q2" }));
  assert.equal(asked.kind, "ask");
  if (asked.kind !== "ask") return;
  const visual = consultDirection(input({
    text: "Seulement sa réaction. On découvrira que c’est son frère à la gare.",
    suffix: "v",
    book: asked.book,
  }));
  assert.equal(visual.kind, "apply");
  if (visual.kind !== "apply") return;
  assert.equal(hold(visual.board).son.ambiance, "");
  const sound = consultDirection(input({
    text: "Surprends-moi sur le son",
    suffix: "son",
    book: visual.book,
    board: visual.board,
    brief: { idee: AMBIGUOUS, logline: "", scenario: PRECISE },
  }));
  assert.equal(sound.kind, "apply");
  if (sound.kind !== "apply") return;
  const train = hold(sound.board);
  assert.equal(train.cadrage, "serre");
  assert.match(train.action, /Pas de contrechamp/);
  assert.match(train.son.ambiance, /annonce du prochain arrêt/);
  assert.match(train.promptManuel ?? "", /No reverse shot/);
  assert.match(train.promptManuel ?? "", /Sound:/);
  const active = sound.book.decisions.filter(item => !item.replacedBy);
  assert.equal(active.filter(item => item.status === "proposed").length, 1);
  assert.equal(active.find(item => item.constraint.kind === "sound")?.scope, "scene");
  assert.equal(sound.board.musique, "");
  assert.equal(tousLesPlans(sound.board).find(item => item.id === "p-reveal")?.son.ambiance, "");
});

test("un changement d’avis révise le plan et signale la gare, sans effacer la prise", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "q3" }));
  if (asked.kind !== "ask") return;
  const visual = consultDirection(input({ text: "Seulement sa réaction. C’est son frère, à la gare.", suffix: "v3", book: asked.book }));
  assert.equal(visual.kind, "apply");
  if (visual.kind !== "apply") return;
  const filmed: Storyboard = {
    ...visual.board,
    sequences: visual.board.sequences.map(seq => ({
      ...seq,
      plans: seq.plans.map(plan => plan.id === "p-hold" ? { ...plan, etat: "tourne", planFilmId: "sb-train-p-hold" } : plan),
    })),
  };
  const revised = consultDirection(input({
    text: "Finalement, montre son frère dans le reflet.",
    suffix: "rev",
    book: visual.book,
    board: filmed,
  }));
  assert.equal(revised.kind, "apply");
  if (revised.kind !== "apply") return;
  const train = hold(revised.board);
  assert.match(train.action, /reflet/);
  assert.match(train.promptManuel ?? "", /reflection/);
  assert.equal(train.planFilmId, "sb-train-p-hold");
  assert.equal(train.etat, "tourne");
  assert.match(revised.reply, /gare/);
  assert.match(revised.reply, /prise/);
  const station = tousLesPlans(revised.board).find(item => item.id === "p-reveal");
  assert.match(station?.action ?? "", /reflet|face à face/);
  assert.doesNotMatch(station?.action ?? "", /première fois/);
});

test("la décision survit à la fermeture, à l’export, et un ancien projet s’ouvre", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "q4" }));
  if (asked.kind !== "ask") return;
  const answered = consultDirection(input({ text: ANSWER, suffix: "a4", book: asked.book }));
  if (answered.kind !== "apply") return;
  const raw = directionJson(answered.book);
  const opened = readDirectionBook(raw);
  assert.ok(opened);
  assert.equal(opened.decisions.filter(item => !item.replacedBy).length, answered.book.decisions.filter(item => !item.replacedBy).length);
  assert.equal(opened.pending, null);
  const again = consultDirection(input({ text: AMBIGUOUS, suffix: "again", book: opened, board: answered.board }));
  assert.notEqual(again.kind, "ask");

  assert.equal(readDirectionBook(null)?.decisions.length, 0);
  const blank = readDirectionBook("");
  assert.ok(blank);
  assert.equal(blank.decisions.length, 0);
  assert.equal(blank.pending, null);
  assert.equal(readDirectionBook("{"), null);
  const old = storyboardVide({ id: "ancien-projet", titre: "Ancien", idee: "Une rue.", now: NOW });
  assert.equal(lireStoryboard(JSON.stringify(old))?.id, "ancien-projet");
  assert.equal(vaultPathFromZip("U-TTU-Studio/Projets/atelier/.uttu/sw-direction-train.json"), "Projets/atelier/.uttu/sw-direction-train.json");

  const future = planVide("p-future", "paysage");
  future.action = "Elle baisse les yeux.";
  future.cadrage = "moyen";
  const withFuture: Storyboard = {
    ...answered.board,
    sequences: answered.board.sequences.map(seq => seq.id === "s-hold" ? { ...seq, plans: [...seq.plans, future] } : seq),
  };
  const prompt = promptWithDirection(withFuture, future, opened);
  assert.match(prompt, /No reverse shot/);
});

test("une phrase ordinaire ne pose pas de question, et un choix reste modifiable", () => {
  const quiet = consultDirection(input({ text: "A quiet walk at night, one line at the gate.", suffix: "walk", locale: "en" }));
  assert.equal(quiet.kind, "pass");
  const english = consultDirection(input({ text: "On the train, she recognizes someone and freezes.", suffix: "en", locale: "en" }));
  assert.equal(english.kind, "ask");
  if (english.kind !== "ask") return;
  assert.match(english.question.text, /viewer/);

  const answered = consultDirection(input({ text: ANSWER, suffix: "edit", book: (consultDirection(input({ text: AMBIGUOUS, suffix: "qe" })) as { book: DirectionBook }).book }));
  if (answered.kind !== "apply") return;
  const id = answered.book.decisions.find(item => item.constraint.kind === "sound")!.id;
  const edited = editDecision(answered.book, id, "Un silence, puis le frein du train.", NOW);
  const baked = rebakeBoard(answered.board, edited);
  assert.match(edited.decisions.find(item => item.id === id)?.content ?? "", /silence/);
  assert.doesNotMatch(hold(baked).promptManuel ?? "", /silence|frein/);
  assert.match(hold(baked).promptManuel ?? "", /No reverse shot/);
  const removed = removeDecision(edited, id, NOW);
  const cleared = rebakeBoard(baked, removed);
  assert.equal(removed.decisions.find(item => item.id === id)?.replacedBy, "removed");
  assert.equal(hold(cleared).son.ambiance, "");
});

test("une réponse rapide peut être complétée ensuite, sans reposer la question", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "chip" }));
  if (asked.kind !== "ask") return;
  const chip = consultDirection(input({ text: "Seulement sa réaction", suffix: "chip2", book: asked.book }));
  assert.equal(chip.kind, "apply");
  if (chip.kind !== "apply") return;
  assert.equal(chip.book.pending, null);
  assert.equal(chip.board.sequences.flatMap(seq => seq.plans).some(plan => plan.id === "p-reveal"), false);
  const later = consultDirection(input({
    text: "Seulement sa réaction. On découvrira que c’est son frère à la gare.",
    suffix: "chip3",
    book: chip.book,
    board: chip.board,
  }));
  assert.equal(later.kind, "apply");
  if (later.kind !== "apply") return;
  assert.equal(later.book.pending, null);
  const reveal = later.book.decisions.find(item => !item.replacedBy && item.constraint.kind === "reveal");
  assert.equal(reveal?.constraint.kind === "reveal" && reveal.constraint.who, "son frère");
  assert.match(later.board.sequences.flatMap(seq => seq.plans).map(plan => plan.action).join("\n"), /première fois/);
});

const FRENCH = /[éèêëàâäùûüôöîïçœ«»]|\b(?:elle|dans|le|la|les|pas|de|du|des|une|frère|frere|gare|annonce|contrechamp|reste|cadre|wagon|voit|pour|première|premiere|quelqu|caché|cache|jusqu)\b/i;

test("aucun texte français ne fuit dans le prompt envoyé au modèle", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "frq" }));
  if (asked.kind !== "ask") return;
  const answered = consultDirection(input({ text: ANSWER, suffix: "fra", book: asked.book }));
  assert.equal(answered.kind, "apply");
  if (answered.kind !== "apply") return;
  for (const plan of tousLesPlans(answered.board)) {
    assert.doesNotMatch(plan.promptManuel ?? "", FRENCH, plan.id);
  }
  const train = hold(answered.board);
  assert.equal(train.promptManuel, "Close-up. She stays in frame in the carriage. She recognizes someone and freezes. Static camera, it does not move. The audience does not see who she recognizes. No reverse shot. Sound: The next-stop announcement covers the start of her breathing.");
  const station = tousLesPlans(answered.board).find(item => item.id === "p-reveal");
  assert.match(station?.promptManuel ?? "", /At the station, the audience sees her brother for the first time/);
  assert.doesNotMatch(station?.promptManuel ?? "", /hidden|caché|until the station/);
  const trace = answered.book.decisions.find(item => !item.replacedBy && item.constraint.kind === "reveal");
  assert.match(trace?.content ?? "", /Son frère reste caché jusqu’à la gare|frère/);
});

test("montrer le frère sans dire où contredit la décision au lieu de l’effacer", () => {
  const asked = consultDirection(input({ text: AMBIGUOUS, suffix: "q5" }));
  if (asked.kind !== "ask") return;
  const visual = consultDirection(input({ text: "Seulement sa réaction. Son frère, à la gare.", suffix: "v5", book: asked.book }));
  if (visual.kind !== "apply") return;
  const clash = consultDirection(input({ text: "Montre son frère.", suffix: "clash", book: visual.book, board: visual.board }));
  assert.equal(clash.kind, "contradict");
  if (clash.kind !== "contradict") return;
  assert.match(clash.reply, /caché/);
  assert.equal(clash.book.decisions.filter(item => !item.replacedBy).length, visual.book.decisions.filter(item => !item.replacedBy).length);
});
