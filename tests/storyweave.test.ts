import assert from "node:assert/strict";
import test from "node:test";
import { storyboardSwActif } from "../src/lib/storyboard/storyweave.ts";
import { costLine } from "../src/lib/storyweave/cost.ts";
import { archiveOperation, duplicateOperation, lockFields, parseLocks, reorderOperation } from "../src/lib/storyweave/journal.ts";
import { cuesOf, scenesOf } from "../src/lib/storyweave/script.ts";
import { buildCut } from "../src/lib/storyweave/cut.ts";
import { mixSpans } from "../src/lib/montage/edit.ts";
import { mentionsInKind } from "../src/lib/creation/mentions.ts";
import { filmFacts, filmLabel } from "../src/lib/storyweave/film-gate.ts";
import { agentCost } from "../src/lib/storyweave/cost.ts";
import { resolveTakeQuote } from "../src/lib/render/billed-quote.ts";
import { durationHolds } from "../src/lib/storyboard/u11-agent.ts";
import {
  acceptResync, audioDrift, boardInOrder, buildTimeline, emptySwEdit, freezeAudio, laneOf, LANES, packClips, quotableDuration, readSwEdit, shotSpan, splitShot, trimShot,
} from "../src/lib/storyweave/timeline.ts";
import { parseVersions, publishVersion, readChat } from "../src/lib/storyweave/versions.ts";
import { zipNames, zipStore } from "../src/lib/storyweave/zip.ts";
import { dialogueVide, planVide, storyboardVide, type Storyboard } from "../src/lib/storyboard/storyboard.ts";

function board(): Storyboard {
  const now = "2026-11-02T00:00:00.000Z";
  const sb = storyboardVide({ id: "lantern-a", titre: "Night walk", idee: "A walk.", now });
  const first = planVide("shot-a", "paysage");
  first.titre = "Street";
  first.action = "She walks.";
  first.duree = 10;
  first.dialogue = { ...dialogueVide(), type: "voixoff", qui: null, texte: "Morning can wait.", source: "uttu", propositions: [] };
  const second = planVide("shot-b", "paysage");
  second.titre = "Gate";
  second.action = "He opens the gate.";
  second.duree = 8;
  second.dialogue = { ...dialogueVide(), type: "replique", qui: "Kai", texte: "This way.", source: "uttu", propositions: [] };
  sb.musique = "piano";
  sb.sequences = [{ id: "seq-a", titre: "", resume: "", plans: [first, second] }];
  return sb;
}

test("the explicit sw query is a flag, separate from the public /storyboard gate", () => {
  assert.equal(storyboardSwActif("?storyboard=sw"), true);
  assert.equal(storyboardSwActif("storyboard=sw"), true);
  assert.equal(storyboardSwActif(""), false);
  assert.equal(storyboardSwActif("?storyboard=u11"), false);
  assert.equal(storyboardSwActif("?storyboard=legacy"), false);
  assert.equal(storyboardSwActif("?storyboard=1"), false);
});

test("unmeasured costs are not a number", () => {
  assert.deepEqual(costLine(null), { kind: "before-launch" });
  assert.deepEqual(costLine(0), { kind: "before-launch" });
  assert.deepEqual(costLine(undefined), { kind: "before-launch" });
  assert.deepEqual(costLine(12.2), { kind: "estimated", credits: 12.2 });
});

