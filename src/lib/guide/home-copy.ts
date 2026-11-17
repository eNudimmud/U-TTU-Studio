// Guide home. English is the source; FR, DE and ES follow it.

export type GuideLocale = "en" | "fr" | "de" | "es";

export interface GuideHome {
  kicker: string;
  title: string;
  titleEm: string;
  lede: string;
  toc: { id: string; label: string }[];
  startTitle: string;
  start: { n: string; title: string; body: string; href?: string; link?: string }[];
  cgiTitle: string;
  cgiBody: string;
  cgiLink: string;
  lookTitle: string;
  lookBody: string;
  animeGuideLink: string;
  costsTitle: string;
  costs: { label: string; price: string }[];
  costsNote: string;
  faqTitle: string;
  alpha: string;
  faq: { q: string; a: string }[];
  sheetTitle: string;
  sheetLead: string;
  sheet: { n: string; title: string; body: string }[];
  sheetCategories: string;
  openStudio: string;
}

const en: GuideHome = {
  kicker: "Guide",
  title: "Learn here.",
  titleEm: "Shoot",
  lede: "How the studio works, what each tool does, what things cost. The studio stays clean for your work; every explanation lives here.",
  toc: [
    { id: "start", label: "Start" },
    { id: "cgi", label: "Cinema" },
    { id: "look", label: "Anime" },
    { id: "costs", label: "Costs" },
    { id: "faq", label: "FAQ" },
    { id: "sheet", label: "Read a sheet" },
  ],
  startTitle: "Three things, then you shoot.",
  start: [
    { n: "01", title: "Sign in with Comfy", body: "Sign in with your Comfy account, or paste a key. Tools are paid with your credits. The key stays in this browser." },
    { n: "02", title: "Pick a tool", body: "Six categories: make or fix an image, make or fix a video, sound and voice, 3D and sets. The quote shows before anything runs.", href: "/studio#outils/tous", link: "Open Tools" },
    { n: "03", title: "Ask Uttu when stuck", body: "The round button in the studio bar. She suggests; you launch." },
  ],
  cgiTitle: "Cinema",
  cgiBody: "Cinema generations use specialised models \u2014 Klein, Qwen, LTX, MiniMax H3, SeedVR2 \u2014 and need a Comfy Cloud subscription. The prompting guide uses precise terms: anamorphic, rack focus, golden hour. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription.",
  cgiLink: "Open Cinema",
  lookTitle: "Anime",
  lookBody: "A setting of the whole project, chosen once in ANIME Studio. Stills use Krea 2 Turbo and a style LoRA; acting shots use Wan 2.2 with AniSora; wide shots and camera moves go to LTX-2.5; Finish uses a Real-ESRGAN anime pass. These generations need a Comfy Cloud subscription. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription. Choosing the look starts no render.",
  animeGuideLink: "ANIME Studio prompting guide — terms, style vocabulary, good vs bad prompts",
  costsTitle: "A quote before every credit.",
  costs: [
    { label: "Quick image · GPT Image 2", price: "≈ 1.5 credits estimated" },
    { label: "Photo image · Seedream 5.5", price: "≈ 6.03 credits estimated" },
    { label: "Video from text · Pruna", price: "≈ 22.65–37.7 credits estimated" },
    { label: "Voice · HeyGen", price: "≈ 2.26 credits estimated" },
    { label: "Finish a picture · SeedVR2", price: "≈ 2.11 credits estimated" },
    { label: "Finish a 5 s video · FlashVSR", price: "≈ 25.32 credits estimated" },
    { label: "A message to Uttu", price: "≈ 0.3 credits estimated at most" },
    { label: "Edit and MP4 export", price: "no render" },
  ],
  costsNote: "The exact quote is shown again in the tool before you confirm. ANIME and CINEMA need a Comfy Cloud subscription. Credits tools do not. Cloud workflows with no Router path sit under Needs a subscription. Nothing is sent from this page.",
  faqTitle: "Questions",
  alpha: "Alpha",
  faq: [
    { q: "How do I start?", a: "Open the studio and sign in with Comfy, or paste a key, then pick a tool. Every button shows ≈ how many credits it costs before it starts." },
    { q: "What costs credits?", a: "Image, video and sound renders, on your Comfy account, paid with your credits. Uttu’s replies cost a little; touring the studio, scouting a place on the map and exporting your edit start no render." },
    { q: "Do I need a Comfy subscription?", a: "No, for the tools: they run on your Comfy credits. ANIME and CINEMA generations use specialised models and need a Comfy Cloud subscription. Credits tools work with credits only. Cloud workflows with no Router path sit under Needs a subscription." },
    { q: "Is my key safe?", a: "Your key stays in your browser; the studio keeps no key on a server. If it leaks, delete it on platform.comfy.org and make a new one." },
    { q: "Can I cancel a render?", a: "Once sent to Comfy, the studio never cancels it. If the page closes, “Recover the render” reads the job already sent, without starting a new one." },
    { q: "Image or video: how do I create?", a: "On Tools, open Make an image or Make a video, or ask Uttu with the round button. A quick image is GPT Image 2. A photographic still is Seedream 5.5. Video from text is Pruna, or Veo 3.1 lite. ANIME and CINEMA keep their specialised models. The quote shows before anything is sent." },
    { q: "What is StoryWeave?", a: "Talk with Uttu, a panel per character, place and scene, a four-track timeline. Open the public Alpha at /storyboard." },
  ],
  sheetTitle: "How to read a sheet",
  sheetLead: "On Tools, each card is one job. Tap it and its sheet opens.",
  sheet: [
    { n: "01", title: "The job", body: "What you get, in one line, with an example picture." },
    { n: "02", title: "The models", body: "Every model that can do it, cheapest first, each with what it does best. Pick one, then open the tool." },
    { n: "03", title: "The price", body: "Each model reads “≈ X credits estimated”. The tool shows the exact quote again before anything is sent." },
    { n: "04", title: "The subscription", body: "Models that need a Comfy Cloud subscription come last, marked Comfy subscription. The others run on credits." },
  ],
  sheetCategories: "Open a category",
  openStudio: "Open the studio",
};

