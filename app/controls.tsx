import { useEffect, useRef, useState, type ReactNode } from "react";
import { examples, spaces, type Example } from "./directions";
import type { Scenario } from "../registry/selection";

const lines = {
  "Cadrage": "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8z",
  "Optique": "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M10 11l1-1",
  "Lumière": "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  "Retouche": "m10 13 9-10 2 2-10 10M4 16q1-5 6-2t-1 6H2q2-1 2-4Z",
  "Trait": "M2 19q4-12 6-9t0 8q2-6 6-4M12 10l7-8 3 3-8 7-4 1z",
  "Palette": "M21 11a9 9 0 1 0-12 10q5 1 4-3t4-3q4 0 4-4Z M7 11h1m2-4h1m4 1h1",
  "Expression": "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 15q4 4 8 0M8 9v1m8-1v1",
  "Mouvement": "M2 7h7m-8 5h6m-5 5h7M22 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0",
  "Forme": "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10",
  "Matière": "M3 3h18v18H3z M3 9l6-6m-6 12L15 3M3 21 21 3M9 21 21 9m-6 12 6-6",
  "Finition": "m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 2v6m-3-3h6m-4 12v4m-2-2h4",
  "Vues": "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  play: "M7 4v16l12-8Z",
  back: "M20 12H4l6-6m-6 6 6 6",
  photo: "M3 4h18v16H3z M3 17l6-6 5 4 2-2 5 5M15 8h1",
  undo: "M9 5 3 11l6 6M3 11h11q7 0 7 8",
  book: "M12 6v15M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2z",
  search: "M18 10A7.5 7.5 0 1 1 3 10a7.5 7.5 0 1 1 15 0 M16 16l5 5",
  sliders: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  link: "M9 8H6a4 4 0 1 0 0 8h3m6 0h3a4 4 0 0 0 0-8h-3M8 12h8",
  plus: "M4 12h16M12 4v16", close: "M5 5l14 14M19 5 5 19",
  copy: "M9 9h11v12H9z M15 5V3H4v12h1",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  check: "M4 12l5 5L20 6",
  save: "M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5",
};

export function Icon({ name }: { name: keyof typeof lines }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65"
    fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={lines[name]} /></svg>;
}

export function Modal({ title, close, children, large = false }: { title: string; close: () => void; children: ReactNode; large?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const box = ref.current!;
    box.showModal();
    return () => box.close();
  }, []);
  return <dialog ref={ref} className={large ? "large" : ""} aria-label={title} onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="sheet">
      <div className="row"><h2>{title}</h2><button className="square" aria-label="Fermer" onClick={close}><Icon name="close" /></button></div>
      {children}
    </div>
  </dialog>;
}

export function Copy({ value, label = "Copier", primary = false }: { value: string; label?: string; primary?: boolean }) {
  const [state, setState] = useState("");
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(""), 2200);
    return () => clearTimeout(timer);
  }, [state]);
  return <button className={primary ? "primary" : "quiet"} disabled={!value.trim()} onClick={async () => {
    try { await navigator.clipboard.writeText(value); setState("Copié"); }
    catch { setState("Copie manuelle"); }
  }}><Icon name={state === "Copié" ? "check" : "copy"} />{state || label}</button>;
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// This preview can only open a suggestion. It cannot supply pixels to Retouch.
export function Showcase({ space, show, disabled }: { space: Scenario; show: (item: Example) => void; disabled: boolean }) {
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  const ids = spaces[space].picks;
  const sample = examples[space].find(s => s.id === ids[index])!;
  function advance(step: number) {
    setIndex(i => (i + step + ids.length) % ids.length);
  }
  if (hidden) return <section className="empty"><button className="quiet" onClick={() => setHidden(false)}>
    <Icon name="photo" />Afficher les exemples</button></section>;
  return <section className="stage showcase" data-pick={sample.id} aria-label="Exemple illustré">
    <button className="picture" disabled={disabled} onClick={() => show(sample)} aria-label={"Découvrir l’exemple · " + sample.name}>
      <img src={sample.image} alt="" fetchPriority="high" />
    </button>
    <button className="overlay hide" aria-label="Masquer les exemples" onClick={() => setHidden(true)}><Icon name="close" /></button>
    <div className="caption">
      <button disabled={disabled} onClick={() => show(sample)}><span aria-live="polite">Exemple · {sample.name}</span></button>
      <button aria-label="Exemple précédent" onClick={() => advance(-1)}><Icon name="back" /></button>
      <button aria-label="Exemple suivant" onClick={() => advance(1)}><Icon name="arrow" /></button>
    </div>
  </section>;
}

type LibraryProps = {
  scenario: Scenario; add: (item: Example) => void; prompt: string; initial?: Example; filter?: string;
};

