"use client";

import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatClock } from "@/lib/montage/edit";
import type { Storyboard } from "@/lib/storyboard/storyboard";
import { bedVolume, type SoundRole } from "@/lib/montage/edit";
import { buildTimeline, CLIP_MIN_PX, laneOf, LANES, packClips, shotRows, timelineDuration, timelineScale, type SwClip, type SwEdit } from "@/lib/storyweave/timeline";
import { Icon, ICON } from "./icons";

export interface ShotSound { url: string; role: SoundRole; volume?: number }

export function Timeline({
  sb, edit, filmed, locked, soundOf, frameOf, thumbOf, playheadRef, onOpenShot, onTrim, onReorder, onSplit, onDelete, onAddText,
}: {
  sb: Storyboard | null;
  edit: SwEdit;
  filmed: ReadonlySet<string>;
  locked: ReadonlySet<string>;
  /** The shot's bed: picture, voice, effect and score, mixed the same way as the export. */
  soundOf?: (clip: SwClip) => ShotSound | null;
  onOpenShot: (shotId: string) => void;
  onTrim: (shotId: string, duration: number) => void;
  onReorder: (from: number, to: number) => void;
  onSplit: (shotId: string, at: number) => void;
  onDelete: (clip: SwClip) => void;
  onAddText: (at: number) => void;
  /** The picture the viewer shows for a shot: its take when filmed, else its frame. */
  frameOf?: (shotId: string) => { kind: "video" | "image"; url: string } | null;
  /** A still for a shot's clip on the picture track (filmstrip). */
  thumbOf?: (shotId: string) => string;
  /** Where the playhead is, for a tool result placed "here". */
  playheadRef?: MutableRefObject<number>;
}) {
  const { t } = useI18n();
  const raw = sb ? buildTimeline(sb, edit, filmed) : [];
  // Zoom so the shortest clip is CLIP_MIN_PX wide (above the 44 px floor); packing only catches the rest.
  const pps = timelineScale(raw);
  const minClip = CLIP_MIN_PX / pps;
  const clips = packClips(raw, minClip);
  const rows = sb ? shotRows(sb, edit) : [];
  const total = Math.max(timelineDuration(clips), 1);
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; to: number } | null>(null);
  const players = useRef(new Map<string, HTMLAudioElement>());

  useEffect(() => {
    const root = wrap.current?.closest(".sw-app");
    if (root instanceof HTMLElement) root.dataset.full = full ? "true" : "false";
  }, [full]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = (now - last) / 1000;
      last = now;
      setPlayhead(current => {
        const next = current + delta;
        if (next >= total) { setPlaying(false); return 0; }
        return next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, total]);

  useEffect(() => () => {
    for (const node of players.current.values()) { node.pause(); node.src = ""; }
    players.current.clear();
  }, []);

  useEffect(() => {
    if (!playing || !soundOf) {
      for (const node of players.current.values()) node.pause();
      return;
    }
    const active = clips.flatMap(clip => {
      if (playhead < clip.start || playhead >= clip.start + clip.duration) return [];
      const sound = soundOf(clip);
      return sound?.url ? [{ clip, sound }] : [];
    });
    const bed = active.some(item => item.sound.role === "voice" || item.sound.role === "effect");
    const live = new Set<string>();
    for (const { clip, sound } of active) {
      live.add(clip.id);
      let node = players.current.get(clip.id);
      if (!node) {
        node = new Audio();
        node.preload = "auto";
        players.current.set(clip.id, node);
      }
      const offset = Math.max(0, playhead - clip.start);
      if (node.dataset.src !== sound.url) {
        node.dataset.src = sound.url;
        node.src = sound.url;
        node.currentTime = offset;
      } else if (Math.abs(node.currentTime - offset) > 0.45) node.currentTime = offset;
      node.volume = bedVolume(sound.role, bed, sound.volume ?? 1);
      if (node.paused) void node.play().catch(() => undefined);
    }
    for (const [id, node] of players.current) if (!live.has(id)) node.pause();
  }, [playing, playhead, clips, soundOf]);

  const width = Math.max(total * pps, 280);
  const left = (seconds: number) => seconds * pps;
  const selectedClip = clips.find(clip => clip.id === selected) ?? null;
  const video = clips.filter(clip => clip.track === "video");
  const shotAt = rows.findIndex(row => playhead >= row.start && playhead < row.start + row.duration);
  const selectedRow = rows.find(row => row.plan.id === selectedClip?.shotId);
  const canSplit = Boolean(selectedRow && selectedClip?.track === "video" && !edit.cuts[selectedRow.plan.id] && playhead > selectedRow.start + 0.5 && playhead < selectedRow.start + selectedRow.duration - 0.5);

  if (playheadRef) playheadRef.current = playhead;
  const viewShot = rows[shotAt < 0 ? 0 : shotAt] ?? null;
  const view = viewShot && frameOf ? frameOf(viewShot.plan.id) : null;
  const seek = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setPlayhead(Math.min(total, Math.max(0, (event.clientX - box.left) / pps)));
  };

  const jump = (dir: -1 | 1) => {
    const index = Math.min(rows.length - 1, Math.max(0, shotAt < 0 ? 0 : shotAt + dir));
    setPlayhead(rows[index]?.start ?? 0);
  };

  return <div className="sw-tl" ref={wrap} aria-label={t("storyweave.timeline")} data-sw-tracks="3" data-sw-pps={pps}>
    {full && <Viewer view={view} playing={playing} offset={viewShot ? playhead - viewShot.start : 0} label={viewShot ? `${viewShot.index + 1} · ${viewShot.plan.titre || ""}` : ""} />}
    <div className="sw-bar">
      <div>
        <button type="button" className="sw-ib" aria-label={t("storyweave.split")} aria-describedby="sw-tl-why" disabled={!canSplit} onClick={() => selectedClip?.shotId && onSplit(selectedClip.shotId, playhead)}><Icon d={ICON.cut} /></button>
        <button type="button" className="sw-ib" aria-label={t("storyweave.addText")} onClick={() => onAddText(playhead)}><Icon d={ICON.text} /></button>
        <button type="button" className="sw-ib" aria-label={t("storyweave.delete")} aria-describedby="sw-tl-why" disabled={!selectedClip} data-sw-delete="" onClick={() => selectedClip && onDelete(selectedClip)}><Icon d={ICON.del} /></button>
      </div>
      <div className="sw-mid">
        <button type="button" className="sw-ib" aria-label={t("storyweave.prev")} onClick={() => jump(-1)}><Icon d={ICON.prev} /></button>
        <button type="button" className="sw-play" aria-label={playing ? t("storyweave.pause") : t("storyweave.play")} data-sw-play="" onClick={() => setPlaying(value => !value)}><Icon d={ICON.play} /></button>
        <button type="button" className="sw-ib" aria-label={t("storyweave.next")} onClick={() => jump(1)}><Icon d={ICON.next} /></button>
        <span className="sw-tc" data-sw-tc="">{formatClock(playhead)} / {formatClock(total === 1 && clips.length === 0 ? 0 : total)}</span>
      </div>
      <button type="button" className="sw-ib" aria-label={t("storyweave.full")} aria-pressed={full} data-sw-full="" onClick={() => setFull(value => !value)}><Icon d={ICON.full} /></button>
    </div>
    <p id="sw-tl-why" className="sw-why" role="status">{!selectedClip ? t("storyweave.needSelection") : canSplit ? "" : t("storyweave.splitNeed")}</p>
    <div className="sw-lanes">
      <div className="sw-heads" aria-hidden="true">
        <span />
        <span title={t("storyweave.track.video")}><Icon d={ICON.cam} size={16} /></span>
        <span title={t("storyweave.track.sound")}><Icon d={ICON.audio} size={16} /></span>
        <span title={t("storyweave.track.text")}><Icon d={ICON.text} size={16} /></span>
      </div>
      <div className="sw-scroll"><div className="sw-track-w" style={{ width }}>
        <div className="sw-ruler" data-sw-ruler="" onPointerDown={seek}>{Array.from({ length: Math.floor(total / 10) + 1 }, (_, index) => <span key={index} data-sw-ruler-origin={index === 0 ? "" : undefined} style={{ left: left(index * 10) }}>{formatClock(index * 10)}</span>)}</div>
        {LANES.map(lane => {
          const row = clips.filter(clip => laneOf(clip.track) === lane);
          return <div key={lane} className={`sw-tr${lane === "video" ? " is-v" : ""}`} data-sw-track={lane}>
          {row.length === 0 && lane === "sound" && <span className="sw-empty" data-sw-empty="sound">{t("storyweave.emptySound")}</span>}
          {row.map(clip => {
            const index = video.findIndex(item => item.id === clip.id);
            return <button key={clip.id} type="button" className={`sw-clip${lane === "video" ? "" : lane === "text" ? " is-t" : " is-a"}${clip.track === "video" && !clip.filmed ? " is-frame" : ""}${selected === clip.id ? " is-sel" : ""}`}
              style={{ left: left(clip.start), width: left(clip.duration) }}
              aria-label={clip.track === "video" && !clip.filmed ? t("storyweave.notFilmed", { n: String(index + 1) }) : (clip.label || t(`storyweave.track.${lane}`))}
              data-sw-clip={clip.id}
              onClick={() => { setSelected(clip.id); if (clip.shotId) onOpenShot(clip.shotId); }}
              onPointerDown={event => {
                if (clip.track !== "video" || index < 0) return;
                const lane = event.currentTarget.parentElement;
                const startX = event.clientX;
                let hold = false;
                let target = index;
                const timer = window.setTimeout(() => { hold = true; }, 380);
                const move = (ev: PointerEvent) => {
                  if (!hold && Math.abs(ev.clientX - startX) > 8) window.clearTimeout(timer);
                  if (!hold) return;
                  const box = lane?.getBoundingClientRect();
                  if (!box) return;
                  const x = ev.clientX - box.left;
                  target = video.findIndex(item => x >= left(item.start) && x < left(item.start) + Math.max(left(item.duration), 44));
                  if (target < 0) target = x > left(total) / 2 ? video.length - 1 : 0;
                  drag.current = { from: index, to: target };
                };
                const up = () => {
                  window.clearTimeout(timer);
                  window.removeEventListener("pointermove", move);
                  window.removeEventListener("pointerup", up);
                  if (hold && drag.current && drag.current.from !== drag.current.to) onReorder(drag.current.from, drag.current.to);
                  drag.current = null;
                };
                window.addEventListener("pointermove", move);
                window.addEventListener("pointerup", up);
              }}
            >
              {lane === "video" && clip.shotId && thumbOf?.(clip.shotId) && <img src={thumbOf(clip.shotId)} alt="" draggable={false} />}
              {lane === "video" && !clip.filmed && <span className="sw-frame">{t("storyweave.notFilmed", { n: String(index + 1) })}</span>}
              {lane !== "video" && <span>{clip.label}</span>}
              {selected === clip.id && clip.track === "video" && <>
                <span className="sw-hd is-l" onPointerDown={event => startTrim(event, clip, "start", pps, onTrim)} />
                <span className="sw-hd is-r" onPointerDown={event => startTrim(event, clip, "end", pps, onTrim)} />
              </>}
              {locked.has(clip.shotId ?? "") && lane === "video" && <Icon d={ICON.lock} size={14} />}
            </button>;
          })}
        </div>;
        })}
        <div className="sw-playhead" data-sw-playhead="" style={{ left: left(Math.min(playhead, total)) }} />
        {selectedClip?.track === "video" && <div className="sw-tip" style={{ left: left(selectedClip.start) }}>{t("storyweave.trimHint", { seconds: String(selectedClip.duration) })}</div>}
      </div></div>
    </div>
  </div>;
}

