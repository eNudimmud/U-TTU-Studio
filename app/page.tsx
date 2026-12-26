"use client";

import { useEffect, useRef, useState } from "react";
import { estimate, selection, shortlist, type Scenario } from "../registry/selection";
import { Copy, Guide, Icon, Library, Modal, type Example } from "./controls";

const spaces = {
  cinema: { label: "Cinéma", image: "/studio/cinema-hero-1280.avif", name: "Dernier départ",
    prompt: "À la tombée de la nuit, une femme en veste rouge court sur les quais du Léman, une valise à la main. Les guirlandes du café se reflètent sur les pavés humides. Lumière ambrée, grain argentique discret." },
  anime: { label: "Anime", image: "/studio/anime-hero-1280.avif", name: "À flanc de colline",
    prompt: "Un cycliste en veste rouge traverse une ville portuaire à l’heure bleue. Les lumières du port scintillent sous une pluie fine. Décor peint à la main." },
  "3d": { label: "3D", image: "/exemples/vignettes/views-to-mesh@2x.webp", name: "Lanterne d’atelier",
    prompt: "Une lanterne à facettes, cadre métallique noir, verre ambré translucide, anse hexagonale. Objet isolé, vue de trois quarts." },
};
const initialIds = { cinema: "flux31", anime: "seedream", "3d": "meshy" };
const initialPrompts = { cinema: spaces.cinema.prompt, anime: spaces.anime.prompt, "3d": spaces["3d"].prompt };
const money = (mills: number) => (mills / 1000).toFixed(3).replace(".", ",") + " USD";