export function Library({ scenario, add, prompt, initial, filter }: LibraryProps) {
  const [group, setGroup] = useState(filter ?? (scenario === "anime" ? "Style" : scenario === "3d" ? "Forme" : "Cadrage"));
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(initial);
  const all = examples[scenario];
  const groups = [...new Set(all.map(s => s.group))];
  const query = norm(search.trim());
  const items = all.filter(s => query
    ? norm([s.name, s.tags, s.text, s.group].join(" ")).includes(query) : s.group === group);
  const back = useRef<HTMLButtonElement>(null);
  const selected = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (preview) back.current?.focus();
    else selected.current?.focus();
  }, [preview]);
  return <>
    {preview && <div className="preview">
      <button className="quiet" ref={back} onClick={() => setPreview(undefined)}><Icon name="back" />Tous les exemples</button>
      {preview.clip ? <video key={preview.id} controls muted playsInline loop preload="none" poster={preview.image} aria-label={preview.name}>
        <source src={preview.clip.webm} type="video/webm" /><source src={preview.clip.mp4} type="video/mp4" />
      </video> : preview.image && <img src={preview.image} alt={preview.name} />}
      <h3>{preview.name}</h3>
      <p>{preview.text}</p>
      <div className="actions"><Copy value={preview.text} />
        <button className="primary" disabled={prompt.includes(preview.text)} onClick={() => add(preview)}>
          {prompt.includes(preview.text) ? "Déjà ajouté" : "Ajouter au texte"}<Icon name="plus" /></button>
      </div>
    </div>}
    <div hidden={!!preview}>
      <label className="search"><Icon name="search" /><input type="search" aria-label="Rechercher une référence"
        placeholder="Chercher un exemple" value={search} onChange={e => setSearch(e.target.value)} /></label>
      <div className="kinds">{groups.map(g =>
        <button key={g} aria-pressed={!query && group === g} onClick={() => { setGroup(g); setSearch(""); }}>{g}</button>)}</div>
      <div className="grid" key={group + search}>
        {items.map(s => <button key={s.id} className="tile" aria-label={"Aperçu · " + s.name}
          onClick={e => { selected.current = e.currentTarget; setPreview(s); }}>
          {s.image && <span><img src={s.image} alt="" loading="lazy" />
            {s.clip && <i><Icon name="play" /></i>}</span>}
          {s.name}{prompt.includes(s.text) && <small>Déjà ajouté</small>}{!s.image && <p>{s.text}</p>}
          {query && <small>{s.group}</small>}
        </button>)}
        {!items.length && <p>Aucun résultat. Essaie un autre terme ou sélectionne une catégorie.</p>}
      </div>
    </div>
  </>;
}

export function Guide({ local, configured, refresh }: {local: boolean; configured: boolean; refresh: () => void}) {
  const [agent, setAgent] = useState(false);
  const clone = "git clone --branch docs/sovereign-native-first https://github.com/eNudimmud/U-TTU-Studio.git\ncd U-TTU-Studio\nnpm ci\nnpm run dev";
  const hermes = "hermes mcp add bfl --url https://mcp.bfl.ai --auth oauth\nhermes mcp list";
  const inspect = "Utilise uniquement studio_models_list et studio_tools_list du MCP BFL. Liste les outils disponibles, les fichiers requis, les réglages, les limites et le prix en crédits Studio. Aucun téléversement, aucune génération, aucun appel à studio_tools_run. Si une information manque, signale-le.";
  return <div className="guide">
    <p>{local ? "La clé reste sur ton ordinateur." : "Tu peux préparer ton projet ici. Pour créer une image, installe le studio sur ton ordinateur."} Les rendus sont facturés par le fournisseur.</p>
    <details><summary>Installer sur mon ordinateur</summary>
      <p>Installe <a href="https://nodejs.org/" target="_blank" rel="noreferrer">Node.js 24</a> et Git. Dans un terminal, exécute ces commandes.</p>
      <pre>{clone}</pre><Copy value={clone} label="Copier les commandes" />
      <p>Ouvre <a href="http://127.0.0.1:3000" target="_blank" rel="noreferrer">127.0.0.1:3000</a> sur cette machine. Garde ce serveur privé.</p>
    </details>
    <div className="segments"><button aria-pressed={!agent} onClick={() => setAgent(false)}>Clé directe</button>
      <button aria-pressed={agent} onClick={() => setAgent(true)}>Hermes MCP</button></div>
    {agent ? <>
      <h3>Relier ton agent à BFL</h3>
      <p>Avec <a href="https://hermesagent.com/docs/user-guide/features/mcp" target="_blank" rel="noreferrer">Hermes installé</a>, ajoute le <a href="https://docs.bfl.ai/api_integration/mcp_integration" target="_blank" rel="noreferrer">serveur officiel BFL</a> et autorise la connexion dans le navigateur.</p>
      <pre>{hermes}</pre><Copy value={hermes} label="Copier les commandes" />
      <h3>Découvrir les outils sans lancer de rendu</h3>
      <pre>{inspect}</pre><Copy value={inspect} label="Copier la consigne" />
      <p>La session de l’agent est indépendante. Pour lancer depuis ce panneau, utilise l’onglet Clé directe.</p>
    </> : <>
      <h3>Créer avec FLUX 3.1</h3>
      <ol><li>Crée une <a href="https://dashboard.bfl.ai/" target="_blank" rel="noreferrer">clé API chez Black Forest Labs <Icon name="arrow" /></a>.</li>
        <li>Dans le dossier du studio, ajoute cette ligne au fichier <code>.env.local</code> en remplaçant la valeur. Garde la clé sur ta machine.
        <pre>BFL_API_KEY=ta_clé_privée</pre></li>
        <li>Arrête le serveur avec Ctrl+C puis relance <code>npm run dev</code>. Reviens ici et vérifie la configuration.</li>
        <li>Décris ton plan et vérifie l’envoi avant de confirmer. En retouche, la photo entière et le masque éventuel accompagnent le texte et les réglages. Télécharge le résultat avant de quitter.</li></ol>
      <button className="primary" onClick={refresh}>Vérifier la configuration</button>
      <p role="status">{configured ? "Clé détectée. L’accès reste à vérifier lors de l’envoi." : local ? "Aucune clé détectée sur le serveur local." : "L’envoi est réservé à ton installation locale."}</p>
    </>}
    <p className="support">Studio gratuit, sans compte · <a href="https://enudimmud.github.io/helvetic-vault/fr/" target="_blank" rel="noreferrer">Aide de HelveticVault</a></p>
  </div>;
}
