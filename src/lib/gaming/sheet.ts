export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameGrid {
  columns: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
  rects: FrameRect[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(value) || min));

/** Even cells across a sheet. A zero-size image yields no frames. */
export function sliceGrid(width: number, height: number, columns: number, rows: number): FrameGrid {
  const cols = clamp(columns, 1, 32);
  const rws = clamp(rows, 1, 32);
  const frameWidth = Math.floor(width / cols);
  const frameHeight = Math.floor(height / rws);
  const rects: FrameRect[] = [];
  if (frameWidth > 0 && frameHeight > 0) {
    for (let y = 0; y < rws; y++) {
      for (let x = 0; x < cols; x++) rects.push({ x: x * frameWidth, y: y * frameHeight, w: frameWidth, h: frameHeight });
    }
  }
  return { columns: cols, rows: rws, frameWidth, frameHeight, rects };
}
