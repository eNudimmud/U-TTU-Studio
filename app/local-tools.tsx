import { useRef, useState } from "react";
import { maxBytes } from "../registry/edit";
import { flux } from "../registry";
import { Copy, Icon } from "./controls";
import type { LocalTool } from "./directions";
import { cropBox, swatches } from "./image-math";

const accept = "image/png,image/jpeg,image/webp";
const angles = ["Face", "Gauche", "Dos", "Droite"];

function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const pen = el.getContext("2d");
  if (!pen) throw new Error("Mémoire insuffisante. Essaie une image plus petite.");
  pen.imageSmoothingQuality = "high";
  return pen;
}

async function read(file: File, limit: number) {
  if (!accept.split(",").includes(file.type) || file.size > maxBytes)
    throw new Error("Choisis un JPEG, PNG ou WebP de 20 Mo maximum.");
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const scale = Math.min(1, limit / Math.max(w, h));
    const ctx = canvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height);
    return ctx.canvas;
  } finally { URL.revokeObjectURL(url); }
}

function Save({ name, create }: { name: string; create: () => HTMLCanvasElement }) {
  const [error, setError] = useState(false);
  function download() {
    setError(false);
    try {
      create().toBlob(blob => {
        if (!blob) return setError(true);
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "uttu-" + name + ".png";
        link.click();
        const url = link.href;
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }, "image/png");
    } catch { setError(true); }
  }
  return <><button className="primary" onClick={download}><Icon name="save" />Exporter le PNG</button>
    {error && <p role="alert">Export impossible. Essaie une image plus petite.</p>}</>;
}

function Crop({ source, preview }: { source: HTMLCanvasElement; preview: string }) {
  const { width: w, height: h } = source;
  const [center, setCenter] = useState({ x: w / 2, y: h / 2 });
  const [format, setFormat] = useState<string>("16:9");
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const box = cropBox(w, h, format, zoom, center.x, center.y);
  const { width, height } = box;
  function move(dx: number, dy: number) {
    setCenter({ x: box.x + width / 2 + dx, y: box.y + height / 2 + dy });
  }
  function exportCrop() {
    const pen = canvas(width, height);
    pen.drawImage(source, box.x, box.y, width, height, 0, 0, width, height);
    return pen.canvas;
  }
  return <>
    <div className="crop-window" style={{ aspectRatio: width / height, width: "min(100%, " + 42 * width / height + "dvh)" }}
      tabIndex={0} aria-label="Déplace l’image au doigt ou avec les flèches"
      onKeyDown={e => {
        const d = e.shiftKey ? 1 : Math.max(1, Math.round(Math.min(w, h) / 40));
        if (e.key === "ArrowUp") move(0, -d);
        else if (e.key === "ArrowDown") move(0, d);
        else if (e.key === "ArrowLeft") move(-d, 0);
        else if (e.key === "ArrowRight") move(d, 0);
        else return;
        e.preventDefault();
      }}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onPointerMove={e => {
        if (drag.current?.id !== e.pointerId) return;
        const rect = e.currentTarget.getBoundingClientRect();
        move((drag.current.x - e.clientX) * width / rect.width, (drag.current.y - e.clientY) * height / rect.height);
        drag.current.x = e.clientX;
        drag.current.y = e.clientY;
      }}
      onLostPointerCapture={() => { drag.current = null; }}>
      <img src={preview} alt="Aperçu du recadrage" draggable={false} style={{
        width: 100 * w / width + "%", height: 100 * h / height + "%",
        left: -100 * box.x / width + "%", top: -100 * box.y / height + "%",
      }} />
    </div>
    <div className="segments">{flux.adapter.controls[1].options.map(o => <button key={o.value} aria-pressed={format === o.value}
      onClick={() => setFormat(o.value)}>{o.label}</button>)}</div>
    <div className="row zoom-bar"><label>Zoom<input type="range" value={zoom} min="1" max="4" step=".01"
      onChange={e => setZoom(Number(e.target.value))} /></label>
      <button className="quiet" onClick={() => { setZoom(1); setCenter({ x: w / 2, y: h / 2 }); }}>Recentrer</button></div>
    <div className="row export"><p>Déplace l’image · {width} × {height} px</p><Save name="recadrage" create={exportCrop} /></div>
  </>;
}

