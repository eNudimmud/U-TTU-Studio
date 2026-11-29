// A correction names a piece and a verb. The same rules run for every scene.

import { listedVolumes, type Volume, type VolumeChange, type VolumeScene } from "./schema.ts";
import { CATALOG, catalogItem, fold, nearKind, slotOf } from "./words.ts";

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const MOVE = /\b(rapproche|rapprocher|plus pres|closer|naher|ruck|rueck|acerca|acercar|eloigne|eloigner|plus loin|farther|further|weiter|aleja|alejar|deplace|deplacer|bouge|bouger|move|verschieb|mueve|mover|gauche|left|links|izquierda|droite|right|rechts|derecha)\b/;
const ADD = /\b(ajoute|ajouter|add|mets|mettre|stelle|fug|fueg|hinzu|anade|anadir|pon|ponme)\b/;
const REMOVE = /\b(enleve|enlever|retire|retirer|supprime|remove|delete|entferne|entfernen|quita|quitar|elimina)\b/;
const BIGGER = /\b(plus grand|agrandis|agrandir|bigger|larger|grosser|vergrosser|vergrossern|mas grande|agranda)\b/;
const SMALLER = /\b(plus petit|reduire|reduire|smaller|kleiner|verklein|verkleinern|mas pequeno|achica)\b/;

export interface Revision {
  scene: VolumeScene;
  change: VolumeChange;
}

function clone(scene: VolumeScene): VolumeScene {
  return { label: scene.label, night: scene.night, volumes: scene.volumes.map(volume => ({ ...volume, pos: [...volume.pos] as Volume["pos"], size: [...volume.size] as Volume["size"] })) };
}

function listed(scene: VolumeScene): Volume[] {
  return listedVolumes(scene);
}

function pieceIndex(scene: VolumeScene, volume: Volume): number {
  return scene.volumes.filter(item => item.kind === volume.kind).findIndex(item => item.id === volume.id) + 1;
}

