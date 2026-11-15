// One card per job. Models of that job stay, cheapest usable path first.
// A job with `intent` joins the existing studio card of that intent instead of adding a second card.

import { gpuQueueEnabled } from "../gpu-queue.ts";
import { GRAPH_GAPS } from "./gaps.gen.ts";
import { blockReason } from "./registry.ts";
import type { Copy, PurposeGroup, WorkflowManifest } from "./schema.ts";
import { WORKFLOWS } from "./catalog.gen.ts";

export type QualityTier = "draft" | "standard" | "pro";

export type JobShelf = "creer" | "cast" | "set" | "video" | "retoucher" | "son" | "finish" | "3d" | "cinema" | "story";

export interface WorkflowJob {
  id: string;
  group: PurposeGroup;
  /** Home shelf. A job with `intent` does not add a second card. */
  shelf: JobShelf;
  /** Existing studio card this job joins. Absent means its own card. */
  intent?: string;
  /** GPU subscription shelf, not the credits count. */
  gpu?: boolean;
  title: Copy;
  line: Copy;
  /** Cheapest usable path first, highest quality last. */
  models: readonly string[];
}

const copy = (en: string, fr: string, de: string, es: string): Copy => ({ en, fr, de, es });

export const WORKFLOW_JOBS: readonly WorkflowJob[] = [
  { id: "game-art", shelf: "creer", group: "gaming", title: copy("Game art", "Art de jeu", "Spielgrafik", "Arte de juego"), line: copy("A still in the style of the reference.", "Une image dans le style de la référence.", "Ein Bild im Stil der Referenz.", "Una imagen en el estilo de la referencia."), models: ["game-art-sprite"] },
  { id: "sprite-sheet", shelf: "cast", group: "gaming", title: copy("Sprite sheet", "Planche de sprites", "Sprite-Bogen", "Hoja de sprites"), line: copy("A character sheet for a game.", "Une planche de personnage pour un jeu.", "Ein Charakterbogen für ein Spiel.", "Una hoja de personaje para un juego."), models: ["sprite-sheet-animated", "sprite-sheet", "iso-miniatures"] },
  { id: "material", shelf: "set", group: "gaming", title: copy("Material", "Matière", "Material", "Material"), line: copy("A tileable surface, from a sentence or a picture.", "Une surface répétable, depuis une phrase ou une image.", "Eine kachelbare Oberfläche, aus einem Satz oder einem Bild.", "Una superficie repetible, desde una frase o una imagen."), models: ["patina-material", "patina-image-material", "patina-extract", "patina-pbr"] },
  { id: "text-to-mesh", shelf: "3d", group: "gaming", title: copy("Text to mesh", "Texte vers un mesh", "Text zum Mesh", "Texto a modelo"), line: copy("A sentence becomes a mesh.", "Une phrase devient un mesh.", "Ein Satz wird ein Mesh.", "Una frase se vuelve un modelo."), models: ["meshy-text-topology"] },
  { id: "multiview-mesh", shelf: "3d", group: "gaming", title: copy("Multiview to mesh", "Plusieurs vues vers un mesh", "Mehrere Ansichten zum Mesh", "Varias vistas a un modelo"), line: copy("Front, side and back become a mesh.", "Face, profil et dos deviennent un mesh.", "Vorne, Seite und hinten werden ein Mesh.", "Frente, perfil y espalda se vuelven un modelo."), models: ["tripo-31-multiview", "tripo-p2-multiview"] },
  { id: "picture-to-mesh", shelf: "3d", group: "gaming", title: copy("Picture to mesh", "Image vers un mesh", "Bild zum Mesh", "Imagen a modelo"), line: copy("One picture becomes a mesh.", "Une image devient un mesh.", "Ein Bild wird ein Mesh.", "Una imagen se vuelve un modelo."), models: ["rodin-3d", "tripo-sheet-3d", "meshy-smart-topology"] },
  { id: "retopo", shelf: "3d", group: "gaming", title: copy("Retopo", "Retopo", "Retopo", "Retopo"), line: copy("A lighter mesh from a dense one.", "Un mesh plus léger à partir d'un mesh dense.", "Ein leichteres Mesh aus einem dichten.", "Un modelo más ligero a partir de uno denso."), models: ["hunyuan-smart-topology", "hunyuan-retopo-uv"] },

  { id: "separate-layers", shelf: "retoucher", group: "edit", title: copy("Separate layers", "Séparer les calques", "Ebenen trennen", "Separar capas"), line: copy("The picture splits into layers.", "L'image se sépare en calques.", "Das Bild teilt sich in Ebenen.", "La imagen se separa en capas."), models: ["seedream-layers"] },
  { id: "edit-picture", shelf: "retoucher", group: "edit", intent: "ret-modifier", title: copy("Edit a picture", "Retoucher une image", "Ein Bild bearbeiten", "Retocar una imagen"), line: copy("Change part of a picture.", "Changer une partie d'une image.", "Einen Teil eines Bildes ändern.", "Cambiar una parte de una imagen."), models: ["flux3-regions", "ideogram-edit", "beeble-image-edit"] },
  { id: "replace-sofa", shelf: "set", group: "edit", title: copy("Replace the sofa", "Remplacer le canapé", "Das Sofa ersetzen", "Sustituir el sofá"), line: copy("The sofa in the room is replaced.", "Le canapé de la pièce est remplacé.", "Das Sofa im Raum wird ersetzt.", "El sofá de la habitación se sustituye."), models: ["sofa-swap"] },

  { id: "product-swap", shelf: "cinema", group: "cinema", title: copy("Swap the product", "Remplacer le produit", "Das Produkt tauschen", "Cambiar el producto"), line: copy("The product in the first picture is replaced by the second.", "Le produit de la première image est remplacé par le second.", "Das Produkt im ersten Bild wird durch das zweite ersetzt.", "El producto de la primera imagen se sustituye por el de la segunda."), models: ["product-swap"] },
  { id: "product-in-hand", shelf: "cinema", group: "cinema", title: copy("Holding the product", "Le produit en main", "Das Produkt in der Hand", "Con el producto en la mano"), line: copy("The person holds the product.", "La personne tient le produit.", "Die Person hält das Produkt.", "La persona sostiene el producto."), models: ["product-in-hand"] },
  { id: "color-line-art", shelf: "cinema", group: "cinema", title: copy("Color a drawing", "Colorier un dessin", "Eine Zeichnung kolorieren", "Colorear un dibujo"), line: copy("Line art takes on color.", "Un dessin au trait prend de la couleur.", "Eine Strichzeichnung bekommt Farbe.", "Un dibujo a línea toma color."), models: ["color-line-art"] },
  { id: "exploded-view", shelf: "cinema", group: "cinema", title: copy("Exploded view", "Vue éclatée", "Explosionsdarstellung", "Vista explosionada"), line: copy("The object comes apart, then goes back together.", "L'objet se démonte, puis se remonte.", "Das Objekt fällt auseinander und setzt sich wieder zusammen.", "El objeto se separa y vuelve a unirse."), models: ["exploded-view"] },

  { id: "relight", shelf: "finish", group: "finish", intent: "ret-eclairer-ouvert", title: copy("Relight", "Rééclairer", "Neu beleuchten", "Reiluminar"), line: copy("The light on the picture changes.", "La lumière de l'image change.", "Das Licht im Bild ändert sich.", "La luz de la imagen cambia."), models: ["magnific-relight"] },
  { id: "skin", shelf: "finish", group: "finish", title: copy("Skin", "Peau", "Haut", "Piel"), line: copy("Skin detail on a portrait.", "Le détail de la peau sur un portrait.", "Hautdetail auf einem Porträt.", "Detalle de piel en un retrato."), models: ["magnific-skin"] },
  { id: "upscale-picture", shelf: "finish", group: "finish", intent: "ret-finaliser", title: copy("Larger and sharper", "Plus grand et plus net", "Größer und schärfer", "Más grande y más nítido"), line: copy("A larger picture.", "Une image plus grande.", "Ein größeres Bild.", "Una imagen más grande."), models: ["magnific-upscale"] },
  { id: "sharpen-clip", shelf: "finish", group: "finish", intent: "vid-finaliser", title: copy("Sharpen a clip", "Rendre un plan plus net", "Einen Clip schärfen", "Afilar un clip"), line: copy("Each source frame is enhanced.", "Chaque image source est améliorée.", "Jedes Quellbild wird verbessert.", "Cada fotograma de origen se mejora."), models: ["topaz-astra", "topaz-starlight"] },
  { id: "hdr", shelf: "finish", group: "finish", title: copy("HDR", "HDR", "HDR", "HDR"), line: copy("The clip gains a wider range of light.", "Le plan gagne une plus large plage de lumière.", "Der Clip gewinnt einen weiteren Lichtumfang.", "El clip gana un rango de luz más amplio."), models: ["ltx-hdr"] },

  { id: "voice-from-recording", shelf: "son", group: "sound", title: copy("Voice from a recording", "Voix depuis un enregistrement", "Stimme aus einer Aufnahme", "Voz desde una grabación"), line: copy("A short recording becomes a voice that reads a line.", "Un court enregistrement devient une voix qui lit une réplique.", "Eine kurze Aufnahme wird eine Stimme, die einen Satz liest.", "Una grabación corta se vuelve una voz que lee una frase."), models: ["fish-voice-clone", "heygen-voice"] },
  { id: "spoken-lines", shelf: "son", group: "sound", title: copy("Spoken lines", "Répliques parlées", "Gesprochene Sätze", "Frases habladas"), line: copy("A line or a short dialogue, read aloud.", "Une réplique ou un court dialogue, lu à voix haute.", "Ein Satz oder ein kurzer Dialog, laut gelesen.", "Una frase o un diálogo corto, leído en voz alta."), models: ["drama3-directed", "drama3-dialogue"] },
  { id: "clean-audio", shelf: "son", group: "sound", title: copy("Clean audio", "Nettoyer le son", "Ton säubern", "Limpiar el sonido"), line: copy("Noise drops out of a voice or a clip.", "Le bruit sort d'une voix ou d'un plan.", "Rauschen fällt aus einer Stimme oder einem Clip.", "El ruido sale de una voz o de un clip."), models: ["veed-clean-audio", "veed-clean-video", "eleven-isolate"] },
  { id: "translate-clip", shelf: "son", group: "sound", title: copy("Translate a clip", "Traduire un plan", "Einen Clip übersetzen", "Traducir un clip"), line: copy("The speech is spoken in another language.", "La parole est dite dans une autre langue.", "Die Sprache wird in einer anderen Sprache gesprochen.", "El habla se dice en otro idioma."), models: ["heygen-translate"] },
  { id: "music", shelf: "son", group: "sound", title: copy("Music", "Musique", "Musik", "Música"), line: copy("A song from a sentence.", "Une chanson depuis une phrase.", "Ein Lied aus einem Satz.", "Una canción desde una frase."), models: ["sonilo-song"] },
  { id: "make-sound", shelf: "son", group: "sound", intent: "son-bruitage-ouvert", title: copy("Make a sound", "Faire un son", "Einen Ton machen", "Hacer un sonido"), line: copy("A sound from a sentence, a picture, or another sound.", "Un son depuis une phrase, une image ou un autre son.", "Ein Ton aus einem Satz, einem Bild oder einem anderen Ton.", "Un sonido desde una frase, una imagen u otro sonido."), models: ["seed-audio-text", "seed-audio-image", "seed-audio-clip"] },
  { id: "change-voice", shelf: "son", group: "sound", title: copy("Change a voice", "Changer une voix", "Eine Stimme ändern", "Cambiar una voz"), line: copy("A recording is spoken again in another voice.", "Un enregistrement est redit dans une autre voix.", "Eine Aufnahme wird in einer anderen Stimme noch einmal gesprochen.", "Una grabación se vuelve a decir con otra voz."), models: ["eleven-speech-to-speech"] },

  { id: "outfit", shelf: "cast", group: "story", title: copy("Person and outfit", "Personne et tenue", "Person und Kleidung", "Persona y ropa"), line: copy("The person and the outfit become one picture.", "La personne et la tenue deviennent une image.", "Person und Kleidung werden ein Bild.", "La persona y la ropa pasan a ser una imagen."), models: ["outfit-combine"] },
  { id: "thumbnail", shelf: "creer", group: "story", title: copy("Thumbnail", "Vignette", "Vorschaubild", "Miniatura"), line: copy("A wide still from a picture and a short line.", "Une image large à partir d'une photo et d'une courte phrase.", "Ein breites Standbild aus einem Foto und einem kurzen Satz.", "Una imagen ancha a partir de una foto y una frase corta."), models: ["thumbnail"] },
  { id: "contact-sheet", shelf: "cast", group: "story", title: copy("Contact sheet", "Planche contact", "Kontaktbogen", "Hoja de contactos"), line: copy("Several views of one person.", "Plusieurs vues d'une personne.", "Mehrere Ansichten einer Person.", "Varias vistas de una persona."), models: ["contact-sheet", "contact-step-1"] },
  { id: "turnaround", shelf: "cast", group: "story", title: copy("Turnaround", "Tour de personnage", "Rundumansicht", "Giro de personaje"), line: copy("The same person, seen all the way around.", "La même personne, vue tout autour.", "Dieselbe Person, einmal herum gesehen.", "La misma persona, vista por completo."), models: ["turnaround-sheet"] },
  { id: "consistent-shots", shelf: "cast", group: "story", title: copy("Consistent shots", "Plans cohérents", "Einheitliche Einstellungen", "Planos coherentes"), line: copy("The same person across several shots.", "La même personne sur plusieurs plans.", "Dieselbe Person über mehrere Einstellungen.", "La misma persona en varios planos."), models: ["consistent-shots"] },
  { id: "talking-picture", shelf: "video", group: "story", intent: "vid-avatar", title: copy("Talking picture", "Image qui parle", "Sprechendes Bild", "Imagen que habla"), line: copy("A picture speaks a line or follows a voice.", "Une image dit une réplique ou suit une voix.", "Ein Bild spricht einen Satz oder folgt einer Stimme.", "Una imagen dice una frase o sigue una voz."), models: ["heygen-talking-photo", "h3-lipsync", "sync-talking-image", "veed-fabric"] },
  { id: "reframe", shelf: "video", group: "story", intent: "vid-recadrer", title: copy("Reframe a clip", "Recadrer un plan", "Einen Clip neu rahmen", "Reencuadrar un clip"), line: copy("The same clip in another frame.", "Le même plan dans un autre cadre.", "Derselbe Clip in einem anderen Rahmen.", "El mismo clip en otro encuadre."), models: ["h3-reframe", "ltx-reframe", "aspect-extend"] },
  { id: "edit-clip", shelf: "retoucher", group: "story", title: copy("Edit a clip", "Retoucher un plan", "Einen Clip bearbeiten", "Editar un clip"), line: copy("Change what happens in a moving picture.", "Changer ce qui se passe dans une image en mouvement.", "Ändern, was in einem bewegten Bild geschieht.", "Cambiar lo que ocurre en una imagen en movimiento."), models: ["beeble-switchx", "omni-flash-edit", "kling-omni-edit", "kling4-video-edit", "runway-aleph", "seedance-video-edit"] },
  { id: "picture-to-shot", shelf: "video", group: "story", intent: "vid-wan", title: copy("Picture to shot", "Image vers un plan", "Bild zur Einstellung", "Imagen a plano"), line: copy("One picture becomes a shot.", "Une image devient un plan.", "Ein Bild wird eine Einstellung.", "Una imagen se vuelve un plano."), models: ["kling4-i2v", "seedance-i2v"] },
  { id: "extend-shot", shelf: "video", group: "story", intent: "vid-continuer", title: copy("Extend a shot", "Prolonger un plan", "Eine Einstellung verlängern", "Alargar un plano"), line: copy("The clip continues.", "Le plan continue.", "Der Clip läuft weiter.", "El clip continúa."), models: ["seedance-extend"] },
  { id: "camera-move", shelf: "video", group: "story", title: copy("Camera move", "Mouvement de caméra", "Kamerabewegung", "Movimiento de cámara"), line: copy("The camera moves around the picture.", "La caméra tourne autour de l'image.", "Die Kamera bewegt sich um das Bild.", "La cámara se mueve alrededor de la imagen."), models: ["h3-camera-orbit"] },
  { id: "motion-transfer", shelf: "video", group: "story", title: copy("Motion transfer", "Transfert de mouvement", "Bewegung übertragen", "Transferir el movimiento"), line: copy("The motion of one clip lands on another picture.", "Le mouvement d'un plan se pose sur une autre image.", "Die Bewegung eines Clips landet auf einem anderen Bild.", "El movimiento de un clip cae en otra imagen."), models: ["kling-motion-control"] },
  { id: "reference-video", shelf: "video", group: "story", title: copy("Reference video", "Vidéo de référence", "Referenzvideo", "Vídeo de referencia"), line: copy("A shot guided by reference pictures.", "Un plan guidé par des images de référence.", "Eine Einstellung, geführt von Referenzbildern.", "Un plano guiado por imágenes de referencia."), models: ["kling4-reference-video"] },
  { id: "character-swap", shelf: "retoucher", group: "story", title: copy("Character swap", "Remplacer le personnage", "Figur tauschen", "Cambiar el personaje"), line: copy("The person in the clip is replaced.", "La personne du plan est remplacée.", "Die Person im Clip wird ersetzt.", "La persona del clip se sustituye."), models: ["seedance-character-swap"] },
  { id: "recast", shelf: "retoucher", group: "story", title: copy("Recast", "Recast", "Umbesetzen", "Recast"), line: copy("The person in the clip becomes someone else.", "La personne du plan devient quelqu'un d'autre.", "Die Person im Clip wird jemand anderes.", "La persona del clip pasa a ser otra."), models: ["h3-max-recast"] },
  { id: "picture-to-film", shelf: "story", group: "story", title: copy("Picture to a short film", "Image vers un court film", "Bild zu einem Kurzfilm", "Imagen a un corto"), line: copy("One picture becomes a few shots.", "Une image devient quelques plans.", "Ein Bild wird ein paar Einstellungen.", "Una imagen se vuelve unos planos."), models: ["script-to-shots"] },
  { id: "storyboard-film", shelf: "story", group: "story", title: copy("Storyboard to a film", "Storyboard vers un film", "Storyboard zum Film", "Storyboard a una película"), line: copy("A storyboard becomes a film.", "Un storyboard devient un film.", "Ein Storyboard wird ein Film.", "Un storyboard se vuelve una película."), models: ["storyboard-to-video"] },
  { id: "two-pictures-shot", shelf: "video", group: "story", title: copy("Two pictures to a shot", "Deux images vers un plan", "Zwei Bilder zur Einstellung", "Dos imágenes a un plano"), line: copy("Two pictures and a sentence become a shot.", "Deux images et une phrase deviennent un plan.", "Zwei Bilder und ein Satz werden eine Einstellung.", "Dos imágenes y una frase se vuelven un plano."), models: ["seedance-prompt-video"] },
  { id: "sheet-to-shots", shelf: "story", group: "story", title: copy("Sheet to shots", "Planche vers des plans", "Bogen zu Einstellungen", "Hoja a planos"), line: copy("Seven frames become seven shots.", "Sept images deviennent sept plans.", "Sieben Bilder werden sieben Einstellungen.", "Siete imágenes se vuelven siete planos."), models: ["kling-contact-shots"] },
  { id: "character-replacement", shelf: "video", group: "story", gpu: true, title: copy("Character replacement", "Remplacement de personnage", "Figurentausch", "Sustitución de personaje"), line: copy("Needs a Comfy GPU subscription.", "Demande un abonnement GPU Comfy.", "Braucht ein Comfy-GPU-Abo.", "Necesita una suscripción GPU de Comfy."), models: ["scail2-replacement"] },
];

