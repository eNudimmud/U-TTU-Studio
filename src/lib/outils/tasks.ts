// The Tools page: one card per job, in six categories. A card's models are its options, cheapest
// first, Comfy subscription last. An option is a catalogue intent (catalogue.ts), an imported job
// (workflow-import/jobs.ts), the scouting tool or the on-device montage. Each one appears in exactly
// one card, so the page never lists the same tool twice.

import type { FiltreGestes } from "../workflows/registre.ts";
import type { Copy, WorkflowManifest } from "../workflow-import/schema.ts";
import { defaultModel, ownJobs, subscriptionJobs, workflowManifest, workflowsForIntent, type WorkflowJob } from "../workflow-import/jobs.ts";
import { workflowQuote } from "../workflow-import/quote.ts";
import { outilsAbonnement } from "./access.ts";
import { intentDe, outilsPublics, type Outil } from "./catalogue.ts";
import { outilQuote } from "./quote.ts";
import { REPERAGE_ID } from "./vignettes.ts";

export const CATEGORIES = ["make-image", "fix-image", "make-video", "fix-video", "sound", "3d"] as const;
export type CategoryId = (typeof CATEGORIES)[number];

export function isCategory(id: string): id is CategoryId {
  return (CATEGORIES as readonly string[]).includes(id);
}

/** The on-device montage bench (no credits). It opens the Montage screen, not a #outils/<id> panel. */
export const MONTAGE_CARD = "montage";

const copy = (en: string, fr: string, de: string, es: string): Copy => ({ en, fr, de, es });

export interface Category {
  title: Copy;
  line: Copy;
  /** Label of the category switch on a phone (3 × 2 buttons). */
  short: Copy;
  /** Card whose thumbnail the tile shows. */
  thumb: string;
}

export const CATEGORY: Readonly<Record<CategoryId, Category>> = {
  "make-image": { title: copy("Make an image", "Créer une image", "Ein Bild erstellen", "Crear una imagen"), line: copy("From words or a sketch", "À partir de mots ou d'un croquis", "Aus Worten oder einer Skizze", "A partir de palabras o un boceto"), short: copy("Image", "Image", "Bild", "Imagen"), thumb: "img-flux3" },
  "fix-image": { title: copy("Fix an image", "Retoucher une image", "Ein Bild bearbeiten", "Retocar una imagen"), line: copy("Erase, background, light, enlarge", "Effacer, fond, lumière, agrandir", "Entfernen, Hintergrund, Licht, vergrößern", "Borrar, fondo, luz, ampliar"), short: copy("Fix image", "Retouche image", "Bild ändern", "Retocar imagen"), thumb: "ret-detourer" },
  "make-video": { title: copy("Make a video", "Créer une vidéo", "Ein Video erstellen", "Crear un vídeo"), line: copy("Animate a picture or a script", "Animer une image ou un texte", "Ein Bild oder einen Text animieren", "Animar una imagen o un texto"), short: copy("Video", "Vidéo", "Video", "Vídeo"), thumb: "vid-wan" },
  "fix-video": { title: copy("Fix a video", "Retoucher une vidéo", "Ein Video bearbeiten", "Retocar un vídeo"), line: copy("Edit, extend, assemble a film", "Modifier, prolonger, monter", "Ändern, verlängern, schneiden", "Editar, alargar, montar"), short: copy("Fix video", "Retouche vidéo", "Video ändern", "Retocar vídeo"), thumb: "vid-restyle" },
  sound: { title: copy("Sound & voice", "Son et voix", "Ton & Stimme", "Sonido y voz"), line: copy("Voices, music, effects", "Voix, musique, bruitages", "Stimmen, Musik, Geräusche", "Voces, música, efectos"), short: copy("Sound", "Son", "Ton", "Sonido"), thumb: "son-voix-ouverte" },
  "3d": { title: copy("3D & sets", "3D et décors", "3D & Sets", "3D y decorados"), line: copy("Objects, materials, scouting", "Objets, matières, repérage", "Objekte, Materialien, Motivsuche", "Objetos, materiales, localización"), short: copy("3D", "3D", "3D", "3D"), thumb: "3d-point" },
};

interface TaskOption {
  /** Catalogue intent head, imported job id, REPERAGE_ID or MONTAGE_CARD. */
  card: string;
  /** What this option does differently, under the model name. */
  hint?: Copy;
}

export interface Task {
  id: string;
  category: CategoryId;
  title: Copy;
  line: Copy;
  /** Extra search words (EN), on top of every locale's title and line and the model names. */
  keywords?: string;
  options: readonly TaskOption[];
}

