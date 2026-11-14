"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/i18n/provider';
import { formatEstimate } from '@/lib/credits';
import { DEMO_CAST, DEMO_DECOR } from '@/lib/creation/demo';
import { insertMention, mentionedReferences, opensPicker, removeMention } from '@/lib/creation/mentions';
import { BUBBLE_DEFAULTS, bubbleEngineChoices, bubblePriceUnconfirmed, bubbleImageEngine, bubblePictureCount, bubbleQuote, chipReference, bubbleResolutionLabel, bubbleTool, validBubbleSettings, type BubbleSettings } from '@/lib/creation/bubble-plan';
import { lookAnime } from '@/lib/look/model';
import { creationQuoteUniverse } from '@/lib/look/universe-plan';
import { useUniverse } from './universe';
import { BARRE_CAMERA_KEY, BARRE_SLOT_EVENT, BARRE_STYLE_KEY, composeCreation, readCameraSlot, type BarreCamera, type BarreSlot } from '@/lib/creation/style-slot';
import { CREATION_REFERENCES_MAX, type NamedReference } from '@/lib/creation/named-references';
import { assetPath } from '@/lib/site';
import { STORYBOARD_CLOSED } from '@/app/storyboard/closed';
import { storyboardDansCePoste } from '@/lib/storyboard/drapeau';
import { AGENT_HANDOFF_EVENT, AGENT_HANDOFF_KEY, DEFAULT_SETTINGS, writeHandoff, type BarreMode, type BarreRef } from '@/lib/barre/model';
import type { FilRef } from '@/lib/barre/thread';
import { openBand, placeMenu } from '@/lib/mobile-band';
import { DialogueBar, type DialogueBarProps } from './dialogue-bar';
import { Close, Plus } from './glyphs';
import { toggleAssistant } from './assistant-panel';
import { FamilyIcon, openFamily } from './studio-nav';
import { ReferenceLibrary } from './reference-library';
import { useStudio } from './studio-session';
import type { FilSend } from './barre-fil';

export const ALL_TOOLS_ID = 'tous';
type Attachment = { id: string; name: string; src: string; path?: string };
const ICON = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true };
export function useReferences(): BarreRef[] {
  const { t } = useI18n(); const { references, media } = useStudio();
  return useMemo(() => [
    ...references.map(r => ({ kind: r.category, id: r.id, name: r.name, description: r.description, images: r.images, src: media[r.preview] ?? '', path: r.preview })),
    ...DEMO_CAST.map(c => ({ kind: 'cast' as const, id: c.id, name: t(`demoNames.${c.id}`), src: c.preview ? assetPath(c.preview) : '' })),
    ...DEMO_DECOR.map(c => ({ kind: 'decor' as const, id: c.id, name: t(`demoNames.${c.id}`), src: c.preview ? assetPath(c.preview) : '' })),
  ], [references, media, t]);
}

/** One native creation bubble. A dialogue uses the same ask bar, without launching an image. */
export function CreationBar({ onSend, preview, dialogue }: { onSend?(input: FilSend): void; preview?(input: FilSend): { route: string; where: string; quote: number | null }; dialogue?: DialogueBarProps } = {}) {
  if (dialogue) return <DialogueBar {...dialogue} />;
  return <StudioCreationBar onSend={onSend} preview={preview} />;
}