test("the board draws three lanes and a trim can desync sound", () => {
  const sb = board();
  const edit = emptySwEdit();
  const clips = buildTimeline(sb, edit, new Set());
  assert.deepEqual(LANES, ["video", "sound", "text"]);
  for (const lane of LANES) assert.equal(clips.some(clip => laneOf(clip.track) === lane), true, lane);
  assert.equal(clips.some(clip => clip.track === "voice"), true);
  assert.equal(clips.some(clip => clip.track === "music"), true);
  const frozen = freezeAudio(sb, edit, new Set());
  const trimmed = trimShot(frozen, "shot-a", 9);
  assert.equal(shotSpan(sb.sequences[0]!.plans[0]!, trimmed), 9);
  assert.equal(quotableDuration(9), null);
  assert.equal(quotableDuration(8.1), 8);
  const drift = audioDrift(sb, trimmed, new Set());
  assert.equal(drift.some(item => item.shotId === "shot-b"), true);
  const synced = acceptResync(trimmed);
  assert.deepEqual(audioDrift(sb, synced, new Set()), []);
  const text = buildTimeline(sb, edit, new Set()).filter(clip => clip.track === "text");
  const packed = packClips(text, 1.2);
  for (let index = 1; index < packed.length; index += 1) {
    assert.ok(packed[index]!.start >= packed[index - 1]!.start + packed[index - 1]!.duration - 0.05);
  }
  const scenes = scenesOf(sb, edit);
  assert.equal(scenes[0]?.proposal, true);
  assert.equal(scenes[0]?.voice, true);
  assert.equal(cuesOf(sb, edit).some(cue => cue.group === "narration" && !cue.recorded), true);
  assert.equal(cuesOf(sb, edit).some(cue => cue.group === "music"), true);
});

test("a published version has no public address", () => {
  const sb = board();
  const versions = publishVersion([], sb, "2026-11-02T03:34:00.000Z");
  assert.equal(versions.length, 1);
  assert.equal(versions[0]?.name, "1");
  assert.equal("url" in (versions[0] as object), false);
  const raw = JSON.stringify(versions);
  assert.equal(raw.includes("http"), false);
  assert.equal(parseVersions(raw)?.[0]?.board.titre, "Night walk");
  assert.equal(parseVersions("{"), null);
  assert.equal(parseVersions("")?.length, 0);
  assert.equal(parseVersions("{\"board\":1}"), null);
  assert.equal(readSwEdit("{"), null);
  assert.equal(readChat("{"), null);
  const legacy = parseVersions(JSON.stringify([{ id: "v1", name: "1", savedAt: "2026-11-02T03:34:00.000Z", board: sb }]));
  assert.equal(legacy?.[0]?.board.titre, "Night walk");
  assert.equal(legacy?.[0]?.chat.length, 0);
  assert.deepEqual(legacy?.[0]?.edit.sources, {});
});

test("journal operations stay inside the cinema kinds", () => {
  const scope = { projectId: "atelier", storyboardId: "lantern-a" };
  assert.equal(reorderOperation(scope, 2, ["shot-b", "shot-a"]).kind, "storyboard.reorder");
  assert.equal(archiveOperation(scope, "shot-a", 1).kind, "shot.archive");
  assert.equal(duplicateOperation(scope, "shot-a", 1).kind, "shot.duplicate");
  assert.equal(lockFields(true).includes("dialogue"), true);
  assert.deepEqual(lockFields(false), []);
  assert.deepEqual(parseLocks(JSON.stringify({ "shot-a": ["dialogue", "nope"] })), { "shot-a": ["dialogue"] });
});

test("a zip groups the files of one element", () => {
  const archive = zipStore([
    { name: "sheet.webp", data: new TextEncoder().encode("sheet") },
    { name: "view.webp", data: new TextEncoder().encode("view") },
  ]);
  assert.deepEqual(zipNames(archive), ["sheet.webp", "view.webp"]);
  assert.equal(archive[0], 0x50);
  assert.equal(archive[1], 0x4b);
});

test("a move is measured on the board after the move, and a split cuts the shot", () => {
  const sb = board();
  const frozen = freezeAudio(sb, emptySwEdit(), new Set());
  assert.equal(audioDrift(sb, frozen, new Set()).length, 0);
  const moved = boardInOrder(sb, ["shot-b", "shot-a"]);
  const drift = audioDrift(moved, frozen, new Set());
  assert.equal(drift.some(item => item.id === "voice:shot-a" && item.from === 0 && item.to === 8), true);
  assert.equal(drift.some(item => item.id === "voice:shot-b"), true);
  const kept = frozen;
  assert.equal(audioDrift(sb, kept, new Set()).length, 0);
  const synced = acceptResync(frozen);
  assert.equal(audioDrift(moved, synced, new Set()).length, 0);
  const row = { start: 0, duration: 10 };
  assert.equal(splitShot(emptySwEdit(), "shot-a", 0.2, row.start, row.duration), null);
  const cut = splitShot(emptySwEdit(), "shot-a", 4, row.start, row.duration);
  assert.equal(cut?.cuts["shot-a"], 4);
  const clips = buildTimeline(sb, cut!, new Set()).filter(item => item.shotId === "shot-a" && item.track === "video");
  assert.equal(clips.length, 2);
  assert.equal(clips[0]?.duration, 4);
  assert.equal(clips[1]?.start, 4);
});