function Viewer({ view, playing, offset, label }: { view: { kind: "video" | "image"; url: string } | null; playing: boolean; offset: number; label: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (Math.abs(node.currentTime - offset) > 0.4) node.currentTime = Math.max(0, offset);
    if (playing) void node.play().catch(() => undefined);
    else node.pause();
  }, [playing, offset, view?.url]);
  return <figure className="sw-view" data-sw-viewer={view ? view.kind : "empty"} aria-label={t("storyweave.viewer")}>
    {view?.kind === "video" && <video ref={ref} src={view.url} muted playsInline preload="metadata" />}
    {view?.kind === "image" && <img src={view.url} alt="" />}
    {!view && <span className="sw-faint">{t("storyweave.viewerEmpty")}</span>}
    {label && <figcaption className="sw-mono">{label}</figcaption>}
  </figure>;
}

function startTrim(event: ReactPointerEvent, clip: SwClip, edge: "start" | "end", pps: number, onTrim: (shotId: string, duration: number) => void) {
  event.stopPropagation();
  event.preventDefault();
  if (!clip.shotId) return;
  const origin = event.clientX;
  const initial = clip.duration;
  const up = (ev: PointerEvent) => {
    window.removeEventListener("pointerup", up);
    const delta = (ev.clientX - origin) / pps;
    const duration = edge === "end" ? initial + delta : initial - delta;
    onTrim(clip.shotId!, Math.max(0.5, duration));
  };
  window.addEventListener("pointerup", up);
}