function StudioCreationBar({ onSend, preview }: { onSend?(input: FilSend): void; preview?(input: FilSend): { route: string; where: string; quote: number | null } }) {
  const { t } = useI18n();   const { ready, studio, media, storeCreationInput, prefs, animeLook } = useStudio(); const all = useReferences();
  const { picked } = useUniverse();
  const quoteUniverse = creationQuoteUniverse({ picked, animeLook: animeLook?.kind === 'anime25d' });
  const [mode, setMode] = useState<'image' | 'video'>('image'), [text, setText] = useState(''), [style, setStyle] = useState(''), [camera, setCamera] = useState<BarreCamera | null>(null);
  const [refs, setRefs] = useState<BarreRef[]>([]), [photos, setPhotos] = useState<Attachment[]>([]), [audio, setAudio] = useState<Attachment | null>(null);
  const [settings, setSettings] = useState<BubbleSettings>(BUBBLE_DEFAULTS);
  const [menu, setMenu] = useState(false), [settingsOpen, setSettingsOpen] = useState(false), [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [loadedFor, setLoadedFor] = useState<string | null>(null);
  // Storyboard (open to all; ?storyboard=0 hides it). The public item opens StoryWeave Alpha.
  const [storyboard, setStoryboard] = useState(false);
  useEffect(() => { setStoryboard(storyboardDansCePoste()); }, []);
  const inputId = useId(), menuId = useId(), routeId = useId(), attachmentsId = useId(), whyId = useId();
  const textRef = useRef<HTMLTextAreaElement>(null), caretRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null), audioRef = useRef<HTMLInputElement>(null), menuRef = useRef<HTMLDivElement>(null), settingsRef = useRef<HTMLDivElement>(null);
  const scope = `u-ttu-creation-draft:${studio.project ?? 'nouveau'}`;
  // F14 · The bar is in the server HTML before the studio opens: nothing typed is lost to the draft load.
  const drafted = loadedFor === scope;
  useEffect(() => {
    if (!ready) return;
    let d: Record<string, unknown> = {}; try {
      if (loadedFor === 'u-ttu-creation-draft:nouveau' && scope !== loadedFor && !localStorage.getItem(scope)) {
        const previous = localStorage.getItem(loadedFor); if (previous) localStorage.setItem(scope, previous);
      }
      d = JSON.parse(localStorage.getItem(scope) ?? '{}');
    } catch { /* empty */ }
    setText(typeof d.text === 'string' ? d.text.slice(0, 800) : ''); setMode(d.mode === 'video' ? 'video' : 'image');
    let nextStyle = typeof d.style === 'string' ? d.style : '';
    try {
      const pending = sessionStorage.getItem(BARRE_STYLE_KEY);
      if (pending) { nextStyle = pending; sessionStorage.removeItem(BARRE_STYLE_KEY); }
    } catch { /* the draft style still applies */ }
    setStyle(nextStyle);
    // The camera line (Framing · shots) is its own slot, kept apart from the sentence like the style.
    let nextCamera = readCameraSlot(d.camera), nextMode: 'image' | 'video' = d.mode === 'video' ? 'video' : 'image';
    try {
      const pending = readCameraSlot(JSON.parse(sessionStorage.getItem(BARRE_CAMERA_KEY) ?? 'null'));
      if (pending) { nextCamera = pending; nextMode = pending.mode; }
      sessionStorage.removeItem(BARRE_CAMERA_KEY);
    } catch { /* the draft camera still applies */ }
    setCamera(nextCamera ? { name: nextCamera.name, text: nextCamera.text } : null); setMode(nextMode);
    setSettings(validBubbleSettings(d.settings) ? d.settings : BUBBLE_DEFAULTS);
    setRefs(Array.isArray(d.refs) ? d.refs.filter((r): r is BarreRef => Boolean(r && typeof r === 'object' && typeof r.id === 'string' && typeof r.kind === 'string')).slice(0, CREATION_REFERENCES_MAX) : []);
    setPhotos(Array.isArray(d.photos) ? d.photos.filter((p): p is Attachment => Boolean(p && typeof p === 'object' && typeof p.path === 'string' && typeof p.name === 'string')) : []);
    setAudio(d.audio && typeof d.audio === 'object' && 'path' in d.audio ? d.audio as Attachment : null); setLoadedFor(scope);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, scope]);
  const selected = refs.flatMap(r => { const fresh = all.find(x => x.kind === r.kind && x.id === r.id); return fresh ? [fresh] : []; });
  const attached: FilRef[] = [...selected.map(r => ({ kind: r.kind, id: r.id, name: r.name, description: r.description, src: r.src, path: r.path, vault: Boolean(r.path), ...('images' in r && r.images?.length ? { images: [...r.images] } : {}) })), ...photos.map(p => ({ kind: 'photo' as const, id: p.id, name: p.name, src: media[p.path ?? ''] ?? p.src, path: p.path, vault: Boolean(p.path) }))];
  const currentAudio = mode === 'video' && audio ? { name: audio.name, src: media[audio.path ?? ''] ?? audio.src, path: audio.path } : undefined;
  const input: FilSend = { mode, text, refs: attached, settings: DEFAULT_SETTINGS, creation: { settings }, audio: currentAudio };
  const pictures = bubblePictureCount(mode, attached.map(r => chipReference(r, p => Boolean(media[p]))));
  const engine = bubbleImageEngine(mode, pictures, settings, prefs.openWeightsOnly);
  // Open weights only (the default, JD 31.10.2026): the settings list the open engines only, and nothing
  // points to a partner engine. A neutral line says which family runs.
  const engines = bubbleEngineChoices(prefs.openWeightsOnly);
  const chosenEngine = settings.engine && engines.includes(settings.engine) ? settings.engine : engines[0];
  const here = preview?.(input), quote = bubbleQuote(mode, pictures, settings, Boolean(currentAudio), engine, quoteUniverse === 'anime' ? lookAnime() : null, quoteUniverse);
  const credits = here ? here.quote : quote?.credits ?? null;
  const cost = credits !== null ? t('barre.cost', { credits: formatEstimate(credits) }) : null;
  // FLUX.2 dev is not measured yet: its estimate says so until a real run confirms it.
  const unconfirmed = !here && bubblePriceUnconfirmed(mode, pictures, engine);
  const full = attached.length >= CREATION_REFERENCES_MAX;
  const sendWhy = busy ? t('barre.sending') : !drafted ? t('barre.opening') : !text.trim() ? t('barre.needText') : '';
  useEffect(() => {
    if (!ready || loadedFor !== scope) return;
    try { localStorage.setItem(scope, JSON.stringify({ mode, text, style, camera, settings, refs: refs.map(r => ({ ...r, src: '' })), photos: photos.map(p => ({ ...p, src: '' })), audio: audio ? { ...audio, src: '' } : null })); }
    catch { setError(t('bubble.draftFailed')); }
  }, [ready, loadedFor, scope, mode, text, style, camera, settings, refs, photos, audio, t]);
  useEffect(() => {
    const fill = (e: Event) => {
      const d = (e as CustomEvent<{ mode: BarreMode; text: string; refs?: string[]; resolved?: BarreRef[] }>).detail; if (!d) return;
      if (d.mode === 'agent') { writeHandoff(sessionStorage, AGENT_HANDOFF_KEY, d.text); toggleAssistant(true); requestAnimationFrame(() => window.dispatchEvent(new Event(AGENT_HANDOFF_EVENT))); return; }
      setMode(d.mode); setText(d.text); setPhotos([]); setRefs((d.resolved ?? all.filter(r => d.refs?.includes(r.id))).slice(0, CREATION_REFERENCES_MAX));
      requestAnimationFrame(() => document.getElementById(inputId)?.focus());
    }; window.addEventListener('u-ttu-barre-fill', fill); return () => window.removeEventListener('u-ttu-barre-fill', fill);
  }, [all, inputId]);
  useEffect(() => {
    const slot = (e: Event) => {
      const d = (e as CustomEvent<BarreSlot>).detail; if (!d || typeof d.text !== 'string' || !d.text.trim()) return;
      if (d.slot === 'style') setStyle(d.text);
      else { const next = readCameraSlot(d); if (next) { setCamera({ name: next.name, text: next.text }); setMode(next.mode); } }
      requestAnimationFrame(() => document.getElementById(inputId)?.focus());
    }; window.addEventListener(BARRE_SLOT_EVENT, slot); return () => window.removeEventListener(BARRE_SLOT_EVENT, slot);
  }, [inputId]);
  useEffect(() => {
    if (!menu && !settingsOpen) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key === 'Escape') { setMenu(false); setSettingsOpen(false); }
      if (e instanceof PointerEvent) { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); if (!settingsRef.current?.contains(e.target as Node)) setSettingsOpen(false); }
    }; document.addEventListener('pointerdown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [menu, settingsOpen]);
  useLayoutEffect(() => {
    const wrap = menu ? menuRef.current : settingsOpen ? settingsRef.current : null;
    const panel = wrap?.querySelector<HTMLElement>(menu ? '[data-barre-menu]' : '[data-barre-settings-row]'), btn = wrap?.querySelector<HTMLElement>('button'); if (!panel || !btn) return;
    const place = () => {
      const bars = [...document.querySelectorAll<HTMLElement>('.u-top, .u-tabs, .u-chain')].filter(b => ['fixed','sticky'].includes(getComputedStyle(b).position)).map(b => b.getBoundingClientRect());
      const v = window.visualViewport, band = openBand(bars, v?.offsetTop ?? 0, v ? v.offsetTop + v.height : innerHeight, 44);
      panel.style.maxHeight = 'none'; panel.style.width = ''; const a = btn.getBoundingClientRect();
      const box = placeMenu({ anchor: { top: a.top, bottom: a.bottom, left: a.left, width: a.width }, size: { width: Math.max(panel.offsetWidth, 280), height: panel.offsetHeight }, band, viewportWidth: innerWidth });
      Object.assign(panel.style, { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, maxHeight: `${box.maxHeight}px` }); panel.dataset.place = box.place;
    }; place(); window.addEventListener('resize', place); window.addEventListener('scroll', place, true); window.visualViewport?.addEventListener('resize', place);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); window.visualViewport?.removeEventListener('resize', place); };
  }, [menu, settingsOpen, mode]);
  async function addFiles(files: FileList | null, kind: 'photo' | 'audio') {
    if (!files?.length || busy) return; setBusy(true); setError('');
    try {
      const picked = [...files].filter(f => f.type.startsWith(kind === 'photo' ? 'image/' : 'audio/')).slice(0, kind === 'audio' ? 1 : CREATION_REFERENCES_MAX - attached.length), saved: Attachment[] = [];
      for (const file of picked) { const p = await storeCreationInput(file); saved.push({ id: crypto.randomUUID(), name: file.name, src: p.url, path: p.path }); }
      if (kind === 'audio') setAudio(saved[0] ?? null); else setPhotos(p => [...p, ...saved]);
    } catch { setError(t('namedRefs.failed')); } finally { setBusy(false); }
  }
  function send() {
    const spoken = text.trim();
    if (busy || !drafted || !spoken) { document.getElementById(inputId)?.focus(); return; }
    setMenu(false); setSettingsOpen(false); onSend?.({ ...input, text: composeCreation(spoken, style, camera?.text ?? '') });
    if (onSend) { setText(''); setRefs([]); setPhotos([]); setAudio(null); }
  }
  function pickReference(r: NamedReference) {
    const ref = all.find(a => a.id === r.id && a.kind === r.category) ?? { id: r.id, kind: r.category, name: r.name, src: media[r.preview] ?? '', path: r.preview, description: r.description };
    if (!full && !selected.some(a => a.id === ref.id && a.kind === ref.kind)) setRefs(a => [...a, ref]); setSheet(false);
    // The chip and « @Name » in the text are the same reference.
    const at = caretRef.current ?? text.length; caretRef.current = null;
    const next = insertMention(text, ref.name, Math.min(at, text.length));
    if (next.text.length <= 800) { setText(next.text); requestAnimationFrame(() => { const el = textRef.current; if (el) { el.focus(); el.setSelectionRange(next.caret, next.caret); } }); }
  }
  function typed(next: string, caret: number) {
    if (opensPicker(text, next, caret)) { caretRef.current = caret; setSheet(true); }
    // A typed « @Name » of a saved reference attaches it, up to the per-creation limit.
    const named = all.filter(a => a.src || a.path);
    const fresh = mentionedReferences(next, named).filter(a => !selected.some(x => x.id === a.id && x.kind === a.kind));
    if (fresh.length) setRefs(a => [...a, ...fresh].slice(0, Math.max(a.length, CREATION_REFERENCES_MAX - photos.length)));
    setText(next);
  }
  return <>
    <form className="u-barre u-creation-bubble" data-barre="" data-mode={mode} onSubmit={e => { e.preventDefault(); send(); }}>
      {attached.length > 0 && <ul className="u-barre-chips" data-barre-chips="" aria-label={t('barre.attached')}>{attached.map(r => <li key={`${r.kind}-${r.id}`} className="u-barre-chip" data-barre-chip={r.kind}>{r.src && <img src={r.src} alt="" width={64} height={64} />}<span className="u-barre-chip-name">{r.name}</span><button type="button" className="u-barre-chip-x" aria-label={t('barre.remove', { name: r.name })} onClick={() => { if (r.kind === 'photo') setPhotos(p => p.filter(a => a.id !== r.id)); else { setRefs(a => a.filter(x => x.id !== r.id || x.kind !== r.kind)); setText(v => removeMention(v, r.name)); } }}><Close /></button></li>)}{!full && <li><button type="button" className="u-barre-chip-add" aria-label={t('barre.attach.reference')} onClick={() => setSheet(true)}><Plus /></button></li>}</ul>}
      {currentAudio && <div className="u-bubble-audio" data-bubble-audio=""><FamilyIcon fam="son" /><span>{currentAudio.name}</span><button type="button" className="u-icon" aria-label={t('bubble.removeAudio')} onClick={() => setAudio(null)}><Close /></button></div>}
      {camera && <div className="u-barre-style" data-barre-camera=""><p>{t('barre.cameraOn', { name: camera.name })}</p><button type="button" className="u-secondary" data-barre-camera-clear="" onClick={() => setCamera(null)}>{t('barre.cameraClear')}</button></div>}
      {style && <div className="u-barre-style" data-barre-style=""><p>{t('barre.styleOn')}</p><button type="button" className="u-secondary" data-barre-style-clear="" onClick={() => setStyle('')}>{t('barre.styleClear')}</button></div>}
      <label className="u-barre-field" htmlFor={inputId}><span className="sr-only">{t(`barre.ph.${mode}`)}</span><textarea ref={textRef} id={inputId} rows={2} value={text} readOnly={!drafted} maxLength={800} placeholder={t(`barre.ph.${mode}`)} data-barre-input="" onChange={e => typed(e.target.value, e.target.selectionStart ?? e.target.value.length)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} /></label>
      <div className="u-barre-foot">
        <div className="u-barre-plus-wrap" ref={menuRef}>
          <button type="button" className="u-barre-round" aria-label={t('barre.plus')} aria-haspopup="menu" aria-expanded={menu} aria-controls={menuId} data-barre-plus="" onClick={() => { setMenu(v => !v); setSettingsOpen(false); }}><Plus /></button>
          {menu && <div id={menuId} className="u-barre-menu" role="menu" data-barre-menu="">
            <button type="button" role="menuitem" data-barre-attach="photo" disabled={full || busy} aria-describedby={attachmentsId} onClick={() => { setMenu(false); fileRef.current?.click(); }}><FamilyIcon fam="creer" /><span><strong>{t('barre.attach.photo')}</strong><small>{t('barre.attach.photoLine')}</small></span></button>
            <button type="button" role="menuitem" data-barre-attach="son" disabled={busy} aria-describedby={attachmentsId} onClick={() => { setMenu(false); setMode('video'); audioRef.current?.click(); }}><FamilyIcon fam="son" /><span><strong>{t('bubble.audio')}</strong><small>{t('bubble.audioHelp')}</small></span></button>
            <button type="button" role="menuitem" data-barre-attach="reference" onClick={() => { setMenu(false); setSheet(true); }}><Plus /><span><strong>{t('barre.attach.reference')}</strong><small>{t('namedRefs.menuHelp')}</small></span></button>
            {storyboard && <button type="button" role="menuitem" data-barre-storyboard="" data-storyboard-soon={STORYBOARD_CLOSED ? '' : undefined} onClick={() => { setMenu(false); const idee = text.trim(); window.location.assign(assetPath(idee ? `/storyboard?idee=${encodeURIComponent(idee.slice(0, 240))}` : '/storyboard')); }}><svg {...ICON}><rect x="3" y="5" width="7" height="6" rx="1" /><rect x="14" y="5" width="7" height="6" rx="1" /><rect x="3" y="14" width="7" height="6" rx="1" /><rect x="14" y="14" width="7" height="6" rx="1" /></svg><span><strong>{t('barre.attach.storyboard')}{STORYBOARD_CLOSED ? <em data-storyboard-soon="">{t('barre.attach.storyboardSoon')}</em> : <em data-sw-alpha="">{t('chrome.alpha')}</em>}</strong><small>{t(STORYBOARD_CLOSED ? 'barre.attach.storyboardSoonLine' : 'barre.attach.storyboardLine')}</small></span></button>}
          </div>}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden data-barre-photo="" onChange={e => { void addFiles(e.target.files, 'photo'); e.target.value = ''; }} />
          <input ref={audioRef} type="file" accept="audio/*" hidden data-barre-audio="" onChange={e => { void addFiles(e.target.files, 'audio'); e.target.value = ''; }} />
        </div>
        <div className="u-barre-modes">
          <div role="radiogroup" aria-label={t('barre.modes')}>{(['image','video'] as const).map(m => <button key={m} type="button" role="radio" aria-checked={mode === m} aria-label={t(`barre.mode.${m}`)} data-barre-mode={m} onClick={() => setMode(m)}><FamilyIcon fam={m === 'image' ? 'creer' : 'video'} /><span>{t(`barre.mode.${m}`)}</span></button>)}</div>
          <button type="button" data-clair-sound="" onClick={() => openFamily('son')}><FamilyIcon fam="son" /><span>{t('clair.modeSound')}</span></button>
        </div>
        <div className="u-barre-settings-wrap" ref={settingsRef}>
          <button type="button" className="u-barre-settings-pill" aria-label={t('barre.settings')} aria-expanded={settingsOpen} data-barre-settings="" onClick={() => { setSettingsOpen(v => !v); setMenu(false); }}><svg {...ICON}><path d="M4 7h16M4 17h16M9 3v8M16 13v8" /></svg><span data-barre-settings-summary="">{settings.format}{mode === 'video' ? ` · ${settings.duration} s` : ''}</span></button>
          {settingsOpen && <div className="u-barre-settings" data-barre-settings-row="">
            <div className="u-barre-seg" role="group" aria-label={t('barre.format')}>{(['16:9','9:16','1:1'] as const).map(f => <button key={f} type="button" aria-pressed={settings.format === f} data-barre-format={f} onClick={() => setSettings(s => ({ ...s, format: f }))}>{f}</button>)}</div>
            <div className="u-barre-seg" role="group" aria-label={t('bubble.resolution')}>{(['480p','720p'] as const).map(r => <button key={r} type="button" aria-pressed={settings.resolution === r} data-barre-resolution={r} onClick={() => setSettings(s => ({ ...s, resolution: r }))}>{bubbleResolutionLabel(mode, r)}</button>)}</div>
            {mode === 'image' && <div className="u-barre-seg" role="group" aria-label={t('bubble.engine')} data-barre-engine-group="">{engines.map(e => <button key={e} type="button" aria-pressed={chosenEngine === e} title={t(`bubble.engineHelp.${e}`)} data-barre-engine={e} onClick={() => setSettings(s => ({ ...s, engine: e }))}>{t(`bubble.engineName.${e}`)}</button>)}{prefs.openWeightsOnly && <small id="barre-engine-why" data-barre-engine-why="">{t('bubble.engineStudioOnly')}</small>}</div>}
            {mode === 'video' && <><div className="u-barre-seg" role="group" aria-label={t('barre.duree')}>{([5,10] as const).map(d => <button key={d} type="button" aria-pressed={settings.duration === d} data-barre-duree={d} onClick={() => setSettings(s => ({ ...s, duration: d }))}>{d} s</button>)}</div><button type="button" className="u-secondary" aria-pressed={settings.sound} data-barre-sound="" onClick={() => setSettings(s => ({ ...s, sound: !s.sound }))}>{t(settings.sound ? 'bubble.soundOn' : 'bubble.soundOff')}</button></>}
          </div>}
        </div>
        <button type="submit" className="u-barre-send" disabled={Boolean(sendWhy)} data-barre-send="" data-ready={text.trim() ? '' : undefined} aria-label={cost ? `${t('barre.send')} · ${cost}` : t('barre.send')} aria-describedby={sendWhy ? whyId : routeId}><svg {...ICON}><path d="M12 19V5M6 11l6-6 6 6" /></svg></button>
      </div>
      <p className="u-bubble-limit" id={attachmentsId}>{busy ? t('namedRefs.saving') : t('bubble.referenceCount', { n: attached.length, max: CREATION_REFERENCES_MAX })} · {settings.format}{all.some(a => a.path) && <> · <span data-bubble-mention-hint="">{t('bubble.mentionHint')}</span></>}</p>
      {sendWhy && <p id={whyId} className="sr-only" data-barre-why="">{sendWhy}</p>}
    </form>
    <p className="u-barre-route" id={routeId} data-barre-route={here?.route ?? bubbleTool(mode, attached.length, Boolean(currentAudio))}>{credits !== null && <strong data-barre-cost="">{t('barre.about', { credits: formatEstimate(credits) })}{unconfirmed && <> ({t('bubble.priceUnconfirmed')})</>} · </strong>}{t(`barre.mode.${mode}`)}</p>
    {error && <p role="alert">{error}</p>}
    {sheet && <ReferenceLibrary onClose={() => setSheet(false)} onPick={pickReference} onUnpick={r => setRefs(a => a.filter(x => x.id !== r.id || x.kind !== r.category))} atLimit={full} selected={selected.map(r => `${r.kind}:${r.id}`)} />}
  </>;
}
export function fillBarre(mode: BarreMode, text: string, refs?: string[], resolved?: BarreRef[]) {
  window.dispatchEvent(new CustomEvent('u-ttu-barre-fill', { detail: { mode, text, refs, resolved } }));
}
