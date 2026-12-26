import { useEffect, useRef, useState, type ReactNode } from "react";
import { FRAMING_CARDS } from "@/lib/sections/framing";
import { STYLE_RECIPES } from "@/lib/sections/styles";
import type { Scenario } from "../registry/selection";

const lines = {
  cinema: "M3 6h18v15H3z M3 11h18 M9 6l-4 5 M15 6l-4 5 M21 6l-4 5",
  anime: "M4 20l5-1L21 7l-4-4L5 15l-1 5Zm1-5 4 4M14 6l4 4",
  "3d": "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10",
  book: "M12 6v15M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2z",
  search: "M18 10A7.5 7.5 0 1 1 3 10a7.5 7.5 0 1 1 15 0 M16 16l5 5",
  sliders: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  frame: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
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

export function Copy({ value, label = "Copier" }: { value: string; label?: string }) {
  const [state, setState] = useState("");
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(""), 2200);
    return () => clearTimeout(timer);
  }, [state]);
  return <button className="quiet" disabled={!value} onClick={async () => {
    try { await navigator.clipboard.writeText(value); setState("Copié"); }
    catch { setState("Copie manuelle"); }
  }}><Icon name={state === "Copié" ? "check" : "copy"} />{state || label}</button>;
}

export type Example = { name: string; image: string; text: string };
const frames = FRAMING_CARDS.map(f => ({
  name: f.terms.fr, image: f.image.kind === "single" ? f.image.src : f.image.poster, text: f.prompt,
  group: f.family === "movement" ? "Mouvement" : "Cadrage",
  tags: [f.terms.en, ...f.aliases.map(a => a.terms.fr)].join(" "),
}));
const styles = STYLE_RECIPES.map(s => ({
  name: s.title, image: "/promptotheque/web/" + s.id + ".webp", text: s.palette + ". " + s.treatment,
  group: "Style", tags: [s.family, ...s.references].join(" "), section: s.section,
}));
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Library({ scenario, add, prompt }: { scenario: Scenario; add: (item: Example) => void; prompt: string }) {
  const [group, setGroup] = useState(scenario === "anime" ? "Style" : "Cadrage");
  const [search, setSearch] = useState("");
  const all = [...frames, ...styles.filter(s => s.section === scenario || scenario === "3d")];
  const items = all.filter(s => search.trim()
    ? norm([s.name, s.tags, s.text, s.group].join(" ")).includes(norm(search.trim())) : s.group === group);
  return <>
    <label className="search"><Icon name="search" /><input type="search" aria-label="Rechercher une référence"
      placeholder="Chercher une référence" value={search} onChange={e => setSearch(e.target.value)} /></label>
    <div className="kinds">{["Cadrage", "Style", "Mouvement"].map(g =>
      <button key={g} aria-pressed={!search && group === g} onClick={() => { setGroup(g); setSearch(""); }}>{g}</button>)}</div>
    <div className="grid" key={group + search}>
      {items.map(s => {
        const added = prompt.includes(s.text);
        return <button key={s.image} className="tile" title={s.text} aria-label={(added ? "Déjà ajouté · " : "Ajouter · ") + s.name}
          onClick={() => add(s)}><span><img src={s.image} alt="" loading="lazy" />
          <i><Icon name={added ? "check" : "plus"} /></i></span>{s.name}</button>;
      })}
      {!items.length && <p>Aucune référence trouvée. Essaie « plan » ou « 35mm ».</p>}
    </div>
  </>;
}

export function Guide({ local, configured, refresh }: {local: boolean; configured: boolean; refresh: () => void}) {
  const [agent, setAgent] = useState(false);
  const clone = "git clone --branch docs/sovereign-native-first https://github.com/eNudimmud/U-TTU-Studio.git\ncd U-TTU-Studio\nnpm ci\nnpm run dev";
  const hermes = "hermes mcp add bfl --url https://mcp.bfl.ai --auth oauth\nhermes mcp list";
  return <div className="guide">
    <p>U*TTU Studio est gratuit et sans compte. Les rendus en ligne sont facturés par le fournisseur.</p>
    <details open={!local}><summary>Installer sur mon ordinateur</summary>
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
      <p>Demande à Hermes de lister les modèles avec <code>studio_models_list</code> sans lancer de rendu. Vérifie le compte et les crédits BFL Studio avant chaque commande.</p>
      <p>La session de l’agent est indépendante. Pour lancer depuis ce panneau, utilise l’onglet Clé directe.</p>
    </> : <>
      <h3>Créer avec FLUX 3.1</h3>
      <ol><li>Crée une <a href="https://dashboard.bfl.ai/" target="_blank" rel="noreferrer">clé API chez Black Forest Labs <Icon name="arrow" /></a>.</li>
        <li>Dans le dossier du studio, ajoute cette ligne au fichier <code>.env.local</code> en remplaçant la valeur. Garde la clé sur ta machine.
        <pre>BFL_API_KEY=ta_clé_privée</pre></li>
        <li>Arrête le serveur avec Ctrl+C puis relance <code>npm run dev</code>. Reviens ici et vérifie la configuration.</li>
        <li>Ajoute un cadrage au prompt et confirme une image. Seuls ton texte et tes réglages partent chez BFL. Télécharge ton image avant de quitter.</li></ol>
      <button className="primary" onClick={refresh}>Vérifier la configuration</button>
      <p role="status">{configured ? "Clé détectée. L’accès reste à vérifier lors de l’envoi." : local ? "Aucune clé détectée sur le serveur local." : "L’envoi est réservé à ton installation locale."}</p>
    </>}
  </div>;
}