const o = (card: string, hint?: Copy): TaskOption => (hint ? { card, hint } : { card });
const FROM_WORDS = copy("From words", "À partir de mots", "Aus Worten", "A partir de palabras");
const FROM_PICTURE = copy("From a picture", "À partir d'une image", "Aus einem Bild", "A partir de una imagen");

export const TASKS: readonly Task[] = [
  // Make an image
  { id: "create-image", category: "make-image", title: copy("Create an image", "Créer une image", "Ein Bild erstellen", "Crear una imagen"), line: copy("Describe it, pick a model", "Décris-la, choisis un modèle", "Beschreib es, wähl ein Modell", "Descríbela, elige un modelo"), keywords: "quick photo detailed lettering text logo poster", options: [
    o("img-klein", copy("Quick draft", "Brouillon rapide", "Schneller Entwurf", "Borrador rápido")),
    o("img-seedream", copy("Photo look", "Rendu photo", "Fotolook", "Aspecto de foto")),
    o("img-qwen", copy("Many details", "Beaucoup de détails", "Viele Details", "Muchos detalles")),
    o("img-ideogram", copy("Readable lettering", "Texte lisible", "Lesbare Schrift", "Texto legible")),
    o("img-nano", copy("Versatile", "Polyvalent", "Vielseitig", "Versátil")),
    o("img-flux3", copy("Highest quality", "Qualité maximale", "Höchste Qualität", "Máxima calidad")),
  ] },
  { id: "sketch", category: "make-image", title: copy("Sketch to image", "Croquis vers image", "Skizze zu Bild", "Boceto a imagen"), line: copy("Your drawing becomes a picture", "Ton dessin devient une image", "Deine Zeichnung wird ein Bild", "Tu dibujo se vuelve una imagen"), keywords: "drawing", options: [o("dec-croquis"), o("img-croquis")] },
  { id: "style", category: "make-image", title: copy("Create in a style", "Créer dans un style", "Im Stil erstellen", "Crear con un estilo"), line: copy("Borrow the look of a picture", "Reprendre le style d'une image", "Den Look eines Bildes übernehmen", "Tomar el aspecto de una imagen"), options: [o("dec-style")] },
  { id: "refs", category: "make-image", title: copy("Image from references", "Image à partir de références", "Bild aus Referenzen", "Imagen a partir de referencias"), line: copy("Combine two pictures", "Combiner deux images", "Zwei Bilder kombinieren", "Combinar dos imágenes"), options: [o("img-refs")] },
  { id: "pano", category: "make-image", title: copy("360° panorama", "Panorama 360°", "360°-Panorama", "Panorama 360°"), line: copy("A full-circle place", "Un lieu à 360°", "Ein Ort rundherum", "Un lugar en 360°"), options: [o("img-360")] },
  { id: "sheet", category: "make-image", title: copy("Character sheet", "Planche personnage", "Figurenblatt", "Hoja de personaje"), line: copy("One character, many poses", "Un personnage, plusieurs poses", "Eine Figur, viele Posen", "Un personaje, muchas poses"), keywords: "contact", options: [
    o("contact-sheet", FROM_WORDS),
    o("contact-references", copy("From your references", "À partir de tes références", "Aus deinen Referenzen", "A partir de tus referencias")),
  ] },
  { id: "angles", category: "make-image", title: copy("Character angles", "Angles du personnage", "Figurenansichten", "Ángulos del personaje"), line: copy("Front, side, back", "Face, profil, dos", "Vorne, Seite, hinten", "Frente, perfil, espalda"), keywords: "turnaround", options: [
    o("turnaround", copy("Turnaround", "Tour complet", "Rundumansicht", "Giro completo")),
    o("ret-angles-perso"),
  ] },
  { id: "outfit", category: "make-image", title: copy("Dress a character", "Habiller un personnage", "Eine Figur einkleiden", "Vestir a un personaje"), line: copy("Put an outfit on someone", "Essayer une tenue", "Jemandem ein Outfit anziehen", "Ponerle un atuendo a alguien"), keywords: "try-on clothes", options: [
    o("cast-essayage", copy("Virtual try-on", "Essayage virtuel", "Virtuelle Anprobe", "Prueba virtual")),
    o("outfit", copy("Person and outfit", "Personne et tenue", "Person und Outfit", "Persona y atuendo")),
  ] },
  { id: "product", category: "make-image", title: copy("Product shot", "Photo produit", "Produktfoto", "Foto de producto"), line: copy("Swap a product, put it in a hand", "Remplacer un produit, le mettre en main", "Ein Produkt tauschen, in eine Hand legen", "Cambiar un producto, ponerlo en una mano"), options: [
    o("product-swap", copy("Swap the product", "Remplacer le produit", "Produkt tauschen", "Cambiar el producto")),
    o("product-in-hand", copy("Held in a hand", "Tenu en main", "In der Hand", "En la mano")),
  ] },
  { id: "thumb", category: "make-image", title: copy("Video thumbnail", "Miniature vidéo", "Video-Vorschaubild", "Miniatura de vídeo"), line: copy("A cover that gets clicked", "Une miniature qui donne envie", "Ein Bild, das zum Klicken einlädt", "Una portada que invita a hacer clic"), options: [o("thumbnail")] },
  { id: "color", category: "make-image", title: copy("Color a drawing", "Colorier un dessin", "Eine Zeichnung kolorieren", "Colorear un dibujo"), line: copy("Line art to full color", "Du trait à la couleur", "Von der Linie zur Farbe", "Del trazo al color"), options: [o("color-line-art")] },
  { id: "game", category: "make-image", title: copy("Game art", "Art de jeu vidéo", "Spielgrafik", "Arte de juego"), line: copy("Sprites, icons, key art", "Sprites, icônes, visuels", "Sprites, Icons, Key Art", "Sprites, iconos, arte clave"), options: [o("game-art")] },
  // Fix an image
  { id: "remove-bg", category: "fix-image", title: copy("Remove background", "Détourer", "Hintergrund entfernen", "Quitar el fondo"), line: copy("Keep only the subject", "Garder seulement le sujet", "Nur das Motiv behalten", "Quedarse solo con el sujeto"), keywords: "cut out transparent", options: [o("ret-detourer")] },
  { id: "retouch", category: "fix-image", title: copy("Retouch with words", "Retoucher avec des mots", "Mit Worten bearbeiten", "Retocar con palabras"), line: copy("Say what to change", "Dis ce qui change", "Sag, was sich ändert", "Di qué cambia"), keywords: "modify edit", options: [
    o("ret-modifier"),
    o("edit-with-reference", copy("Follow a reference picture", "Suivre une image de référence", "Einem Referenzbild folgen", "Seguir una imagen de referencia")),
  ] },
  { id: "erase", category: "fix-image", title: copy("Erase something", "Effacer un élément", "Etwas entfernen", "Borrar algo"), line: copy("People, text, objects", "Personnes, texte, objets", "Personen, Text, Objekte", "Personas, texto, objetos"), keywords: "remove object", options: [
    o("ret-effacer-masque", copy("Paint over it", "Peindre dessus", "Darübermalen", "Pintar encima")),
    o("ret-effacer-texte", copy("Name it", "Le nommer", "Benennen", "Nombrarlo")),
  ] },
  { id: "add", category: "fix-image", title: copy("Add or replace an object", "Ajouter ou remplacer un objet", "Ein Objekt hinzufügen oder ersetzen", "Añadir o cambiar un objeto"), line: copy("Or fill an empty area", "Ou remplir une zone", "Oder eine Fläche füllen", "O rellenar una zona"), keywords: "inpaint fill", options: [
    o("ret-remplir", copy("Fill an area", "Remplir une zone", "Eine Fläche füllen", "Rellenar una zona")),
    o("ret-ajouter", copy("Add an object", "Ajouter un objet", "Ein Objekt hinzufügen", "Añadir un objeto")),
    o("ret-remplacer-objet", copy("Replace an object", "Remplacer un objet", "Ein Objekt ersetzen", "Cambiar un objeto")),
  ] },
  { id: "bg", category: "fix-image", title: copy("Change the background", "Changer le décor", "Den Hintergrund ändern", "Cambiar el fondo"), line: copy("New place behind the subject", "Un autre lieu derrière le sujet", "Ein neuer Ort hinter dem Motiv", "Otro lugar detrás del sujeto"), keywords: "replace background set", options: [
    o("dec-fond"),
    o("new-set-light", copy("New set and new light", "Nouveau décor et lumière", "Neues Set und neues Licht", "Nuevo decorado y nueva luz")),
  ] },
  { id: "extend", category: "fix-image", title: copy("Extend the frame", "Élargir le cadre", "Den Rahmen erweitern", "Ampliar el encuadre"), line: copy("See more around it", "Voir plus autour", "Mehr drumherum zeigen", "Ver más alrededor"), keywords: "outpaint widen", options: [o("ret-elargir")] },
  { id: "relight", category: "fix-image", title: copy("Relight", "Rééclairer", "Neu beleuchten", "Reiluminar"), line: copy("Change the light", "Changer la lumière", "Das Licht ändern", "Cambiar la luz"), options: [
    o("ret-eclairer-ouvert"),
    o("relight-reference", copy("Copy the light of a picture", "Copier la lumière d'une image", "Das Licht eines Bildes übernehmen", "Copiar la luz de una imagen")),
  ] },
  { id: "season", category: "fix-image", title: copy("Change the season", "Changer de saison", "Die Jahreszeit ändern", "Cambiar la estación"), line: copy("Snow, autumn, summer", "Neige, automne, été", "Schnee, Herbst, Sommer", "Nieve, otoño, verano"), options: [o("dec-saison")] },
  { id: "restyle-image", category: "fix-image", title: copy("Repaint in a style", "Repeindre dans un style", "In einem Stil neu malen", "Repintar con un estilo"), line: copy("Keep the layout, change the look", "Garder la composition, changer le style", "Aufbau behalten, Look ändern", "Mantener la composición, cambiar el estilo"), keywords: "structure", options: [
    o("dec-structure", copy("Keep the layout", "Garder la composition", "Aufbau behalten", "Mantener la composición")),
    o("dec-transfert", copy("Style transfer", "Transfert de style", "Stilübertragung", "Transferencia de estilo")),
  ] },
  { id: "recolor", category: "fix-image", title: copy("Recolor", "Recolorer", "Umfärben", "Recolorear"), line: copy("New colours, same picture", "Nouvelles couleurs", "Neue Farben, gleiches Bild", "Nuevos colores, misma imagen"), options: [o("ret-recolorier")] },
  { id: "restore", category: "fix-image", title: copy("Restore a photo", "Restaurer une photo", "Ein Foto restaurieren", "Restaurar una foto"), line: copy("Scratches, faded colours", "Rayures, couleurs passées", "Kratzer, verblasste Farben", "Rayas, colores apagados"), options: [o("ret-restaurer")] },
  { id: "layers", category: "fix-image", title: copy("Separate layers", "Séparer les calques", "Ebenen trennen", "Separar capas"), line: copy("Subject, background, props", "Sujet, fond, accessoires", "Motiv, Hintergrund, Requisiten", "Sujeto, fondo, objetos"), options: [o("separate-layers")] },
  { id: "camera-angle", category: "fix-image", title: copy("New camera angle", "Nouvel angle de caméra", "Neuer Kamerawinkel", "Nuevo ángulo de cámara"), line: copy("See the same place from elsewhere", "Le même lieu vu d'ailleurs", "Derselbe Ort von woanders", "El mismo lugar visto desde otro sitio"), options: [o("ret-camera"), o("ret-angles-decor")] },
  { id: "enlarge-image", category: "fix-image", title: copy("Enlarge an image", "Agrandir une image", "Ein Bild vergrößern", "Ampliar una imagen"), line: copy("Sharper, bigger, more detail", "Plus net, plus grand", "Schärfer, größer, mehr Details", "Más nítida, más grande, más detalle"), keywords: "upscale finish skin", options: [
    o("ret-finaliser"),
    o("skin", copy("Add skin detail", "Détail de peau", "Hautdetails hinzufügen", "Añadir detalle de piel")),
    o("creative-upscale", copy("Invent new detail", "Inventer du détail", "Neue Details erfinden", "Inventar detalle nuevo")),
  ] },
  // Make a video
  { id: "video-from-words", category: "make-video", title: copy("Video from words", "Vidéo à partir de mots", "Video aus Worten", "Vídeo a partir de palabras"), line: copy("Describe a shot", "Décris un plan", "Beschreib eine Einstellung", "Describe un plano"), options: [o("vid-texte")] },
  { id: "animate", category: "make-video", title: copy("Animate an image", "Animer une image", "Ein Bild animieren", "Animar una imagen"), line: copy("Your picture starts to move", "Ton image prend vie", "Dein Bild beginnt sich zu bewegen", "Tu imagen empieza a moverse"), options: [
    o("vid-wan"),
    o("camera-move", copy("With a camera move", "Avec un mouvement de caméra", "Mit Kamerabewegung", "Con un movimiento de cámara")),
  ] },
  { id: "talk", category: "make-video", title: copy("Make a picture talk", "Faire parler une image", "Ein Bild sprechen lassen", "Hacer hablar a una imagen"), line: copy("A face says your line", "Un visage dit ton texte", "Ein Gesicht spricht deinen Satz", "Una cara dice tu frase"), keywords: "avatar lip", options: [
    o("talking-from-line", copy("Type the line", "Écrire la réplique", "Den Satz schreiben", "Escribir la frase")),
    o("vid-avatar", copy("From a voice recording", "À partir d'une voix", "Aus einer Sprachaufnahme", "A partir de una grabación de voz")),
    o("vid-parler"),
  ] },
  { id: "shot-from-references", category: "make-video", title: copy("Shot from references", "Plan à partir de références", "Einstellung aus Referenzen", "Plano a partir de referencias"), line: copy("Your characters and places, in motion", "Tes personnages et lieux en mouvement", "Deine Figuren und Orte in Bewegung", "Tus personajes y lugares en movimiento"), options: [o("vid-omni"), o("vid-h3-refs")] },
  { id: "two-pictures", category: "make-video", title: copy("From one picture to another", "D'une image à une autre", "Von einem Bild zum anderen", "De una imagen a otra"), line: copy("Start and end frames", "Image de début et de fin", "Start- und Endbild", "Fotograma inicial y final"), keywords: "keyframes start end", options: [o("two-pictures-shot"), o("vid-raccord"), o("vid-multi"), o("vid-transition-style")] },
  { id: "motion", category: "make-video", title: copy("Copy a motion", "Copier un mouvement", "Eine Bewegung übertragen", "Copiar un movimiento"), line: copy("Someone moves like your video", "Reprendre le mouvement d'une vidéo", "Jemand bewegt sich wie in deinem Video", "Alguien se mueve como en tu vídeo"), keywords: "transfer dance", options: [o("motion-transfer"), o("vid-mouvement")] },
  { id: "short-film", category: "make-video", title: copy("Short film", "Court métrage", "Kurzfilm", "Cortometraje"), line: copy("From a script, a board or a picture", "D'un texte, d'une planche ou d'une image", "Aus einem Text, einem Board oder einem Bild", "De un texto, un storyboard o una imagen"), keywords: "storyboard scene", options: [
    o("picture-to-film", copy("From one picture", "À partir d'une image", "Aus einem Bild", "A partir de una imagen")),
    o("storyboard-film", copy("From a written scene", "D'une scène écrite", "Aus einer geschriebenen Szene", "De una escena escrita")),
    o("sheet-to-shots", copy("From a storyboard", "D'un storyboard", "Aus einem Storyboard", "De un storyboard")),
  ] },
  { id: "exploded", category: "make-video", title: copy("Exploded view", "Vue éclatée", "Explosionsansicht", "Vista explosionada"), line: copy("An object comes apart", "Un objet se démonte", "Ein Objekt zerlegt sich", "Un objeto se desmonta"), options: [o("exploded-view")] },
  { id: "video-on-sound", category: "make-video", title: copy("Video on a sound", "Vidéo sur un son", "Video zu einem Ton", "Vídeo sobre un sonido"), line: copy("Moves to your audio", "Bouge sur ton audio", "Bewegt sich zu deinem Audio", "Se mueve con tu audio"), options: [o("vid-h3-audio")] },
  // Fix a video
  { id: "assemble", category: "fix-video", title: copy("Assemble a film", "Monter un film", "Einen Film schneiden", "Montar una película"), line: copy("Put shots end to end", "Mettre les plans bout à bout", "Einstellungen aneinanderreihen", "Poner los planos uno tras otro"), keywords: "montage edit timeline", options: [o(MONTAGE_CARD)] },
  { id: "edit-shot", category: "fix-video", title: copy("Change a shot with words", "Modifier un plan avec des mots", "Eine Einstellung mit Worten ändern", "Cambiar un plano con palabras"), line: copy("Restyle, restage, edit", "Restyler, remettre en scène", "Neu stylen, neu inszenieren, ändern", "Reestilizar, reescenificar, editar"), keywords: "restyle restage", options: [
    o("edit-clip"),
    o("edit-with-still", copy("Guided by a picture", "Guidé par une image", "Von einem Bild geführt", "Guiado por una imagen")),
    o("vid-restyle", copy("Restyle the shot", "Changer le style", "Den Stil ändern", "Cambiar el estilo")),
    o("restage-clip", copy("Restage the shot", "Remettre en scène", "Neu inszenieren", "Reescenificar")),
  ] },
  { id: "extend-shot", category: "fix-video", title: copy("Make a shot longer", "Prolonger un plan", "Eine Einstellung verlängern", "Alargar un plano"), line: copy("A few more seconds", "Quelques secondes de plus", "Ein paar Sekunden mehr", "Unos segundos más"), options: [o("vid-continuer"), o("vid-prolonger")] },
  { id: "widen-shot", category: "fix-video", title: copy("Widen the frame", "Élargir le cadre", "Den Rahmen erweitern", "Ampliar el encuadre"), line: copy("Vertical to wide, or the reverse", "Vertical vers large, ou l'inverse", "Hochformat zu Breitbild, oder umgekehrt", "De vertical a panorámico, o al revés"), options: [o("vid-recadrer")] },
  { id: "video-background", category: "fix-video", title: copy("Video background", "Fond de la vidéo", "Videohintergrund", "Fondo del vídeo"), line: copy("Remove, green screen, replace", "Retirer, fond vert, remplacer", "Entfernen, Greenscreen, ersetzen", "Quitar, pantalla verde, cambiar"), keywords: "green screen", options: [
    o("vid-fond-video", copy("Remove", "Retirer", "Entfernen", "Quitar")),
    o("vid-vert", copy("Green screen", "Fond vert", "Greenscreen", "Pantalla verde")),
    o("vid-fond-remplacer", copy("Replace", "Remplacer", "Ersetzen", "Cambiar")),
    o("vid-detourer"),
  ] },
  { id: "video-erase", category: "fix-video", title: copy("Erase from a video", "Effacer dans une vidéo", "Aus einem Video entfernen", "Borrar de un vídeo"), line: copy("An object disappears", "Un objet disparaît", "Ein Objekt verschwindet", "Un objeto desaparece"), options: [o("vid-effacer-video"), o("vid-effacer")] },
  { id: "lip-sync", category: "fix-video", title: copy("Lip sync", "Synchro labiale", "Lippensynchron", "Sincronía labial"), line: copy("Lips follow a new voice", "Les lèvres suivent une voix", "Die Lippen folgen einer neuen Stimme", "Los labios siguen una voz nueva"), keywords: "dub", options: [o("vid-levres"), o("vid-doubler")] },
  { id: "replace-person", category: "fix-video", title: copy("Replace the person", "Remplacer la personne", "Die Person ersetzen", "Sustituir a la persona"), line: copy("Someone else plays the shot", "Quelqu'un d'autre joue le plan", "Jemand anderes spielt die Einstellung", "Otra persona interpreta el plano"), keywords: "character swap", options: [o("replace-person"), o("vid-genjutsu"), o("character-replacement")] },
  { id: "smooth", category: "fix-video", title: copy("Smooth motion", "Fluidifier", "Bewegung glätten", "Suavizar el movimiento"), line: copy("More frames, softer motion", "Plus d'images, mouvement fluide", "Mehr Bilder, weichere Bewegung", "Más fotogramas, movimiento suave"), keywords: "interpolation", options: [o("vid-fluidifier")] },
  { id: "enlarge-video", category: "fix-video", title: copy("Enlarge a video", "Agrandir une vidéo", "Ein Video vergrößern", "Ampliar un vídeo"), line: copy("Sharper, or HDR light", "Plus nette, ou lumière HDR", "Schärfer, oder HDR-Licht", "Más nítido, o luz HDR"), keywords: "upscale hdr finish", options: [
    o("vid-finaliser"),
    o("hdr", copy("Widen the light range", "Élargir la plage de lumière", "Den Lichtumfang erweitern", "Ampliar el rango de luz")),
  ] },
  { id: "title-card", category: "fix-video", title: copy("Title card", "Carton de titre", "Titelkarte", "Rótulo de título"), line: copy("A clean vector title", "Un titre vectoriel net", "Ein sauberer Vektortitel", "Un título vectorial limpio"), options: [o("mont-titre")] },
  // Sound & voice
  { id: "voice", category: "sound", title: copy("Voice from text", "Voix à partir d'un texte", "Stimme aus Text", "Voz a partir de un texto"), line: copy("Type it, hear it", "Écris, écoute", "Schreiben, anhören", "Escríbelo, escúchalo"), keywords: "tts speech", options: [o("son-voix-ouverte")] },
  { id: "dialogue", category: "sound", title: copy("Dialogue", "Dialogue", "Dialog", "Diálogo"), line: copy("Several voices talk", "Plusieurs voix se répondent", "Mehrere Stimmen sprechen", "Varias voces hablan"), options: [o("son-dialogue")] },
  { id: "voice-from-recording", category: "sound", title: copy("Voice from a recording", "Voix à partir d'un enregistrement", "Stimme aus einer Aufnahme", "Voz a partir de una grabación"), line: copy("Read a text with that voice", "Lire un texte avec cette voix", "Einen Text mit dieser Stimme lesen", "Leer un texto con esa voz"), keywords: "clone", options: [o("voice-from-recording")] },
  { id: "change-voice", category: "sound", title: copy("Change a voice", "Changer une voix", "Eine Stimme ändern", "Cambiar una voz"), line: copy("Same words, another voice", "Mêmes mots, autre voix", "Gleiche Worte, andere Stimme", "Mismas palabras, otra voz"), options: [o("change-voice"), o("son-clone")] },
  { id: "clean-sound", category: "sound", title: copy("Clean the sound", "Nettoyer le son", "Den Ton säubern", "Limpiar el sonido"), line: copy("Remove noise from a voice or a shot", "Retirer le bruit d'une voix ou d'un plan", "Rauschen aus einer Stimme oder Einstellung entfernen", "Quitar el ruido de una voz o un plano"), options: [
    o("clean-voice", copy("A voice", "Une voix", "Eine Stimme", "Una voz")),
    o("clean-clip-sound", copy("A shot's sound", "Le son d'un plan", "Der Ton einer Einstellung", "El sonido de un plano")),
  ] },
  { id: "sound-effects", category: "sound", title: copy("Sound effects", "Bruitages", "Geräusche", "Efectos de sonido"), line: copy("From words, a picture or a video", "À partir de mots, d'une image ou d'une vidéo", "Aus Worten, einem Bild oder einem Video", "A partir de palabras, una imagen o un vídeo"), keywords: "sfx foley", options: [o("son-bruitage-ouvert", FROM_WORDS), o("sound-from-picture", FROM_PICTURE), o("son-bruitage-video")] },
  { id: "reshape-sound", category: "sound", title: copy("Reshape a sound", "Transformer un son", "Einen Ton umformen", "Transformar un sonido"), line: copy("Your recording, reimagined", "Ton enregistrement réinventé", "Deine Aufnahme, neu gedacht", "Tu grabación, reinventada"), options: [o("sound-from-clip")] },
  { id: "music", category: "sound", title: copy("Music", "Musique", "Musik", "Música"), line: copy("A score for your film", "Une musique pour ton film", "Musik für deinen Film", "Una música para tu película"), keywords: "score soundtrack", options: [o("music"), o("son-musique-ouverte"), o("son-musique-video")] },
  { id: "translate", category: "sound", title: copy("Translate a shot", "Traduire un plan", "Eine Einstellung übersetzen", "Traducir un plano"), line: copy("Same voice, another language", "Même voix, autre langue", "Gleiche Stimme, andere Sprache", "Misma voz, otro idioma"), keywords: "dub", options: [o("translate-clip")] },
  { id: "split", category: "sound", title: copy("Split voice and music", "Séparer voix et musique", "Stimme und Musik trennen", "Separar voz y música"), line: copy("Two clean tracks", "Deux pistes propres", "Zwei saubere Spuren", "Dos pistas limpias"), keywords: "stems", options: [o("son-separer")] },
  // 3D & sets
  { id: "image-to-3d", category: "3d", title: copy("Image to 3D", "Image vers 3D", "Bild zu 3D", "Imagen a 3D"), line: copy("A picture becomes an object", "Une image devient un objet", "Ein Bild wird ein Objekt", "Una imagen se vuelve un objeto"), keywords: "mesh", options: [
    o("3d-point"),
    o("multiview-mesh", copy("From several views", "À partir de plusieurs vues", "Aus mehreren Ansichten", "A partir de varias vistas")),
    o("views-to-mesh", copy("Game-ready mesh", "Maillage prêt pour un jeu", "Spielfertiges Mesh", "Malla lista para juegos")),
    o("3d-ouvert"),
  ] },
  { id: "3d-from-words", category: "3d", title: copy("3D from words", "3D à partir de mots", "3D aus Worten", "3D a partir de palabras"), line: copy("Describe an object", "Décris un objet", "Beschreib ein Objekt", "Describe un objeto"), keywords: "mesh", options: [o("text-to-mesh")] },
  { id: "material", category: "3d", title: copy("Make a material", "Créer une matière", "Ein Material erstellen", "Crear un material"), line: copy("Wood, stone, fabric for 3D", "Bois, pierre, tissu pour la 3D", "Holz, Stein, Stoff für 3D", "Madera, piedra, tela para 3D"), keywords: "texture pbr", options: [
    o("material-text", FROM_WORDS),
    o("material-picture", FROM_PICTURE),
    o("material-extract", copy("Extract from a photo", "Extraire d'une photo", "Aus einem Foto lösen", "Extraer de una foto")),
    o("material-pbr", copy("3D-ready texture", "Texture prête pour la 3D", "3D-fertige Textur", "Textura lista para 3D")),
  ] },
  { id: "scout", category: "3d", title: copy("Scout a location", "Repérer un lieu", "Einen Drehort erkunden", "Localizar un lugar"), line: copy("Walk a real place in 3D", "Parcourir un vrai lieu en 3D", "Einen echten Ort in 3D begehen", "Recorrer un lugar real en 3D"), keywords: "scouting place", options: [o(REPERAGE_ID)] },
];

