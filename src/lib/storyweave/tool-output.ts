// Where a studio tool's file lands in the StoryWeave edit. Pure: the session already stored the file
// in the project vault (runOutil); this only records the vault path on the timeline.
//
// - a cue the visitor recorded from the Audio view → sources[cueId]
// - any other sound → a voice or music clip (edit.sounds), at the playhead
// - a video made for a shot → that shot's picture track plays it (sources["take:<shotId>"])
// - a picture made for a shot → that shot's frame (sources["frame:<shotId>"])
// A 3D mesh has no track: it stays in the project assets.

import type { SwEdit, SwSound } from "./timeline.ts";

export type ToolOutput = "image" | "video" | "audio" | "mesh";

export interface Placement {
  output: ToolOutput;
  path: string;
  extras?: readonly string[];
  /** Recording a cue from the Audio view. */
  cueId?: string | null;
  /** The shot the tool worked on, when there is one. */
  shotId?: string | null;
  /** Music and effects go on the music track; a voice on the voice track. */
  track?: "voice" | "music";
  at: number;
  seconds: number;
  label: string;
  /** Stable id for a new sound clip. */
  soundId: string;
}

export type Placed =
  | { where: "cue"; id: string }
  | { where: "sound"; id: string; track: "voice" | "music" }
  | { where: "take" | "frame"; id: string; shotId: string }
  | { where: "assets" };

export const takeKey = (shotId: string) => `take:${shotId}`;
export const frameKey = (shotId: string) => `frame:${shotId}`;

/** The take or frame a tool made for this shot, when there is one. It wins over the board's own picture. */
export function shotOverride(edit: SwEdit, shotId: string): { take: string | null; frame: string | null } {
  return { take: edit.sources[takeKey(shotId)] ?? null, frame: edit.sources[frameKey(shotId)] ?? null };
}

/** Is this sources key a sound on the timeline (and not a shot's picture override)? */
export function isSoundSource(id: string): boolean {
  return !id.startsWith("take:") && !id.startsWith("frame:");
}

const round1 = (value: number) => Math.round(value * 10) / 10;

export function placeToolOutput(edit: SwEdit, input: Placement): { edit: SwEdit; placed: Placed } {
  const extras = input.extras?.length ? [...input.extras] : null;
  if (input.output === "audio" && input.cueId) {
    return {
      edit: { ...edit, sources: { ...edit.sources, [input.cueId]: input.path }, bundles: extras ? { ...edit.bundles, [input.cueId]: extras } : edit.bundles },
      placed: { where: "cue", id: input.cueId },
    };
  }
  if (input.output === "audio") {
    const sound: SwSound = {
      id: input.soundId.startsWith("sound:") ? input.soundId : `sound:${input.soundId}`,
      track: input.track ?? "voice",
      at: Math.max(0, round1(input.at)),
      duration: Math.max(0.5, round1(input.seconds || 4)),
      label: input.label.slice(0, 80),
    };
    return {
      edit: {
        ...edit,
        sounds: [...(edit.sounds ?? []).filter(item => item.id !== sound.id), sound],
        sources: { ...edit.sources, [sound.id]: input.path },
        bundles: extras ? { ...edit.bundles, [sound.id]: extras } : edit.bundles,
      },
      placed: { where: "sound", id: sound.id, track: sound.track },
    };
  }
  if ((input.output === "video" || input.output === "image") && input.shotId) {
    const key = input.output === "video" ? takeKey(input.shotId) : frameKey(input.shotId);
    return {
      edit: { ...edit, sources: { ...edit.sources, [key]: input.path } },
      placed: { where: input.output === "video" ? "take" : "frame", id: key, shotId: input.shotId },
    };
  }
  return { edit, placed: { where: "assets" } };
}
