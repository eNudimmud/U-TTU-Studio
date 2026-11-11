"use client";

// The studio ask bar used as a dialogue: the same field, +, thumbnails and send
// as CreationBar. StoryWeave mounts this component directly so the storyboard
// route does not pull the image-generation bubble. CreationBar renders it when
// `dialogue` is set.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { DEMO_CAST, DEMO_DECOR } from "@/lib/creation/demo";
import { insertMention, mentionsInKind, opensPicker, removeMention } from "@/lib/creation/mentions";
import type { ReferenceCategory } from "@/lib/creation/named-references";
import { assetPath } from "@/lib/site";
import { Close, Film, Plus } from "./glyphs";
import { ReferenceLibrary } from "./reference-library";
import { useStudio } from "./studio-session";

export interface DialogueBarProps {
  placeholder: string;
  seed?: string;
  /** A turn is in flight. Send stays off. */
  busy?: boolean;
  /** When the turn can still be dropped. Absent once the job has been sent. */
  onStop?: () => void;
  /** Bumps when the thread gains a line, so a tool card (no turn) frees the field. */
  turnKey?: number;
  onSend: (text: string, files: File[]) => void;
}

type Kind = "image" | "video" | "audio" | "cast" | "decor";
interface Chip { id: string; kind: Kind; name: string; src: string; file?: File }
interface SpeechRec {
  lang: string;
  onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const ICON = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

function mediaKind(file: File): "image" | "video" | "audio" | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name)) return "video";
  return null;
}

