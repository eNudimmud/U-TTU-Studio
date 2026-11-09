"use client";

// StoryWeave shell. It renders the U1.1 board, the cinema journal and the montage export.
// It does not cancel a Comfy job. ?storyboard=sw is the only address that mounts it.

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { shotRevisionOf, storyboardRevisionOf } from "@/lib/cinema/context";
import { cinemaMetaPath, parseMeta } from "@/lib/cinema/journal";
import type { EditableShotField, Operation, Scope } from "@/lib/cinema/types";
import { exportMp4 } from "@/lib/montage/encode";
import { majPlan, tousLesPlans, trouverPlan, type PlanSB, type RefPlan, type Storyboard } from "@/lib/storyboard/storyboard";
import { reglagesDuPlan } from "@/lib/storyboard/devis";
import type { ContexteEcriture } from "@/lib/storyboard/ecrire";
import { buildCut } from "@/lib/storyweave/cut";
import { filmFacts } from "@/lib/storyweave/film-gate";
import {
  acceptResync, addText, audioDrift, boardInOrder, buildTimeline, editPath, emptySwEdit, freezeAudio, hideClip, locksPath, readSwEdit,
  quotableDuration, shotRows, splitShot, swEditJson, trimShot, type SwClip, type SwEdit,
} from "@/lib/storyweave/timeline";
import { archiveOperation, finishOperation, lockFields, parseLocks, patchOperation, reorderOperation } from "@/lib/storyweave/journal";
import { chatJson, chatPath, parseChat, publishVersion, readChat, parseVersions, versionsJson, versionsPath, type SwChatLine, type SwVersion } from "@/lib/storyweave/versions";
import { useStudio } from "../app/studio-session";
import { UniverseSwitch, UniverseSync } from "../app/universe";
import type { ToolRequest } from "./sound-desk";
import { useRefPicture } from "../storyboard/storyboard-ui";
import type { Storyboards } from "../storyboard/use-storyboards";
import { Conversation, type ChatItem } from "./conversation";
import { Icon, ICON } from "./icons";
import { Panel, type SwElement, type SwView } from "./panel";
import { Timeline } from "./timeline";
import { useStoryweaveTurn } from "./use-turn";
import "./storyweave.css";

const LOCALES = ["en", "fr", "de", "es"] as const;

async function fileFrom(url: string, name: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(name);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type || "application/octet-stream" });
}
let messageId = 0;
const mid = () => `m${messageId += 1}`;

