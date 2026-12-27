"use client";

import { useEffect, useRef, useState } from "react";
import { estimate, type Scenario } from "../registry/selection";
import { workflows } from "../registry/workflows";
import { flux, type ModelId } from "../registry/index";
import { sourceRatio } from "../registry/edit";
import { Copy, Guide, Icon, Modal } from "./controls";
import { choicesFor, labels, local, spaces, styleGroups, type Tool } from "./directions";
import { Retouch, type Selection } from "./retouch";
import { LocalTools } from "./local-tools";

const initialPrompts: Record<string, string> = { cinema: "", anime: "", "3d": "", retouch: "", cinemaVideo: "", animeVideo: "" };
const money = (mills: number) => (mills / 1000).toFixed(3).replace(".", ",") + " USD";
const savedDrafts = "uttu.v1.free-drafts";
type Dialog = "settings" | "style" | "guide" | "confirm" | "image" | null;

export default function Studio() {
  const [space, setSpace] = useState<Scenario>("cinema");
  const [tools, setTools] = useState<Record<Scenario, Tool>>({ cinema: "image", anime: "image", "3d": "mesh" });
  const [ids, setIds] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState(initialPrompts);
  const [restored, setRestored] = useState(false);
  const [format, setFormat] = useState<string>(flux.adapter.controls[1].options[0].value);
  const [modal, open] = useState<Dialog>(null);
  const [showOutput, setShowOutput] = useState(false);
  const [photo, setPhoto] = useState<Selection>();
  const [results, setResults] = useState<Record<string, { url: string; title: string }>>({});
  const objectUrls = useRef(new Set<string>());
  const [status, setStatus] = useState({ ready: false, configured: false, local: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const preview = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const tool = tools[space];
  const editing = tool === "retouch";
  const slot = editing ? "retouch" : tool === "video" ? space + "Video" : space;
  const prompt = drafts[slot];
  const update = (text: string) => setDrafts(current => ({ ...current, [slot]: text }));
  const cards = choicesFor(space, local(tool) ? spaces[space].tools[0] : tool);
  const variants = cards.flatMap(card => {
    const modes = card.adapter?.controls.find(c => c.key === "mode")?.options;
    return (modes ?? [{ label: "", value: "" }]).map(mode => ({
      card, mode, key: card.id + "/" + mode.value, name: [card.name, mode.label].filter(Boolean).join(" "),
    }));
  });
  const selected = variants.find(v => v.key === ids[slot]) ?? variants[0];
  const { card, mode } = selected;
  const guides = workflows[card.id as ModelId];
  const adapter = local(tool) ? undefined : card.adapter;
  const settings = { mode: mode.value, aspect_ratio: editing ? sourceRatio : format };
  const price = adapter && estimate(card, settings, editing);
  const choices = mode.label + (editing ? "" : " · " + format);
  const current = local(tool) || !adapter ? undefined : results[slot];
  const displayed = current && (!editing || showOutput);
  const action = busy ? "En cours…" : !status.ready ? "Vérification…" : !status.configured
    ? status.local ? "Configurer la clé" : "Installer le studio" : editing ? "Retoucher" : "Créer";
  const valid = !!prompt.trim() && prompt.length <= 4000 && (!editing || !!photo);
  const dimensions = editing && photo ? photo.edit.width + " × " + photo.edit.height + " px" : "1 MP";
  const close = () => open(null);
  const placeholder = editing ? "Que veux-tu modifier ?" : tool === "video" ? "Décris le mouvement et la scène…"
    : tool === "mesh" ? "Décris ton objet…" : space === "anime" ? "Décris ton dessin…" : "Décris ton image…";

  function switchTo(next: Scenario, nextTool: Tool) {
    if (busy || (space === next && tool === nextTool)) return;
    setPhoto(undefined);
    setError("");
    setShowOutput(false);
    setSpace(next);
    setTools(prev => ({ ...prev, [next]: nextTool }));
    close();
  }

  function chooseModel(value: string) {
    setIds(prev => ({ ...prev, [slot]: value }));
    setError("");
  }

  function applyStyle(text: string) {
    update(prompt.trimEnd() + (prompt.trim() ? "\n" : "") + text);
    close();
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(field.current.value.length, field.current.value.length);
    });
  }

  async function refresh() {
    try {
      const response = await fetch("/api/generate", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setStatus({ ...await response.json(), ready: true });
    } catch { setStatus({ ready: true, configured: false, local: false }); }
  }

  useEffect(() => {
    void refresh();
    try {
      const saved = JSON.parse(sessionStorage.getItem(savedDrafts) || "null");
      if (saved && typeof saved === "object") {
        const restored = Object.fromEntries(Object.keys(initialPrompts).map(k =>
          [k, typeof saved[k] === "string" ? saved[k] : ""]));
        setDrafts(restored);
      }
    } catch { /* Storage is optional. */ }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(savedDrafts, JSON.stringify(drafts)); } catch { /* Keep working in memory. */ }
  }, [drafts, restored]);
  useEffect(() => {
    const urls = objectUrls.current;
    return () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear(); };
  }, []);
  useEffect(() => {
    if (displayed) preview.current?.scrollIntoView({ block: "nearest" });
  }, [displayed, current]);

  async function generate() {
    if (local(tool) || !adapter || lock.current || modal !== "confirm" || price === undefined || !status.configured || !valid) return;
    lock.current = true;
    setBusy(true);
    setError("");
    close();
    try {
      const response = await fetch("/api/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: card.id, scenario: space, prompt, settings, confirmedUsdMills: price,
          ...(editing && photo && { edit: photo.edit }) }),
      });
      if (!response.ok) {
        const data = await response.json();
        if (response.status === 503) void refresh();
        if (typeof data.error !== "string") throw new Error();
        setError(data.error);
        return;
      }
      if (response.headers.get("content-type") !== "image/png") throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const check = new Image();
      check.src = url;
      try { await check.decode(); } catch { URL.revokeObjectURL(url); throw new Error(); }
      setShowOutput(true);
      if (current) {
        objectUrls.current.delete(current.url);
        URL.revokeObjectURL(current.url);
      }
      objectUrls.current.add(url);
      setResults(prev => ({ ...prev, [slot]: { url, title: [card.name, choices, dimensions].join(" · ") } }));
    } catch {
      setError("Réponse interrompue ou illisible. Vérifie ton historique BFL avant de renvoyer.");
    } finally { setBusy(false); lock.current = false; }
  }

  const modelSelect = <select id="model" aria-label="Modèle" value={selected.key}
    disabled={busy} onChange={e => chooseModel(e.target.value)}>
    {variants.map(v => <option key={v.key} value={v.key}>
      {v.name}{v.card.adapter ? " · " + money(estimate(v.card, { ...settings, mode: v.mode.value }, editing)!) : " · brouillon"}
    </option>)}
  </select>;

  return <>
    <header>
      <div className="wordmark"><img alt="" src="/brand/uttu-mark-h56@2x.webp" /><h1>U<b>*</b>TTU <span>Studio</span></h1></div>
      <nav aria-label="Espaces">{(Object.keys(spaces) as Scenario[]).map(s =>
        <button key={s} disabled={busy} aria-pressed={space === s} onClick={() => switchTo(s, tools[s])}>{spaces[s].label}</button>)}</nav>
      <button className="settings square" aria-label="Réglages" title="Réglages" onClick={() => open("settings")}><Icon name="sliders" /></button>
    </header>
    <main data-space={space} data-ready={status.ready} data-editing={editing} data-tool={tool} data-output={!!displayed}>
      <div className="workspace">
        <h2>Que veux-tu faire ?</h2>
        <div className="toolstrip" role="group" aria-label="Outils">
          {spaces[space].tools.map(t => <button key={t} disabled={busy} aria-pressed={tool === t} onClick={() => switchTo(space, t)}>
            <Icon name={t} />{space === "anime" && t === "image" ? "Dessin" : labels[t]}
          </button>)}
        </div>
        {local(tool) ? <LocalTools key={space + tool} tool={tool} /> : <>
          {editing && current && <div className="row edit-nav">
            <button disabled={busy} onClick={() => setShowOutput(!showOutput)}>{showOutput ? "Voir la photo" : "Voir le rendu"}</button>
          </div>}
          {editing && <div hidden={!!displayed}><Retouch disabled={busy} onChange={setPhoto} /></div>}
          {displayed && current && <div ref={preview} className="stage result">
            <button className="picture" aria-label="Agrandir l’image" onClick={() => open("image")}>
              <img src={current.url} alt={current.title} />
            </button>
            <span>{current.title}</span>
            <a className="overlay download" href={current.url} download="uttu-flux-3-1.png" aria-label="Télécharger le PNG" title="Télécharger le PNG">
              <Icon name="save" />
            </a>
          </div>}
          <div className="composer">
            {adapter && prompt.trim() && !status.configured && <Copy value={prompt} label="Copier le texte" />}
            <textarea ref={field} id="prompt" aria-label={editing ? "Modification souhaitée" : "Description"}
              disabled={busy} value={prompt} rows={3} placeholder={placeholder}
              onChange={e => { update(e.target.value); setError(""); }} />
            <div className="tools">
              <label className="picker model-name"><span>{selected.name}</span><Icon name="down" />{modelSelect}</label>
              {adapter && !editing && <label className="picker"><span>{format}</span><Icon name="down" />
                <select aria-label="Format" value={format} disabled={busy} onChange={e => setFormat(e.target.value)}>
                  {flux.adapter.controls[1].options.map(o => <option key={o.value}>{o.label}</option>)}
                </select>
              </label>}
              <button className="style-button" disabled={busy} onClick={() => open("style")}><Icon name="style" />Style</button>
              {adapter ? <button className="primary" disabled={!status.ready || busy || (status.configured && !valid)}
                onClick={() => open(status.configured ? "confirm" : "guide")}>{action}{!busy && <Icon name="arrow" />}</button>
                : <Copy key={slot} value={prompt} primary label="Copier le texte" />}
            </div>
          </div>
          <div className="status" role="status">
            {adapter && price !== undefined
              ? <><span>{card.provider} · {money(price)} estimés</span>
                {status.ready && !status.configured && <span>{status.local ? "Clé BFL requise" : "Rendu sur ordinateur avec clé BFL"}</span>}</>
              : <span>Brouillon uniquement · {card.name} non connecté</span>}
          </div>
          {prompt.length > 4000 && <p role="alert" className="warn">Raccourcis le texte de {prompt.length - 4000} caractères.</p>}
          {error && <p className="warn" role="alert">{error}</p>}
          {busy && <p role="status">Garde cet onglet ouvert pendant le rendu.</p>}
        </>}
      </div>
    </main>
    {modal === "style" && !local(tool) && <Modal title="Style" close={close}>
      <StyleChoices groups={styleGroups(space, tool)} apply={applyStyle} />
    </Modal>}
    {modal === "settings" && <Modal title="Réglages" close={close}>
      <div className="panel">
        {local(tool) ? <p>Les images restent sur cet appareil. Cet outil fonctionne sans modèle ni clé.</p> : <>
          <h3>{selected.name}</h3>
          <div className="row source"><a href={card.source} target="_blank" rel="noreferrer">{card.provider} <Icon name="arrow" /></a><span>{card.access}</span></div>
          {adapter && price !== undefined ? <>
            <p className="detail">{editing ? "Format de la photo de travail · 1 MP maximum" : card.detail}</p>
            <div className="cost">
              <div className="row"><a target="_blank" href={adapter.pricing} rel="noreferrer">Estimation <Icon name="arrow" /></a><strong>{money(price)}</strong></div>
              <p>1 image · facturée par {card.provider}</p>
            </div>
          </> : <div className="planned">
            <h3>Brouillon uniquement</h3><p>{card.detail}</p>
            <p>Tu peux copier ton texte. Ce modèle n’est pas encore connecté.</p>
          </div>}
          <details className="native-tools" key={card.id}>
            <summary>{adapter ? "Outils de BFL" : "Préparer les entrées"}</summary>
            {guides.map(item => <div key={item.name}>
              <a href={item.source} target="_blank" rel="noreferrer">{item.name} <Icon name="arrow" /></a>
              <p>{item.inputs}</p>
            </div>)}
          </details>
        </>}
        <button className="guide-link" onClick={() => open("guide")}><Icon name="link" />Installation, clé et Hermes <Icon name="arrow" /></button>
        <button className="primary" onClick={close}>Terminé</button>
      </div>
    </Modal>}
    {modal === "guide" && <Modal title="Créer sur mon ordinateur" close={close}><Guide {...status} refresh={refresh} /></Modal>}
    {modal === "image" && current && <Modal title={current.title} close={close} large><img className="zoom" src={current.url} alt={current.title} /></Modal>}
    {modal === "confirm" && valid && price !== undefined && <Modal title={editing ? "Confirmer la retouche" : "Confirmer une image"} close={close}>
      <div className="row confirm-model"><p>{card.name} · {choices} · {dimensions} · PNG</p>
        <button className="quiet" onClick={close}>Modifier</button></div>
      {editing && photo && <div className="review-image">
        <img src={photo.preview} alt="Photo entière à envoyer" />
        {photo.overlay && <img src={photo.overlay} alt="Zone à modifier" />}
      </div>}
      <pre className="review">{prompt}</pre>
      <p>{card.provider} reçoit {editing ? "la photo entière" + (photo?.overlay ? ", le masque de la zone orange," : ", sans masque,") : "uniquement"} le texte et les réglages. Prix estimé pour une image.</p>
      {current && <p>Télécharge ton rendu précédent avant de le remplacer.</p>}
      <div className="actions"><button onClick={close}>Annuler</button>
        <button className="primary" onClick={generate}>Confirmer · {money(price)}</button></div>
    </Modal>}
  </>;
}

function StyleChoices({ groups, apply }: { groups: Record<string, string[]>; apply: (text: string) => void }) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const text = Object.values(chosen).filter(Boolean).join(", ");
  return <div className="styles">
    {Object.entries(groups).map(([group, values]) => <fieldset key={group}><legend>{group}</legend>
      <div>{values.map(v => <button key={v} aria-pressed={chosen[group] === v}
        onClick={() => setChosen({ ...chosen, [group]: chosen[group] === v ? "" : v })}>{v}</button>)}</div>
    </fieldset>)}
    <button className="primary" disabled={!text} onClick={() => apply(text + ".")}>Ajouter au texte</button>
  </div>;
}
