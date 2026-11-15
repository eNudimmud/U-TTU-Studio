"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { sliceGrid } from "@/lib/gaming/sheet";
import { zipStored } from "@/lib/gaming/zip";

const CELL = 128;
const COLUMNS = 4;
const ROWS = 2;

function paintPlaceholder(canvas: HTMLCanvasElement) {
  canvas.width = CELL * COLUMNS;
  canvas.height = CELL * ROWS;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  for (let index = 0; index < COLUMNS * ROWS; index++) {
    const x = (index % COLUMNS) * CELL;
    const y = Math.floor(index / COLUMNS) * CELL;
    pen.fillStyle = "#0f0f11";
    pen.fillRect(x, y, CELL, CELL);
    pen.strokeStyle = "#c9a75b";
    pen.lineWidth = 2;
    pen.strokeRect(x + 10, y + 10, CELL - 20, CELL - 20);
    pen.fillStyle = "#c9a75b";
    pen.beginPath();
    pen.arc(x + 36 + (index % COLUMNS) * 18, y + 64, 14, 0, Math.PI * 2);
    pen.fill();
    pen.font = "14px sans-serif";
    pen.fillText("Placeholder", x + 14, y + CELL - 18);
  }
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

async function canvasPng(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("png");
  return blob;
}

/** Plays a sheet as a loop and exports the sheet plus one PNG per frame. */
export function SpritePreview() {
  const { t } = useI18n();
  const stageId = useId();
  const view = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLCanvasElement | null>(null);
  const [columns, setColumns] = useState(COLUMNS);
  const [rows, setRows] = useState(ROWS);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [placeholder, setPlaceholder] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sheet = document.createElement("canvas");
    paintPlaceholder(sheet);
    source.current = sheet;
    setReady(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(!reduce);
  }, []);

  const sheetWidth = source.current?.width ?? CELL * columns;
  const sheetHeight = source.current?.height ?? CELL * rows;
  const grid = sliceGrid(sheetWidth, sheetHeight, columns, rows);
  const count = grid.rects.length;

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = window.setInterval(() => setFrame(current => (current + 1) % count), 140);
    return () => window.clearInterval(timer);
  }, [playing, count]);

  useEffect(() => {
    const sheet = source.current;
    const canvas = view.current;
    if (!sheet || !canvas) return;
    const cell = sliceGrid(sheet.width, sheet.height, columns, rows).rects[frame];
    if (!cell) return;
    canvas.width = cell.w;
    canvas.height = cell.h;
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.drawImage(sheet, cell.x, cell.y, cell.w, cell.h, 0, 0, cell.w, cell.h);
  }, [frame, ready, columns, rows]);

  function load(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const sheet = document.createElement("canvas");
      sheet.width = image.naturalWidth;
      sheet.height = image.naturalHeight;
      sheet.getContext("2d")?.drawImage(image, 0, 0);
      source.current = sheet;
      setPlaceholder(false);
      setFrame(0);
      setReady(value => !value);
      URL.revokeObjectURL(url);
    };
    image.src = url;
  }

  async function exportSheet() {
    const sheet = source.current;
    if (!sheet) return;
    download(await canvasPng(sheet), placeholder ? "sprite-sheet-placeholder.png" : "sprite-sheet.png");
  }

  async function exportFrames() {
    const sheet = source.current;
    if (!sheet || grid.rects.length === 0) return;
    const files = [];
    for (let index = 0; index < grid.rects.length; index++) {
      const cell = grid.rects[index];
      const frameCanvas = document.createElement("canvas");
      frameCanvas.width = cell.w;
      frameCanvas.height = cell.h;
      frameCanvas.getContext("2d")?.drawImage(sheet, cell.x, cell.y, cell.w, cell.h, 0, 0, cell.w, cell.h);
      const blob = await canvasPng(frameCanvas);
      files.push({ name: `frame-${String(index + 1).padStart(2, "0")}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    const zip = zipStored(files);
    const bytes = new Uint8Array(zip.byteLength);
    bytes.set(zip);
    download(new Blob([bytes], { type: "application/zip" }), "sprite-frames.zip");
  }

  const label = placeholder
    ? `${t("gaming.placeholder")}. ${t("gaming.frame")} ${count ? frame + 1 : 0} ${t("gaming.of")} ${count}`
    : `${t("gaming.frame")} ${count ? frame + 1 : 0} ${t("gaming.of")} ${count}`;

  return <div className="g-preview" data-sprite-preview="" data-sprite-placeholder={placeholder ? "" : undefined}>
    <h3 id={stageId}>{t("gaming.previewTitle")}</h3>
    <p>{t("gaming.previewLead")}</p>
    {placeholder && <p className="g-flag" data-sprite-flag="">{t("gaming.placeholder")}</p>}
    <canvas ref={view} className="g-stage" role="img" aria-labelledby={stageId} aria-label={label} data-sprite-frame={frame} />
    <div className="g-grid">
      <label className="g-field">{t("gaming.columns")}
        <input type="number" min={1} max={32} inputMode="numeric" value={columns} aria-label={t("gaming.columns")} onChange={event => { setColumns(Number(event.target.value)); setFrame(0); }} />
      </label>
      <label className="g-field">{t("gaming.rows")}
        <input type="number" min={1} max={32} inputMode="numeric" value={rows} aria-label={t("gaming.rows")} onChange={event => { setRows(Number(event.target.value)); setFrame(0); }} />
      </label>
    </div>
    <div className="g-actions">
      <button type="button" className="g-btn g-btn-gold" data-sprite-play="" aria-pressed={playing} onClick={() => setPlaying(value => !value)}>{playing ? t("gaming.pause") : t("gaming.play")}</button>
      <label className="g-file g-btn">{t("gaming.load")}
        <input type="file" accept="image/png,image/webp,image/jpeg" aria-label={t("gaming.load")} onChange={event => { load(event.target.files?.[0]); event.target.value = ""; }} />
      </label>
      <button type="button" className="g-btn" data-export-sheet="" onClick={() => void exportSheet()}>{t("gaming.exportSheet")}</button>
      <button type="button" className="g-btn" data-export-frames="" onClick={() => void exportFrames()}>{t("gaming.exportFrames")}</button>
    </div>
  </div>;
}
