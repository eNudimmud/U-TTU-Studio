// Two suggestions, from the pieces that are actually in the scene. They change when it does.

import type { VolumeScene } from "./schema.ts";
import { listedVolumes, pieceIndex } from "./schema.ts";

export interface CloserSuggestion {
  id: string;
  type: "closer";
  kind: string;
  index: number;
}

export interface AddSuggestion {
  id: string;
  type: "add";
  kind: string;
  near: string;
}

export type Suggestion = CloserSuggestion | AddSuggestion;

const COMPANIONS: readonly { add: string; near: readonly string[] }[] = [
  { add: "chair", near: ["table", "fridge", "sink", "sofa"] },
  { add: "table", near: ["chair", "sofa", "fridge"] },
  { add: "plant", near: ["table", "chair", "person", "window"] },
  { add: "lamp", near: ["person", "table", "sofa", "car"] },
  { add: "box", near: ["person", "table", "car", "chair"] },
];

export function suggestions(scene: VolumeScene): Suggestion[] {
  const listed = listedVolumes(scene);
  const kinds = new Set(scene.volumes.map(volume => volume.kind));
  const closer = listed.find(piece => piece.kind === "person")
    ?? listed.find(piece => piece.kind === "table")
    ?? listed.find(piece => piece.kind === "chair")
    ?? listed[0];
  const indoorGear = kinds.has("fridge") || kinds.has("sink");
  const ideas = COMPANIONS.filter(idea => !(indoorGear && idea.add === "lamp"));
  const add = ideas.find(idea => !kinds.has(idea.add) && idea.near.some(kind => kinds.has(kind)))
    ?? { add: "box", near: [closer?.kind ?? "table"] as readonly string[] };
  const near = add.near.find(kind => kinds.has(kind)) ?? closer?.kind ?? "table";
  const out: Suggestion[] = [];
  if (closer) {
    out.push({
      id: `closer-${closer.kind}-${pieceIndex(scene, closer)}`,
      type: "closer",
      kind: closer.kind,
      index: pieceIndex(scene, closer),
    });
  }
  out.push({ id: `add-${add.add}-near-${near}`, type: "add", kind: add.add, near });
  return out.slice(0, 2);
}