const fr: GuideHome = {
  ...en,
  title: "Apprends ici.",
  titleEm: "Tourne",
  lede: "Comment le studio marche, ce que fait chaque outil, ce que ça coûte. Le studio reste net pour ton travail ; chaque explication est ici.",
  toc: [
    { id: "start", label: "Commencer" },
    { id: "cgi", label: "Cinéma" },
    { id: "look", label: "Anime" },
    { id: "costs", label: "Coûts" },
    { id: "faq", label: "FAQ" },
    { id: "sheet", label: "Lire une fiche" },
  ],
  startTitle: "Trois choses, puis tu tournes.",
  start: [
    { n: "01", title: "Connecte-toi avec Comfy", body: "Connecte-toi avec ton compte Comfy, ou colle une clé. Les outils se paient avec tes crédits. La clé reste dans ce navigateur." },
    { n: "02", title: "Choisis un outil", body: "Six catégories : créer ou retoucher une image, créer ou retoucher une vidéo, son et voix, 3D et décors. Le devis s’affiche avant tout lancement.", href: "/studio#outils/tous", link: "Ouvrir les outils" },
    { n: "03", title: "Demande à Uttu si tu bloques", body: "Le bouton rond dans la barre du studio. Elle propose ; tu lances." },
  ],
  cgiTitle: "Cinéma",
  cgiBody: "Les générations Cinéma utilisent des modèles spécialisés — Klein, Qwen, LTX, MiniMax H3, SeedVR2 — et demandent un abonnement Comfy Cloud. Le guide de prompting utilise des termes précis : anamorphic, rack focus, golden hour. Les outils à crédits fonctionnent avec des crédits seulement. Les flux Cloud sans chemin Router sont sous « Besoin d’un abonnement ».",
  cgiLink: "Ouvrir Cinéma",
  lookBody: "Un réglage de tout le projet, choisi une fois dans ANIME Studio. Les images utilisent Krea 2 Turbo et un LoRA de style ; le jeu utilise Wan 2.2 avec AniSora ; les plans larges et les mouvements de caméra vont vers LTX-2.5 ; Finaliser utilise une passe Real-ESRGAN anime. Ces générations demandent un abonnement Comfy Cloud. Les outils à crédits fonctionnent avec des crédits seulement. Les flux Cloud sans chemin Router sont sous « Besoin d’un abonnement ». Choisir le look ne lance aucun rendu.",
  animeGuideLink: "Guide de prompting ANIME Studio — termes, vocabulaire de style, bons et mauvais prompts",
  costsTitle: "Un devis avant chaque crédit.",
  costs: [
    { label: "Image rapide · GPT Image 2", price: "≈ 1,5 crédits estimés" },
    { label: "Image photo · Seedream 5.5", price: "≈ 6,03 crédits estimés" },
    { label: "Vidéo depuis le texte · Pruna", price: "≈ 22,65–37,7 crédits estimés" },
    { label: "Voix · HeyGen", price: "≈ 2,26 crédits estimés" },
    { label: "Finaliser une image · SeedVR2", price: "≈ 2,11 crédits estimés" },
    { label: "Finaliser une vidéo de 5 s · FlashVSR", price: "≈ 25,32 crédits estimés" },
    { label: "Un message à Uttu", price: "≈ 0,3 crédit estimé au plus" },
    { label: "Montage et export MP4", price: "aucun rendu" },
  ],
  costsNote: "Le devis exact s’affiche encore dans l’outil avant ta confirmation. ANIME et CINÉMA demandent un abonnement Comfy Cloud. Les outils à crédits, non. Les flux Cloud sans chemin Router sont sous « Besoin d’un abonnement ». Rien n’est envoyé depuis cette page.",
  faqTitle: "Questions",
  faq: [
    { q: "Comment je commence ?", a: "Ouvre le studio et connecte-toi avec Comfy, ou colle une clé, puis choisis un outil. Chaque bouton montre ≈ combien de crédits il coûte avant de partir." },
    { q: "Qu’est-ce qui coûte des crédits ?", a: "Les rendus image, vidéo et son, sur ton compte Comfy, payés avec tes crédits. Les réponses d’Uttu coûtent un peu ; visiter le studio, repérer un lieu sur la carte et exporter le montage ne lancent aucun rendu." },
    { q: "Faut-il un abonnement Comfy ?", a: "Non, pour les outils : ils tournent avec tes crédits Comfy. Les générations ANIME et CINÉMA utilisent des modèles spécialisés et demandent un abonnement Comfy Cloud. Les outils à crédits fonctionnent avec des crédits seulement. Les flux Cloud sans chemin Router sont sous « Besoin d’un abonnement »." },
    { q: "Ma clé est-elle en sécurité ?", a: "Ta clé reste dans le navigateur ; le studio n’en garde aucune sur un serveur. Si elle fuit, supprime-la sur platform.comfy.org et fais-en une nouvelle." },
    { q: "Puis-je annuler un rendu ?", a: "Une fois envoyé à Comfy, le studio ne l’annule jamais. Si la page se ferme, « Récupérer le rendu » lit le travail déjà envoyé, sans en lancer un nouveau." },
    { q: "Image ou vidéo : comment créer ?", a: "Dans Outils, ouvre Créer une image ou Créer une vidéo, ou demande à Uttu avec le bouton rond. Une image rapide, c’est GPT Image 2. Une image photographique, c’est Seedream 5.5. La vidéo depuis le texte, c’est Pruna, ou Veo 3.1 lite. ANIME et CINÉMA gardent leurs modèles spécialisés. Le devis s’affiche avant tout envoi." },
    { q: "Qu’est-ce que StoryWeave ?", a: "Parler avec Uttu, un panneau par personnage, lieu et scène, une timeline à quatre pistes. Ouvre l’Alpha publique sur /storyboard." },
  ],
  sheetTitle: "Comment lire une fiche",
  sheetLead: "Dans Outils, chaque carte est un métier. Touche-la et sa fiche s’ouvre.",
  sheet: [
    { n: "01", title: "Le métier", body: "Ce que tu obtiens, en une ligne, avec une image d’exemple." },
    { n: "02", title: "Les modèles", body: "Chaque modèle qui sait le faire, du moins cher au plus cher, avec ce qu’il fait de mieux. Choisis-en un, puis ouvre l’outil." },
    { n: "03", title: "Le prix", body: "Chaque modèle affiche « ≈ X crédits estimés ». L’outil remontre le devis exact avant tout envoi." },
    { n: "04", title: "L’abonnement", body: "Les modèles qui demandent un abonnement Comfy Cloud viennent en dernier, marqués Abonnement Comfy. Les autres marchent avec des crédits." },
  ],
  sheetCategories: "Ouvrir une catégorie",
  openStudio: "Ouvrir le studio",
};

