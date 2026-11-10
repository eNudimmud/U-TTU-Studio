// swissALTI3D (swisstopo, OGD) as a height grid in the local frame.
// geo.admin's profile service returns DTM2 along a line. Fair use is 40 requests a minute
// (https://www.geo.admin.ch/en/change-limits-fair-use). Tiles are cached by the caller.

export const ALTI_PER_MINUTE = 40;
const STEP = 50;
const LINE_CAP = 16;

/** Approximate WGS84 → LV95 (metres). About a metre, enough to ask for a height tile. */
export function wgsToLv95(lat: number, lon: number): [number, number] {
  const p = (lat * 3600 - 169028.66) / 10000;
  const l = (lon * 3600 - 26782.5) / 10000;
  const east = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l;
  const north = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p;
  return [east, north];
}

/** Approximate LV95 → WGS84. Pair of the formula above. */
export function lv95ToWgs(east: number, north: number): { lon: number; lat: number } {
  const y = (east - 2_600_000) / 1_000_000;
  const x = (north - 1_200_000) / 1_000_000;
  const lonS = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y * y * y;
  const latS = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.014 * x * x * x;
  return { lon: lonS * 100 / 36, lat: latS * 100 / 36 };
}

export class MinuteBudget {
  private stamps: number[] = [];
  private readonly limit: number;
  private readonly now: () => number;
  constructor(limit: number, now: () => number = Date.now) {
    this.limit = limit;
    this.now = now;
  }
  take(): boolean {
    const t = this.now();
    this.stamps = this.stamps.filter(stamp => t - stamp < 60_000);
    if (this.stamps.length >= this.limit) return false;
    this.stamps.push(t);
    return true;
  }
}

export interface AltiLine {
  a: [number, number];
  b: [number, number];
  points: number;
}

/** East-west profile lines covering the place. At most 16, so one view stays under the minute cap. */
export function altiLines(lat: number, lon: number, radius: number): AltiLine[] {
  const [east, north] = wgsToLv95(lat, lon);
  const span = Math.min(800, Math.max(120, radius * 2));
  const count = Math.min(LINE_CAP, Math.max(4, Math.ceil(span / STEP)));
  const step = span / (count - 1);
  const points = Math.min(24, Math.max(4, count));
  const lines: AltiLine[] = [];
  for (let i = 0; i < count; i += 1) {
    const y = north - span / 2 + i * step;
    lines.push({ a: [east - span / 2, y], b: [east + span / 2, y], points });
  }
  return lines;
}

export function profileUrl(line: AltiLine): string {
  const geom = JSON.stringify({
    type: "LineString",
    coordinates: [
      [Math.round(line.a[0]), Math.round(line.a[1])],
      [Math.round(line.b[0]), Math.round(line.b[1])],
    ],
  });
  const query = new URLSearchParams({ geom, nb_points: String(line.points), sr: "2056", distinct_points: "true" });
  return `https://api3.geo.admin.ch/rest/services/profile.json?${query}`;
}

export interface AltiRow { east: number; north: number; h: number }

export function parseAltiProfile(body: unknown): AltiRow[] {
  if (!Array.isArray(body)) return [];
  const rows: AltiRow[] = [];
  for (const item of body) {
    if (!item || typeof item !== "object") continue;
    const row = item as { alts?: { DTM2?: number; COMB?: number }; easting?: number; northing?: number };
    const h = row.alts?.DTM2 ?? row.alts?.COMB;
    if (typeof h !== "number" || typeof row.easting !== "number" || typeof row.northing !== "number") continue;
    if (!Number.isFinite(h)) continue;
    rows.push({ east: row.easting, north: row.northing, h });
  }
  return rows;
}

export interface AltiSample { lon: number; lat: number; h: number }

export async function loadAltiGrid(input: {
  lat: number;
  lon: number;
  radius: number;
  budget: MinuteBudget;
  get(url: string): Promise<unknown>;
}): Promise<AltiSample[]> {
  const samples: AltiSample[] = [];
  for (const line of altiLines(input.lat, input.lon, input.radius)) {
    if (!input.budget.take()) break;
    const body = await input.get(profileUrl(line));
    for (const row of parseAltiProfile(body)) {
      const wgs = lv95ToWgs(row.east, row.north);
      samples.push({ lon: wgs.lon, lat: wgs.lat, h: row.h });
    }
  }
  return samples;
}

export interface AltiGrid {
  x0: number;
  z0: number;
  sx: number;
  sz: number;
  cols: number;
  rows: number;
  heights: Float32Array;
}

/** Bin irregular samples onto a regular grid. Missing cells stay NaN. */
export function gridFromSamples(samples: readonly { x: number; z: number; h: number }[], step: number): AltiGrid | null {
  if (samples.length < 4 || !(step > 0)) return null;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const sample of samples) {
    x0 = Math.min(x0, sample.x);
    z0 = Math.min(z0, sample.z);
    x1 = Math.max(x1, sample.x);
    z1 = Math.max(z1, sample.z);
  }
  const cols = Math.max(2, Math.round((x1 - x0) / step) + 1);
  const rows = Math.max(2, Math.round((z1 - z0) / step) + 1);
  const sx = cols > 1 ? (x1 - x0) / (cols - 1) || step : step;
  const sz = rows > 1 ? (z1 - z0) / (rows - 1) || step : step;
  const heights = new Float32Array(cols * rows);
  heights.fill(Number.NaN);
  for (const sample of samples) {
    const c = Math.round((sample.x - x0) / sx);
    const r = Math.round((sample.z - z0) / sz);
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
    heights[r * cols + c] = sample.h;
  }
  return { x0, z0, sx, sz, cols, rows, heights };
}

/** Bilinear height, or null outside the grid and over a hole. */
export function sampleGrid(grid: AltiGrid, x: number, z: number): number | null {
  const fx = (x - grid.x0) / grid.sx;
  const fz = (z - grid.z0) / grid.sz;
  if (fx < 0 || fz < 0 || fx > grid.cols - 1 || fz > grid.rows - 1) return null;
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fz);
  const c1 = Math.min(grid.cols - 1, c0 + 1);
  const r1 = Math.min(grid.rows - 1, r0 + 1);
  const at = (c: number, r: number) => grid.heights[r * grid.cols + c];
  const a = at(c0, r0);
  const b = at(c1, r0);
  const c = at(c0, r1);
  const d = at(c1, r1);
  if (![a, b, c, d].every(Number.isFinite)) return null;
  const tx = fx - c0;
  const tz = fz - r0;
  return a * (1 - tx) * (1 - tz) + b * tx * (1 - tz) + c * (1 - tx) * tz + d * tx * tz;
}

const altiCache = new Map<string, AltiSample[]>();
const sharedBudget = new MinuteBudget(ALTI_PER_MINUTE);

/** One grid per place for the session. A miss, or a spent budget, returns what is already cached. */
export async function cachedAlti(lat: number, lon: number, radius: number, get: (url: string) => Promise<unknown>): Promise<AltiSample[]> {
  const key = `${lat.toFixed(3)}|${lon.toFixed(3)}|${Math.round(radius / STEP)}`;
  const hit = altiCache.get(key);
  if (hit) return hit;
  const samples = await loadAltiGrid({ lat, lon, radius, budget: sharedBudget, get });
  if (samples.length) altiCache.set(key, samples);
  return samples;
}
