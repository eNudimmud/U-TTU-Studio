"use client";

// Brush mask for Fill an area. The ink canvas is the mask: white is filled, black is kept.
// The PNG is the picture's own pixel size. An untouched mask does not send.

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useI18n } from "@/components/i18n/provider";

export function MaskPainter({ url, onMask }: { url: string; onMask(base64: string | null): void }) {
  const { t } = useI18n();
  const view = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const report = useRef(onMask);
  report.current = onMask;
  const [size, setSize] = useState(48);

  useEffect(() => {
    const shown = view.current;
    const paint = ink.current;
    if (!shown || !paint) return;
    let gone = false;
    const picture = new Image();
    picture.onload = () => {
      if (gone) return;
      const width = picture.naturalWidth || picture.width;
      const height = picture.naturalHeight || picture.height;
      shown.width = width;
      shown.height = height;
      paint.width = width;
      paint.height = height;
      shown.getContext("2d")?.drawImage(picture, 0, 0, width, height);
      const pen = paint.getContext("2d");
      if (!pen) return;
      pen.fillStyle = "#000";
      pen.fillRect(0, 0, width, height);
      report.current(null);
    };
    picture.src = url;
    return () => { gone = true; };
  }, [url]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = ink.current;
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    return { x: (event.clientX - box.left) * canvas.width / box.width, y: (event.clientY - box.top) * canvas.height / box.height, scale: canvas.width / box.width };
  }

  function stamp(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = ink.current;
    const at = point(event);
    if (!canvas || !at || !drawing.current) return;
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.fillStyle = "#fff";
    pen.beginPath();
    pen.arc(at.x, at.y, Math.max(12, size * at.scale) / 2, 0, Math.PI * 2);
    pen.fill();
  }

  function finish() {
    drawing.current = false;
    const canvas = ink.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const pixels = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    let white = false;
    for (let i = 0; i < pixels.length; i += 16) {
      if (pixels[i] > 200) { white = true; break; }
    }
    if (!white) { report.current(null); return; }
    const uri = canvas.toDataURL("image/png");
    const comma = uri.indexOf(",");
    report.current(comma > 0 ? uri.slice(comma + 1) : null);
  }

  return <div className="u-mask" data-tool-mask="">
    <div className="u-mask-stage">
      <canvas ref={view} className="u-mask-view" aria-hidden="true" />
      <canvas ref={ink} className="u-mask-ink" data-mask-board=""
        onPointerDown={event => { drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); stamp(event); }}
        onPointerMove={stamp}
        onPointerUp={event => { stamp(event); finish(); }}
        onPointerCancel={() => { drawing.current = false; }}
      />
    </div>
    <label className="u-field">
      <span className="u-label">{t("outils.fill.brush")}</span>
      <input className="u-mask-size" type="range" min={24} max={120} value={size} data-mask-size="" aria-valuemin={24} aria-valuemax={120} aria-valuenow={size} onChange={event => setSize(Number(event.target.value))} />
    </label>
  </div>;
}
