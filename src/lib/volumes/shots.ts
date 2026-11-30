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

interface PlanCamera { x: number; z: number; yaw: number; n: number }
interface BoardRow { line: string; image: HTMLImageElement | null }

function pngBlob(canvas: HTMLCanvasElement): Blob {
  const data = canvas.toDataURL("image/png").split(",")[1] ?? "";
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

/** A contact sheet: one row per shot, and a top view with numbered cameras. 1536×864. */
export function renderBoard(rows: readonly BoardRow[], cameras: readonly PlanCamera[]): Blob {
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
  for (const camera of cameras) {
    minX = Math.min(minX, camera.x);
    maxX = Math.max(maxX, camera.x);
    minZ = Math.min(minZ, camera.z);
    maxZ = Math.max(maxZ, camera.z);
  }
  if (!Number.isFinite(minX)) {
    minX = -1;
    maxX = 1;
    minZ = -1;
    maxZ = 1;
  }
  const span = Math.max(1, maxX - minX, maxZ - minZ);
  const scale = (Math.min(planW, planH) - 48) / span;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  for (const camera of cameras) {
    const x = planX + planW / 2 + (camera.x - cx) * scale;
    const y = planY + planH / 2 + (camera.z - cz) * scale;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#161a22";
    ctx.font = "16px sans-serif";
    ctx.fillText(String(camera.n), x - 4, y + 5);
    ctx.fillStyle = "#f4f1ea";
    const reach = 36;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(camera.yaw) * reach, y - Math.cos(camera.yaw) * reach);
    ctx.stroke();
  }
  return pngBlob(canvas);
}
