import { useEffect, useRef, useState, type ReactNode } from "react";

const lines = {
  image: "M3 4h18v16H3z M3 17l6-6 5 4 2-2 5 5M15 8h1",
  video: "M3 6h12v12H3z M15 10l6-4v12l-6-4",
  crop: "M6 2v16h16 M2 6h16v16",
  retouch: "m10 13 9-10 2 2-10 10M4 16q1-5 6-2t-1 6H2q2-1 2-4Z",
  mesh: "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10",
  palette: "M21 11a9 9 0 1 0-12 10q5 1 4-3t4-3q4 0 4-4Z M7 11h1m2-4h1m4 1h1",
  views: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  style: "M4 20l12-12 2 2L6 22z M7 3v6M4 6h6M19 2v4M17 4h4M18 14v6M15 17h6",
  down: "M6 9l6 6 6-6",
  back: "M20 12H4l6-6m-6 6 6 6",
  photo: "M3 4h18v16H3z M3 17l6-6 5 4 2-2 5 5M15 8h1",
  undo: "M9 5 3 11l6 6M3 11h11q7 0 7 8",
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

export function Guide({ local, configured, refresh }: {local: boolean; configured: boolean; refresh: () => void}) {
  const [agent, setAgent] = useState(false);
  const clone = "git clone --branch docs/sovereign-native-first https://github.com/eNudimmud/U-TTU-Studio.git\ncd U-TTU-Studio\nnpm ci\nnpm run dev";
  const hermes = "hermes mcp add bfl --url https://mcp.bfl.ai --auth oauth\nhermes mcp list";
  const inspect = "Utilise uniquement studio_models_list et studio_tools_list du MCP BFL. Liste les outils disponibles, les fichiers requis, les réglages, les limites et le prix en crédits Studio. Aucun téléversement, aucune génération, aucun appel à studio_tools_run. Si une information manque, signale-le.";
  return <div className="guide">
    <p>{local ? "La clé reste sur ton ordinateur." : "Tu peux préparer ton projet ici. Pour créer une image, installe le studio sur ton ordinateur."} Les rendus sont facturés par le fournisseur.</p>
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