export function StoryWeave({
  sb, data, known, aller, onStart,   filming, seed = "", ready = false,
}: {
  sb: Storyboard | null;
  data: Storyboards;
  known: ContexteEcriture;
  aller: (id: string | null) => void;
  onStart: (ids: string[]) => void;
  filming: boolean;
  seed?: string;
  ready?: boolean;
}) {
  const { t } = useI18n();
  const { locale, setLocale } = useLocaleSwitch();
  const studio = useStudio();
  const picture = useRefPicture();
  const [view, setView] = useState<SwView>("overview");
  const [panel, setPanel] = useState(false);
  const [focus, setFocus] = useState(false);
  const [shotId, setShotId] = useState<string | null>(null);
  const [element, setElement] = useState<SwElement | null>(null);
  const [edit, setEdit] = useState<SwEdit>(emptySwEdit());
  const [locks, setLocks] = useState<Record<string, EditableShotField[]>>({});
  const [versions, setVersions] = useState<SwVersion[]>([]);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [lang, setLang] = useState(false);
  const [clock, setClock] = useState(0);
  const [filmNote, setFilmNote] = useState("");
  const [filmArmed, setFilmArmed] = useState<string | null>(null);
  const [toolBusy, setToolBusy] = useState(false);
  const [banner, setBanner] = useState("");
  const undos = useRef(new Map<string, { operationId: string | null; edit: SwEdit }>());
  const dismissed = useRef("");
  const held = useRef({ edit: false, chat: false, versions: false });
  const loaded = useRef<string | null>(null);
  const chatBoard = useRef<string | null>(null);
  const editRef = useRef(edit);
  editRef.current = edit;

  const filmed = useMemo(() => new Set((sb ? tousLesPlans(sb) : []).filter(plan => data.priseDuPlan(plan)).map(plan => plan.id)), [sb, data]);

  const say = (item: ChatItem) => setItems(list => [...list, item].slice(-40));

  const turn = useStoryweaveTurn(sb, data, known, aller, locks, shotId, (text) => {
    say({ id: mid(), kind: "uttu", text });
  }, () => undefined);

  useEffect(() => {
    if (!turn.phase) return;
    const timer = window.setInterval(() => setClock(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [turn.phase]);
  void clock;

  useEffect(() => {
    if (!sb) {
      chatBoard.current = null;
      setEdit(emptySwEdit()); setLocks({}); setVersions([]); setItems([]); loaded.current = null;
      return;
    }
    const boardId = sb.id;
    const switching = chatBoard.current !== null && chatBoard.current !== boardId;
    chatBoard.current = boardId;
    let gone = false;
    loaded.current = null;
    void (async () => {
      const [editRaw, lockRaw, versionRaw, chatRaw] = await Promise.all([
        studio.readProjectFile(editPath(boardId)),
        studio.readProjectFile(locksPath(boardId)),
        studio.readProjectFile(versionsPath(boardId)),
        studio.readProjectFile(chatPath(boardId)),
      ]);
      if (gone) return;
      const editRead = readSwEdit(editRaw);
      const versionRead = parseVersions(versionRaw);
      const chatRead = readChat(chatRaw);
      held.current = { edit: editRead === null, chat: chatRead === null, versions: versionRead === null };
      if (editRead === null || versionRead === null || chatRead === null) setBanner(t("storyweave.corruptFile"));
      else setBanner("");
      if (editRead) setEdit(editRead);
      setLocks(parseLocks(lockRaw));
      if (versionRead) setVersions(versionRead);
      // An empty file must not wipe lines the visitor already sent while the read was in flight.
      // Switching boards replaces the thread. A saved thread fills an empty screen.
      if (chatRead) {
        const restored = chatRead.map(line => ({ id: line.id, kind: line.role, text: line.text, refs: line.refs }));
        setItems(current => {
          if (switching || current.length === 0) return restored;
          const seen = new Set(current.map(item => item.id));
          const older = restored.filter(item => !seen.has(item.id));
          return [...older, ...current].slice(-40);
        });
      }
      loaded.current = boardId;
    })();
    return () => { gone = true; };
  }, [sb?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const persistEdit = (next: SwEdit) => {
    setEdit(next);
    if (sb && !held.current.edit) void studio.writeProjectFile(editPath(sb.id), swEditJson(next));
  };

  const chatLines = (list: ChatItem[]): SwChatLine[] => parseChat(list.flatMap(item => item.kind === "you" || item.kind === "uttu" ? [{ id: item.id, role: item.kind, text: item.text, refs: item.kind === "you" ? item.refs ?? [] : [] }] : []));

  useEffect(() => {
    if (!sb || loaded.current !== sb.id || held.current.chat) return;
    void studio.writeProjectFile(chatPath(sb.id), chatJson(chatLines(items)));
  }, [items, sb?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (studio.run.phase === "error") setFilmNote(studio.run.message);
  }, [studio.run]);

  useEffect(() => {
    const host = window as Window & { __uttuStoryweave?: { exportMp4: typeof exportMp4; buildCut: typeof buildCut } };
    host.__uttuStoryweave = { exportMp4, buildCut };
    return () => { delete host.__uttuStoryweave; };
  }, []);

  const scopeOf = (): Scope | null => sb && studio.studio.project ? { projectId: studio.studio.project, storyboardId: sb.id } : null;

  const metaOf = async () => {
    if (!sb) return null;
    return parseMeta(await studio.readProjectFile(cinemaMetaPath(sb.id)) ?? null, sb.id);
  };

  const logUndo = (text: string, operationId: string | null, previous: SwEdit) => {
    const id = mid();
    undos.current.set(id, { operationId, edit: previous });
    say({
      id, kind: "log", text, onUndo: () => {
        const entry = undos.current.get(id);
        if (!entry) return;
        const scope = scopeOf();
        if (entry.operationId && scope) void studio.cinema.undo(scope, entry.operationId).then(() => studio.cinemaChanged());
        persistEdit(entry.edit);
        say({ id: mid(), kind: "log", text: t("storyweave.undone") });
      },
    });
  };

  const commit = async (ops: Operation[], label: string, next: SwEdit, takeIds?: Record<string, string[]>) => {
    const scope = scopeOf();
    const previous = edit;
    if (!scope) { say({ id: mid(), kind: "log", text: t("storyweave.journalFail") }); return false; }
    const result = await studio.cinema.applyLocal(scope, ops, { locks, userText: label, ...(takeIds ? { takeIds } : {}) });
    if (!result.ok) { say({ id: mid(), kind: "log", text: t("storyweave.journalFail") }); return false; }
    persistEdit(next);
    studio.cinemaChanged();
    logUndo(label, result.data?.operationId ?? null, previous);
    return true;
  };

  const openView = (next: SwView) => { setView(next); setPanel(true); };
  const openShot = (id: string) => { setShotId(id); openView("shot"); };

  const onTrim = (id: string, duration: number) => {
    if (!sb) return;
    const previous = edit;
    const frozen = freezeAudio(sb, edit, filmed);
    const next = trimShot(frozen, id, duration);
    const plan = tousLesPlans(sb).find(item => item.id === id);
    const index = tousLesPlans(sb).findIndex(item => item.id === id) + 1;
    const quotable = quotableDuration(duration);
    const label = t("storyweave.youTrim", { n: String(index), from: String(plan?.duree ?? ""), to: String(Math.round(duration * 10) / 10) });
    if (plan && quotable && quotable !== plan.duree) {
      void (async () => {
        const meta = await metaOf();
        if (!meta) return;
        const trimmed = { ...next, trim: { ...next.trim } };
        delete trimmed.trim[id];
        const ok = await commit([patchOperation(scopeOf()!, id, shotRevisionOf(meta, id), { duree: quotable })], label, trimmed);
        if (ok) propose(sb, trimmed);
      })();
      return;
    }
    persistEdit(next);
    logUndo(label, null, previous);
    propose(sb, next);
  };

  const propose = (board: Storyboard, next: SwEdit) => {
    const drift = audioDrift(board, next, filmed);
    const sig = drift.map(item => `${item.id}:${item.to}`).join("|");
    if (!drift.length || sig === dismissed.current) return;
    say({
      id: mid(), kind: "resync", text: t("storyweave.resyncAsk", { label: drift.map(item => item.label).filter(Boolean).join(", ") }),
      onAccept: () => { dismissed.current = ""; persistEdit(acceptResync(next)); say({ id: mid(), kind: "log", text: t("storyweave.resyncDone", { label: drift[0]?.label || "" }) }); },
      onLater: () => { dismissed.current = sig; },
    });
  };

  const onReorder = (from: number, to: number) => {
    if (!sb) return;
    const ids = tousLesPlans(sb).map(plan => plan.id);
    const [moved] = ids.splice(from, 1);
    if (!moved) return;
    ids.splice(to, 0, moved);
    const frozen = freezeAudio(sb, edit, filmed);
    void (async () => {
      const meta = await metaOf();
      const scope = scopeOf();
      if (!meta || !scope) return;
      const ok = await commit([reorderOperation(scope, storyboardRevisionOf(meta), ids)], t("storyweave.youReorder"), frozen);
      if (ok) propose(boardInOrder(sb, ids), frozen);
    })();
  };

  const onSplit = (id: string, at: number) => {
    if (!sb) return;
    const row = shotRows(sb, edit).find(item => item.plan.id === id);
    const next = row ? splitShot(edit, id, at, row.start, row.duration) : null;
    if (!next) { say({ id: mid(), kind: "log", text: t("storyweave.splitNeed") }); return; }
    persistEdit(next);
    say({ id: mid(), kind: "log", text: t("storyweave.splitDone", { time: String(Math.round(at * 10) / 10) }) });
  };

  const onDelete = (clip: SwClip) => {
    if (!sb) return;
    if (clip.track === "video" && clip.shotId) {
      const index = tousLesPlans(sb).findIndex(plan => plan.id === clip.shotId) + 1;
      void (async () => {
        const meta = await metaOf();
        const scope = scopeOf();
        if (!meta || !scope || !clip.shotId) return;
        await commit([archiveOperation(scope, clip.shotId, shotRevisionOf(meta, clip.shotId))], t("storyweave.youDelete", { n: String(index) }), edit);
      })();
      return;
    }
    const previous = edit;
    persistEdit(hideClip(edit, clip.id));
    logUndo(t("storyweave.youDelete", { n: clip.label || "" }), null, previous);
  };

  const href = (path: string | null | undefined) => !path ? "" : path.startsWith("blob:") || path.startsWith("http") ? path : (studio.media[path] ?? "");

  const filesFor = (kind: SwElement["kind"], name: string) => {
    const key = name.trim().toLowerCase();
    const paths: string[] = [];
    if (kind === "cast") {
      const card = studio.studio.cast.find(item => item.name.trim().toLowerCase() === key);
      const ref = studio.references.find(item => item.category === "cast" && item.name.trim().toLowerCase() === key);
      paths.push(card?.sheet ?? "", ...(card?.photos ?? []), ...(ref?.images ?? []));
    } else if (kind === "place") {
      const scene = studio.studio.scenes.find(item => item.name.trim().toLowerCase() === key);
      const ref = studio.references.find(item => item.category === "decor" && item.name.trim().toLowerCase() === key);
      paths.push(scene?.render ?? "", ...(scene?.stills ?? []), ...(scene?.views ?? []), ...(ref?.images ?? []));
    } else {
      const ref = studio.references.find(item => item.name.trim().toLowerCase() === key);
      paths.push(...(ref?.images ?? []));
    }
    return paths.filter(Boolean).map((path, index) => ({ name: `${name}-${index + 1}`, url: href(path) })).filter(file => file.url);
  };

  const onExport = async () => {
    if (!sb) { say({ id: mid(), kind: "log", text: t("storyweave.exportEmpty") }); return; }
    const rows = shotRows(sb, edit);
    const video: Record<string, { url: string; seconds: number; kind: "image" | "video" }> = {};
    for (const row of rows) {
      const hit = data.priseDuPlan(row.plan);
      const videoUrl = href(hit?.take?.video);
      const imageUrl = videoUrl ? "" : href(hit?.take?.poster) || picture(row.plan.refs.find(ref => ref.role === "ou") ?? row.plan.refs[0] ?? { role: "ou", nom: "", id: null });
      if (videoUrl) video[row.plan.id] = { url: videoUrl, seconds: row.duration, kind: "video" };
      else if (imageUrl) video[row.plan.id] = { url: imageUrl, seconds: row.duration, kind: "image" };
    }
    const clips = buildTimeline(sb, edit, filmed);
    const audio: Record<string, { url: string; seconds: number; kind: "audio" }> = {};
    for (const [id, path] of Object.entries(edit.sources)) {
      const url = href(path);
      const clip = clips.find(item => item.id === id);
      if (url) audio[id] = { url, seconds: clip?.duration ?? 1, kind: "audio" };
    }
    if (!rows.length) { say({ id: mid(), kind: "log", text: t("storyweave.exportEmpty") }); return; }
    const built = buildCut(sb, edit, { video, audio });
    try {
      const warnings: string[] = [];
      const blob = await exportMp4({
        edit: built.edit, captions: built.captions, urlOf: source => source, vertical: sb.format === "portrait",
        onProgress: () => undefined, onWarning: message => warnings.push(message),
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${sb.titre || "edit"}.mp4`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      const left = [...built.missing, ...warnings];
      say({ id: mid(), kind: "log", text: left.length ? t("storyweave.exportWarn", { detail: left.join(", ") }) : t("storyweave.exportDone") });
    } catch (error) {
      say({ id: mid(), kind: "log", text: error instanceof Error ? error.message : t("storyweave.exportFail") });
    }
  };

  const onFinish = async (id: string) => {
    if (!sb) return;
    const plan = tousLesPlans(sb).find(item => item.id === id);
    const hit = plan ? data.priseDuPlan(plan) : null;
    const scope = scopeOf();
    const url = href(hit?.take?.video || hit?.prise.fichier);
    if (!plan || !hit || !scope || !url) { say({ id: mid(), kind: "log", text: t("storyweave.exportEmpty") }); return; }
    const meta = await metaOf();
    if (!meta) return;
    const ok = await commit([finishOperation(scope, id, shotRevisionOf(meta, id), hit.prise.id)], t("storyweave.finishGo"), edit, { [id]: [hit.prise.id] });
    if (!ok) return;
    const blob = await fetch(url).then(response => response.blob()).catch(() => null);
    if (!blob) return;
    await studio.finaliseMontage({
      project: scope.projectId, video: blob, name: plan.titre || plan.id, seconds: plan.duree,
      ratio: plan.format === "portrait" ? "9/16" : "16/9", choice: { resolution: "1080p", nettoyer: "aucun" },
      confirmed: true, onStage: () => undefined,
    });
  };

  const onKeep = (id: string) => {
    if (!sb) return;
    const found = trouverPlan(sb, id);
    if (!found) return;
    void data.sauver(majPlan(sb, id, { dialogue: { ...found.plan.dialogue, source: "visiteur" } }));
  };

  const onLine = (id: string, text: string) => {
    if (!sb) return;
    const found = trouverPlan(sb, id);
    if (!found) return;
    void data.sauver(majPlan(sb, id, { dialogue: { ...found.plan.dialogue, texte: text } }));
  };

  const onEngine = (id: string, rendu: "fidele" | "rapide") => {
    void (async () => {
      const meta = await metaOf();
      const scope = scopeOf();
      if (!meta || !scope) return;
      await commit([patchOperation(scope, id, shotRevisionOf(meta, id), { rendu })], t("storyweave.change"), edit);
    })();
  };

  const onLock = (id: string, on: boolean) => {
    const next = { ...locks, [id]: lockFields(on) };
    if (!on) delete next[id];
    setLocks(next);
    if (sb) void studio.writeProjectFile(locksPath(sb.id), `${JSON.stringify(next)}\n`);
  };

  const onPublish = () => {
    if (!sb || held.current.versions) { setBanner(t("storyweave.corruptFile")); return; }
    const next = publishVersion(versions, sb, new Date().toISOString(), { edit, chat: chatLines(items) });
    setVersions(next);
    void studio.writeProjectFile(versionsPath(sb.id), versionsJson(next));
  };

  const onFilm = async (id: string) => {
    if (!sb) return;
    if (filmArmed === id) { setFilmArmed(null); onStart([id]); return; }
    const plan = tousLesPlans(sb).find(item => item.id === id);
    if (!plan) return;
    const facts = filmFacts(await studio.refreshBalance(), data.quotePrise(reglagesDuPlan(plan)));
    if (!facts.allowed || facts.block) {
      const key = facts.block === "low" ? "storyweave.filmLow" : facts.block === "empty" ? "storyweave.filmEmpty" : facts.block === "unmeasured" ? "storyweave.filmUnmeasured" : "storyweave.filmUnreadable";
      setFilmArmed(null);
      setFilmNote(t(key, { high: String(facts.ceiling ?? "") }));
      return;
    }
    setFilmArmed(id);
    setFilmNote(t("storyweave.filmReview"));
  };

  const onRunTool = async (request: ToolRequest) => {
    if (toolBusy || request.binding.state !== "pret") return;
    setToolBusy(true);
    try {
      const plan = sb && shotId ? tousLesPlans(sb).find(item => item.id === shotId) ?? null : null;
      const hit = plan ? data.priseDuPlan(plan) : null;
      const imageUrl = plan ? picture(plan.refs.find(ref => ref.role === "ou") ?? plan.refs[0] ?? { role: "ou", nom: "", id: null }) : "";
      const videoUrl = href(hit?.take?.video);
      const images: File[] = [];
      if (request.binding.needs.image && imageUrl) images.push(await fileFrom(imageUrl, "picture.png"));
      if (request.binding.needs.image2 && images.length === 1 && imageUrl) images.push(await fileFrom(imageUrl, "picture-2.png"));
      const video = request.binding.needs.video && videoUrl ? await fileFrom(videoUrl, "clip.mp4") : undefined;
      const outcome = await studio.runOutil({
        outil: request.binding.id,
        images,
        video,
        audio: request.audio,
        prompt: request.prompt || plan?.dialogue.texte || plan?.action || "",
        confirmed: true,
        consent: request.consent,
        seconds: plan?.duree,
        onStage: () => undefined,
      });
      if (!outcome.ok) { say({ id: mid(), kind: "log", text: outcome.message || t("storyweave.toolFail", { message: "" }) }); return; }
      if (request.cueId) {
        const current = editRef.current;
        const extras = (outcome.extras ?? []).map(item => item.path);
        persistEdit({
          ...current,
          sources: { ...current.sources, [request.cueId]: outcome.path },
          bundles: extras.length ? { ...current.bundles, [request.cueId]: extras } : current.bundles,
        });
      }
      say({ id: mid(), kind: "log", text: t("storyweave.toolSaved", { name: request.binding.id }) });
    } catch (error) {
      say({ id: mid(), kind: "log", text: t("storyweave.toolFail", { message: error instanceof Error ? error.message : "" }) });
    } finally {
      setToolBusy(false);
    }
  };

  const latest = versions.at(-1);
  const savedLabel = latest ? t("storyweave.savedAt", { time: new Date(latest.savedAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) }) : t("storyweave.notSaved");
  const elapsed = turn.phase ? Math.max(0, Math.round((Date.now() - turn.phase.started) / 1000)) : 0;
  const online = studio.connected && !!studio.studio.project;
  const libraryCount = known.cast.length + known.decor.length;

  return <div className="sw-app" data-storyweave="" data-storyboard-page="" data-ready={ready ? "true" : "false"} data-sw-online={online ? "true" : "false"} data-panel={panel ? "open" : "closed"} data-focus={focus ? "panel" : "split"} data-quoting={turn.line ? "true" : "false"}>
    <header className="sw-top">
      <div className="sw-brand"><b>U<i>*</i>TTU</b><span>{sb?.titre || t("storyweave.untitled")}</span></div>
      <UniverseSync />
      <span className="sw-universe" data-sw-universe=""><UniverseSwitch /></span>
      <span className="sw-sp" />
      <span className="sw-lang">
        <button type="button" className="sw-txt" aria-label={t("storyweave.lang")} aria-expanded={lang} onClick={() => setLang(open => !open)}>{locale.toUpperCase()}</button>
        {lang && <span className="sw-menu" role="menu">{LOCALES.map(code => <button key={code} type="button" role="menuitemradio" aria-checked={locale === code} onClick={() => { setLocale(code); setLang(false); }}>{code.toUpperCase()}</button>)}</span>}
      </span>
      <button type="button" className="sw-txt sw-show-narrow" data-sw-open-panel="" onClick={() => { setPanel(true); setView("overview"); }}><Icon d={ICON.panel} />{t("storyweave.panel")}</button>
      <a className="sw-ib sw-show-wide" href={assetPath("/studio")} aria-label={t("storyboard.studio")}><Icon d={ICON.back} /></a>
    </header>
    <div className="sw-stage">
      <Conversation
        items={items} phase={turn.phase} elapsed={elapsed} counts={{ shots: sb ? tousLesPlans(sb).length : 0, library: libraryCount }}
        quote={turn.line} proposals={turn.proposals} seed={seed}
        onAcceptName={turn.acceptName} onConfirm={() => void turn.confirm()} onDismiss={turn.dismiss} onStop={turn.stop}
        onOpen={openView}
        onSend={(text, files) => {
          void (async () => {
            const refs: string[] = [];
            for (const file of files) {
              try {
                const stored = await studio.storeCreationInput(file);
                refs.push(stored.path);
                if (file.type.startsWith("image/")) {
                  const name = file.name.replace(/\.[^.]+$/, "").slice(0, 48) || "reference";
                  await studio.saveReference({ name, description: text.slice(0, 200), category: "objet", images: [{ path: stored.path }] });
                }
              } catch (error) {
                say({ id: mid(), kind: "log", text: t("storyweave.toolFail", { message: error instanceof Error ? error.message : file.name }) });
              }
            }
            if (refs.length) say({ id: mid(), kind: "log", text: t("storyweave.attached", { name: refs.map(path => path.split("/").pop()).join(", ") }) });
            say({ id: mid(), kind: "you", text, refs });
            void turn.send(text);
          })();
        }}
      />
      <Panel
        sb={sb} data={data} edit={edit} view={view} shotId={shotId} element={element} versions={versions} savedLabel={savedLabel}
        pictureOf={(ref: RefPlan) => picture(ref)} filesFor={filesFor}
        missingPicture={plan => plan.refs.some(ref => (ref.role === "qui" || ref.role === "ou") && !picture(ref))}
        locked={id => (locks[id]?.length ?? 0) > 0} filming={filming}
        filmNote={filmNote} filmArmed={filmArmed === shotId} toolBusy={toolBusy}
        onView={openView} onShot={openShot} onElement={item => { setElement(item); openView("element"); }}
        onClose={() => setPanel(false)} onLayout={() => setFocus(value => !value)}
        onPublish={onPublish} onRestore={version => {
          if (!sb) return;
          void data.sauver({ ...version.board, id: sb.id, creeLe: sb.creeLe });
          if (!held.current.edit) persistEdit(version.edit);
          if (!held.current.chat) setItems(version.chat.map(line => ({ id: line.id, kind: line.role, text: line.text, refs: line.refs })));
        }}
        onExport={() => void onExport()} onLock={onLock} onEngine={onEngine} onFilm={id => void onFilm(id)} onFinish={id => void onFinish(id)}
        onKeep={onKeep} onRewrite={id => { const index = sb ? tousLesPlans(sb).findIndex(plan => plan.id === id) + 1 : 0; void turn.send(t("storyweave.rewriteAsk", { n: String(index) })); }}
        onLine={onLine} onRunTool={request => void onRunTool(request)}
      />
    </div>
    {banner && <p className="sw-alert" role="alert" data-sw-corrupt="">{banner}</p>}
    <Timeline sb={sb} edit={edit} filmed={filmed} locked={new Set(Object.keys(locks))} clipUrl={clip => {
      if (!sb) return "";
      if (clip.track === "voice" || clip.track === "music" || clip.id.startsWith("sound:")) return href(edit.sources[clip.id]);
      if (clip.track !== "video" || !clip.shotId) return "";
      const plan = tousLesPlans(sb).find(item => item.id === clip.shotId);
      const hit = plan ? data.priseDuPlan(plan) : null;
      return href(hit?.take?.video || hit?.take?.poster);
    }} onOpenShot={openShot} onTrim={onTrim} onReorder={onReorder} onSplit={onSplit} onDelete={onDelete} onAddText={at => persistEdit(addText(edit, at, sb?.titre || t("storyweave.text"), `t${Date.now().toString(36)}`))} />
  </div>;
}
