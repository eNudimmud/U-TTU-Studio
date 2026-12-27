import { useRef, useState, type PointerEvent } from "react";
import { maxBytes, workingSize, type EditPixels } from "../registry/edit";
import { Icon } from "./controls";

type Photo = { width: number; height: number; rgba: string; preview: string; resized: boolean };
type Mask = { pixels: string; overlay: string; download: string };
export type Selection = { edit: EditPixels; preview: string; overlay?: string };

function base64(bytes: Uint8Array | Uint8ClampedArray) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

async function importPhoto(file: File): Promise<Photo> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > maxBytes) {
    throw new Error("Choisis un JPEG, PNG ou WebP de 20 Mo maximum.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => { throw new Error("Image illisible. Essaie une autre photo."); });
    const size = workingSize(image.naturalWidth, image.naturalHeight);
    if (!size) throw new Error("Image trop allongée. Recadre-la au format 8:1 maximum.");
    const { width, height } = size;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    return { width, height, rgba: base64(context.getImageData(0, 0, width, height).data),
      preview: canvas.toDataURL(), resized: width !== image.naturalWidth || height !== image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Amber is only a local overlay. The provider receives white where the brush passed,
// black everywhere else. Never export a partially painted alpha channel.
function extractMask(canvas: HTMLCanvasElement): Mask | undefined {
  const { width, height } = canvas;
  const pixels = new Uint8Array(width * height);
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  for (let i = 0; i < pixels.length; i++) {
    const value = data[i * 4 + 3] >= 128 ? 255 : 0;
    pixels[i] = data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  if (!pixels.includes(255)) return;
  if (!pixels.includes(0)) throw new Error("Pour modifier toute la photo, choisis « Image entière ».");
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  out.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
  return { pixels: base64(pixels), overlay: canvas.toDataURL(), download: out.toDataURL() };
}

type Props = { disabled: boolean; onChange: (value?: Selection) => void };

export function Retouch({ disabled, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const history = useRef<ImageData[]>([]);
  const stroke = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const [photo, setPhoto] = useState<Photo>();
  const [mask, setMask] = useState<Mask>();
  const [paint, setPaint] = useState(true);
  const [erase, setErase] = useState(false);
  const [size, setSize] = useState(34);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [canUndo, setCanUndo] = useState(false);

  function select(source: Photo | undefined, region: boolean, area?: Mask) {
    if (!source || (region && !area)) return onChange();
    const { width, height, rgba, preview } = source;
    onChange({ preview, overlay: region ? area?.overlay : undefined, edit: region
      ? { width, height, rgba, area: "painted", mask: area!.pixels }
      : { width, height, rgba, area: "whole" } });
  }

  async function replace(file?: File) {
    onChange();
    setError("");
    setPhoto(undefined);
    setMask(undefined);
    setErase(false);
    setCanUndo(false);
    history.current = [];
    stroke.current = null;
    if (!file) return;
    setLoading(true);
    try {
      const next = await importPhoto(file);
      setPhoto(next);
      setPaint(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo illisible.");
    } finally { setLoading(false); }
  }

  function commitMask() {
    setError("");
    setCanUndo(history.current.length > 0);
    try {
      const next = extractMask(layer.current!);
      setMask(next);
      select(photo, true, next);
    } catch (err) {
      setMask(undefined);
      onChange();
      setError(err instanceof Error ? err.message : "Sélection illisible.");
    }
  }

  function draw(event: PointerEvent<HTMLCanvasElement>, start = false) {
    if (!paint || disabled || !event.isPrimary || (start && event.button !== 0)) return;
    if (!start && stroke.current?.pointer !== event.pointerId) return;
    const canvas = event.currentTarget;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    if (start) {
      canvas.setPointerCapture(event.pointerId);
      history.current.push(context.getImageData(0, 0, canvas.width, canvas.height));
      if (history.current.length > 8) history.current.shift();
      stroke.current = { x, y, pointer: event.pointerId };
      onChange();
    }
    const last = stroke.current;
    if (!last || last.pointer !== event.pointerId) return;
    context.globalCompositeOperation = erase ? "destination-out" : "source-over";
    context.strokeStyle = "#ffb33f";
    context.lineWidth = size * canvas.width / rect.width;
    context.lineCap = "round";
    context.beginPath();
    if (start) {
      // A zero-length path is not painted by every browser. A tap is a full dab.
      context.fillStyle = context.strokeStyle;
      context.arc(x, y, context.lineWidth / 2, 0, 2 * Math.PI);
      context.fill();
    } else {
      context.moveTo(last.x, last.y);
      context.lineTo(x, y);
      context.stroke();
    }
    stroke.current = { x, y, pointer: event.pointerId };
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.pointer !== event.pointerId) return;
    stroke.current = null;
    commitMask();
  }

  return <div className="editor">
    <input hidden ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Photo à retoucher"
      disabled={disabled || loading} onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void replace(file);
      }} />
    {!photo ? <button className="drop" disabled={disabled || loading} onClick={() => input.current?.click()}>
      <Icon name="photo" />{loading ? "Préparation…" : "Choisir une photo"}
      <small>JPEG, PNG ou WebP · 20 Mo max. · préparation locale</small>
    </button> : <>
      <div className="row photo-info"><span>{photo.resized ? "Copie ajustée" : "Photo"} · {photo.width} × {photo.height} px</span>
        <button className="quiet" disabled={disabled} onClick={() => replace()}>Retirer la photo <Icon name="close" /></button></div>
      <div className="segments area">
        {["Zone au pinceau", "Image entière"].map((name, i) => <button key={name} disabled={disabled} aria-pressed={paint === (i === 0)}
          onClick={() => { setPaint(i === 0); setError(""); select(photo, i === 0, mask); }}>{name}</button>)}
      </div>
      <div className="canvas-wrap">
        <div className="artboard" style={{ width: "min(100%, calc(var(--canvas-height) * " + (photo.width / photo.height) + "))" }}>
          <img alt="Photo de travail" src={photo.preview} draggable={false} />
          <canvas ref={layer} aria-label="Peindre la zone à modifier" hidden={!paint} width={photo.width} height={photo.height}
            onPointerDown={e => draw(e, true)} onPointerMove={e => draw(e)} onPointerUp={finish}
            onPointerCancel={finish} onLostPointerCapture={finish} />
        </div>
      </div>
      {paint && <>
        <fieldset className="brushes" disabled={disabled}>
          <button aria-pressed={!erase} onClick={() => setErase(false)}>Pinceau</button>
          <button aria-pressed={erase} onClick={() => setErase(true)}>Gomme</button>
          <label>Taille<input type="range" min="4" max="100" value={size} onChange={e => setSize(Number(e.target.value))} /></label>
          <button aria-label="Annuler le dernier trait" disabled={!canUndo} onClick={() => {
            const previous = history.current.pop();
            if (previous) layer.current!.getContext("2d")!.putImageData(previous, 0, 0);
            commitMask();
          }}><Icon name="undo" /></button>
        </fieldset>
        <div className="row mask-help"><span>Peins la zone à modifier en orange.</span>
          {mask && <a href={mask.download} download="uttu-masque.png">Exporter le masque</a>}</div>
      </>}
      <p className="privacy">Après confirmation, BFL reçoit la photo entière{paint ? " et le masque" : ""}.</p>
    </>}
    {error && <p className="warn" role="alert">{error}</p>}
  </div>;
}