export default function Studio() {
  const [space, setSpace] = useState<Scenario>("cinema");
  const [ids, setIds] = useState(initialIds);
  const [drafts, setDrafts] = useState(initialPrompts);
  const [overrides, setOverrides] = useState<Record<string, Record<string, string>>>({});
  const [modal, open] = useState<"guide" | "confirm" | "library" | "image" | null>(null);
  const [sample, setSample] = useState<Example>();
  const [result, setResult] = useState<{ url: string; space: Scenario; title: string }>();
  const [showResult, setShowResult] = useState(false);
  const [status, setStatus] = useState({ configured: false, local: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const preview = useRef<HTMLDivElement>(null);

  const cards = shortlist(space);
  const card = selection(space, ids[space])!;
  const adapter = card.adapter;
  const settings = overrides[card.id] ?? Object.fromEntries(adapter?.controls.map(c => [c.key, c.options[0].value]) ?? []);
  const price = estimate(card, settings);
  const choices = adapter?.controls.map(c => c.options.find(o => o.value === settings[c.key])?.label).join(" · ");
  const prompt = drafts[space];
  const update = (text: string) => setDrafts(current => ({ ...current, [space]: text }));
  const current = result?.space === space ? result : undefined;
  const rendered = showResult && current;
  const scene = sample ?? spaces[space];
  const image = rendered ? current.url : scene.image;
  const caption = rendered ? current.title : scene.name;

  async function refresh() {
    try {
      const response = await fetch("/api/generate", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setStatus(await response.json());
    } catch { setStatus({ configured: false, local: false }); }
  }

  useEffect(() => {
    void refresh();
    try {
      const saved = JSON.parse(sessionStorage.getItem("uttu.v1.drafts") || "null");
      if (saved && Object.keys(spaces).every(k => typeof saved[k] === "string")) setDrafts(saved);
    } catch { /* Storage is optional. */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem("uttu.v1.drafts", JSON.stringify(drafts)); } catch { /* Keep working in memory. */ }
  }, [drafts]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  function add(item: Example) {
    if (!prompt.includes(item.text)) update([prompt.trim(), item.text].filter(Boolean).join("\n"));
    setSample(item);
    setShowResult(false);
    open(null);
  }

  async function generate() {
    if (lock.current || modal !== "confirm" || price === undefined || !status.configured || !prompt.trim()) return;
    lock.current = true;
    setBusy(true);
    setError("");
    open(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: card.id, scenario: space, prompt, settings, confirmedUsdMills: price }),
      });
      if (!response.ok) {
        const data = await response.json();
        if (response.status === 503) void refresh();
        if (typeof data.error !== "string") throw new Error();
        setError(data.error);
        return;
      }
      if (response.headers.get("content-type") !== "image/png") throw new Error();
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const check = new Image();
      check.src = url;
      try { await check.decode(); } catch { URL.revokeObjectURL(url); throw new Error(); }
      setResult({ url, space, title: card.name + " · " + choices });
      setShowResult(true);
      preview.current?.scrollIntoView({ block: "nearest" });
    } catch {
      setError("Réponse interrompue ou illisible. Vérifie ton historique BFL avant de renvoyer.");
    } finally { setBusy(false); lock.current = false; }
  }

  const library = <Library key={space} scenario={space} prompt={prompt} add={add} />;
  const close = () => open(null);
  return <>
    <header>
      <div className="wordmark"><img alt="" src="/brand/uttu-mark-h56@2x.webp" /><h1>U<b>*</b>TTU <span>Studio</span></h1></div>
      <nav aria-label="Espaces">{(Object.keys(spaces) as Scenario[]).map(s =>
        <button key={s} disabled={busy} aria-pressed={space === s} onClick={() => {
          if (space !== s) { setSpace(s); setError(""); setSample(undefined); setShowResult(result?.space === s); }
        }}><Icon name={s} />{spaces[s].label}</button>)}</nav>
      <button className="connect" onClick={() => open("guide")}><Icon name="link" />{status.configured ? "Clé détectée" : "Connexion"}</button>
    </header>
    <main>
      <aside className="library"><h2><Icon name="book" />Promptothèque</h2>{library}</aside>
      <section className="workspace">
        <div className="row scene-heading"><h2>{rendered ? "Image reçue" : caption}</h2>
          <button className="open-library" onClick={() => open("library")}><Icon name="book" />Promptothèque</button>
          <span className="scene-type">{spaces[space].label} / {space === "3d" ? "Objet" : card.medium}</span>
        </div>
        <div className="stage" ref={preview}>
          <img src={image} alt={caption} className={rendered || space === "3d" ? "contain" : ""} />
          <span className="flag">{rendered ? "Rendu · " + caption : "Exemple · référence"}</span>
          <button className="expand square" aria-label="Agrandir l’image" onClick={() => open("image")}><Icon name="frame" /></button>
        </div>
        {current && <div className="row downloads"><button onClick={() => setShowResult(!showResult)}>{rendered ? "Voir la référence" : "Voir le rendu"}</button>
          <a href={current.url} download="uttu-flux-3-1.png"><Icon name="save" />Télécharger le PNG</a></div>}
        <div className="composer">
          <div className="row"><label htmlFor="prompt">Prompt</label>
            <div className="tools"><button className="quiet" disabled={busy || !prompt} onClick={() => update("")}>Effacer</button><Copy value={prompt} /></div>
          </div>
          <textarea id="prompt" spellCheck={false} value={prompt} disabled={busy} rows={5} placeholder="Décris le plan que tu veux créer…" onChange={e => update(e.target.value)} />
          <div className="row meta"><span>{adapter ? "Envoi du texte et des réglages après confirmation." : "Brouillon dans cet onglet · aucun envoi"}</span><span className={prompt.length > 4000 ? "warn" : ""}>{prompt.length} / 4000</span></div>
        </div>
      </section>
      <aside className="panel">
        <h2><Icon name="sliders" />Génération</h2>
        <label htmlFor="model">Modèle</label>
        <select id="model" value={card.id} disabled={busy} onChange={e => {
          setIds({ ...ids, [space]: e.target.value }); setShowResult(false); setError("");
        }}>{Array.from(new Set(cards.map(c => c.medium))).map(m => <optgroup key={m} label={m}>
          {cards.filter(c => c.medium === m).map(c => <option value={c.id} key={c.id}>{c.name}{c.optional ? " · option" : ""}{c.adapter ? "" : " · fiche"}</option>)}
        </optgroup>)}</select>
        <div className="row source"><a href={card.source} target="_blank" rel="noreferrer">{card.provider} <Icon name="arrow" /></a><span>{card.access}</span></div>
        {adapter && price !== undefined ? <>
          {adapter.controls.map(c => <fieldset key={c.key} disabled={busy}><legend>{c.label}</legend>
            <div className="segments">{c.options.map(o => <button key={o.value} aria-pressed={settings[c.key] === o.value}
              onClick={() => setOverrides({ ...overrides, [card.id]: { ...settings, [c.key]: o.value } })}>{o.label}</button>)}</div>
          </fieldset>)}
          <p className="detail">{card.detail}</p>
          <div className="cost">
            <div className="row"><a target="_blank" href={adapter.pricing} rel="noreferrer">Estimation <Icon name="arrow" /></a><strong>{money(price)}</strong></div>
            <p>1 image · facturée par {card.provider}</p>
          </div>
          <button className="primary" disabled={busy || (status.configured && (!prompt.trim() || prompt.length > 4000))}
            onClick={() => open(status.configured ? "confirm" : "guide")}>
            {busy ? "Génération en cours…" : status.configured ? "Générer une image" : status.local ? "Configurer la clé" : "Installer le studio"}{!busy && <Icon name="arrow" />}
          </button>
          <p className="footnote" role="status">{busy ? "Garde cet onglet ouvert." : status.configured ? "Confirmation avant chaque envoi" : "Tu peux préparer ton prompt sans clé."}</p>
          {error && <p className="warn" role="alert">{error}</p>}
        </> : <div className="planned">
          <h3>Fiche · à connecter</h3><p>{card.detail}</p>
          <p>Tu peux préparer et copier ton prompt. La génération avec ce modèle reste à valider.</p>
          <Copy value={prompt} label="Copier le prompt" />
        </div>}
      </aside>
    </main>
    <footer><span>U*TTU Studio · Gratuit et sans compte</span><a href="https://enudimmud.github.io/helvetic-vault/fr/" target="_blank" rel="noreferrer">Déléguer l’installation à HelveticVault <Icon name="arrow" /></a></footer>
    {modal === "guide" && <Modal title="Installation et connexion" close={close}><Guide {...status} refresh={refresh} /></Modal>}
    {modal === "image" && <Modal title={caption} close={close} large><img className="zoom" src={image} alt={caption} /></Modal>}
    {modal === "library" && <Modal title="Promptothèque" close={close}>{library}</Modal>}
    {modal === "confirm" && price !== undefined && <Modal title="Confirmer une image" close={close}>
      <p>Envoi direct à {card.provider} · {card.name} · {choices} · 1 MP · PNG</p>
      <pre className="review">{prompt}</pre>
      <p>Le texte ci-dessus et les réglages quittent ta machine. Le prix affiché est une estimation. Le fournisseur facture le rendu selon ton compte. La référence visuelle reste ici.</p>
      {current && <p>Télécharge ton rendu précédent avant de le remplacer.</p>}
      <div className="actions"><button onClick={close}>Annuler</button>
        <button className="primary" onClick={generate}>Confirmer · {money(price)}</button></div>
    </Modal>}
  </>;
}
