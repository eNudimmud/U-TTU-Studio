"use client";

// The blockout price. The guide's own length, frame and chosen size feed the
// shared Seedance quote. A chosen track is uploaded and sent as reference_audio.
// The confirm button only opens the paid step. The send button runs one job.

import { useEffect, useMemo, useState } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { ComfyProgress, useComfyElapsed } from "./comfy-progress";
import type { AssetRecord } from "@/lib/creation/assets";
import { formatCredits, withCreditCounts } from "@/lib/credits";
import { TYPICAL_WAIT_SEC } from "@/lib/creation/comfy-progress";
import { pricePhrase } from "@/lib/outils/model-label";
import { BLOCKOUT_LOOKS_MAX, BLOCKOUT_RESOLUTIONS, blockoutMusicGate, blockoutPrompt, blockoutRatio, blockoutReady, blockoutResolution, blockoutScrollBehavior, blockoutSeconds, shotsFromCapture, type BlockoutResolution, type BlockoutShot } from "@/lib/router/blockout";
import { creditQuote } from "@/lib/router/catalog";
import { blockoutFailure, blockoutSendStep, BlockoutReadError, loadBlockoutSend } from "@/lib/router/blockout-send";
import { ROUTER_AUDIO_MAX } from "@/lib/router/run";
import { mediaSize, sourceFile, typeFromName, audioSeconds, videoSeconds } from "@/lib/suite/media";
import { useStudio, type FinaliseOutcome } from "./studio-session";
import "./blockout-sheet.css";

type LocalFile = { url: string; name: string; file?: Blob };
type Guide = LocalFile & { seconds: number; ratio: string };
type Music = LocalFile & { seconds: number | null };
type MusicProblem = "format" | "length" | "size" | "unreadable";
type Stage = "envoi" | "calcul" | "retour";

function kindOf(name: string, kind: string): "image" | "video" | "audio" | null {
  if (kind === "plan" || /\.(mp4|webm|mov)$/i.test(name)) return "video";
  if (kind === "son" || /\.(mp3|wav|flac|ogg|m4a)$/i.test(name)) return "audio";
  if (/\.(png|jpe?g|webp|gif)$/i.test(name)) return "image";
  return null;
}

function fileOf(file: File, kind: "image" | "video" | "audio"): LocalFile | null {
  const type = file.type || typeFromName(file.name);
  if (!type.startsWith(`${kind}/`)) return null;
  return { url: URL.createObjectURL(file), name: file.name, file };
}

async function blobOf(item: LocalFile, kind: "image" | "video" | "audio"): Promise<Blob> {
  try {
    if (item.file && item.file.type.startsWith(`${kind}/`)) return item.file;
    return await sourceFile(item.url, item.name, kind);
  } catch {
    throw new BlockoutReadError();
  }
}

