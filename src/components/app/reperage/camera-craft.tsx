"use client";

// Step 2 camera craft: ten moves, one timeline on the loaded place, a free guide, one Uttu card.
// Controls sit under the stage. Nothing here spends credits.

import { useI18n } from "@/components/i18n/provider";
import { MOVE_IDS, MOVE_LIMITS, ORBIT_RISE, timelineSeconds, type CameraTimeline, type EaseName, type MoveId, type UttuChoice } from "@/lib/repere3d/camera-moves";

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
  const limits = preset ? MOVE_LIMITS[preset] : null;
  const total = timelineSeconds(timeline);
  const activeIndex = timeline.shots.findIndex(shot => shot.id === activeId);
  const active = activeIndex >= 0 ? timeline.shots[activeIndex] : null;
  const keyCount = active?.keys.length ?? 0;
  return <section className="u-rv-craft" aria-label={t("rep3d.path.moves")}>
    <p className="u-rv-label" id="u-rv-moves">{t("rep3d.path.moves")}</p>
    <div className="u-rv-moves" role="group" aria-labelledby="u-rv-moves">
      {MOVE_IDS.map(id => <button key={id} type="button" data-move={id} aria-pressed={preset === id} disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={() => onPreset(id)}>{t(`rep3d.path.preset.${id}`)}</button>)}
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
    <div className="u-rv-tl" data-rep3d-timeline="" aria-label={t("rep3d.path.label")}>
      <div className="u-rv-tl-track">
        {timeline.shots.map(shot => <button key={shot.id} type="button" data-shot={shot.id} aria-pressed={shot.id === activeId} style={{ flexGrow: Math.max(0.5, shot.seconds) }} onClick={() => onActivate(shot.id)}>{shot.name}</button>)}
        {total > 0 && <i className="u-rv-playhead" style={{ left: `${Math.max(0, Math.min(100, (playhead / total) * 100))}%` }} aria-hidden="true" />}
      </div>
      <button type="button" className="u-rv-secondary" data-rep3d-new-shot="" disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onNewShot}>{t("rep3d.path.newShot")}</button>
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
      <button type="button" className="u-rv-secondary" data-rep3d-play="" disabled={!ready || keyCount < 2} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onPlay}>{t("rep3d.path.play")}</button>
      <button type="button" className="u-rv-secondary" data-rep3d-play-all="" disabled={!ready || total <= 0} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onPlayAll}>{t("rep3d.path.playAll")}</button>
      <button type="button" className="u-rv-secondary" data-rep3d-path-clear="" disabled={keyCount === 0} onClick={onClear}>{t("rep3d.path.clear")}</button>
      {keyCount > 0 && <p className="u-rv-note" data-rep3d-key-count="">{t("rep3d.path.count", { n: keyCount })}</p>}
    </div>
    {uttu === "open" ? <aside className="u-rv-uttu" data-uttu="" aria-label={t("rep3d.uttu.sign")}>
      <p className="u-rv-uttu-sign">{t("rep3d.uttu.sign")}</p>
      <p>{t(choice.kind === "orbit" ? "rep3d.uttu.orbit" : "rep3d.uttu.push")}</p>
      <div className="u-rv-uttu-actions">
        <button type="button" className="u-rv-secondary" data-uttu-apply="" disabled={!ready} aria-describedby={!ready ? "u-rv-stage-why" : undefined} onClick={onUttuApply}>{t("rep3d.uttu.apply")}</button>
        <button type="button" className="u-rv-secondary" data-uttu-later="" onClick={onUttuLater}>{t("rep3d.uttu.later")}</button>
      </div>
    </aside> : <button type="button" className="u-rv-secondary" data-uttu-ask="" onClick={onUttuAsk}>{t("rep3d.path.ask")}</button>}
    <button type="button" className="u-rv-secondary" data-rep3d-export="" disabled={!ready || exporting || total <= 0} aria-describedby={!ready ? "u-rv-stage-why" : pathNote ? "u-rv-path-note" : undefined} onClick={onExport}>{exporting ? t("rep3d.path.exporting") : t("rep3d.path.export")}</button>
    {pathNote && <p className="u-rv-note" id="u-rv-path-note" role="status">{pathNote}</p>}
    {guideNote && <p className="u-rv-note" role="status">{guideNote}</p>}
    {guideUrl && <figure className="u-rv-guide" data-rep3d-guide=""><video src={guideUrl} controls playsInline /></figure>}
  </section>;
}