function Palette({ source, preview }: { source: HTMLCanvasElement; preview: string }) {
  const [colors] = useState(() => {
    const pen = canvas(128, 128);
    pen.drawImage(source, 0, 0, 128, 128);
    return swatches(pen.getImageData(0, 0, 128, 128).data);
  });
  function exportPalette() {
    const pen = canvas(colors.length * 320, 400);
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, pen.canvas.width, 400);
    pen.font = "32px monospace";
    pen.textAlign = "center";
    colors.forEach((color, i) => {
      pen.fillStyle = color;
      pen.fillRect(i * 320, 0, 320, 320);
      pen.fillStyle = "#111";
      pen.fillText(color, i * 320 + 160, 370);
    });
    return pen.canvas;
  }
  if (!colors.length) return <p role="alert">L’image est transparente. Choisis une autre image.</p>;
  return <>
    <img className="sample" src={preview} alt="Image analysée" />
    <div className="swatches">{colors.map(c => <span key={c}><i style={{ background: c }} />{c}</span>)}</div>
    <div className="row export"><Copy value={colors.join(" ")} label="Copier les couleurs" />
      <Save name="palette" create={exportPalette} /></div>
  </>;
}

type Picture = { source: HTMLCanvasElement; preview: string };
function sheet(photos: (Picture | undefined)[]) {
  const selected = photos.flatMap((photo, i) => photo ? [{ ...photo, title: angles[i] }] : []);
  const pen = canvas(2048, 1088 * Math.ceil(selected.length / 2));
  pen.fillStyle = "#f6f6f6";
  pen.fillRect(0, 0, pen.canvas.width, pen.canvas.height);
  pen.textAlign = "center";
  pen.font = "36px sans-serif";
  selected.forEach(({ source, title }, i) => {
    const x = (i % 2) * 1024, y = Math.floor(i / 2) * 1088;
    const scale = 976 / Math.max(source.width, source.height);
    const w = source.width * scale, h = source.height * scale;
    pen.drawImage(source, x + (1024 - w) / 2, y + (1024 - h) / 2, w, h);
    pen.fillStyle = "#1a1a1a";
    pen.fillText(title, x + 512, y + 1050);
  });
  return pen.canvas;
}

export function LocalTools({ tool }: { tool: LocalTool }) {
  const [photos, setPhotos] = useState<(Picture | undefined)[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const index = useRef(0);
  const views = tool === "views";
  function choose(i: number) {
    index.current = i;
    pick.current?.click();
  }
  function put(i: number, photo?: Picture) {
    setPhotos(current => {
      const next = current.slice();
      next[i] = photo;
      return next;
    });
    setError("");
  }
  async function load(file: File) {
    const i = index.current;
    setError("");
    setLoading(true);
    try {
      const source = await read(file, tool === "crop" ? 4096 : 1024);
      const scale = Math.min(1, 1280 / Math.max(source.width, source.height));
      const pen = canvas(Math.max(1, Math.round(source.width * scale)), Math.max(1, Math.round(source.height * scale)));
      pen.drawImage(source, 0, 0, pen.canvas.width, pen.canvas.height);
      put(i, { source, preview: pen.canvas.toDataURL() });
    } catch (e) { setError(e instanceof Error && e.message.startsWith("Choisis") ? e.message : "Image illisible. Essaie une autre photo."); }
    finally { setLoading(false); }
  }
  const first = photos[0];
  return <section className="local-editor">
    <input ref={pick} hidden type="file" accept={accept} onChange={e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) void load(file);
    }} />
    {views ? <>
      <p>Assemble une planche PNG avec la face et au moins une autre vue.</p>
      <div className="views">{angles.map((name, i) => <div className="view" key={name}>
        <button onClick={() => choose(i)} disabled={loading} aria-label={(photos[i] ? "Remplacer" : "Ajouter") + " · " + name}>
          {photos[i] ? <img src={photos[i]!.preview} alt="" /> : <Icon name="plus" />}{name}
        </button>
        {photos[i] && <button className="square" aria-label={"Retirer · " + name} onClick={() => put(i)}><Icon name="close" /></button>}
      </div>)}</div>
      {first && !loading && photos.filter(Boolean).length >= 2 && <Save name="vues" create={() => sheet(photos)} />}
    </> : first ? <>
      <div className="row photo-info"><span>{first.source.width} × {first.source.height} px</span>
        <button className="quiet" onClick={() => put(0)}>Retirer l’image <Icon name="close" /></button></div>
      {tool === "crop" ? <Crop {...first} /> : <Palette {...first} />}
    </> : <button className="drop" disabled={loading} onClick={() => choose(0)}>
      <Icon name="photo" />{loading ? "Préparation…" : "Choisir une image"}
      <small>{tool === "crop" ? "Ajuste le cadre et exporte en PNG" : "Extrais les couleurs dominantes"} · 20 Mo max.</small>
    </button>}
    {error && <p role="alert" className="warn">{error}</p>}
    <p className="footnote">Gratuit sur cet appareil · Aucun envoi</p>
  </section>;
}
