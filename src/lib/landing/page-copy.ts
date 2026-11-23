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
  heroLead: "Open a tool, or tell the whole story in StoryWeave. Cinema and Anime need a Comfy Cloud subscription.",
  looksEyebrow: "Subscription universes",
  looksTitle: "Cinema and Anime, with a Cloud subscription.",
  looksLead: "They stay in the studio, behind a subscription check. Choosing one starts no render.",
  libraryEyebrow: "Prompt library",
  libraryTitle: "A style, not a new scene.",
  libraryBody: "Style treatments for a material, a mood or a reference. Copy one into a tool. Nothing is sent to render.",
  libraryGo: "Open the prompt library",
  onlyTitle: "A real place, before the render.",
  onlyLead: "Scouting runs in the browser. The render comes after, with its quote, when you confirm.",
  scoutTitle: "Scout a location.",
  scoutBody: "A real place becomes your set: a 3D view, plus street photos. OpenStreetMap, and the real roofs in Switzerland.",
  scoutLink: "Scout a location",
  uttuTitle: "Uttu knows the tools.",
  uttuBody: "She knows what each tool does and what it costs, and suggests the next step. You launch it. Closed until you call her; she never covers your work.",
  uttuCost: "≈ 0.4 credits estimated per message at most",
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
  heroLead: "Ouvre un outil, ou raconte toute l’histoire dans StoryWeave. Le cinéma et l’anime demandent un abonnement Comfy Cloud.",
  looksEyebrow: "Univers d’abonnement",
  looksTitle: "Cinéma et Anime, avec un abonnement Cloud.",
  looksLead: "Ils restent dans le studio, derrière une vérification d’abonnement. Choisir l’un ne lance aucun rendu.",
  libraryEyebrow: "Promptothèque",
  libraryTitle: "Un style, pas une nouvelle scène.",
  libraryBody: "Des traitements de style pour une matière, une humeur ou une référence. Copie-en un dans un outil. Rien n’est envoyé au rendu.",
  libraryGo: "Ouvrir la promptothèque",
  onlyTitle: "Un vrai lieu, avant le rendu.",
  onlyLead: "Le repérage tourne dans le navigateur. Le rendu vient après, avec son devis, quand tu confirmes.",
  scoutTitle: "Repérer un lieu.",
  scoutBody: "Un vrai lieu devient ton décor : une vue 3D, plus des photos de rue. OpenStreetMap, et les vrais toits en Suisse.",
  scoutLink: "Repérer un lieu",
  uttuTitle: "Uttu connaît les outils.",
  uttuBody: "Elle sait ce que fait chaque outil et ce qu’il coûte, et propose l’étape suivante. Tu lances. Fermée tant que tu ne l’appelles pas ; elle ne couvre jamais ton travail.",
  uttuCost: "≈ 0,4 crédit estimé par message au plus",
  uttuLink: "Comment Uttu aide · Guide",
  swBody: "Parle avec Uttu. Un panneau par personnage, lieu et scène, et une timeline à quatre pistes.",
  swLink: "Ouvrir StoryWeave",
  endTitle: "Entre, et tourne ton premier plan.",
  trust: ["Open source, licence MIT", "Connexion Comfy, ou une clé collée. Nous ne gardons ni l’une ni l’autre", "Rien ne part sans ton accord"],
});

const de = tr(en, {
  readGuide: "Guide lesen",
  heroLead: "Öffne ein Werkzeug, oder erzähl die ganze Geschichte in StoryWeave. Kino und Anime brauchen ein Comfy-Cloud-Abo.",
  looksEyebrow: "Abo-Universen",
  looksTitle: "Kino und Anime, mit einem Cloud-Abo.",
  looksLead: "Sie bleiben im Studio, hinter einer Abo-Prüfung. Die Wahl startet kein Rendering.",
  libraryEyebrow: "Promptothek",
  libraryTitle: "Ein Stil, keine neue Szene.",
  libraryBody: "Stilbehandlungen für ein Material, eine Stimmung oder eine Referenz. Kopiere eine in ein Werkzeug. Nichts geht in den Render.",
  libraryGo: "Promptothek öffnen",
  onlyTitle: "Ein echter Ort, vor dem Render.",
  onlyLead: "Die Erkundung läuft im Browser. Der Render kommt danach, mit seinem Angebot, wenn du bestätigst.",
  scoutTitle: "Einen Ort erkunden.",
  scoutBody: "Ein echter Ort wird deine Kulisse: eine 3D-Ansicht, plus Straßenfotos. OpenStreetMap, und die echten Dächer in der Schweiz.",
  scoutLink: "Einen Ort erkunden",
  uttuTitle: "Uttu kennt die Werkzeuge.",
  uttuBody: "Sie weiß, was jedes Werkzeug tut und was es kostet, und schlägt den nächsten Schritt vor. Du startest ihn. Geschlossen, bis du sie rufst; sie verdeckt nie deine Arbeit.",
  uttuCost: "≈ 0,4 Credits geschätzt je Nachricht höchstens",
  uttuLink: "Wie Uttu hilft · Guide",
  swBody: "Sprich mit Uttu. Ein Panel je Figur, Ort und Szene, und eine Timeline mit vier Spuren.",
  swLink: "StoryWeave öffnen",
  endTitle: "Komm rein und dreh deine erste Einstellung.",
  trust: ["Open Source, MIT-Lizenz", "Mit Comfy anmelden, oder einen Schlüssel einfügen. Wir behalten keins von beiden", "Nichts läuft ohne dein OK"],
});

const es = tr(en, {
  readGuide: "Leer la guía",
  heroLead: "Abre una herramienta, o cuenta toda la historia en StoryWeave. Cine y anime necesitan una suscripción de Comfy Cloud.",
  looksEyebrow: "Universos de suscripción",
  looksTitle: "Cine y anime, con una suscripción Cloud.",
  looksLead: "Siguen en el estudio, tras una comprobación de suscripción. Elegir uno no lanza ningún render.",
  libraryEyebrow: "Promptoteca",
  libraryTitle: "Un estilo, no una escena nueva.",
  libraryBody: "Tratamientos de estilo para una materia, un ánimo o una referencia. Copia uno en una herramienta. Nada se envía a renderizar.",
  libraryGo: "Abrir la promptoteca",
  onlyTitle: "Un lugar real, antes del render.",
  onlyLead: "La localización corre en el navegador. El render llega después, con su presupuesto, cuando confirmas.",
  scoutTitle: "Localizar un lugar.",
  scoutBody: "Un lugar real se vuelve tu decorado: una vista 3D, más fotos de calle. OpenStreetMap, y los tejados reales en Suiza.",
  scoutLink: "Localizar un lugar",
  uttuTitle: "Uttu conoce las herramientas.",
  uttuBody: "Sabe qué hace cada herramienta y cuánto cuesta, y propone el paso siguiente. Tú lo lanzas. Cerrada hasta que la llamas; nunca tapa tu trabajo.",
  uttuCost: "≈ 0,4 créditos estimados por mensaje como máximo",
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
