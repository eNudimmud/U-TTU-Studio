// A shot is one camera's framing. The list is a sibling of the scene, so an old blockout still opens.

import { z } from "zod";

export interface CinemaShot {
  id: string;
  cameraId: string;
  name: string;
  thumb: string;
}

const shotSchema = z.object({
  id: z.string().min(1),
  cameraId: z.string().min(1),
  name: z.string(),
  thumb: z.string(),
}).strict();

export function acceptShots(raw: unknown): CinemaShot[] {
  if (!Array.isArray(raw)) return [];
  const shots: CinemaShot[] = [];
  for (const item of raw) {
    const parsed = shotSchema.safeParse(item);
    if (parsed.success) shots.push(parsed.data);
  }
  return shots;
}

export function renameShot(shots: readonly CinemaShot[], id: string, name: string): CinemaShot[] {
  return shots.map(shot => shot.id === id ? { ...shot, name } : shot);
}

export function moveShot(shots: readonly CinemaShot[], id: string, dir: -1 | 1): CinemaShot[] {
  const index = shots.findIndex(shot => shot.id === id);
  const next = index + dir;
  if (index < 0 || next < 0 || next >= shots.length) return [...shots];
  const copy = [...shots];
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item!);
  return copy;
}

interface PlanCamera { x: number; z: number; yaw: number; n: number; fov?: number }
interface PlanPiece { x: number; z: number; w: number; d: number; rot: number }
interface BoardRow { line: string; image: HTMLImageElement | null }

function corners(piece: PlanPiece): [number, number][] {
  const c = Math.cos(piece.rot);
  const s = Math.sin(piece.rot);
  return [[-piece.w / 2, -piece.d / 2], [piece.w / 2, -piece.d / 2], [piece.w / 2, piece.d / 2], [-piece.w / 2, piece.d / 2]].map(([x, z]) => [piece.x + x * c - z * s, piece.z + x * s + z * c]);
}

function pngBlob(canvas: HTMLCanvasElement): Blob {
  const data = canvas.toDataURL("image/png").split(",")[1] ?? "";
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

/** A contact sheet: one row per shot, and a plan of the set with numbered cameras. 1536×864. */
export function renderBoard(rows: readonly BoardRow[], cameras: readonly PlanCamera[], pieces: readonly PlanPiece[] = []): Blob {
  const width = 1536;
  const height = 864;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("board");
  ctx.fillStyle = "#161a22";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "28px sans-serif";
  const rowH = rows.length ? Math.min(240, Math.floor((height - 48) / rows.length)) : 200;
  for (let i = 0; i < rows.length; i += 1) {
    const y = 24 + i * rowH;
    ctx.fillText(rows[i].line, 280, y + 36);
    const image = rows[i].image;
    if (!image || !image.complete || image.naturalWidth === 0) continue;
    const thumbH = Math.max(32, rowH - 16);
    const thumbW = thumbH * (image.naturalWidth / Math.max(1, image.naturalHeight));
    ctx.drawImage(image, 24, y, Math.min(240, thumbW), thumbH);
  }
  const planX = 1040;
  const planY = 48;
  const planW = 456;
  const planH = 768;
  ctx.strokeStyle = "#8a93a3";
  ctx.strokeRect(planX, planY, planW, planH);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const grow = (x: number, z: number) => {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  };
  for (const piece of pieces) for (const [x, z] of corners(piece)) grow(x, z);
  for (const camera of cameras) grow(camera.x, camera.z);
  if (!Number.isFinite(minX)) {
    minX = -1;
    maxX = 1;
    minZ = -1;
    maxZ = 1;
  }
  const pad = 0.6;
  minX -= pad;
  maxX += pad;
  minZ -= pad;
  maxZ += pad;
  const span = Math.max(1, maxX - minX, maxZ - minZ);
  const scale = (Math.min(planW, planH) - 72) / span;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const at = (x: number, z: number) => [planX + planW / 2 + (x - cx) * scale, planY + planH / 2 + (z - cz) * scale] as const;
  ctx.fillStyle = "#2a3140";
  for (const piece of pieces) {
    const pts = corners(piece).map(([x, z]) => at(x, z));
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = "#f4f1ea";
  for (const camera of cameras) {
    const [x, y] = at(camera.x, camera.z);
    const reach = Math.max(28, scale * 1.4);
    const half = ((camera.fov ?? 40) * Math.PI) / 360;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(camera.yaw - half) * reach, y - Math.cos(camera.yaw - half) * reach);
    ctx.lineTo(x + Math.sin(camera.yaw + half) * reach, y - Math.cos(camera.yaw + half) * reach);
    ctx.closePath();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#f4f1ea";
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#161a22";
    ctx.font = "16px sans-serif";
    ctx.fillText(String(camera.n), x - 4, y + 5);
    ctx.fillStyle = "#f4f1ea";
  }
  const bar = scale;
  ctx.strokeStyle = "#f4f1ea";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(planX + 16, planY + planH - 28);
  ctx.lineTo(planX + 16 + bar, planY + planH - 28);
  ctx.stroke();
  ctx.font = "16px sans-serif";
  ctx.fillText("1 m", planX + 16, planY + planH - 36);
  return pngBlob(canvas);
}