const byWorkflow = new Map<string, WorkflowJob>();
for (const job of WORKFLOW_JOBS) for (const id of job.models) byWorkflow.set(id, job);

const manifests = new Map(WORKFLOWS.map(item => [item.id, item]));

export function workflowManifest(id: string): WorkflowManifest | null {
  return manifests.get(id) ?? null;
}

export function jobById(id: string): WorkflowJob | null {
  return WORKFLOW_JOBS.find(job => job.id === id) ?? null;
}

export function jobByWorkflow(id: string): WorkflowJob | null {
  return byWorkflow.get(id) ?? null;
}

/** Jobs that add their own card. Merged jobs stay inside the existing studio card. */
export function ownJobs(): WorkflowJob[] {
  return WORKFLOW_JOBS.filter(job => !job.intent && !job.gpu);
}

export function jobsInGroup(group: PurposeGroup): WorkflowJob[] {
  return ownJobs().filter(job => job.group === group);
}

/** Own cards on one home shelf. Merged jobs stay inside the existing card. */
export function jobsOnShelf(shelf: JobShelf): WorkflowJob[] {
  return ownJobs().filter(job => job.shelf === shelf);
}

export function subscriptionJobs(): WorkflowJob[] {
  return WORKFLOW_JOBS.filter(job => job.gpu);
}

export function workflowsForIntent(intent: string): WorkflowManifest[] {
  return WORKFLOW_JOBS.filter(job => job.intent === intent).flatMap(job => job.models.flatMap(id => {
    const manifest = manifests.get(id);
    return manifest ? [manifest] : [];
  }));
}

/** Credits jobs that are not already an existing studio card. */
export const NOMBRE_EMPLOIS_IMPORTES = ownJobs().length;

export function tierAt(index: number, count: number): QualityTier | null {
  if (count < 2) return null;
  if (index <= 0) return "draft";
  if (index >= count - 1) return "pro";
  return "standard";
}

export function modelUsable(id: string): boolean {
  const manifest = manifests.get(id);
  if (!manifest) return false;
  if ((GRAPH_GAPS[id] ?? []).length > 0) return false;
  return blockReason(manifest, { gpuQueue: gpuQueueEnabled() }) === null;
}

/** Cheapest model that can run. A closed-only job still opens on its first model. */
export function defaultModel(job: WorkflowJob): string {
  return job.models.find(modelUsable) ?? job.models[0];
}