const de: GuideHome = {
  ...en,
  title: "Lern hier.",
  titleEm: "Dreh",
  lede: "Wie das Studio arbeitet, was jedes Werkzeug tut, was es kostet. Das Studio bleibt ruhig für deine Arbeit; jede Erklärung steht hier.",
  toc: [
    { id: "start", label: "Start" },
    { id: "cgi", label: "Kino" },
    { id: "look", label: "Anime" },
    { id: "costs", label: "Kosten" },
    { id: "faq", label: "FAQ" },
    { id: "sheet", label: "Ein Blatt lesen" },
  ],
  startTitle: "Drei Dinge, dann drehst du.",
  start: [
    { n: "01", title: "Melde dich mit Comfy an", body: "Melde dich mit deinem Comfy-Konto an, oder füge einen Schlüssel ein. Werkzeuge werden mit deinen Credits bezahlt. Der Schlüssel bleibt in diesem Browser." },
    { n: "02", title: "Wähl ein Werkzeug", body: "Sechs Kategorien: ein Bild erstellen oder bearbeiten, ein Video erstellen oder bearbeiten, Ton und Stimme, 3D und Sets. Die Kalkulation steht da, bevor etwas läuft.", href: "/studio#outils/tous", link: "Werkzeuge öffnen" },
    { n: "03", title: "Frag Uttu, wenn du stockst", body: "Der runde Knopf in der Studioleiste. Sie schlägt vor; du startest." },
  ],
  cgiTitle: "Kino",
  cgiBody: "Kino-Generationen nutzen spezielle Modelle \u2014 Klein, Qwen, LTX, MiniMax H3, SeedVR2 \u2014 und brauchen ein Comfy-Cloud-Abo. Der Prompting-Guide nutzt präzise Begriffe: anamorphic, rack focus, golden hour. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“.",
  cgiLink: "Kino öffnen",
  lookBody: "Eine Einstellung für das ganze Projekt, einmal in ANIME Studio gewählt. Standbilder nutzen Krea 2 Turbo und ein Stil-LoRA; Spiel nutzt Wan 2.2 mit AniSora; weite Einstellungen und Kamerafahrten gehen an LTX-2.5; Finalisieren nutzt Real-ESRGAN anime. Diese Generationen brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“. Die Wahl startet kein Rendering.",
  animeGuideLink: "ANIME-Studio-Prompting-Guide — Begriffe, Stilvokabular, gute und schlechte Prompts",
  costsTitle: "Ein Angebot vor jedem Credit.",
  costs: [
    { label: "Schnelles Bild · GPT Image 2", price: "≈ 1,5 Credits geschätzt" },
    { label: "Fotobild · Seedream 5.5", price: "≈ 6,03 Credits geschätzt" },
    { label: "Video aus Text · Pruna", price: "≈ 22,65–37,7 Credits geschätzt" },
    { label: "Stimme · HeyGen", price: "≈ 2,26 Credits geschätzt" },
    { label: "Bild finalisieren · SeedVR2", price: "≈ 2,11 Credits geschätzt" },
    { label: "5-s-Video finalisieren · FlashVSR", price: "≈ 25,32 Credits geschätzt" },
    { label: "Eine Nachricht an Uttu", price: "≈ 0,3 Credits geschätzt, höchstens" },
    { label: "Schnitt und MP4-Export", price: "kein Rendering" },
  ],
  costsNote: "Das genaue Angebot steht noch einmal im Werkzeug, bevor du bestätigst. ANIME und KINO brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge nicht. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“. Von dieser Seite wird nichts gesendet.",
  faqTitle: "Fragen",
  faq: [
    { q: "Wie fange ich an?", a: "Öffne das Studio und melde dich mit Comfy an, oder füge einen Schlüssel ein, dann wähl ein Werkzeug. Jeder Knopf zeigt ≈ wie viele Credits er kostet, bevor er startet." },
    { q: "Was kostet Credits?", a: "Bild-, Video- und Ton-Renders auf deinem Comfy-Konto, bezahlt mit deinen Credits. Uttus Antworten kosten wenig; das Studio ansehen, einen Ort auf der Karte suchen und den Schnitt exportieren starten kein Rendering." },
    { q: "Brauche ich ein Comfy-Abo?", a: "Nein, für die Werkzeuge: sie laufen mit deinen Comfy-Credits. ANIME- und KINO-Generationen nutzen spezielle Modelle und brauchen ein Comfy-Cloud-Abo. Credits-Werkzeuge funktionieren nur mit Credits. Cloud-Workflows ohne Router-Pfad stehen unter „Braucht ein Abo“." },
    { q: "Ist mein Schlüssel sicher?", a: "Dein Schlüssel bleibt im Browser; das Studio bewahrt keinen Schlüssel auf einem Server. Wenn er bekannt wird, lösch ihn auf platform.comfy.org und mach einen neuen." },
    { q: "Kann ich einen Render abbrechen?", a: "Einmal an Comfy gesendet, bricht das Studio ihn nie ab. Schließt die Seite, liest „Render wiederholen“ den schon gesendeten Job, ohne einen neuen zu starten." },
    { q: "Bild oder Video: wie erstelle ich?", a: "Öffne unter Werkzeuge „Ein Bild erstellen“ oder „Ein Video erstellen“, oder frag Uttu über den runden Knopf. Ein schnelles Bild ist GPT Image 2. Ein fotografisches Standbild ist Seedream 5.5. Video aus Text ist Pruna, oder Veo 3.1 lite. ANIME und KINO behalten ihre speziellen Modelle. Die Kalkulation steht da, bevor etwas gesendet wird." },
    { q: "Was ist StoryWeave?", a: "Mit Uttu reden, ein Panel je Figur, Ort und Szene, eine Timeline mit vier Spuren. Die öffentliche Alpha ist unter /storyboard offen." },
  ],
  sheetTitle: "So liest du ein Blatt",
  sheetLead: "Unter Werkzeuge ist jede Karte eine Aufgabe. Tipp sie an, und ihr Blatt öffnet sich.",
  sheet: [
    { n: "01", title: "Die Aufgabe", body: "Was du bekommst, in einer Zeile, mit einem Beispielbild." },
    { n: "02", title: "Die Modelle", body: "Jedes Modell, das es kann, das günstigste zuerst, mit seiner Stärke. Wähl eins und öffne das Werkzeug." },
    { n: "03", title: "Der Preis", body: "Jedes Modell zeigt „≈ X Credits geschätzt“. Das Werkzeug zeigt die genaue Kalkulation noch einmal, bevor etwas gesendet wird." },
    { n: "04", title: "Das Abo", body: "Modelle, die ein Comfy-Cloud-Abo brauchen, stehen zuletzt und sind als Comfy-Abo markiert. Die anderen laufen mit Credits." },
  ],
  sheetCategories: "Eine Kategorie öffnen",
  openStudio: "Studio öffnen",
};