test("the export carries picture, voice, music and text, and a refused balance is not a success", () => {
  const sb = board();
  const edit = emptySwEdit();
  edit.sources = { "voice:shot-a": "Projets/atelier/Assets/voice.wav", music: "Projets/atelier/Assets/bed.wav" };
  edit.volume = { "voice:shot-a": 0.5 };
  const built = buildCut(sb, edit, {
    video: { "shot-a": { url: "blob:picture", seconds: 10, kind: "image" } },
    audio: {
      "voice:shot-a": { url: "blob:voice", seconds: 3, kind: "audio" },
      music: { url: "blob:music", seconds: 18, kind: "audio" },
    },
  });
  assert.equal(built.edit.video.length > 0, true);
  assert.equal(built.edit.integrated, true);
  assert.equal(built.edit.audio.some(clip => clip.track === "voix" && clip.at === 0 && clip.volume === 0.5), true);
  assert.equal(built.edit.audio.some(clip => clip.track === "musique"), true);
  assert.equal(built.captions.some(item => item.text === "Morning can wait."), true);
  assert.equal(built.missing.includes("Gate"), true);
  const quote = resolveTakeQuote("h3-4pas-5s-horizontal", []);
  const label = filmLabel(quote);
  assert.equal(label.kind, "billed");
  if (label.kind === "billed") {
    assert.equal(label.credits, 4);
    assert.equal(label.ceiling, 6);
  }
  assert.equal(filmFacts(null, quote).block, "unreadable");
  assert.equal(filmFacts({ credits: 0, readAt: 0 }, quote).block, "empty");
  assert.equal(filmFacts({ credits: 1, readAt: 0 }, quote).block, "low");
  assert.equal(filmFacts({ credits: 20, readAt: 0 }, quote).allowed, true);
  const priced = agentCost({ estimatedCredits: null, uncertaintyCredits: null, basis: "unavailable" }, 3);
  assert.equal(priced.kind, "estimated");
  if (priced.kind === "estimated") {
    assert.equal(priced.ceiling, 3);
    assert.ok(priced.credits > 0.4);
  }
  const before = board();
  const after = board();
  after.sequences[0]!.plans[0]!.duree = 5;
  assert.deepEqual(durationHolds(before, after), [{ shot: "Street", from: 10, to: 5 }]);
});

test("a voice joins the shot's sound instead of sitting on top of it", () => {
  const sb = board();
  const edit = emptySwEdit();
  edit.sources = { "voice:shot-a": "Projets/atelier/Assets/voice.wav" };
  const built = buildCut(sb, edit, {
    video: { "shot-a": { url: "blob:take", seconds: 10, kind: "video" } },
    audio: { "voice:shot-a": { url: "blob:voice", seconds: 3, kind: "audio" } },
  });
  const spans = mixSpans(built.edit);
  const voice = spans.find(span => span.source === "blob:voice");
  const picture = spans.filter(span => span.source === "blob:take");
  assert.ok(voice);
  assert.ok(picture.some(span => span.volume < 1 && span.at < voice!.at + voice!.duration));
  assert.ok(picture.some(span => span.volume === 1 && span.at >= voice!.at + voice!.duration - 0.01));
  const library = [
    { name: "Kai", kind: "cast" },
    { name: "Kai", kind: "decor" },
    { name: "Uttu", kind: "cast" },
    { name: "Quay", kind: "decor" },
  ];
  assert.deepEqual(mentionsInKind("Meet @Uttu at @Quay", library, "cast").map(item => item.name), ["Uttu"]);
  assert.deepEqual(mentionsInKind("Meet @Uttu at @Quay", library, "decor").map(item => item.name), ["Quay"]);
  assert.deepEqual(mentionsInKind("@Kai speaks", library, "cast"), []);
  assert.deepEqual(mentionsInKind("@Kai speaks", library, "decor"), []);
});
