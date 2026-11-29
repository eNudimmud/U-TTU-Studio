// Any description becomes a scene: a shell for the kind of place, then one volume
// per named thing, sat where the words say. Nothing here is a finished example.

import type { Volume, VolumeScene } from "./schema.ts";
import {
  CATALOG, catalogItem, detectShell, extractMentions, fold, isNight, isSmall, sceneLabel,
  type ShellId, type Slot,
} from "./words.ts";

interface Draft extends Volume {
  slot: Slot | null;
  near: string | null;
}

let seq = 0;

function resetIds(): void {
  seq = 0;
}

function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

function volume(kind: string, x: number, z: number, size?: [number, number, number], shape?: string): Draft {
  const spec = catalogItem(kind);
  const box: [number, number, number] = size ?? spec?.size ?? [1, 1, 1];
  return {
    id: nextId(kind === "ground" || kind === "wall" || kind === "railing" || kind === "parapet" || kind === "post" ? `shell-${kind}` : kind),
    name: kind,
    kind,
    shape: shape ?? spec?.shape ?? "box",
    pos: [round(x), 0, round(z)],
    size: [round(box[0]), round(box[1]), round(box[2])],
    rotY: 0,
    slot: null,
    near: null,
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function shellOf(id: ShellId, small: boolean): Draft[] {
  const s = small ? 0.86 : 1;
  const out: Draft[] = [];
  const add = (kind: string, x: number, z: number, size: [number, number, number], shape = "box") => {
    const piece = volume(kind, x, z, size, shape);
    if (kind === "ground") piece.pos[1] = round(-size[1] / 2);
    out.push(piece);
  };
  if (id === "room") {
    const w = 5.6 * s;
    const d = 4.8 * s;
    const z = 2.05;
    add("ground", 0, z, [w, 0.08, d]);
    add("wall", 0, z + d / 2, [w, 2.7, 0.16]);
    add("wall", -w / 2, z, [0.16, 2.7, d]);
    add("wall", w / 2, z, [0.16, 2.7, d]);
    return out;
  }
  if (id === "deck") {
    const w = 6.6 * s;
    const d = 5.4 * s;
    const z = 2.15;
    add("ground", 0, z, [w, 0.42, d]);
    add("parapet", 0, z + d / 2 - 0.12, [w, 0.32, 0.16]);
    add("parapet", -w / 2 + 0.08, z, [0.16, 0.32, d]);
    add("parapet", w / 2 - 0.08, z, [0.16, 0.32, d]);
    add("railing", 0, z + d / 2 - 0.12, [w - 0.2, 1.05, 0.08], "railing");
    add("railing", -w / 2 + 0.08, z, [0.08, 1.05, d - 0.2], "railing");
    add("railing", w / 2 - 0.08, z, [0.08, 1.05, d - 0.2], "railing");
    return out;
  }
  if (id === "passage") {
    add("ground", 0, 6, [4.8, 0.08, 14]);
    add("wall", -2.15, 6, [0.28, 4.4, 10]);
    add("wall", 2.15, 6, [0.28, 4.6, 9.4]);
    add("building", 0, 12.2, [4.6, 6, 1.4]);
    return out;
  }
  if (id === "street") {
    add("ground", 0, 5, [8, 0.08, 14]);
    add("building", -4.2, 5, [2.2, 5.5, 8]);
    add("building", 4.2, 5.4, [2.2, 6.2, 7]);
    return out;
  }
  if (id === "platform") {
    add("ground", 0, 2, [16, 0.08, 6.5]);
    return out;
  }
  if (id === "grove") {
    add("ground", 0, 3, [16, 0.08, 16]);
    return out;
  }
  add("ground", 0, 2.4, [12, 0.08, 12]);
  return out;
}

interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number; cx: number; cz: number }

function boundsOf(pieces: Draft[]): Bounds {
  const ground = pieces.find(piece => piece.kind === "ground");
  if (!ground) return { minX: -4, maxX: 4, minZ: -1, maxZ: 6, cx: 0, cz: 2 };
  const [x, , z] = ground.pos;
  const [w, , d] = ground.size;
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, cx: x, cz: z };
}

function overlaps(pieces: Draft[], x: number, z: number, w: number, d: number, ignore?: string): boolean {
  return pieces.some(piece => {
    if (piece.id === ignore || piece.kind === "ground" || piece.kind === "wall" || piece.kind === "railing" || piece.kind === "parapet") return false;
    const dx = Math.abs(piece.pos[0] - x);
    const dz = Math.abs(piece.pos[2] - z);
    return dx < (piece.size[0] + w) * 0.42 && dz < (piece.size[2] + d) * 0.42;
  });
}

function nudge(pieces: Draft[], x: number, z: number, w: number, d: number, box: Bounds): [number, number] {
  let nx = x;
  let nz = z;
  for (let i = 0; i < 14 && overlaps(pieces, nx, nz, w, d); i += 1) {
    nx += i % 2 === 0 ? 0.45 : -0.45;
    nz += i % 3 === 0 ? -0.35 : 0.2;
    nx = Math.max(box.minX + w / 2 + 0.15, Math.min(box.maxX - w / 2 - 0.15, nx));
    nz = Math.max(box.minZ + d / 2 + 0.15, Math.min(box.maxZ - d / 2 - 0.15, nz));
  }
  return [nx, nz];
}

