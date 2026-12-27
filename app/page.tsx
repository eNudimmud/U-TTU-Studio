"use client";

import { useEffect, useRef, useState } from "react";
import { estimate, selection, shortlist, type Scenario } from "../registry/selection";
import { workflows } from "../registry/workflows";
import type { ModelId } from "../registry/index";
import { sourceRatio } from "../registry/edit";
import { Copy, Showcase, Guide, Icon, Library, Modal } from "./controls";
import { spaces, type Example } from "./directions";
import { Retouch, type Selection } from "./retouch";

const initialIds: Record<Scenario, ModelId> = { cinema: "flux31", anime: "seedream", "3d": "meshy" };
const initialPrompts = { cinema: "", anime: "", "3d": "", retouch: "" };
const money = (mills: number) => (mills / 1000).toFixed(3).replace(".", ",") + " USD";
const savedDrafts = "uttu.v1.free-drafts";
type Dialog = "settings" | "tools" | "guide" | "confirm" | "library" | "image" | null;

export default function Studio() {
  const [space, setSpace] = useState<Scenario>("cinema");
  const [ids, setIds] = useState(initialIds);
  const [drafts, setDrafts] = useState(initialPrompts);
  const [restored, setRestored] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, Record<string, string>>>({});
  const [modal, open] = useState<Dialog>(null);
  const [library, setLibrary] = useState<{ initial?: Example; filter?: string }>({});
  const [editing, setEditing] = useState(false);
  const [showOutput, setShowOutput] = useState(false);
  const [photo, setPhoto] = useState<Selection>();
  const [result, setResult] = useState<{ url: string; space: Scenario; title: string }>();
  const [status, setStatus] = useState({ ready: false, configured: false, local: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const preview = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const spaceInfo = spaces[space];
  const cards = shortlist(space);
  const card = selection(space, ids[space])!;
  const guides = workflows[ids[space]];
  const adapter = card.adapter;
  const base = overrides[card.id] ?? Object.fromEntries(adapter?.controls.map(c => [c.key, c.options[0].value]) ?? []);
  const settings: Record<string, string> = editing ? { ...base, aspect_ratio: sourceRatio } : base;
  const price = estimate(card, settings, editing);
  const controls = adapter?.controls.filter(c => !editing || c.key !== "aspect_ratio");
  const choices = controls?.map(c => c.options.find(o => o.value === settings[c.key])?.label).join(" · ");
  const slot = editing ? "retouch" : space;
  const prompt = drafts[slot];
  const update = (text: string) => setDrafts(current => ({ ...current, [slot]: text }));
  const current = result?.space === space ? result : undefined;
  const displayed = current && (!editing || showOutput);
  const action = busy ? "En cours…" : editing ? "Retoucher" : "Créer";
  const valid = !!prompt.trim() && prompt.length <= 4000 && (!editing || !!photo);
  const dimensions = editing && photo ? photo.edit.width + " × " + photo.edit.height + " px" : "1 MP";
  const close = () => open(null);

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
      if (saved && Object.keys(initialPrompts).every(k => typeof saved[k] === "string")) setDrafts(saved);
    } catch { /* Storage is optional. */ }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { sessionStorage.setItem(savedDrafts, JSON.stringify(drafts)); } catch { /* Keep working in memory. */ }
  }, [drafts, restored]);
  useEffect(() => {
    if (!result) return;
    preview.current?.scrollIntoView({ block: "nearest" });
    return () => URL.revokeObjectURL(result.url);
  }, [result]);

  function explore(initial?: Example, filter?: string) {
    setLibrary({ initial, filter });
    open("library");
  }

  function add(item: Example) {
    if (!prompt.includes(item.text)) update(prompt + (prompt && !prompt.endsWith("\n") ? "\n" : "") + item.text);
    close();
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(field.current.value.length, field.current.value.length);
    });
  }

  function toggleEdit() {
    close();
    setShowOutput(false);
    setEditing(!editing);
    setPhoto(undefined);
    setError("");
  }

  async function generate() {
    if (lock.current || modal !== "confirm" || price === undefined || !status.configured || !valid) return;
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
      setResult({ url, space, title: [card.name, choices, dimensions].join(" · ") });
    } catch {
      setError("Réponse interrompue ou illisible. Vérifie ton historique BFL avant de renvoyer.");
    } finally { setBusy(false); lock.current = false; }
  }

  return <>
    <header>
      <div className="wordmark"><img alt="" src="/brand/uttu-mark-h56@2x.webp" /><h1>U<b>*</b>TTU <span>Studio</span></h1></div>
      <nav aria-label="Espaces">{(Object.keys(spaces) as Scenario[]).map(s =>
        <button key={s} disabled={busy} aria-pressed={space === s} onClick={() => {
          if (space !== s) {
            setSpace(s); setError(""); setEditing(false); setPhoto(undefined); setShowOutput(false);
          }
        }}>{spaces[s].label}</button>)}</nav>
      <button className="settings square" aria-label="Réglages" title="Réglages" onClick={() => open("settings")}>
        <Icon name="sliders" />
      </button>
    </header>
    <main data-space={space} data-ready={status.ready} data-editing={editing}>
      {editing && <div className="row edit-nav">
        <button className="quiet" disabled={busy} onClick={toggleEdit}><Icon name="back" />Quitter la retouche</button>
        {current && <button disabled={busy} onClick={() => setShowOutput(!showOutput)}>{showOutput ? "Voir la photo" : "Voir le rendu"}</button>}
      </div>}
      {editing && <div hidden={!!displayed}><Retouch disabled={busy} onChange={setPhoto} /></div>}
      {displayed && current && <div ref={preview} className="stage result">
        <button className="picture" aria-label="Agrandir l’image" onClick={() => open("image")}>
          <img src={current.url} alt={current.title} />
        </button>
        <a className="overlay download" href={current.url} download="uttu-flux-3-1.png" aria-label="Télécharger le PNG" title="Télécharger le PNG">
          <Icon name="save" />
        </a>
      </div>}
      {!editing && !current && <Showcase key={space} space={space} show={explore} disabled={busy} />}
      <div className="composer">
        <textarea ref={field} id="prompt" aria-label={editing ? "Modification souhaitée" : spaceInfo.heading}
          value={prompt} disabled={busy} rows={2}
          placeholder={editing ? "Que veux-tu modifier ?" : spaceInfo.placeholder}
          onChange={e => { update(e.target.value); setError(""); }} />
        <div className="tools">
          {(!editing || !!prompt.trim()) && <button className="square" disabled={busy} aria-label="Outils" title="Outils" onClick={() => open("tools")}><Icon name="plus" /></button>}
          {!editing && <button className="open-library" disabled={busy} onClick={() => explore()}><Icon name="book" />Exemples</button>}
          {adapter ? <button className="primary" disabled={!status.ready || busy || (status.configured && !valid)}
            onClick={() => open(status.configured ? "confirm" : "guide")}>{action}{!busy && <Icon name="arrow" />}</button>
            : <Copy value={prompt} primary />}
        </div>
        {prompt.length > 4000 && <p role="alert" className="warn">Raccourcis le texte de {prompt.length - 4000} caractères.</p>}
        {error && <p className="warn" role="alert">{error}</p>}
        {busy && <p className="working" role="status">Garde cet onglet ouvert pendant le rendu.</p>}
      </div>
    </main>
    {modal === "tools" && <Modal title="Outils" close={close}>
      {!editing && <div className="directions">
        {spaceInfo.tools.map(name => <button key={name} onClick={() => {
          if (name !== "Retouche") return explore(undefined, name);
          if (!adapter?.edit) {
            open("settings");
            setError("Choisis FLUX 3.1 pour retoucher une photo.");
            return;
          }
          toggleEdit();
        }}><Icon name={name} />{name}</button>)}
      </div>}
      {!!prompt.trim() && <div className="row text-tools"><Copy value={prompt} label="Copier le texte" />
        <button className="quiet" onClick={() => { update(""); close(); requestAnimationFrame(() => field.current?.focus()); }}>Effacer le texte</button>
      </div>}
    </Modal>}
    {modal === "settings" && <Modal title="Réglages" close={close}>
      <div className="panel">
        <label htmlFor="model">Modèle</label>
        <select id="model" value={card.id} disabled={busy || editing} onChange={e => {
          setIds({ ...ids, [space]: e.target.value as ModelId }); setError("");
        }}>{Array.from(new Set(cards.map(c => c.medium))).map(m => <optgroup key={m} label={m}>
          {cards.filter(c => c.medium === m).map(c => <option value={c.id} key={c.id}>{c.name}{c.optional ? " · option" : ""}{c.adapter ? "" : " · fiche"}</option>)}
        </optgroup>)}</select>
        <div className="row source"><a href={card.source} target="_blank" rel="noreferrer">{card.provider} <Icon name="arrow" /></a><span>{card.access}</span></div>
        {adapter && price !== undefined ? <>
          {controls?.map(c => <fieldset key={c.key} disabled={busy}><legend>{c.label}</legend>
            <div className="segments">{c.options.map(o => <button key={o.value} aria-pressed={settings[c.key] === o.value}
              onClick={() => setOverrides({ ...overrides, [card.id]: { ...base, [c.key]: o.value } })}>{o.label}</button>)}</div>
          </fieldset>)}
          <p className="detail">{editing ? "Format de la photo de travail · 1 MP maximum" : card.detail}</p>
          <div className="cost">
            <div className="row"><a target="_blank" href={adapter.pricing} rel="noreferrer">Estimation <Icon name="arrow" /></a><strong>{money(price)}</strong></div>
            <p>1 image · facturée par {card.provider}</p>
          </div>
        </> : <div className="planned">
          <h3>Brouillon uniquement</h3><p>{card.detail}</p>
          <p>Tu peux copier ton texte. Ce modèle n’est pas encore connecté.</p>
        </div>}
        {error && <p className="warn" role="alert">{error}</p>}
        {!editing && <details className="native-tools" key={card.id}>
          <summary>{adapter ? "Outils de BFL" : "Préparer les entrées"}</summary>
          {guides.map(tool => <div key={tool.name}>
            <a href={tool.source} target="_blank" rel="noreferrer">{tool.name} <Icon name="arrow" /></a>
            <p>{tool.inputs}</p>
          </div>)}
        </details>}
        <button className="guide-link" onClick={() => open("guide")}><Icon name="link" />Installation, clé et Hermes <Icon name="arrow" /></button>
        <button className="primary" onClick={close}>Terminé</button>
      </div>
    </Modal>}
    {modal === "guide" && <Modal title="Créer sur mon ordinateur" close={close}><Guide {...status} refresh={refresh} /></Modal>}
    {modal === "image" && current && <Modal title={current.title} close={close} large><img className="zoom" src={current.url} alt={current.title} /></Modal>}
    {modal === "library" && <Modal title="Exemples" close={close} large>
      <Library scenario={space} prompt={prompt} add={add} {...library} />
    </Modal>}
    {modal === "confirm" && valid && price !== undefined && <Modal title={editing ? "Confirmer la retouche" : "Confirmer une image"} close={close}>
      <div className="row confirm-model"><p>{card.name} · {choices} · {dimensions} · PNG</p>
        <button className="quiet" onClick={() => open("settings")}>Modifier</button></div>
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
