"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/i18n/provider";
import { useLocaleSwitch } from "@/components/i18n/provider";
import { CATALOGUE_VOIX, apercuVoix, ligneVoix, voixParId, type GenreVoix, type Voix } from "@/lib/son/catalogue-voix";

type Filtre = "all" | GenreVoix;

/** Which preview files answer. Missing or failing files stay false, so the play button stays hidden. */
export function useApercus(active: boolean): Record<string, boolean> {
  const [ok, setOk] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!active) return;
    let gone = false;
    void (async () => {
      const next: Record<string, boolean> = {};
      await Promise.all(CATALOGUE_VOIX.map(async voix => {
        try {
          const response = await fetch(apercuVoix(voix.id), { method: "HEAD" });
          const type = response.headers.get("content-type") ?? "";
          next[voix.id] = response.ok && (type === "" || type.includes("audio") || type.includes("mpeg") || type.includes("octet-stream"));
        } catch {
          next[voix.id] = false;
        }
      }));
      if (!gone) setOk(next);
    })();
    return () => { gone = true; };
  }, [active]);
  return ok;
}

export function BoutonApercu({ id, known }: { id: string; known: boolean }) {
  const { t } = useI18n();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { audio.current?.pause(); }, []);
  if (!known) return null;
  function toggle() {
    if (playing) {
      audio.current?.pause();
      setPlaying(false);
      return;
    }
    audio.current?.pause();
    const element = new Audio(apercuVoix(id));
    audio.current = element;
    element.onended = () => setPlaying(false);
    setPlaying(true);
    void element.play().catch(() => setPlaying(false));
  }
  return <button type="button" className="u-voix-play" data-voix-play={id} aria-pressed={playing} aria-label={playing ? t("outils.sonLot.stop") : t("outils.sonLot.play")} onClick={event => { event.stopPropagation(); toggle(); }}>
    <span aria-hidden="true">{playing ? "■" : "▶"}</span>
  </button>;
}

export function RangVoix({ name, lines, voiceName, detail, fallback, voiceId, preview, onChange }: {
  name: string;
  lines: string;
  voiceName: string;
  detail: string;
  fallback: boolean;
  voiceId: string;
  preview: boolean;
  onChange: () => void;
}) {
  const { t } = useI18n();
  const letter = name.trim().charAt(0).toLocaleUpperCase() || "·";
  return <article className="u-rang-voix" data-voix-rang="">
    <header>
      <span className="u-rang-lettre" aria-hidden="true">{letter}</span>
      <span>
        <strong>{name}</strong>
        <span className="u-small">{lines}</span>
      </span>
    </header>
    <div className="u-rang-bas">
      <button type="button" className="u-rang-change" data-voix-change="" onClick={onChange}>
        <span className="u-rang-nom">{voiceName}{fallback ? ` · ${t("outils.sonLot.defaultVoice")}` : ""}</span>
        <span className="u-small">{detail}</span>
        <span className="u-rang-mot">{t("outils.sonLot.change")}</span>
      </button>
      <BoutonApercu id={voiceId} known={preview} />
    </div>
  </article>;
}

export function VoixSheet({ open, title, current, apercus, onClose, onChoose }: {
  open: boolean;
  title: string;
  current: string;
  apercus: Record<string, boolean>;
  onClose: () => void;
  onChoose: (id: string) => void;
}) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const [filtre, setFiltre] = useState<Filtre>("all");
  const [picked, setPicked] = useState(current);
  const [mounted, setMounted] = useState(false);
  const titre = useRef<HTMLHeadingElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    setPicked(current);
    setFiltre("all");
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    titre.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, current, onClose]);
  if (!open || !mounted) return null;
  const list = CATALOGUE_VOIX.filter(voix => filtre === "all" || voix.gender === filtre);
  const chosen = voixParId(picked) ?? CATALOGUE_VOIX[0];
  const anyPreview = list.some(voix => apercus[voix.id]);
  const filters: { id: Filtre; label: string }[] = [
    { id: "all", label: t("outils.sonLot.filterAll") },
    { id: "female", label: t("outils.sonLot.filterFemale") },
    { id: "male", label: t("outils.sonLot.filterMale") },
    { id: "neutral", label: t("outils.sonLot.filterNeutral") },
  ];
  return createPortal(<div className="u-overlay" data-voix-sheet="" onClick={onClose}>
    <div className="u-sheet u-voix-sheet" role="dialog" aria-modal="true" aria-labelledby="voix-sheet-title" onClick={event => event.stopPropagation()}>
      <div className="u-sheet-head">
        <h2 id="voix-sheet-title" ref={titre} tabIndex={-1}>{title}</h2>
        <button type="button" className="u-voix-x" data-voix-close="" aria-label={t("outils.confirmNo")} onClick={onClose}>×</button>
      </div>
      <p className="u-small">{t("outils.sonLot.voiceCount", { n: CATALOGUE_VOIX.length })}</p>
      <div className="u-seg" role="group" aria-label={t("outils.sonLot.voices")}>
        {filters.map(item => <button key={item.id} type="button" className="u-seg-btn" aria-pressed={filtre === item.id} data-voix-filter={item.id} onClick={() => setFiltre(item.id)}>{item.label}</button>)}
      </div>
      <ul className="u-voix-list">
        {list.map(voix => <VoixLigne key={voix.id} voix={voix} locale={locale} picked={picked === voix.id} preview={Boolean(apercus[voix.id])} onPick={() => setPicked(voix.id)} />)}
      </ul>
      <div className="u-voix-stick">
        <button type="button" className="u-tool-go" data-voix-choose="" onClick={() => onChoose(chosen.id)}>
          <span>{t("outils.sonLot.choose", { name: chosen.name })}</span>
        </button>
        {anyPreview && <p className="u-small u-voix-note">{t("outils.sonLot.previewFree")}</p>}
      </div>
    </div>
  </div>, document.body);
}

function VoixLigne({ voix, locale, picked, preview, onPick }: { voix: Voix; locale: string; picked: boolean; preview: boolean; onPick: () => void }) {
  return <li className="u-voix-option" data-voix-option={voix.name}>
    <button type="button" className="u-voix-radio" role="radio" aria-checked={picked} data-voix-id={voix.id} onClick={onPick}>
      <span className="u-voix-dot" aria-hidden="true" />
      <span className="u-voix-copy">
        <strong>{voix.name}</strong>
        <span>{ligneVoix(voix, locale)}</span>
      </span>
    </button>
    <BoutonApercu id={voix.id} known={preview} />
  </li>;
}
