// Landing sections. English is the source. A price, when one is named, says it is estimated.
// The studio itself is not described here beyond what a visitor can open today.

export type LandingLocale = "en" | "fr" | "de" | "es";

export interface LandingStep {
  id: string;
  name: string;
  body: string;
  href: string;
  go: string;
  image: string;
  alt: string;
}

export interface LandingCopy {
  readGuide: string;
  heroLead: string;
  stepsTitle: string;
  stepsLead: string;
  steps: LandingStep[];
  looksEyebrow: string;
  looksTitle: string;
  looksLead: string;
  cinemaName: string;
  cinemaBody: string;
  cinemaGo: string;
  cinemaHref: string;
  cinemaImage: string;
  cinemaAlt: string;
  animeName: string;
  animeBody: string;
  animeGo: string;
  animeHref: string;
  animeImage: string;
  animeAlt: string;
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
  heroLead: "Cast, Set, Shoot, Edit, Finish — the same five steps for Cinema and Anime. Only the models change: live action or animation.",
  stepsTitle: "Cast, Set, Shoot, Edit, Finish.",
  stepsLead: "Cinema and Anime use these five steps, in this order.",
  steps: [
    { id: "cast", name: "Cast", body: "The people in the film, filed as references.", href: "/studio#personnage", go: "Open Cast", image: "/images/accueil/uttu-portrait-1280.webp", alt: "Uttu, the character, from her official references" },
    { id: "set", name: "Set", body: "A place from a text, a photo or a real location.", href: "/studio#scene", go: "Open Set", image: "/exemples/decor-quai-nuit.webp", alt: "A cobbled quay at night" },
    { id: "shoot", name: "Shoot", body: "Put them in the set, frame the shot, then render.", href: "/studio#prise", go: "Open Shoot", image: "/exemples/outils/prise-uttu-quai-poster.jpg", alt: "The shot: Uttu walking on the quay at night" },
    { id: "edit", name: "Edit", body: "Video, voice, music and text on four tracks. MP4 export in your browser — no render.", href: "/studio#montage", go: "Open Edit", image: "/media/accueil/edit-timeline.webp", alt: "The Edit timeline: four shots on one track, the second selected" },
    { id: "finish", name: "Finish", body: "Sharper and larger. Nothing is regenerated.", href: "/studio#finaliser", go: "Open Finish", image: "/media/accueil/finaliser-avant-apres-1280.webp", alt: "The same quay shot, before (left) and after Finish (right)" },
  ],
  looksEyebrow: "Cinema and Anime",
  looksTitle: "Two looks, one studio.",
  looksLead: "They stay side by side. Choosing one starts no render.",
  cinemaName: "Cinema",
  cinemaBody: "A photographic look. These generations use specialised models and need a Comfy Cloud subscription. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription.",
  cinemaGo: "Open Cinema",
  cinemaHref: "/studio?u=cinema",
  cinemaImage: "/exemples/decor-quai-nuit.webp",
  cinemaAlt: "A cobbled quay at night, the Cinema look",
  animeName: "Anime",
  animeBody: "A stylised look. The same five steps, with specialised models for animation. They need a Comfy Cloud subscription. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription.",
  animeGo: "Open Anime",
  animeHref: "/studio?u=anime",
  animeImage: "/look/anime/hero-key.webp",
  animeAlt: "A painted key frame, the Anime look",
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

function tr(base: LandingCopy, patch: Partial<LandingCopy> & { steps?: LandingStep[] }): LandingCopy {
  return { ...base, ...patch, steps: patch.steps ?? base.steps };
}

const step = (index: number, patch: Pick<LandingStep, "name" | "body" | "go" | "alt">): LandingStep => ({ ...en.steps[index]!, ...patch });

const fr = tr(en, {
  readGuide: "Lire le guide",
  heroLead: "Cast, Décor, Prise, Montage, Finaliser — les mêmes cinq étapes pour le cinéma et l’anime. Seuls les modèles changent : prise de vues réelles ou animation.",
  stepsTitle: "Cast, Décor, Prise, Montage, Finaliser.",
  stepsLead: "Le cinéma et l’anime utilisent ces cinq étapes, dans cet ordre.",
  steps: [
    step(0, { name: "CAST", body: "Les personnes du film, rangées comme références.", go: "Ouvrir CAST", alt: "Uttu, le personnage, d’après ses références officielles" }),
    step(1, { name: "DÉCOR", body: "Un lieu à partir d’un texte, d’une photo ou d’un vrai endroit.", go: "Ouvrir DÉCOR", alt: "Un quai pavé, de nuit" }),
    step(2, { name: "PRISE", body: "Place-les dans le décor, cadre, puis lance le rendu.", go: "Ouvrir PRISE", alt: "La prise : Uttu marche sur le quai, de nuit" }),
    step(3, { name: "MONTAGE", body: "Vidéo, voix, musique et texte sur quatre pistes. Export MP4 dans ton navigateur — aucun rendu.", go: "Ouvrir MONTAGE", alt: "La timeline du montage : quatre plans sur une piste, le deuxième sélectionné" }),
    step(4, { name: "FINALISER", body: "Plus net et plus grand. Rien n’est régénéré.", go: "Ouvrir FINALISER", alt: "Le même plan du quai, avant (à gauche) et après finaliser (à droite)" }),
  ],
  looksEyebrow: "Cinéma et Anime",
  looksTitle: "Deux regards, un studio.",
  looksLead: "Ils restent côte à côte. Choisir l’un ne lance aucun rendu.",
  cinemaName: "Cinéma",
  cinemaBody: "Un regard photographique. Ces générations utilisent des modèles spécialisés et demandent un abonnement Comfy Cloud. Les outils à crédits fonctionnent avec des crédits seulement. Les workflows Cloud sans chemin Router sont sous « Besoin d’un abonnement ».",
  cinemaGo: "Ouvrir Cinéma",
  cinemaAlt: "Un quai pavé, de nuit, le regard Cinéma",
  animeName: "Anime",
  animeBody: "Un regard stylisé. Les mêmes cinq étapes, avec des modèles spécialisés pour l’animation. Ils demandent un abonnement Comfy Cloud. Les outils à crédits fonctionnent avec des crédits seulement. Les workflows Cloud sans chemin Router sont sous « Besoin d’un abonnement ».",
  animeGo: "Ouvrir Anime",
  animeAlt: "Une image clé peinte, le regard Anime",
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
  heroLead: "Besetzung, Kulisse, Take, Schnitt, Finalisieren — dieselben fünf Schritte für Kino und Anime. Nur die Modelle ändern sich: Realfilm oder Animation.",
  stepsTitle: "Besetzung, Kulisse, Take, Schnitt, Finalisieren.",
  stepsLead: "Kino und Anime nutzen diese fünf Schritte, in dieser Reihenfolge.",
  steps: [
    step(0, { name: "Besetzung", body: "Die Personen des Films, abgelegt als Referenzen.", go: "Besetzung öffnen", alt: "Uttu, die Figur, nach ihren offiziellen Referenzen" }),
    step(1, { name: "Kulisse", body: "Ein Ort aus Text, Foto oder einem echten Platz.", go: "Kulisse öffnen", alt: "Ein gepflasterter Kai bei Nacht" }),
    step(2, { name: "Take", body: "Setze sie in die Kulisse, kadriere, dann rendere.", go: "Take öffnen", alt: "Der Take: Uttu geht nachts über den Kai" }),
    step(3, { name: "Schnitt", body: "Video, Stimme, Musik und Text auf vier Spuren. MP4-Export im Browser — kein Rendering.", go: "Schnitt öffnen", alt: "Die Schnitt-Timeline: vier Einstellungen auf einer Spur, die zweite ausgewählt" }),
    step(4, { name: "Finalisieren", body: "Schärfer und größer. Nichts wird neu erzeugt.", go: "Finalisieren öffnen", alt: "Dieselbe Kai-Einstellung, vorher (links) und nach dem Finalisieren (rechts)" }),
  ],
  looksEyebrow: "Kino und Anime",
  looksTitle: "Zwei Blicke, ein Studio.",
  looksLead: "Sie stehen nebeneinander. Die Wahl startet kein Rendering.",
  cinemaName: "Kino",
  cinemaBody: "Ein fotografischer Blick. Diese Generationen nutzen spezielle Modelle und brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“.",
  cinemaGo: "Kino öffnen",
  cinemaAlt: "Ein gepflasterter Kai bei Nacht, der Kino-Blick",
  animeName: "Anime",
  animeBody: "Ein stilisierter Blick. Dieselben fünf Schritte, mit speziellen Modellen für Animation. Sie brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“.",
  animeGo: "Anime öffnen",
  animeAlt: "Ein gemaltes Schlüsselbild, der Anime-Blick",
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
  heroLead: "Reparto, Decorado, Toma, Montaje, Finalizar — los mismos cinco pasos para cine y anime. Solo cambian los modelos: imagen real o animación.",
  stepsTitle: "Reparto, Decorado, Toma, Montaje, Finalizar.",
  stepsLead: "Cine y anime usan estos cinco pasos, en este orden.",
  steps: [
    step(0, { name: "Reparto", body: "Las personas de la película, guardadas como referencias.", go: "Abrir Reparto", alt: "Uttu, el personaje, según sus referencias oficiales" }),
    step(1, { name: "Decorado", body: "Un lugar desde un texto, una foto o un sitio real.", go: "Abrir Decorado", alt: "Un muelle empedrado, de noche" }),
    step(2, { name: "Toma", body: "Ponlas en el decorado, encuadra y luego renderiza.", go: "Abrir Toma", alt: "La toma: Uttu camina por el muelle, de noche" }),
    step(3, { name: "Montaje", body: "Vídeo, voz, música y texto en cuatro pistas. Exportación MP4 en tu navegador — sin render.", go: "Abrir Montaje", alt: "La línea de tiempo del montaje: cuatro planos en una pista, el segundo seleccionado" }),
    step(4, { name: "Finalizar", body: "Más nítido y más grande. Nada se regenera.", go: "Abrir Finalizar", alt: "El mismo plano del muelle, antes (izquierda) y después de finalizar (derecha)" }),
  ],
  looksEyebrow: "Cine y Anime",
  looksTitle: "Dos miradas, un estudio.",
  looksLead: "Quedan una al lado de la otra. Elegir una no lanza ningún render.",
  cinemaName: "Cine",
  cinemaBody: "Una mirada fotográfica. Estas generaciones usan modelos especializados y necesitan una suscripción de Comfy Cloud. Las herramientas de créditos funcionan solo con créditos. Los workflows de Cloud sin ruta Router están bajo « Necesita una suscripción ».",
  cinemaGo: "Abrir Cine",
  cinemaAlt: "Un muelle empedrado de noche, la mirada Cine",
  animeName: "Anime",
  animeBody: "Una mirada estilizada. Los mismos cinco pasos, con modelos especializados para animación. Necesitan una suscripción de Comfy Cloud. Las herramientas de créditos funcionan solo con créditos. Los workflows de Cloud sin ruta Router están bajo « Necesita una suscripción ».",
  animeGo: "Abrir Anime",
  animeAlt: "Un fotograma clave pintado, la mirada Anime",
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