/** Old Tools section ids (#outils/<id>, PR #341) and the category that now holds most of their tools.
 *  #outils/montage is not a section: it opens the Montage tool. */
export const CATEGORY_OF_SECTION: Readonly<Record<string, CategoryId>> = {
  creer: "make-image",
  cast: "make-image",
  set: "3d",
  "3d": "3d",
  video: "make-video",
  retoucher: "fix-image",
  son: "sound",
  finish: "fix-image",
};

/** The category a #outils/<id> address shows: a category id, or an old section id. Null for anything else. */
export function categoryOf(id: string): CategoryId | null {
  if (isCategory(id)) return id;
  return Object.hasOwn(CATEGORY_OF_SECTION, id) ? CATEGORY_OF_SECTION[id] : null;
}

/** What one option costs and what opens. */
export type OptionSource =
  | { kind: "outil"; outil: Outil; offer: Outil | WorkflowManifest }
  | { kind: "job"; job: WorkflowJob; manifest: WorkflowManifest | null }
  | { kind: "reperage" }
  | { kind: "montage" };

export interface ResolvedOption {
  card: string;
  hint?: Copy;
  billing: "credits" | "subscription" | "free";
  /** Sort figure: the cheapest estimate (a rate counts five seconds). Null when no estimate is known. */
  credits: number | null;
  source: OptionSource;
}