function kindsIn(text: string): { kind: string; index: number }[] {
  const found: { kind: string; index: number }[] = [];
  const used: [number, number][] = [];
  const items = [...CATALOG].sort((a, b) => Math.max(...b.aliases.map(alias => alias.length)) - Math.max(...a.aliases.map(alias => alias.length)));
  for (const item of items) {
    for (const alias of [...item.aliases].sort((a, b) => b.length - a.length)) {
      const re = new RegExp(`\\b${escapeReg(alias)}\\b`, "g");
      let match: RegExpExecArray | null;
      while ((match = re.exec(text))) {
        const start = match.index;
        const end = start + match[0].length;
        if (used.some(([from, to]) => start < to && end > from)) continue;
        found.push({ kind: item.kind, index: start });
        used.push([start, end]);
      }
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export function findPiece(scene: VolumeScene, text: string): Volume | null {
  const folded = fold(text);
  const visible = listed(scene);
  const hits: Volume[] = [];
  for (const hit of kindsIn(folded)) {
    for (const piece of visible) if (piece.kind === hit.kind) hits.push(piece);
  }
  const kinds = [...new Set(hits.map(piece => piece.kind))];
  if (kinds.length === 1 && hits.length) return hits[0];
  return hits[0] ?? null;
}

function kindFrom(text: string): string | null {
  const folded = fold(text);
  const hits = kindsIn(folded);
  if (!hits.length) return null;
  const near = nearKind(folded);
  const added = hits.find(hit => hit.kind !== near) ?? hits[0];
  return added.kind;
}

function direction(text: string): "left" | "right" | "closer" | "farther" | null {
  const slot = slotOf(text);
  if (slot === "left") return "left";
  if (slot === "right") return "right";
  if (slot === "front") return "closer";
  if (slot === "back") return "farther";
  if (/\b(rapproche|rapprocher|plus pres|closer|naher|ruck|rueck|acerca|acercar)\b/.test(text)) return "closer";
  if (/\b(eloigne|eloigner|plus loin|farther|further|weiter|aleja|alejar)\b/.test(text)) return "farther";
  return null;
}

function move(piece: Volume, dir: "left" | "right" | "closer" | "farther", amount = 0.85): void {
  if (dir === "left") piece.pos[0] = round(piece.pos[0] - amount);
  if (dir === "right") piece.pos[0] = round(piece.pos[0] + amount);
  if (dir === "closer") piece.pos[2] = round(piece.pos[2] - amount);
  if (dir === "farther") piece.pos[2] = round(piece.pos[2] + amount);
  piece.pos[1] = 0;
  piece.rotY = piece.rotY || 0;
}

function resize(piece: Volume, factor: number): void {
  piece.size = piece.size.map(value => round(Math.max(0.2, Math.min(14, value * factor)))) as Volume["size"];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function placeAdded(scene: VolumeScene, kind: string, text: string): Volume {
  const spec = catalogItem(kind);
  const size = spec?.size ?? [0.8, 0.8, 0.8];
  const slot = slotOf(text);
  const near = nearKind(text);
  const anchor = near ? scene.volumes.find(volume => volume.kind === near) : undefined;
  let x = 0.6;
  let z = 1.6;
  if (anchor && near !== kind) {
    x = anchor.pos[0] + Math.max(0.75, (anchor.size[0] + size[0]) * 0.55);
    z = anchor.pos[2];
    if (kind === "person") z = anchor.pos[2] - anchor.size[2] / 2 - 0.4;
  } else if (kind === "chair") {
    const table = scene.volumes.find(volume => volume.kind === "table");
    if (table) { x = table.pos[0] + 1.15; z = table.pos[2]; }
  }
  if (slot === "left") x -= 1.4;
  if (slot === "right") x += 1.4;
  if (slot === "back") z += 1.2;
  if (slot === "front") z -= 1.1;
  const same = scene.volumes.filter(volume => volume.kind === kind).length;
  const piece: Volume = {
    id: `${kind}-add-${same + 1}-${Math.abs(Math.round(x * 10))}`,
    name: kind,
    kind,
    shape: spec?.shape ?? "box",
    pos: [round(x), 0, round(z)],
    size: [size[0], size[1], size[2]],
    rotY: 0,
  };
  return piece;
}

export function revise(scene: VolumeScene, utterance: string): Revision {
  const next = clone(scene);
  const text = fold(utterance);
  if (!text.trim()) return { scene, change: { type: "none" } };
  const removing = REMOVE.test(text);
  const adding = ADD.test(text);
  const bigger = BIGGER.test(text);
  const smaller = SMALLER.test(text);
  const dir = direction(text);
  const moving = !adding && !removing && !bigger && !smaller && (MOVE.test(text) || !!dir);

  if (removing) {
    const piece = findPiece(next, text);
    if (!piece) return { scene, change: { type: "none" } };
    const index = pieceIndex(next, piece);
    next.volumes = next.volumes.filter(volume => volume.id !== piece.id);
    return { scene: next, change: { type: "remove", kind: piece.kind, index } };
  }
  if (adding) {
    const kind = kindFrom(text);
    if (!kind) return { scene, change: { type: "none" } };
    const piece = placeAdded(next, kind, text);
    next.volumes = [...next.volumes, piece];
    return { scene: next, change: { type: "add", kind, index: pieceIndex(next, piece) } };
  }
  if (bigger || smaller) {
    const piece = findPiece(next, text);
    if (!piece) return { scene, change: { type: "none" } };
    resize(piece, bigger ? 1.22 : 0.82);
    return { scene: next, change: { type: "resize", kind: piece.kind, index: pieceIndex(next, piece), dir: bigger ? "bigger" : "smaller" } };
  }
  if (moving && dir) {
    const piece = findPiece(next, text);
    if (!piece) return { scene, change: { type: "none" } };
    move(piece, dir);
    return { scene: next, change: { type: "move", kind: piece.kind, index: pieceIndex(next, piece), dir } };
  }
  return { scene, change: { type: "none" } };
}

export type Nudge = "left" | "right" | "near" | "far" | "bigger" | "smaller" | "remove";

/** The row under a chosen piece. Local, same geometry as a sentence that asks for the same thing. */
export function nudgePiece(scene: VolumeScene, id: string, act: Nudge): VolumeScene {
  const next = clone(scene);
  const piece = next.volumes.find(volume => volume.id === id);
  if (!piece || piece.kind === "ground") return scene;
  if (act === "left") move(piece, "left", 0.7);
  if (act === "right") move(piece, "right", 0.7);
  if (act === "near") move(piece, "closer", 0.7);
  if (act === "far") move(piece, "farther", 0.7);
  if (act === "bigger") resize(piece, 1.18);
  if (act === "smaller") resize(piece, 0.85);
  if (act === "remove") next.volumes = next.volumes.filter(volume => volume.id !== id);
  return next;
}

export function addKind(scene: VolumeScene, kind: string): VolumeScene {
  const next = clone(scene);
  const piece = placeAdded(next, kind, kind);
  next.volumes = [...next.volumes, piece];
  return next;
}
