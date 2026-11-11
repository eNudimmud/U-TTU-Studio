// The montage StoryWeave hands to the studio encoder. Picture, voice, music and
// text keep the timeline placement already stored on the board.

import type { AudioClip, AudioTrackId, Edit, VideoClip } from "../montage/edit.ts";
import type { Storyboard } from "../storyboard/storyboard.ts";
import { buildTimeline, shotRows, type SwEdit } from "./timeline.ts";

export interface CutCaption {
  at: number;
  duration: number;
  text: string;
}

export interface CutSource {
  url: string;
  seconds: number;
  kind: "image" | "video" | "audio";
}

export interface CutMedia {
  /** Keyed by shot id. */
  video: Record<string, CutSource>;
  /** Keyed by timeline clip id (`voice:<shot>`, `music`). */
  audio: Record<string, CutSource>;
}

export interface BuiltCut {
  edit: Edit;
  captions: CutCaption[];
  /** Shots or sounds that had no file. The export still contains the rest. */
  missing: string[];
}

function gain(edit: SwEdit, id: string): number {
  const value = edit.volume[id];
  if (typeof value !== "number" || !Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** One edit. Video is sequential. Audio uses `at`, trim and volume. Text is captions. */
export function buildCut(sb: Storyboard, edit: SwEdit, media: CutMedia): BuiltCut {
  const rows = shotRows(sb, edit);
  const clips = buildTimeline(sb, edit, new Set(Object.keys(media.video)));
  const video: VideoClip[] = [];
  const audio: AudioClip[] = [];
  const captions: CutCaption[] = [];
  const missing: string[] = [];

  for (const clip of clips) {
    if (clip.track === "video" && clip.shotId) {
      const row = rows.find(item => item.plan.id === clip.shotId);
      const source = media.video[clip.shotId];
      const label = clip.label || clip.shotId;
      if (!source?.url) {
        video.push({
          id: clip.id, kind: "slate", source: null, label, media: clip.duration,
          start: 0, end: clip.duration, takeId: null,
        });
        if (!missing.includes(label)) missing.push(label);
        continue;
      }
      const offset = row ? Math.max(0, round1(clip.start - row.start)) : 0;
      const length = source.kind === "image" ? clip.duration : Math.min(clip.duration, Math.max(0.1, source.seconds - offset));
      video.push({
        id: clip.id,
        kind: source.kind === "video" ? "video" : "image",
        source: source.url,
        label,
        media: source.kind === "image" ? clip.duration : source.seconds,
        start: source.kind === "video" ? offset : 0,
        end: source.kind === "video" ? offset + length : clip.duration,
        takeId: null,
      });
      continue;
    }
    if (clip.track === "text" && clip.label.trim()) {
      captions.push({ at: clip.start, duration: clip.duration, text: clip.label.trim().slice(0, 80) });
      continue;
    }
    if (clip.track !== "voice" && clip.track !== "music") continue;
    const source = media.audio[clip.id];
    if (!source?.url) {
      const label = clip.label || clip.id;
      if (!missing.includes(label)) missing.push(label);
      continue;
    }
    const length = Math.min(clip.duration, Math.max(0.1, source.seconds));
    // The score stays music. A sound effect is not a second voice laid on the picture.
    const track: AudioTrackId = clip.id === "music" ? "musique" : clip.track === "music" ? "effets" : "voix";
    audio.push({
      id: clip.id,
      track,
      source: source.url,
      label: clip.label,
      media: source.seconds,
      start: 0,
      end: length,
      at: clip.start,
      volume: gain(edit, clip.id),
      fadeIn: 0,
      fadeOut: 0,
    });
  }

  return {
    edit: { id: sb.id, name: sb.titre || "edit", video, audio, integrated: true },
    captions,
    missing,
  };
}