function findKind(pieces: Draft[], kind: string): Draft | undefined {
  return pieces.find(piece => piece.kind === kind);
}

function spotFor(kind: string, slot: Slot | null, near: string | null, copy: number, pieces: Draft[], box: Bounds): [number, number] {
  const spec = catalogItem(kind);
  const w = spec?.size[0] ?? 1;
  const d = spec?.size[2] ?? 1;
  const anchor = near ? findKind(pieces, near) : undefined;
  let x = box.cx;
  let z = box.cz;
  if (anchor && near !== kind) {
    if (kind === "person") {
      x = anchor.pos[0];
      z = anchor.pos[2] - anchor.size[2] / 2 - 0.42;
    } else if (kind === "chair" && near === "table") {
      const around: [number, number][] = [[-1.15, 0], [1.15, 0], [0, -1.15], [0, 1.15]];
      const [ox, oz] = around[copy % around.length];
      x = anchor.pos[0] + ox;
      z = anchor.pos[2] + oz;
    } else {
      x = anchor.pos[0] + Math.max(0.7, (anchor.size[0] + w) * 0.55);
      z = anchor.pos[2];
    }
  } else if (kind === "chair" && !slot) {
    const table = findKind(pieces, "table");
    if (table) {
      const around: [number, number][] = [[-1.15, 0.05], [1.15, -0.05], [0, -1.15], [0, 1.15]];
      const [ox, oz] = around[copy % around.length];
      x = table.pos[0] + ox;
      z = table.pos[2] + oz;
    }
  } else if (kind === "table" && !slot) {
    x = box.cx;
    z = box.cz - Math.min(0.45, (box.maxZ - box.minZ) * 0.08);
  } else if (kind === "person" && near === "railing") {
    const rails = pieces.filter(piece => piece.kind === "railing");
    const rail = rails.sort((a, b) => b.pos[2] - a.pos[2])[0];
    if (rail) {
      x = rail.pos[0] + (Math.abs(rail.size[0]) > Math.abs(rail.size[2]) ? 1.05 : 0);
      z = rail.pos[2] - (Math.abs(rail.size[0]) > Math.abs(rail.size[2]) ? 0.7 : 0);
    }
  }
  if (slot === "left") x = box.minX + Math.max(0.7, w / 2 + 0.35);
  if (slot === "right") x = box.maxX - Math.max(0.7, w / 2 + 0.35);
  if (slot === "back") z = box.maxZ - Math.max(0.55, d / 2 + 0.25);
  if (slot === "front") z = box.minZ + Math.max(0.7, d / 2 + 0.35);
  if (slot === "center") { x = box.cx; z = box.cz; }
  const alongBack = kind === "fridge" || kind === "sink" || kind === "counter" || kind === "sofa" || kind === "bed" || kind === "window";
  if (!slot && !anchor && alongBack) {
    x = box.cx + (copy - 0.2) * 1.7;
    z = box.maxZ - Math.max(0.55, d / 2 + 0.2);
  } else if (!slot && !anchor && kind !== "chair" && kind !== "table" && kind !== "person") {
    x = box.cx + ((copy % 3) - 1) * 1.3;
    z = box.cz + Math.floor(copy / 3) * 1.1;
  }
  x = Math.max(box.minX + w / 2 + 0.12, Math.min(box.maxX - w / 2 - 0.12, x));
  z = Math.max(box.minZ + d / 2 + 0.12, Math.min(box.maxZ - d / 2 - 0.12, z));
  return nudge(pieces, x, z, w, d, box);
}

export function interpret(text: string): VolumeScene {
  resetIds();
  const shell = detectShell(text);
  const pieces = shellOf(shell, isSmall(text));
  const box = boundsOf(pieces);
  const mentions = extractMentions(text).filter(mention => {
    if ((mention.kind === "railing" || mention.kind === "wall") && pieces.some(piece => piece.kind === mention.kind)) return false;
    return true;
  });
  mentions.sort((a, b) => {
    const rank = (mention: typeof a) => (mention.kind === "person" || mention.near ? 2 : mention.kind === "chair" ? 1 : 0);
    return rank(a) - rank(b) || a.index - b.index;
  });
  const counts: Record<string, number> = {};
  for (const mention of mentions) {
    const copies = Math.min(6, mention.count || 1);
    for (let i = 0; i < copies; i += 1) {
      counts[mention.kind] = (counts[mention.kind] ?? 0) + 1;
      const [x, z] = spotFor(mention.kind, mention.slot, mention.near, counts[mention.kind] - 1, pieces, box);
      const piece = volume(mention.kind, x, z);
      piece.slot = mention.slot;
      piece.near = mention.near;
      pieces.push(piece);
    }
  }
  const named = pieces.filter(piece => piece.kind !== "ground" && piece.kind !== "wall" && piece.kind !== "railing" && piece.kind !== "parapet" && piece.kind !== "post");
  if (named.length === 0) pieces.push(volume("box", box.cx, box.cz));
  const volumes: Volume[] = pieces.map(({ slot: _slot, near: _near, ...piece }) => piece);
  return {
    label: sceneLabel(text) || "Scene",
    night: isNight(text),
    volumes,
  };
}

export function foldText(text: string): string {
  return fold(text);
}

export { CATALOG };