const es: GuideHome = {
  ...en,
  title: "Aprende aquí.",
  titleEm: "Rueda",
  lede: "Cómo funciona el estudio, qué hace cada herramienta, cuánto cuesta. El estudio se queda limpio para tu trabajo; cada explicación vive aquí.",
  toc: [
    { id: "start", label: "Empezar" },
    { id: "cgi", label: "Cine" },
    { id: "look", label: "Anime" },
    { id: "costs", label: "Costes" },
    { id: "faq", label: "FAQ" },
    { id: "sheet", label: "Leer una ficha" },
  ],
  startTitle: "Tres cosas, y ruedas.",
  start: [
    { n: "01", title: "Entra con Comfy", body: "Entra con tu cuenta de Comfy, o pega una clave. Las herramientas se pagan con tus créditos. La clave se queda en este navegador." },
    { n: "02", title: "Elige una herramienta", body: "Seis categorías: crear o retocar una imagen, crear o retocar un vídeo, sonido y voz, 3D y decorados. El presupuesto aparece antes de que nada arranque.", href: "/studio#outils/tous", link: "Abrir herramientas" },
    { n: "03", title: "Pregunta a Uttu si te atascas", body: "El botón redondo en la barra del estudio. Ella propone; tú lanzas." },
  ],
  cgiTitle: "Cine",
  cgiBody: "Las generaciones de Cine usan modelos especializados — Klein, Qwen, LTX, MiniMax H3, SeedVR2 — y necesitan una suscripción de Comfy Cloud. La guía de prompting usa términos precisos: anamorphic, rack focus, golden hour. Las herramientas de créditos funcionan solo con créditos. Los flujos de Cloud sin ruta Router están bajo « Necesita una suscripción ».",
  cgiLink: "Abrir Cine",
  lookBody: "Un ajuste de todo el proyecto, elegido una vez en ANIME Studio. Las imágenes usan Krea 2 Turbo y un LoRA de estilo; la interpretación usa Wan 2.2 con AniSora; los planos abiertos y los movimientos de cámara van a LTX-2.5; Finalizar usa un pase Real-ESRGAN anime. Estas generaciones necesitan una suscripción de Comfy Cloud. Las herramientas de créditos funcionan solo con créditos. Los flujos de Cloud sin ruta Router están bajo « Necesita una suscripción ». Elegir el look no lanza ningún render.",
  animeGuideLink: "Guía de prompting de ANIME Studio — términos, vocabulario de estilo, prompts buenos y malos",
  costsTitle: "Un presupuesto antes de cada crédito.",
  costs: [
    { label: "Imagen rápida · GPT Image 2", price: "≈ 1,5 créditos estimados" },
    { label: "Imagen foto · Seedream 5.5", price: "≈ 6,03 créditos estimados" },
    { label: "Vídeo desde el texto · Pruna", price: "≈ 22,65–37,7 créditos estimados" },
    { label: "Voz · HeyGen", price: "≈ 2,26 créditos estimados" },
    { label: "Finalizar una imagen · SeedVR2", price: "≈ 2,11 créditos estimados" },
    { label: "Finalizar un vídeo de 5 s · FlashVSR", price: "≈ 25,32 créditos estimados" },
    { label: "Un mensaje a Uttu", price: "≈ 0,3 créditos estimados como máximo" },
    { label: "Montaje y exportación MP4", price: "sin render" },
  ],
  costsNote: "El presupuesto exacto vuelve a mostrarse en la herramienta antes de confirmar. ANIME y CINE necesitan una suscripción de Comfy Cloud. Las herramientas de créditos, no. Los flujos de Cloud sin ruta Router están bajo « Necesita una suscripción ». Desde esta página no se envía nada.",
  faqTitle: "Preguntas",
  faq: [
    { q: "¿Cómo empiezo?", a: "Abre el estudio y entra con Comfy, o pega una clave, y elige una herramienta. Cada botón muestra ≈ cuántos créditos cuesta antes de arrancar." },
    { q: "¿Qué cuesta créditos?", a: "Los renders de imagen, vídeo y sonido, en tu cuenta de Comfy, pagados con tus créditos. Las respuestas de Uttu cuestan un poco; recorrer el estudio, explorar un lugar en el mapa y exportar el montaje no lanzan ningún render." },
    { q: "¿Necesito una suscripción de Comfy?", a: "No, para las herramientas: funcionan con tus créditos de Comfy. Las generaciones ANIME y CINE usan modelos especializados y necesitan una suscripción de Comfy Cloud. Las herramientas de créditos funcionan solo con créditos. Los flujos de Cloud sin ruta Router están bajo « Necesita una suscripción »." },
    { q: "¿Mi clave está segura?", a: "Tu clave se queda en el navegador; el estudio no guarda ninguna clave en un servidor. Si se filtra, bórrala en platform.comfy.org y crea otra." },
    { q: "¿Puedo cancelar un render?", a: "Una vez enviado a Comfy, el estudio no lo cancela. Si la página se cierra, «Recuperar el render» lee el trabajo ya enviado, sin empezar uno nuevo." },
    { q: "Imagen o vídeo: ¿cómo creo?", a: "En Herramientas, abre Crear una imagen o Crear un vídeo, o pregunta a Uttu con el botón redondo. Una imagen rápida es GPT Image 2. Una imagen fotográfica es Seedream 5.5. El vídeo desde el texto es Pruna, o Veo 3.1 lite. ANIME y CINE conservan sus modelos especializados. El presupuesto aparece antes de enviar nada." },
    { q: "¿Qué es StoryWeave?", a: "Hablar con Uttu, un panel por personaje, lugar y escena, una línea de tiempo de cuatro pistas. Abre la Alpha pública en /storyboard." },
  ],
  sheetTitle: "Cómo leer una ficha",
  sheetLead: "En Herramientas, cada tarjeta es una tarea. Tócala y se abre su ficha.",
  sheet: [
    { n: "01", title: "La tarea", body: "Lo que obtienes, en una línea, con una imagen de ejemplo." },
    { n: "02", title: "Los modelos", body: "Cada modelo que sabe hacerlo, del más barato al más caro, con lo que hace mejor. Elige uno y abre la herramienta." },
    { n: "03", title: "El precio", body: "Cada modelo muestra « ≈ X créditos estimados ». La herramienta vuelve a mostrar el presupuesto exacto antes de enviar nada." },
    { n: "04", title: "La suscripción", body: "Los modelos que necesitan una suscripción de Comfy Cloud van al final, marcados Suscripción Comfy. Los demás funcionan con créditos." },
  ],
  sheetCategories: "Abrir una categoría",
  openStudio: "Abrir el estudio",
};

export const GUIDE_HOME: Record<GuideLocale, GuideHome> = { en, fr, de, es };

export function guideHome(locale: string): GuideHome {
  return GUIDE_HOME[(locale as GuideLocale)] ?? en;
}