export interface ResolvedTask extends Omit<Task, "options"> {
  options: readonly ResolvedOption[];
}

/** The cheapest way to run a catalogue card: its own models, or a credits workflow joined to it. */
function cheapestOffer(outil: Outil, filtre: FiltreGestes): { offer: Outil | WorkflowManifest; credits: number | null } {
  const quote = outilQuote(outil, { seconds: outil.id === "vid-avatar" ? undefined : 5, mesh: "objet" });
  let offer: Outil | WorkflowManifest = outil;
  let credits = quote?.credits ?? null;
  if (!filtre.creditsOnly) return { offer, credits };
  for (const extra of workflowsForIntent(intentDe(outil.id))) {
    const amount = workflowQuote(extra)?.credits;
    if (amount !== undefined && (credits === null || amount < credits)) {
      credits = amount;
      offer = extra;
    }
  }
  return { offer, credits };
}

function resolve(option: TaskOption, filtre: FiltreGestes, credit: Map<string, Outil>, sub: Map<string, Outil>, jobs: Map<string, WorkflowJob>, gpuJobs: Map<string, WorkflowJob>): ResolvedOption | null {
  const base = option.hint ? { card: option.card, hint: option.hint } : { card: option.card };
  if (option.card === REPERAGE_ID) return { ...base, billing: "free", credits: 0, source: { kind: "reperage" } };
  if (option.card === MONTAGE_CARD) return { ...base, billing: "free", credits: 0, source: { kind: "montage" } };
  const outil = credit.get(option.card);
  if (outil) {
    const { offer, credits } = cheapestOffer(outil, filtre);
    return { ...base, billing: "credits", credits, source: { kind: "outil", outil, offer } };
  }
  const subOutil = sub.get(option.card);
  if (subOutil) return { ...base, billing: "subscription", credits: null, source: { kind: "outil", outil: subOutil, offer: subOutil } };
  const job = jobs.get(option.card);
  if (job) {
    const manifest = workflowManifest(defaultModel(job));
    const credits = manifest && manifest.billing !== "gpu" ? workflowQuote(manifest)?.credits ?? null : null;
    return { ...base, billing: "credits", credits, source: { kind: "job", job, manifest } };
  }
  const gpuJob = gpuJobs.get(option.card);
  if (gpuJob) return { ...base, billing: "subscription", credits: null, source: { kind: "job", job: gpuJob, manifest: workflowManifest(defaultModel(gpuJob)) } };
  return null;
}

const rank = (option: ResolvedOption) =>
  option.billing === "subscription" ? Number.MAX_VALUE : option.credits ?? Number.MAX_SAFE_INTEGER;

/** The cards this build can run, each with its ready options, cheapest first and subscription last. */
export function tasksFor(filtre: FiltreGestes = {}): ResolvedTask[] {
  const byHead = (items: readonly Outil[]) => new Map(items.map(item => [intentDe(item.id), item]));
  const credit = byHead(outilsPublics(filtre));
  const sub = byHead(outilsAbonnement(filtre));
  const jobs = new Map((filtre.openWeightsOnly ? [] : ownJobs()).map(job => [job.id, job]));
  const gpuJobs = new Map((filtre.openWeightsOnly ? [] : subscriptionJobs()).map(job => [job.id, job]));
  return TASKS.flatMap(task => {
    const options = task.options
      .flatMap(option => resolve(option, filtre, credit, sub, jobs, gpuJobs) ?? [])
      .map((option, index) => ({ option, index }))
      .sort((a, b) => rank(a.option) - rank(b.option) || a.index - b.index)
      .map(item => item.option);
    return options.length > 0 ? [{ ...task, options }] : [];
  });
}

