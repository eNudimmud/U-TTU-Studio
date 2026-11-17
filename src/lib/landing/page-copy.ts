// Landing sections. English is the source. A price, when one is named, says it is estimated.
// The studio itself is not described here beyond what a visitor can open today.

export type LandingLocale = "en" | "fr" | "de" | "es";

export interface LandingCopy {
  readGuide: string;
  heroLead: string;
  looksEyebrow: string;
  looksTitle: string;
  looksLead: string;
  libraryEyebrow: string;
  libraryTitle: string;
  libraryBody: string;
  libraryGo: string;
  onlyTitle: string;
  onlyLead: string;
  scoutTitle: string;
  scoutBody: string;
  scoutLink: string;
  uttuTitle: string;
  uttuBody: string;
  uttuCost: string;
  uttuLink: string;
  swTitle: string;
  alphaWord: string;
  swBody: string;
  swLink: string;
  endTitle: string;
  trust: string[];
}

const en: LandingCopy = {
  readGuide: "Read the Guide",
  heroLead: "Use the tools one at a time, or tell the whole story in StoryWeave. Cinema and Anime share one studio. Only the models change: live action or animation.",
  looksEyebrow: "Cinema and Anime",
  looksTitle: "Two looks, one studio.",
  looksLead: "Cinema and Anime sit side by side in the studio. Choosing one starts no render.",
  libraryEyebrow: "Prompt library",
  libraryTitle: "A style, not a new scene.",
  libraryBody: "Style treatments for a material, a mood or a reference. Copy one, or add it in the bar. The scene you wrote stays. Nothing is sent to render.",
  libraryGo: "Open the prompt library",
  onlyTitle: "A real place, before the render.",
  onlyLead: "Scouting runs in the browser. The render comes after, with its quote, when you confirm.",
  scoutTitle: "Scout a location.",
  scoutBody: "A real place becomes your set: a 3D view, plus street photos. OpenStreetMap, and the real roofs in Switzerland.",
  scoutLink: "Scout a location",
  uttuTitle: "Uttu knows the tools.",
  uttuBody: "She knows what each tool does and what it costs, and suggests the next step. You launch it. Closed until you call her; she never covers your work.",
  uttuCost: "≈ 0.2 credits estimated per message at most",
  uttuLink: "How Uttu helps · Guide",
  swTitle: "StoryWeave",
  alphaWord: "Alpha",
  swBody: "Talk with Uttu. A panel for each character, place and scene, and a four-track timeline.",
  swLink: "Open StoryWeave",
  endTitle: "Come in, and shoot your first shot.",
  trust: ["Open source, MIT licence", "Sign in with Comfy, or paste a key. We keep neither", "Nothing runs without your OK"],
};

function tr(base: LandingCopy, patch: Partial<LandingCopy>): LandingCopy {
  return { ...base, ...patch };
}


const fr = tr(en, {
  readGuide: "Lire le guide",
  heroLead: "Utilise les outils un par un, ou raconte toute l’histoire dans StoryWeave. Le cinéma et l’anime partagent un studio. Seuls les modèles changent : prise de vues réelles ou animation.",
  looksEyebrow: "Cinéma et Anime",
  looksTitle: "Deux regards, un studio.",
  looksLead: "Le cinéma et l’anime restent côte à côte dans le studio. Choisir l’un ne lance aucun rendu.",
  libraryEyebrow: "Promptothèque",
  libraryTitle: "Un style, pas une nouvelle scène.",
  libraryBody: "Des traitements de style pour une matière, une humeur ou une référence. Copie-en un, ou ajoute-le dans la barre. La scène que tu as écrite reste. Rien n’est envoyé au rendu.",
  libraryGo: "Ouvrir la promptothèque",
  onlyTitle: "Un vrai lieu, avant le rendu.",
  onlyLead: "Le repérage tourne dans le navigateur. Le rendu vient après, avec son devis, quand tu confirmes.",
  scoutTitle: "Repérer un lieu.",
  scoutBody: "Un vrai lieu devient ton décor : une vue 3D, plus des photos de rue. OpenStreetMap, et les vrais toits en Suisse.",
  scoutLink: "Repérer un lieu",
  uttuTitle: "Uttu connaît les outils.",
  uttuBody: "Elle sait ce que fait chaque outil et ce qu’il coûte, et propose l’étape suivante. Tu lances. Fermée tant que tu ne l’appelles pas ; elle ne couvre jamais ton travail.",
  uttuCost: "≈ 0,2 crédit estimé par message au plus",
  uttuLink: "Comment Uttu aide · Guide",
  swBody: "Parle avec Uttu. Un panneau par personnage, lieu et scène, et une timeline à quatre pistes.",
  swLink: "Ouvrir StoryWeave",
  endTitle: "Entre, et tourne ton premier plan.",
  trust: ["Open source, licence MIT", "Connexion Comfy, ou une clé collée. Nous ne gardons ni l’une ni l’autre", "Rien ne part sans ton accord"],
});

