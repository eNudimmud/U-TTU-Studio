"use client";

// Step 2 camera craft: ten moves, one timeline on the loaded place, one guide video.
// Controls sit under the stage. Nothing here spends credits.

import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { htmlLang } from "@/lib/i18n/config";
import { MOVE_IDS, MOVE_LIMITS, ORBIT_RISE, timelineSeconds, type CameraTimeline, type EaseName, type MoveId, type UttuChoice } from "@/lib/repere3d/camera-moves";

function stamp(seconds: number, locale: string): string {
  const rounded = Math.round(seconds * 10) / 10;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: Number.isInteger(rounded) ? 0 : 1 }).format(rounded);
}

function MoveHint({ id }: { id: MoveId }) {
  const common = { viewBox: "0 0 24 24", width: 24, height: 24, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (id === "pan") return <svg {...common}><path d="M4 12h16M16 8l4 4-4 4M8 8L4 12l4 4" /></svg>;
  if (id === "tilt") return <svg {...common}><path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" /></svg>;
  if (id === "orbit") return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3a9 9 0 0 1 9 9M19 6l2-3M12 21a9 9 0 0 1-9-9" /></svg>;
  if (id === "push") return <svg {...common}><circle cx="12" cy="12" r="2" /><path d="M12 19V9M9 12l3-3 3 3" /></svg>;
  if (id === "truck") return <svg {...common}><path d="M3 8h14M13 5l4 3-4 3M21 16H7M11 13l-4 3 4 3" /></svg>;
  if (id === "crane") return <svg {...common}><path d="M6 20h12M12 20V8M8 12l4-4 4 4" /><path d="M5 6h14" /></svg>;
  if (id === "pedestal") return <svg {...common}><path d="M12 20V6M8 10l4-4 4 4" /></svg>;
  if (id === "zoom") return <svg {...common}><path d="M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4" /></svg>;
  if (id === "dollyZoom") return <svg {...common}><path d="M12 16V8M9 11l3-3 3 3" /><path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3" /></svg>;
  return <svg {...common}><path d="M4 16l16-8" /></svg>;
}

export function CameraCraft({
  ready, preset, amount, rise, ease, seconds, timeline, activeId, playhead, exporting, uttu, choice, pathNote, guideUrl, guideNote,
  onPreset, onAmount, onRise, onEase, onSeconds, onApply, onAddKey, onPlay, onPlayAll, onClear, onNewShot, onActivate, onMove, onDelete, onShotSeconds, onExport, onUttuApply, onUttuLater, onUttuAsk,
}: {
  ready: boolean;
  preset: MoveId | null;
  amount: number;
  rise: number;
  ease: EaseName;
  seconds: number;
  timeline: CameraTimeline;
  activeId: string | null;
  playhead: number;
  exporting: boolean;
  uttu: "open" | "closed";
  choice: UttuChoice;
  pathNote: string;
  guideUrl: string;
  guideNote: string;
  onPreset(id: MoveId): void;
  onAmount(value: number): void;
  onRise(value: number): void;
  onEase(ease: EaseName): void;
  onSeconds(value: number): void;
  onApply(): void;
  onAddKey(): void;
  onPlay(): void;
  onPlayAll(): void;
  onClear(): void;
  onNewShot(): void;
  onActivate(id: string): void;
  onMove(id: string, dir: -1 | 1): void;
  onDelete(id: string): void;
  onShotSeconds(id: string, seconds: number): void;
  onExport(): void;
  onUttuApply(): void;
  onUttuLater(): void;
  onUttuAsk(): void;
}) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const numbers = htmlLang(locale);
  const limits = preset ? MOVE_LIMITS[preset] : null;
  const total = timelineSeconds(timeline);
  const activeIndex = timeline.shots.findIndex(shot => shot.id === activeId);
  const active = activeIndex >= 0 ? timeline.shots[activeIndex] : null;
  const keyCount = active?.keys.length ?? 0;
  const blocked = !ready ? null : keyCount === 0 ? (total <= 0 ? t("rep3d.path.whyMove") : t("rep3d.path.whyClear")) : keyCount === 1 ? t("rep3d.path.whyPart") : null;
  const described = (needsHint: boolean) => !ready ? "u-rv-stage-why" : needsHint && blocked ? "u-rv-blocked" : undefined;
  const full = timeline.shots.length >= 6;
  return <>
    <section className="u-rv-craft" aria-label={t("rep3d.path.moves")}>
      <p className="u-rv-label" id="u-rv-moves">{t("rep3d.path.moves")}</p>
      <div className="u-rv-moves" role="group" aria-labelledby="u-rv-moves">
        {MOVE_IDS.map(id => <button key={id} type="button" data-move={id} aria-pressed={preset === id} disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={() => onPreset(id)}>
          <MoveHint id={id} />
          <strong>{t(`rep3d.path.preset.${id}`)}</strong>
          <small>{t(`rep3d.path.hint.${id}`)}</small>
        </button>)}
      </div>
      <div className="u-rv-ease" role="group" aria-label={t("rep3d.path.ease")}>
        <button type="button" data-ease="easeInOut" aria-pressed={ease === "easeInOut"} onClick={() => onEase("easeInOut")}>{t("rep3d.path.easeInOut")}</button>
        <button type="button" data-ease="linear" aria-pressed={ease === "linear"} onClick={() => onEase("linear")}>{t("rep3d.path.linear")}</button>
      </div>
      {preset && limits && <div className="u-rv-amount">
        <label>{t("rep3d.path.amount")}
          <input data-move-amount="" type="number" inputMode="decimal" min={limits.min} max={limits.max} step={limits.step} value={amount} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) onAmount(value); }} />
        </label>
        {preset === "orbit" && <label>{t("rep3d.path.rise")}
          <input data-move-rise="" type="number" inputMode="decimal" min={ORBIT_RISE.min} max={ORBIT_RISE.max} step={ORBIT_RISE.step} value={rise} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) onRise(value); }} />
        </label>}
        <label>{t("rep3d.path.seconds")}
          <input data-move-seconds="" type="number" inputMode="decimal" min={0.5} max={30} step={0.5} value={seconds} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) onSeconds(value); }} />
        </label>
        <button type="button" className="u-rv-secondary" data-move-apply="" disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onApply}>{t("rep3d.path.apply")}</button>
      </div>}
    </section>
    <div className="u-rv-track">
      <div className="u-rv-tl" data-rep3d-timeline="" aria-label={t("rep3d.path.label")}>
        <div className="u-rv-tl-scroll">
          <div className="u-rv-tl-inner" style={timeline.shots.length ? { minWidth: `max(100%, ${timeline.shots.length * 44}px)` } : undefined}>
            <div className="u-rv-tl-bar" role="group" aria-label={t("rep3d.path.label")}>
              {timeline.shots.length === 0 && <p className="u-rv-tl-empty">{t("rep3d.path.empty")}</p>}
              {timeline.shots.map((shot, index) => {
                const mark = shot.name.match(/(\d+)\s*$/)?.[1] ?? String(index + 1);
                return <button key={shot.id} type="button" data-shot={shot.id} aria-pressed={shot.id === activeId} aria-label={t("rep3d.path.shotAria", { name: shot.name, seconds: stamp(shot.seconds, numbers) })} style={{ flexGrow: Math.max(0.5, shot.seconds) }} onClick={() => onActivate(shot.id)}><span className="u-rv-tl-full">{shot.name}</span><span className="u-rv-tl-short">{mark}</span></button>;
              })}
              {total > 0 && <i className="u-rv-playhead" style={{ left: `${Math.max(0, Math.min(100, (playhead / total) * 100))}%` }} aria-hidden="true" />}
            </div>
            {total > 0 && <div className="u-rv-tl-ruler" aria-hidden="true"><span>0</span><span>{stamp(total / 2, numbers)}</span><span>{stamp(total, numbers)}s</span></div>}
          </div>
        </div>
        {timeline.shots.length > 0 && <button type="button" className="u-rv-secondary" data-rep3d-new-shot="" disabled={!ready || full} aria-describedby={!ready ? "u-rv-stage-why" : full ? "u-rv-full" : undefined} onClick={onNewShot}>{t("rep3d.path.newShot")}</button>}
        {full && <p className="u-rv-note" id="u-rv-full">{t("rep3d.path.full")}</p>}
      </div>
      {active && <div className="u-rv-shot-tools">
        <button type="button" data-shot-earlier="" aria-label={t("rep3d.path.earlier")} disabled={activeIndex <= 0} onClick={() => onMove(active.id, -1)}>↑</button>
        <button type="button" data-shot-later="" aria-label={t("rep3d.path.later")} disabled={activeIndex < 0 || activeIndex >= timeline.shots.length - 1} onClick={() => onMove(active.id, 1)}>↓</button>
        <button type="button" data-shot-delete="" aria-label={t("rep3d.path.delete")} onClick={() => onDelete(active.id)}>{t("rep3d.path.delete")}</button>
        <label>{t("rep3d.path.seconds")}
          <input data-shot-seconds="" type="number" inputMode="decimal" min={0.5} max={30} step={0.5} value={active.seconds} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) onShotSeconds(active.id, value); }} />
        </label>
      </div>}
      <div className="u-rv-path" role="group" aria-label={t("rep3d.path.label")}>
        <button type="button" className="u-rv-secondary" data-rep3d-key="" disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onAddKey}>{t("rep3d.path.add")}</button>
        <p className="u-rv-note" data-rep3d-waypoint-hint="">{t("rep3d.path.addHint")}</p>
        <button type="button" className="u-rv-secondary" data-rep3d-play="" disabled={!ready || keyCount < 2} aria-describedby={described(keyCount < 2)} onClick={onPlay}>{t("rep3d.path.play")}</button>
        <button type="button" className="u-rv-secondary" data-rep3d-play-all="" disabled={!ready || total <= 0} aria-describedby={described(total <= 0)} onClick={onPlayAll}>{t("rep3d.path.playAll")}</button>
        <button type="button" className="u-rv-secondary" data-rep3d-path-clear="" disabled={keyCount === 0} aria-describedby={described(keyCount === 0)} onClick={onClear}>{t("rep3d.path.clear")}</button>
        {keyCount > 0 && <p className="u-rv-note" data-rep3d-key-count="">{t("rep3d.path.count", { n: keyCount })}</p>}
        {blocked && <p className="u-rv-note" id="u-rv-blocked" data-rep3d-blocked="" role="status">{blocked}</p>}
      </div>
    </div>
    <section className="u-rv-after">
      {uttu === "open" ? <aside className="u-rv-uttu" data-uttu="" aria-label={t("rep3d.uttu.sign")}>
        <p className="u-rv-uttu-sign">{t("rep3d.uttu.sign")}</p>
        <p>{t(choice.kind === "orbit" ? "rep3d.uttu.orbit" : "rep3d.uttu.push")}</p>
        <div className="u-rv-uttu-actions">
          <button type="button" className="u-rv-secondary" data-uttu-apply="" disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onUttuApply}>{t("rep3d.uttu.apply")}</button>
          <button type="button" className="u-rv-secondary" data-uttu-later="" onClick={onUttuLater}>{t("rep3d.uttu.later")}</button>
        </div>
      </aside> : <button type="button" className="u-rv-secondary" data-uttu-ask="" onClick={onUttuAsk}>{t("rep3d.path.ask")}</button>}
      <p className="u-rv-note" id="u-rv-guide-what" data-rep3d-guide-what="">{t("rep3d.path.guideWhat")}</p>
      <button type="button" className={guideUrl ? "u-rv-secondary" : "u-rv-primary"} data-rep3d-export="" disabled={!ready || exporting || total <= 0} aria-describedby={!ready ? "u-rv-stage-why" : total <= 0 && blocked ? "u-rv-blocked" : pathNote ? "u-rv-path-note" : "u-rv-guide-what"} onClick={onExport}>{exporting ? t("rep3d.path.exporting") : t("rep3d.path.export")}</button>
      {pathNote && <p className="u-rv-note" id="u-rv-path-note" role="status">{pathNote}</p>}
      {guideNote && <p className="u-rv-note" role="status">{guideNote}</p>}
      {guideUrl && <div className="u-rv-result" data-rep3d-result="">
        <p className="u-rv-note" data-rep3d-next="">{t("rep3d.path.next")}</p>
        <figure className="u-rv-guide" data-rep3d-guide=""><video src={guideUrl} controls playsInline /></figure>
      </div>}
    </section>
  </>;
}