export function DialogueBar({ placeholder, seed = "", busy = false, onStop, turnKey = 0, onSend }: DialogueBarProps) {
  const { t } = useI18n();
  const { references, media } = useStudio();
  const library = useMemo(() => [
    ...references.flatMap(item => item.category === "cast" || item.category === "decor" ? [{
      kind: item.category, id: item.id, name: item.name, src: media[item.preview] ?? "",
    }] : []),
    ...DEMO_CAST.map(item => ({ kind: "cast" as const, id: item.id, name: t(`demoNames.${item.id}`), src: item.preview ? assetPath(item.preview) : "" })),
    ...DEMO_DECOR.map(item => ({ kind: "decor" as const, id: item.id, name: t(`demoNames.${item.id}`), src: item.preview ? assetPath(item.preview) : "" })),
  ], [references, media, t]);
  const [text, setText] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState<ReferenceCategory | null>(null);
  const [note, setNote] = useState("");
  const inputId = useId();
  const menuId = useId();
  const whyId = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<number | null>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const urls = useRef<string[]>([]);
  const sending = useRef(false);

  useEffect(() => { if (seed) setText(current => current || seed); }, [seed]);
  useEffect(() => () => { urls.current.forEach(url => URL.revokeObjectURL(url)); }, []);
  useEffect(() => { if (!busy) sending.current = false; }, [busy, turnKey]);
  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key === "Escape") setMenu(false);
      if (event instanceof PointerEvent && !menuRef.current?.contains(event.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [menu]);

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const next: Chip[] = [];
    for (const file of list) {
      const kind = mediaKind(file);
      if (!kind) continue;
      const src = URL.createObjectURL(file);
      urls.current.push(src);
      next.push({ id: crypto.randomUUID(), kind, name: file.name, src, file });
    }
    if (next.length) setChips(current => [...current, ...next]);
    setMenu(false);
  };

  const dropChip = (chip: Chip) => {
    setChips(current => current.filter(item => item.id !== chip.id || item.kind !== chip.kind));
    if (chip.kind === "cast" || chip.kind === "decor") setText(value => removeMention(value, chip.name));
    if (chip.file && chip.src.startsWith("blob:")) URL.revokeObjectURL(chip.src);
  };

  const pickNamed = (kind: "cast" | "decor", id: string, name: string, src: string) => {
    setChips(current => current.some(item => item.kind === kind && item.id === id) ? current : [...current, { id, kind, name, src }]);
    const at = caretRef.current ?? text.length;
    caretRef.current = null;
    const next = insertMention(text, name, Math.min(at, text.length));
    setText(next.text);
    setSheet(null);
    requestAnimationFrame(() => {
      const field = textRef.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(next.caret, next.caret);
    });
  };

  const typed = (next: string, caret: number) => {
    if (opensPicker(text, next, caret)) { caretRef.current = caret; setMenu(true); }
    const cast = mentionsInKind(next, library, "cast");
    const decor = mentionsInKind(next, library, "decor");
    setChips(current => {
      const files = current.filter(item => item.kind === "image" || item.kind === "video" || item.kind === "audio");
      const named = [...cast, ...decor].map(item => current.find(chip => chip.kind === item.kind && chip.id === item.id) ?? { id: item.id, kind: item.kind, name: item.name, src: item.src });
      return [...named, ...files];
    });
    setText(next);
  };

  const dictate = () => {
    const host = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = host.SpeechRecognition || host.webkitSpeechRecognition;
    if (!Ctor) { setNote(t("storyweave.dictateOff")); return; }
    if (recRef.current) { recRef.current.stop(); recRef.current = null; return; }
    const rec = new Ctor();
    rec.lang = document.documentElement.lang || "en";
    rec.onresult = event => {
      const said = event.results?.[0]?.[0]?.transcript ?? "";
      if (said) setText(current => (current ? `${current} ${said}` : said));
    };
    rec.onend = () => { recRef.current = null; };
    rec.start();
    recRef.current = rec;
    setNote("");
  };

  const send = () => {
    const value = text.trim();
    if (!value || busy || sending.current) return;
    sending.current = true;
    const files = chips.flatMap(chip => chip.file ? [chip.file] : []);
    setText("");
    setChips([]);
    setMenu(false);
    onSend(value, files);
  };

  const stop = Boolean(busy && onStop);
  const why = note || (!text.trim() ? t("storyweave.sendNeed") : t("storyweave.mentionSeparate"));
  return <>
    <form className="u-barre u-creation-bubble" data-dialogue-bar="" onSubmit={event => { event.preventDefault(); send(); }}>
      {chips.length > 0 && <ul className="u-barre-chips" data-sw-refs="" aria-label={t("barre.attached")}>{chips.map(chip => <li key={`${chip.kind}-${chip.id}`} className="u-barre-chip" data-sw-ref={chip.kind}>
        {chip.kind === "video" ? <video src={chip.src} muted playsInline preload="metadata" /> : chip.src && chip.kind !== "audio" ? <img src={chip.src} alt="" width={64} height={64} /> : <span className="u-barre-chip-glyph" aria-hidden="true">{chip.kind === "audio" ? <AudioMark /> : <Film />}</span>}
        <span className="u-barre-chip-name">{chip.name}</span>
        <button type="button" className="u-barre-chip-x" aria-label={t("barre.remove", { name: chip.name })} onClick={() => dropChip(chip)}><Close /></button>
      </li>)}</ul>}
      <label className="u-barre-field" htmlFor={inputId}><span className="sr-only">{placeholder}</span>
        <textarea ref={textRef} id={inputId} rows={2} value={text} placeholder={placeholder} aria-label={placeholder} data-sw-ask="" onChange={event => typed(event.target.value, event.target.selectionStart ?? event.target.value.length)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
      </label>
      <div className="u-barre-foot">
        <div className="u-barre-plus-wrap" ref={menuRef}>
          <button type="button" className="u-barre-round" aria-label={t("barre.plus")} aria-haspopup="menu" aria-expanded={menu} aria-controls={menuId} data-sw-plus="" onClick={() => setMenu(open => !open)}><Plus /></button>
          {menu && <div id={menuId} className="u-barre-menu" role="menu" data-sw-plus-menu="">
            <button type="button" role="menuitem" data-sw-attach="image" onClick={() => imageRef.current?.click()}><Plus /><span><strong>{t("storyweave.refImage")}</strong><small>{t("storyweave.refImageLine")}</small></span></button>
            <button type="button" role="menuitem" data-sw-attach="video" onClick={() => videoRef.current?.click()}><Film /><span><strong>{t("storyweave.refVideo")}</strong><small>{t("storyweave.refVideoLine")}</small></span></button>
            <button type="button" role="menuitem" data-sw-attach="audio" onClick={() => audioRef.current?.click()}><AudioMark /><span><strong>{t("storyweave.refSound")}</strong><small>{t("storyweave.refSoundLine")}</small></span></button>
            <button type="button" role="menuitem" data-sw-attach="cast" onClick={() => { setMenu(false); setSheet("cast"); }}><Plus /><span><strong>{t("storyweave.cast")}</strong><small>{t("storyweave.refCastLine")}</small></span></button>
            <button type="button" role="menuitem" data-sw-attach="decor" onClick={() => { setMenu(false); setSheet("decor"); }}><Plus /><span><strong>{t("storyweave.decor")}</strong><small>{t("storyweave.refDecorLine")}</small></span></button>
          </div>}
          <input ref={imageRef} type="file" accept="image/*" multiple hidden data-sw-file="image" onChange={event => { addFiles(event.target.files); event.target.value = ""; }} />
          <input ref={videoRef} type="file" accept="video/*" multiple hidden data-sw-file="video" onChange={event => { addFiles(event.target.files); event.target.value = ""; }} />
          <input ref={audioRef} type="file" accept="audio/*" multiple hidden data-sw-file="audio" onChange={event => { addFiles(event.target.files); event.target.value = ""; }} />
        </div>
        <button type="button" className="u-barre-round" aria-label={t("storyweave.dictate")} data-sw-dictate="" onClick={dictate}><svg {...ICON}><path d="M9 3h6v11a3 3 0 0 1-6 0V3zM5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>
        {stop && <button type="button" className="u-barre-send" data-sw-stop="" aria-label={t("storyweave.stop")} onClick={onStop}><i className="sw-stop-mark" />{t("storyweave.stop")}</button>}
        {!busy && <button type="submit" className="u-barre-send" data-sw-send="" data-ready={text.trim() ? "" : undefined} disabled={!text.trim()} aria-describedby={whyId} aria-label={t("storyweave.send")}><svg {...ICON}><path d="M12 19V5M6 11l6-6 6 6" /></svg></button>}
      </div>
      <p id={whyId} className="u-bubble-limit" data-sw-mention-note="">{why}</p>
    </form>
    {sheet && <ReferenceLibrary only={sheet} onClose={() => setSheet(null)} onPick={ref => { if (ref.category === "cast" || ref.category === "decor") pickNamed(ref.category, ref.id, ref.name, media[ref.preview] ?? ""); }} selected={chips.filter(chip => chip.kind === sheet).map(chip => `${chip.kind}:${chip.id}`)} />}
  </>;
}

function AudioMark() {
  return <svg {...ICON}><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" /></svg>;
}
