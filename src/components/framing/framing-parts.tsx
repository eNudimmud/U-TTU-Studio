"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { framingInstruction, type FramingArrow, type FramingCard, type FramingVariant } from "@/lib/sections/framing";
import { assetPath } from "@/lib/site";
import "./framing.css";

/** English first (the default), then the other studio languages. */
const TERM_ORDER = ["en", "fr", "de", "es"] as const;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A camera move as a short muted loop: it plays only while on screen, never under reduced motion unless asked. */
function FramingClip({ card, image }: { card: FramingCard; image: Extract<FramingCard["image"], { kind: "clip" }> }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // null: follow the screen (autoplay in view); true / false: the viewer chose.
  const [choice, setChoice] = useState<boolean | null>(null);
  // The poster is enough until the card is near the screen. Sources stay off so a loop is not fetched early.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const video = ref.current!;
    const arm = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true); }, { rootMargin: "240px 0px" });
    arm.observe(video);
    return () => arm.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    ref.current?.load();
  }, [near]);
  useEffect(() => {
    const video = ref.current!;
    if (!near) return;
    const run = (on: boolean) => {
      if (on) void video.play().catch(() => setPlaying(false));
      else video.pause();
    };
    if (choice === false) { run(false); return; }
    const observer = new IntersectionObserver(([entry]) => {
      run(entry.isIntersecting && (choice === true || !reducedMotion()));
    }, { threshold: 0.5 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [choice, near]);
  return <div className="fr-shot fr-shot-clip" data-framing-shot="clip" data-playing={playing ? "" : undefined}>
    <video
      ref={ref}
      poster={assetPath(image.poster)}
      width={768}
      height={432}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      aria-hidden="true"
      tabIndex={-1}
    >
      {near && <>
        <source src={assetPath(image.webm)} type="video/webm" />
        <source src={assetPath(image.mp4)} type="video/mp4" />
      </>}
    </video>
    <span className="fr-clip-tag" aria-hidden="true">{t("framing.clipTag")}</span>
    <button
      type="button"
      className="fr-clip-toggle"
      data-framing-play=""
      aria-label={t(playing ? "framing.pause" : "framing.play", { term: card.terms[locale].split(" · ")[0] })}
      onClick={() => { setNear(true); setChoice(!playing); }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}
      </svg>
    </button>
  </div>;
}

/** The picture of a framing card: one still, or a short loop for a move. */
export function FramingShot({ card }: { card: FramingCard }) {
  if (card.image.kind === "clip") return <FramingClip card={card} image={card.image} />;
  return <div className="fr-shot" data-framing-shot="single">
    <img src={assetPath(card.image.src)} alt="" width={800} height={450} loading="lazy" decoding="async" />
  </div>;
}

const ARROW_PATH: Record<FramingArrow, string> = {
  up: "M12 20V4M5 11l7-7 7 7",
  down: "M12 4v16M5 13l7 7 7-7",
  left: "M20 12H4M11 5l-7 7 7 7",
  right: "M4 12h16M13 5l7 7-7 7",
  forward: "M12 21V6M6 12l6-6 6 6M8 21h8",
  back: "M12 3v15M6 12l6 6 6-6M8 3h8",
  in: "M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6",
  rotate: "M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5",
};

/** A direction drawn by the interface, never painted into the picture. */
export function FramingArrowIcon({ dir }: { dir: FramingArrow }) {
  const { t } = useI18n();
  return <svg className="fr-arrow" data-framing-arrow={dir} viewBox="0 0 24 24" width="20" height="20" role="img" aria-label={t("framing.arrow")}>
    <path d={ARROW_PATH[dir]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

async function write(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Card detail: the picture, the term in four languages, aliases, variants and the copy text. */
export function FramingDetail({ card, close, children }: { card: FramingCard; close: () => void; children?: (variant: FramingVariant | null) => ReactNode }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const ref = useRef<HTMLDialogElement>(null);
  const [variant, setVariant] = useState<FramingVariant | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  const text = framingInstruction(card, variant ?? undefined);
  return <dialog
    ref={ref}
    className="fr-dialog"
    data-framing-detail={card.id}
    aria-label={card.terms[locale]}
    onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close(); }}
  >
    <div className="fr-dialog-head">
      <div>
        <p className="fr-eyebrow">{t(`framing.family.${card.family}`)}</p>
        <h2>{card.terms[locale]}</h2>
      </div>
      <button type="button" className="fr-close" aria-label={t("framing.close")} onClick={close}>×</button>
    </div>
    <p className="fr-def">{t(`framing.def.${card.id}`)}</p>
    <FramingShot card={card} />
    <section className="fr-terms" aria-label={t("framing.terms")}>
      <h3>{t("framing.terms")}</h3>
      <dl data-framing-terms="">
        {TERM_ORDER.map(code => <div key={code}><dt>{code.toUpperCase()}</dt><dd lang={code}>{card.terms[code]}</dd></div>)}
      </dl>
      {card.aliases.length > 0 && <>
        <h3>{t("framing.aliases")}</h3>
        <ul className="fr-aliases">
          {card.aliases.map(alias => <li key={alias.id}>{TERM_ORDER.map(code => <span key={code} lang={code}><b>{code.toUpperCase()}</b> {alias.terms[code]}</span>)}</li>)}
        </ul>
      </>}
    </section>
    {card.variants.length > 0 && <section className="fr-variants">
      <h3>{t("framing.variants")}</h3>
      <div className="fr-variant-picks" role="group" aria-label={t("framing.variants")}>
        <button type="button" aria-pressed={variant === null} onClick={() => { setVariant(null); setStatus(""); }}>{card.terms[locale].split(" · ")[0]}</button>
        {card.variants.map(item => <button
          key={item.id}
          type="button"
          data-framing-variant={item.id}
          aria-pressed={variant?.id === item.id}
          onClick={() => { setVariant(item); setStatus(""); }}
        >{item.arrow && <FramingArrowIcon dir={item.arrow} />}<span>{item.label[locale].split(" · ")[0]}</span></button>)}
      </div>
    </section>}
    <label className="fr-ready">
      {t("shell.promptReady")}
      <textarea readOnly rows={6} value={text} data-framing-text="" />
    </label>
    <div className="fr-actions">
      <button type="button" data-framing-copy-detail="" onClick={() => void write(text).then(ok => setStatus(t(ok ? "shell.promptCopied" : "shell.promptCopyFail")))}>
        {t(variant ? "framing.copyVariant" : "shell.promptCopy")}
      </button>
    </div>
    {children?.(variant)}
    {status && <p role="status" className="fr-status">{status}</p>}
    <p className="fr-note">{t("framing.note")}</p>
  </dialog>;
}

export { write as copyFramingText };
