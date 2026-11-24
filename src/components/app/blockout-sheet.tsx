"use client";

// The blockout price. The guide's own length, frame and chosen size feed the
// shared Seedance quote. Music is a file on this device or one already saved
// in the studio. Nothing here calls the router.

import { useMemo, useState } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import type { AssetRecord } from "@/lib/creation/assets";
import { pricePhrase } from "@/lib/outils/model-label";
import { BLOCKOUT_LOOKS_MAX, BLOCKOUT_RESOLUTIONS, blockoutRatio, blockoutReady, blockoutResolution, blockoutSeconds, type BlockoutResolution } from "@/lib/router/blockout";
import { creditQuote } from "@/lib/router/catalog";
import { mediaSize, typeFromName, videoSeconds } from "@/lib/suite/media";
import { useStudio } from "./studio-session";
import "./blockout-sheet.css";

type LocalFile = { url: string; name: string };
type Guide = LocalFile & { seconds: number; ratio: string };

function kindOf(name: string, kind: string): "image" | "video" | "audio" | null {
  if (kind === "plan" || /\.(mp4|webm|mov)$/i.test(name)) return "video";
  if (kind === "son" || /\.(mp3|wav|flac|ogg|m4a)$/i.test(name)) return "audio";
  if (/\.(png|jpe?g|webp|gif)$/i.test(name)) return "image";
  return null;
}

function fileOf(file: File, kind: "image" | "video" | "audio"): LocalFile | null {
  const type = file.type || typeFromName(file.name);
  if (!type.startsWith(`${kind}/`)) return null;
  return { url: URL.createObjectURL(file), name: file.name };
}

export function BlockoutSheet({ onBack }: { onBack(): void }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { loose, media, studio } = useStudio();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [output, setOutput] = useState<number | null>(null);
  const [resolution, setResolution] = useState<BlockoutResolution>("720p");
  const [music, setMusic] = useState<LocalFile | null>(null);
  const [looks, setLooks] = useState<LocalFile[]>([]);
  const [open, setOpen] = useState<"guide" | "music" | "looks" | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const saved = useMemo(() => {
    const takes: AssetRecord[] = studio.takes.map(take => ({
      id: take.id, kind: "plan", name: take.line || take.id, at: take.at, prompt: take.prompt, geste: "prise-plan", template: "",
      refs: [], devis: take.announcedCredits, cout: take.costCredits, media: take.finalVideo || take.video, note: "", preview: take.poster, loose: false,
    }));
    return [...loose, ...takes].flatMap(asset => {
      const path = asset.media || asset.preview || "";
      const url = (asset.media && media[asset.media]) || (asset.preview && media[asset.preview]) || "";
      const kind = kindOf(path, asset.kind);
      return url && kind ? [{ id: asset.id, name: asset.name, url, kind }] : [];
    });
  }, [loose, media, studio.takes]);

  async function useGuide(next: LocalFile) {
    const [seconds, size] = await Promise.all([videoSeconds(next.url), mediaSize(next.url, "video")]);
    const ratio = size ? blockoutRatio(size.width, size.height) : null;
    if (!(seconds && seconds > 0) || !ratio) return;
    setGuide({ ...next, seconds, ratio });
    setOutput(current => current ?? blockoutSeconds(seconds));
    setConfirmed(false);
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
          <input data-blockout-music="" type="file" accept="audio/*" onChange={event => { const file = event.target.files?.[0]; if (file) { const next = fileOf(file, "audio"); if (next) setMusic(next); } }} />
        </label>
        <button type="button" className="u-chip" data-blockout-music-studio="" aria-expanded={open === "music"} onClick={() => setOpen(open === "music" ? null : "music")}>{t("blockout.musicStudio")}</button>
      </div>
      {music && <p>{music.name}</p>}
      {open === "music" && <Shelf items={shelf("audio")} empty={t("blockout.musicEmpty")} onPick={item => { setMusic(item); setOpen(null); }} />}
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

    <button type="button" className="u-primary" data-blockout-confirm={ready.ok ? "ready" : ready.reason} disabled={!guide || !quote} aria-describedby="u-blockout-price" onClick={() => setConfirmed(true)}>{t("blockout.confirm")}</button>
  </section>;
}

function Shelf({ items, empty, onPick }: { items: { id: string; name: string; url: string }[]; empty: string; onPick(item: LocalFile): void }) {
  if (items.length === 0) return <p>{empty}</p>;
  return <div className="u-blockout-row">
    {items.map(item => <button key={item.id} type="button" onClick={() => onPick(item)}>{item.name}</button>)}
  </div>;
}