const de = tr(en, {
  readGuide: "Guide lesen",
  heroLead: "Nutze die Werkzeuge einzeln, oder erzähl die ganze Geschichte in StoryWeave. Kino und Anime teilen ein Studio. Nur die Modelle ändern sich: Realfilm oder Animation.",
  looksEyebrow: "Kino und Anime",
  looksTitle: "Zwei Blicke, ein Studio.",
  looksLead: "Kino und Anime stehen im Studio nebeneinander. Die Wahl startet kein Rendering.",
  libraryEyebrow: "Promptothek",
  libraryTitle: "Ein Stil, keine neue Szene.",
  libraryBody: "Stilbehandlungen für ein Material, eine Stimmung oder eine Referenz. Kopiere eine, oder füge sie in der Leiste hinzu. Die Szene, die du geschrieben hast, bleibt. Nichts geht in den Render.",
  libraryGo: "Promptothek öffnen",
  onlyTitle: "Ein echter Ort, vor dem Render.",
  onlyLead: "Die Erkundung läuft im Browser. Der Render kommt danach, mit seinem Angebot, wenn du bestätigst.",
  scoutTitle: "Einen Ort erkunden.",
  scoutBody: "Ein echter Ort wird deine Kulisse: eine 3D-Ansicht, plus Straßenfotos. OpenStreetMap, und die echten Dächer in der Schweiz.",
  scoutLink: "Einen Ort erkunden",
  uttuTitle: "Uttu kennt die Werkzeuge.",
  uttuBody: "Sie weiß, was jedes Werkzeug tut und was es kostet, und schlägt den nächsten Schritt vor. Du startest ihn. Geschlossen, bis du sie rufst; sie verdeckt nie deine Arbeit.",
  uttuCost: "≈ 0,2 Credits geschätzt je Nachricht höchstens",
  uttuLink: "Wie Uttu hilft · Guide",
  swBody: "Sprich mit Uttu. Ein Panel je Figur, Ort und Szene, und eine Timeline mit vier Spuren.",
  swLink: "StoryWeave öffnen",
  endTitle: "Komm rein und dreh deine erste Einstellung.",
  trust: ["Open Source, MIT-Lizenz", "Mit Comfy anmelden, oder einen Schlüssel einfügen. Wir behalten keins von beiden", "Nichts läuft ohne dein OK"],
});

const es = tr(en, {
  readGuide: "Leer la guía",
  heroLead: "Usa las herramientas una a una, o cuenta toda la historia en StoryWeave. Cine y anime comparten un estudio. Solo cambian los modelos: imagen real o animación.",
  looksEyebrow: "Cine y Anime",
  looksTitle: "Dos miradas, un estudio.",
  looksLead: "Cine y anime quedan juntos en el estudio. Elegir uno no lanza ningún render.",
  libraryEyebrow: "Promptoteca",
  libraryTitle: "Un estilo, no una escena nueva.",
  libraryBody: "Tratamientos de estilo para una materia, un ánimo o una referencia. Copia uno, o añádelo en la barra. La escena que escribiste se queda. Nada se envía a renderizar.",
  libraryGo: "Abrir la promptoteca",
  onlyTitle: "Un lugar real, antes del render.",
  onlyLead: "La localización corre en el navegador. El render llega después, con su presupuesto, cuando confirmas.",
  scoutTitle: "Localizar un lugar.",
  scoutBody: "Un lugar real se vuelve tu decorado: una vista 3D, más fotos de calle. OpenStreetMap, y los tejados reales en Suiza.",
  scoutLink: "Localizar un lugar",
  uttuTitle: "Uttu conoce las herramientas.",
  uttuBody: "Sabe qué hace cada herramienta y cuánto cuesta, y propone el paso siguiente. Tú lo lanzas. Cerrada hasta que la llamas; nunca tapa tu trabajo.",
  uttuCost: "≈ 0,2 créditos estimados por mensaje como máximo",
  uttuLink: "Cómo ayuda Uttu · Guía",
  swBody: "Habla con Uttu. Un panel por personaje, lugar y escena, y una línea de tiempo de cuatro pistas.",
  swLink: "Abrir StoryWeave",
  endTitle: "Entra y rueda tu primer plano.",
  trust: ["Código abierto, licencia MIT", "Entra con Comfy, o pega una clave. No guardamos ninguna", "Nada corre sin tu OK"],
});

export const LANDING: Record<LandingLocale, LandingCopy> = { en, fr, de, es };

export function landingCopy(locale: string): LandingCopy {
  return LANDING[(locale as LandingLocale)] ?? en;
}