export function BlockoutSheet({ onBack }: { onBack(): void }) {
  const { t, say } = useI18n();
  const { locale } = useLocaleSwitch();
  const { loose, media, studio, runBlockout, setSheet } = useStudio();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [output, setOutput] = useState<number | null>(null);
  const [resolution, setResolution] = useState<BlockoutResolution>("720p");
  const [music, setMusic] = useState<Music | null>(null);
  const [musicProblem, setMusicProblem] = useState<MusicProblem | null>(null);
  const [looks, setLooks] = useState<LocalFile[]>([]);
  const [open, setOpen] = useState<"guide" | "music" | "looks" | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [outcome, setOutcome] = useState<FinaliseOutcome | null>(null);
  const elapsed = useComfyElapsed(stage !== null);
  function scrollBlockout(selector: string, block: ScrollLogicalPosition) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector(selector)?.scrollIntoView({ block, behavior: blockoutScrollBehavior(reduce) });
  }
  useEffect(() => {
    if (outcome?.ok) scrollBlockout("[data-blockout-result]", "end");
    else if (outcome && !outcome.ok) scrollBlockout("[data-blockout-fail]", "end");
    else if (stage) scrollBlockout("[data-blockout-progress]", "center");
  }, [stage, outcome]);

  const saved = useMemo(() => {
    const takes: AssetRecord[] = studio.takes.map(take => ({
      id: take.id, kind: "plan", name: take.line || take.id, at: take.at, prompt: take.prompt, geste: "prise-plan", template: "",
      refs: [], devis: take.announcedCredits, cout: take.costCredits, media: take.finalVideo || take.video, note: "", preview: take.poster, loose: false,
    }));
    const fromAssets = [...loose, ...takes].flatMap(asset => {
      const path = asset.media || asset.preview || "";
      const url = (asset.media && media[asset.media]) || (asset.preview && media[asset.preview]) || "";
      const kind = kindOf(path, asset.kind);
      return url && kind ? [{ id: asset.id, name: asset.name, url, kind }] : [];
    });
    const guides = studio.scenes.flatMap(scene => scene.views.flatMap(path => {
      if (!/\.guide\.mp4$/i.test(path)) return [];
      const url = media[path];
      if (!url || fromAssets.some(item => item.url === url)) return [];
      return [{ id: path, name: scene.name, url, kind: "video" as const }];
    }));
    return [...fromAssets, ...guides];
  }, [loose, media, studio.takes, studio.scenes]);

  async function useGuide(next: LocalFile) {
    const [seconds, size] = await Promise.all([videoSeconds(next.url), mediaSize(next.url, "video")]);
    const ratio = size ? blockoutRatio(size.width, size.height) : null;
    if (!(seconds && seconds > 0) || !ratio) return;
    setGuide({ ...next, seconds, ratio });
    setOutput(current => current ?? blockoutSeconds(seconds));
    setConfirmed(false);
    setAsk(false);
    setOutcome(null);
  }

  const quote = output
    ? creditQuote("vid-blockout", {
      seconds: output,
      referenceSeconds: guide?.seconds && guide.seconds > 0 ? guide.seconds : output,
      resolution,
      ratio: guide?.ratio ?? "16:9",
    })
    : null;
  const ready = blockoutReady({
    video: Boolean(guide),
    looks: looks.length,
    seconds: output ?? undefined,
    referenceSeconds: guide?.seconds,
    resolution,
    ratio: guide?.ratio,
    confirmed,
  });

  function musicLine(problem: MusicProblem): string {
    if (problem === "format") return t("blockout.musicFormat");
    if (problem === "length") return t("blockout.musicLength");
    if (problem === "size") {
      const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ROUTER_AUDIO_MAX / 1_000_000);
      return t("blockout.musicSize", { n });
    }
    return t("blockout.fileUnreadable");
  }

  function askToRender() {
    if (!guide || !quote || busy) return;
    if (musicProblem) {
      scrollBlockout("[data-blockout-music-why]", "end");
      return;
    }
    setConfirmed(true);
    setAsk(true);
  }

  function stopped(message: string): FinaliseOutcome {
    return { ok: false, message, kind: "invalid", intact: true, reconnect: false, retry: true };
  }

  async function useMusic(next: LocalFile) {
    setConfirmed(false);
    setAsk(false);
    setOutcome(null);
    let file = next.file;
    if (!file || !file.type.startsWith("audio/")) {
      try { file = await blobOf(next, "audio"); }
      catch {
        setMusic(null);
        setMusicProblem("unreadable");
        return;
      }
    }
    const seconds = await audioSeconds(next.url);
    const gate = blockoutMusicGate({ type: file.type, name: next.name, seconds, bytes: file.size }, ROUTER_AUDIO_MAX);
    setMusic({ ...next, file, seconds });
    setMusicProblem(gate === "ok" ? null : gate);
  }

  async function send() {
    if (!guide || !quote || !output || busy) return;
    setAsk(false);
    setBusy(true);
    setOutcome(null);
    setStage("envoi");
    try {
      const step = await blockoutSendStep({
        load: () => loadBlockoutSend({ guide, looks, music: music ?? undefined, read: blobOf }),
        musicCheck: music ? { type: music.file?.type ?? "", name: music.name, seconds: music.seconds, bytes: music.file?.size } : undefined,
        run: async files => {
          const shots = await shotsBeside(studio.scenes, media, guide.url);
          return runBlockout({
            confirmed: true,
            prompt: blockoutPrompt({ keys: [], seconds: output, looks: looks.length, audio: Boolean(files.music), ...(shots ? { shots } : {}) }),
            seconds: output,
            referenceSeconds: guide.seconds,
            resolution,
            ratio: guide.ratio,
            guide: files.guide,
            looks: files.looks,
            music: files.music,
            onStage: setStage,
          });
        },
      });
      if (step.kind === "unreadable") {
        setOutcome(stopped(t("blockout.fileUnreadable")));
        return;
      }
      if (step.kind === "music") {
        setMusicProblem(step.reason);
        setOutcome(stopped(musicLine(step.reason)));
        return;
      }
      setOutcome(step.result);
      if (!step.result.ok && step.result.reconnect) setSheet("connect");
    } catch (error) {
      const view = blockoutFailure(error);
      setOutcome({ ok: false, message: view.message, kind: view.kind, intact: view.intact, reconnect: view.reconnect, retry: view.retry });
    } finally {
      setBusy(false);
      setStage(null);
    }
  }

  const shelf = (kind: "video" | "audio" | "image") => saved.filter(item => item.kind === kind);

  return <section className="u-tool-panel u-blockout" data-blockout-sheet="" aria-labelledby="u-title">
    <button type="button" className="u-secondary u-outils-back" data-outils-back="" onClick={onBack}>← {t("outils.back")}</button>
    <h1 id="u-title">{t("blockout.title")}</h1>
    <p>{t("blockout.line")}</p>
    <p id="u-blockout-price" data-blockout-price={quote ? String(quote.credits) : ""}>{quote ? pricePhrase(quote.credits, "run", locale) : ""}</p>
    {quote && !guide ? <p className="u-blockout-note" data-blockout-note="">{t("blockout.priceWait", { n: String(output) })}</p> : null}

    <div>
      <p className="u-label">{t("blockout.guide")}</p>
      <div className="u-blockout-row">
        <label className="u-chip u-file-chip">
          <span>{t("blockout.fromDevice")}</span>
          <input data-blockout-guide="" type="file" accept="video/*" onChange={event => { const file = event.target.files?.[0]; if (file) { const next = fileOf(file, "video"); if (next) void useGuide(next); } }} />
        </label>
        <button type="button" className="u-chip" aria-expanded={open === "guide"} onClick={() => setOpen(open === "guide" ? null : "guide")}>{t("blockout.fromStudio")}</button>
      </div>
      {guide && <p data-blockout-reference={guide.seconds} data-blockout-ratio={guide.ratio}>{t("blockout.guideMeta", { n: String(Math.round(guide.seconds * 10) / 10), ratio: guide.ratio })}</p>}
      {open === "guide" && <Shelf items={shelf("video")} empty={t("blockout.musicEmpty")} onPick={item => { setOpen(null); void useGuide(item); }} />}
    </div>

    <label className="u-label">
      {t("blockout.output")}
      <input data-blockout-output="" type="number" min={2} max={30} step={1} value={output ?? ""} onChange={event => {
        const next = blockoutSeconds(Number(event.target.value));
        setOutput(next);
        setConfirmed(false);
      }} />
    </label>

    <div>
      <p className="u-label">{t("blockout.size")}</p>
      <div className="u-blockout-row" role="group" aria-label={t("blockout.size")}>
        {BLOCKOUT_RESOLUTIONS.map(item => <button key={item} type="button" className="u-chip" aria-pressed={resolution === item} data-blockout-resolution={item} onClick={() => { setResolution(blockoutResolution(item)); setConfirmed(false); }}>{item}</button>)}
      </div>
    </div>

    <div>
      <p className="u-label">{t("blockout.music")}</p>
      <div className="u-blockout-row">
        <label className="u-chip u-file-chip">
          <span>{t("blockout.musicDevice")}</span>
          <input data-blockout-music="" type="file" accept="audio/mpeg,audio/mp3,audio/wav,.mp3,.wav" onChange={event => { const file = event.target.files?.[0]; if (file) { const next = fileOf(file, "audio"); if (next) void useMusic(next); } }} />
        </label>
        <button type="button" className="u-chip" data-blockout-music-studio="" aria-expanded={open === "music"} onClick={() => setOpen(open === "music" ? null : "music")}>{t("blockout.musicStudio")}</button>
      </div>
      {music && <p>{music.name}</p>}
      {musicProblem && <p className="u-why" role="alert" id="u-blockout-music-why" data-blockout-music-why={musicProblem}>{musicLine(musicProblem)}</p>}
      {open === "music" && <Shelf items={shelf("audio")} empty={t("blockout.musicEmpty")} onPick={item => { setOpen(null); void useMusic(item); }} />}
    </div>

    <div>
      <p className="u-label">{t("blockout.looks")}</p>
      <div className="u-blockout-row">
        <label className="u-chip u-file-chip">
          <span>{t("blockout.fromDevice")}</span>
          <input data-blockout-looks="" type="file" accept="image/*" disabled={looks.length >= BLOCKOUT_LOOKS_MAX} onChange={event => {
            const file = event.target.files?.[0];
            const next = file ? fileOf(file, "image") : null;
            if (next) setLooks(current => current.length >= BLOCKOUT_LOOKS_MAX ? current : [...current, next]);
          }} />
        </label>
        <button type="button" className="u-chip" aria-expanded={open === "looks"} disabled={looks.length >= BLOCKOUT_LOOKS_MAX} aria-describedby={looks.length >= BLOCKOUT_LOOKS_MAX ? "u-blockout-looks-why" : undefined} onClick={() => setOpen(open === "looks" ? null : "looks")}>{t("blockout.fromStudio")}</button>
      </div>
      {looks.length >= BLOCKOUT_LOOKS_MAX && <p id="u-blockout-looks-why">{t("blockout.needLooks")}</p>}
      {open === "looks" && <Shelf items={shelf("image")} empty={t("blockout.musicEmpty")} onPick={item => { setLooks(current => current.length >= BLOCKOUT_LOOKS_MAX ? current : [...current, item]); setOpen(null); }} />}
    </div>

    <button type="button" className="u-primary" data-blockout-confirm={ready.ok ? "ready" : ready.reason} disabled={!guide || !quote || busy} aria-describedby="u-blockout-price" onClick={askToRender}>{t("blockout.confirm")}</button>
    {stage && <div data-blockout-progress="">
      <ComfyProgress label={t(`barre.fil.stage.${stage}`)} elapsedSec={elapsed} typicalSec={TYPICAL_WAIT_SEC.video} note={t("finaliser.keepOpen")} marker="blockout" />
    </div>}
    {outcome && !outcome.ok && <p className="u-why" role="alert" data-blockout-fail="" data-fail-kind={outcome.kind ?? "other"}>{say(outcome.message)}</p>}
    {outcome?.ok && <div data-blockout-result="">
      <video src={outcome.url} controls playsInline onLoadedMetadata={() => scrollBlockout("[data-blockout-result]", "end")} />
      <p data-blockout-cost={outcome.cost === null ? "unread" : "read"}>{outcome.cost !== null ? t("finaliser.cost", withCreditCounts({ credits: formatCredits(outcome.cost) }, "credits")) : t("outils.costUnread")}</p>
    </div>}
    {ask && quote && <div className="u-confirm-layer">
      <div role="dialog" aria-modal="true" aria-labelledby="u-blockout-ask" className="u-confirm" data-blockout-ask="">
        <h2 id="u-blockout-ask">{t("outils.confirmTitle")}</h2>
        <p data-blockout-ask-price="">{pricePhrase(quote.credits, "run", locale)}</p>
        <p>{t("outils.confirmNote")}</p>
        <div className="u-confirm-actions">
          <button type="button" className="u-primary" data-blockout-send="" onClick={() => void send()}>{t("outils.confirmYes")}</button>
          <button type="button" className="u-link" data-blockout-cancel="" onClick={() => { setAsk(false); setConfirmed(false); }}>{t("outils.confirmNo")}</button>
        </div>
      </div>
    </div>}
  </section>;
}

async function shotsBeside(scenes: { views: string[] }[], files: Record<string, string>, guideUrl: string): Promise<BlockoutShot[] | null> {
  for (const scene of scenes) {
    const guidePath = scene.views.find(path => /\.guide\.mp4$/i.test(path) && files[path] === guideUrl);
    if (!guidePath) continue;
    const metaPath = scene.views.find(path => /\.json$/i.test(path) && !/\.quartier\.json$/i.test(path) && files[path]);
    if (!metaPath) return null;
    try {
      const text = await fetch(files[metaPath]).then(response => response.ok ? response.text() : "");
      return shotsFromCapture(text ? JSON.parse(text) as unknown : null);
    } catch {
      return null;
    }
  }
  return null;
}

function Shelf({ items, empty, onPick }: { items: { id: string; name: string; url: string }[]; empty: string; onPick(item: LocalFile): void }) {
  if (items.length === 0) return <p>{empty}</p>;
  return <div className="u-blockout-row">
    {items.map(item => <button key={item.id} type="button" onClick={() => onPick(item)}>{item.name}</button>)}
  </div>;
}
