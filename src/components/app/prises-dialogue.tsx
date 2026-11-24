"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatEstimate } from "@/lib/credits";

export interface PriseAudio {
  url: string;
}

export interface PartieLigne {
  plain: string;
  cue: string | null;
}

export interface LigneChoix {
  key: string;
  title: string;
  parts: PartieLigne[];
  takes: PriseAudio[];
  kept: number;
  more: number;
}

export interface ChoixPrises {
  mode: "ligne" | "dialogue";
  lines: LigneChoix[];
  busy: boolean;
  onKeep: (line: number, take: number) => void;
  onMore: (line: number) => void;
  onListen: () => void;
  onAssemble: () => void;
}

function horloge(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function Duree({ url }: { url: string }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const audio = new Audio(url);
    const ready = () => setSeconds(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.addEventListener("loadedmetadata", ready);
    return () => audio.removeEventListener("loadedmetadata", ready);
  }, [url]);
  return <span className="u-prise-time">{seconds === null ? "–:––" : horloge(seconds)}</span>;
}

function Onde({ url, kept }: { url: string; kept: boolean }) {
  const [bars, setBars] = useState<number[] | null>(null);
  useEffect(() => {
    let gone = false;
    void (async () => {
      try {
        const ctx = new AudioContext();
        const buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
        const data = buffer.getChannelData(0);
        const count = 28;
        const size = Math.max(1, Math.floor(data.length / count));
        const next: number[] = [];
        for (let i = 0; i < count; i += 1) {
          let peak = 0;
          for (let j = 0; j < size; j += 1) peak = Math.max(peak, Math.abs(data[i * size + j] ?? 0));
          next.push(peak);
        }
        const top = Math.max(...next, 0.01);
        if (!gone) setBars(next.map(value => value / top));
        await ctx.close();
      } catch {
        if (!gone) setBars(Array.from({ length: 28 }, () => 0.35));
      }
    })();
    return () => { gone = true; };
  }, [url]);
  const shown = bars ?? Array.from({ length: 28 }, () => 0.2);
  return <span className="u-onde" data-kept={kept || undefined} aria-hidden="true">
    {shown.map((value, index) => <span key={index} style={{ height: `${Math.max(12, Math.round(value * 100))}%` }} />)}
  </span>;
}

function Lecture({ url }: { url: string }) {
  const { t } = useI18n();
  const [playing, setPlaying] = useState(false);
  function toggle() {
    const found = document.querySelector<HTMLAudioElement>(`audio[data-prise-src="${CSS.escape(url)}"]`);
    document.querySelectorAll<HTMLAudioElement>("audio[data-prise-src]").forEach(item => { if (item !== found) item.pause(); });
    if (!found) return;
    if (!found.paused) { found.pause(); return; }
    void found.play();
  }
  return <>
    <audio data-prise-src={url} src={url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    <button type="button" className="u-voix-play" data-prise-play="" aria-pressed={playing} aria-label={playing ? t("outils.sonLot.stop") : t("outils.sonLot.play")} onClick={toggle}>
      <span aria-hidden="true">{playing ? "■" : "▶"}</span>
    </button>
  </>;
}

export function PrisesResultat({ choix }: { choix: ChoixPrises }) {
  const { t } = useI18n();
  return <div className="u-prises" data-prises={choix.mode} aria-busy={choix.busy || undefined}>
    <h2>{t("outils.sonLot.pick")}</h2>
    <p className="u-small">{t(choix.mode === "ligne" ? "outils.sonLot.pickHint" : "outils.sonLot.pickWholeHint")}</p>
    <ol className="u-prises-lignes">
      {choix.lines.map((line, index) => <li key={line.key} className="u-prise-ligne" data-prise-line={index + 1}>
        <header>
          <span className="u-prise-index">{index + 1}</span>
          <strong>{line.title}</strong>
        </header>
        {line.parts.map((part, partIndex) => <p key={partIndex} className="u-prise-texte">
          {part.plain}
          {part.cue && <span className="u-prise-jeu">{t("outils.sonLot.cue", { cue: t(`outils.sonLot.cues.${part.cue}`) })}</span>}
        </p>)}
        <ul className="u-prise-liste">
          {line.takes.map((take, takeIndex) => {
            const kept = line.kept === takeIndex;
            return <li key={take.url}>
              <div className="u-prise-row" data-kept={kept || undefined}>
                <button type="button" className="u-prise-radio" role="radio" aria-checked={kept} data-prise-keep={`${index}-${takeIndex}`} onClick={() => choix.onKeep(index, takeIndex)}>
                  <span className="u-voix-dot" aria-hidden="true" />
                  <span>{t("outils.sonLot.take", { n: takeIndex + 1 })}</span>
                  {kept && <span className="u-prise-kept">{t("outils.sonLot.kept")}</span>}
                </button>
                <Onde url={take.url} kept={kept} />
                <Duree url={take.url} />
                <Lecture url={take.url} />
              </div>
            </li>;
          })}
        </ul>
        <button type="button" className="u-prise-more" data-prise-more={index} disabled={choix.busy} aria-describedby={choix.busy ? "prises-busy" : undefined} onClick={() => choix.onMore(index)}>
          <span>+ {t("outils.sonLot.more")}</span>
          <span>{t("outils.estimate", { n: line.more, credits: formatEstimate(line.more) })}</span>
        </button>
      </li>)}
    </ol>
    {choix.busy && <p id="prises-busy" role="status">{t("outils.sonLot.working")}</p>}
    <button type="button" className="u-link u-prise-listen" data-prises-listen="" disabled={choix.busy} aria-describedby={choix.busy ? "prises-busy" : undefined} onClick={choix.onListen}>{t("outils.sonLot.listen")}</button>
    <button type="button" className="u-tool-go" data-assemble="" disabled={choix.busy} aria-describedby={choix.busy ? "prises-busy" : undefined} onClick={choix.onAssemble}>
      <span>{t("outils.sonLot.assemble")}</span>
      <span className="u-tool-go-cost">{t("outils.sonLot.free", { n: 0, credits: formatEstimate(0) })}</span>
    </button>
  </div>;
}

/** Play the kept take of each line, one after another. */
export function ecouterChoix(choix: { lines: { takes: { url: string }[]; kept: number }[] }): void {
  const urls = choix.lines.map(line => line.takes[line.kept]?.url).filter((url): url is string => Boolean(url));
  let index = 0;
  const next = () => {
    const url = urls[index];
    if (!url) return;
    const audio = new Audio(url);
    index += 1;
    audio.onended = next;
    void audio.play();
  };
  next();
}
