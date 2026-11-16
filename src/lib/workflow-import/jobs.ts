// One card per job. Two templates share a card only when they do the same job
// with the same inputs and differ by model. A job with `intent` joins the
// existing studio card of that intent instead of adding a second card.

import { gpuQueueEnabled } from "../gpu-queue.ts";
import { GRAPH_GAPS } from "./gaps.gen.ts";
import { blockReason } from "./registry.ts";
import type { Copy, PurposeGroup, WorkflowManifest } from "./schema.ts";
import { WORKFLOWS } from "./catalog.gen.ts";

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
  { id: "sprite-animated", shelf: "cast", group: "gaming", title: copy("Animated sprite sheet", "Planche de sprites animée", "Animiertes Sprite-Blatt", "Hoja de sprites animada"), line: copy("One picture becomes an animated sprite sheet.", "Une image devient une planche de sprites animée.", "Ein Bild wird ein animiertes Sprite-Blatt.", "Una imagen se vuelve una hoja de sprites animada."), models: ["sprite-sheet-animated"] },
  { id: "sprite-frames", shelf: "cast", group: "gaming", title: copy("Sprite animations", "Animations de sprite", "Sprite-Animationen", "Animaciones de sprite"), line: copy("One sprite becomes separate idle, attack, walk and jump frames.", "Un sprite devient des images séparées : attente, attaque, marche et saut.", "Aus einem Sprite werden getrennte Bilder für Warten, Angriff, Gehen und Springen.", "Un sprite se convierte en imágenes separadas de espera, ataque, caminar y salto."), models: ["sprite-sheet"] },
  { id: "iso-miniatures", shelf: "cast", group: "gaming", title: copy("Isometric miniatures", "Figurines isométriques", "Isometrische Miniaturen", "Miniaturas isométricas"), line: copy("A person becomes four isometric miniatures.", "Une personne devient quatre figurines isométriques.", "Aus einer Person werden vier isometrische Miniaturen.", "Una persona se convierte en cuatro miniaturas isométricas."), models: ["iso-miniatures"] },
  { id: "material-text", shelf: "set", group: "gaming", title: copy("Material from text", "Matière depuis un texte", "Material aus Text", "Material desde un texto"), line: copy("A description becomes a tileable material: colour, normal, roughness, metal and height.", "Une description devient un matériau qui se répète : couleur, normal, rugosité, métal et hauteur.", "Aus einer Beschreibung wird ein kachelbares Material: Farbe, Normale, Rauheit, Metall und Höhe.", "Una descripción se convierte en un material que se repite: color, normal, rugosidad, metal y altura."), models: ["patina-material"] },
  { id: "material-picture", shelf: "set", group: "gaming", title: copy("Material from a picture", "Matière depuis une image", "Material aus einem Bild", "Material desde una imagen"), line: copy("The surface in the picture becomes a tileable material.", "La surface de l'image devient une matière répétable.", "Die Oberfläche im Bild wird ein kachelbares Material.", "La superficie de la imagen se vuelve un material repetible."), models: ["patina-image-material"] },
  { id: "material-extract", shelf: "set", group: "gaming", title: copy("Extract a material", "Extraire une matière", "Ein Material herauslösen", "Extraer un material"), line: copy("The named surface is lifted off the picture.", "La surface nommée est extraite de l'image.", "Die genannte Oberfläche wird aus dem Bild gelöst.", "La superficie nombrada se extrae de la imagen."), models: ["patina-extract"] },
  { id: "material-pbr", shelf: "set", group: "gaming", title: copy("PBR maps from a picture", "Cartes PBR depuis une image", "PBR-Karten aus einem Bild", "Mapas PBR desde una imagen"), line: copy("Maps from the picture.", "Des cartes à partir de l'image.", "Karten aus dem Bild.", "Mapas a partir de la imagen."), models: ["patina-pbr"] },
  { id: "text-to-mesh", shelf: "3d", group: "gaming", title: copy("Text to mesh", "Texte vers un mesh", "Text zum Mesh", "Texto a modelo"), line: copy("A sentence becomes a mesh.", "Une phrase devient un mesh.", "Ein Satz wird ein Mesh.", "Una frase se vuelve un modelo."), models: ["meshy-text-topology"] },
  { id: "multiview-mesh", shelf: "3d", group: "gaming", title: copy("Multiview to mesh", "Plusieurs vues vers un mesh", "Mehrere Ansichten zum Mesh", "Varias vistas a un modelo"), line: copy("Front, side and back become a mesh.", "Face, profil et dos deviennent un mesh.", "Vorne, Seite und hinten werden ein Mesh.", "Frente, perfil y espalda se vuelven un modelo."), models: ["tripo-31-multiview"] },
  { id: "views-to-mesh", shelf: "3d", group: "gaming", title: copy("Views to a game mesh", "Vues vers un mesh de jeu", "Ansichten zum Spiel-Mesh", "Vistas a un modelo de juego"), line: copy("Two views become a game mesh.", "Deux vues deviennent un mesh de jeu.", "Zwei Ansichten werden ein Spiel-Mesh.", "Dos vistas se vuelven un modelo de juego."), models: ["tripo-p2-multiview"] },
  { id: "picture-to-mesh", shelf: "3d", group: "gaming", title: copy("Picture to mesh", "Image vers un mesh", "Bild zum Mesh", "Imagen a modelo"), line: copy("One picture becomes a mesh.", "Une image devient un mesh.", "Ein Bild wird ein Mesh.", "Una imagen se vuelve un modelo."), models: ["rodin-3d", "tripo-sheet-3d"] },
  { id: "mesh-budget", shelf: "3d", group: "gaming", title: copy("Mesh at a face budget", "Mesh avec un budget de faces", "Mesh mit einem Flächenbudget", "Modelo con un presupuesto de caras"), line: copy("One picture becomes a mesh with a chosen face count.", "Une image devient un mesh avec un nombre de faces choisi.", "Ein Bild wird ein Mesh mit einer gewählten Flächenzahl.", "Una imagen se vuelve un modelo con un número de caras elegido."), models: ["meshy-smart-topology"] },
  { id: "smart-topology", shelf: "3d", group: "gaming", title: copy("Smart topology", "Topologie intelligente", "Intelligente Topologie", "Topología inteligente"), line: copy("A dense mesh becomes a lighter one.", "Un mesh dense devient un mesh plus léger.", "Ein dichtes Mesh wird ein leichteres.", "Un modelo denso se vuelve uno más ligero."), models: ["hunyuan-smart-topology"] },
  { id: "retopo-uv", shelf: "3d", group: "gaming", title: copy("Retopo and UVs", "Retopo et UV", "Retopo und UVs", "Retopo y UV"), line: copy("A mesh is rebuilt, with UVs.", "Un mesh est reconstruit, avec des UV.", "Ein Mesh wird neu aufgebaut, mit UVs.", "Un modelo se reconstruye, con UV."), models: ["hunyuan-retopo-uv"] },

  { id: "separate-layers", shelf: "retoucher", group: "edit", title: copy("Separate layers", "Séparer les calques", "Ebenen trennen", "Separar capas"), line: copy("The picture splits into layers.", "L'image se sépare en calques.", "Das Bild teilt sich in Ebenen.", "La imagen se separa en capas."), models: ["seedream-layers"] },
  { id: "edit-picture", shelf: "retoucher", group: "edit", intent: "ret-modifier", title: copy("Edit a picture", "Retoucher une image", "Ein Bild bearbeiten", "Retocar una imagen"), line: copy("Change part of a picture.", "Changer une partie d'une image.", "Einen Teil eines Bildes ändern.", "Cambiar una parte de una imagen."), models: ["flux3-regions", "ideogram-edit"] },
  { id: "edit-with-reference", shelf: "retoucher", group: "edit", title: copy("Edit with a reference", "Retoucher avec une référence", "Mit einer Referenz bearbeiten", "Retocar con una referencia"), line: copy("The picture changes toward the reference.", "L'image change vers la référence.", "Das Bild ändert sich zur Referenz hin.", "La imagen cambia hacia la referencia."), models: ["beeble-image-edit"] },
  { id: "replace-sofa", shelf: "set", group: "edit", title: copy("Replace the sofa", "Remplacer le canapé", "Das Sofa ersetzen", "Sustituir el sofá"), line: copy("The sofa in the room is replaced.", "Le canapé de la pièce est remplacé.", "Das Sofa im Raum wird ersetzt.", "El sofá de la habitación se sustituye."), models: ["sofa-swap"] },

  { id: "product-swap", shelf: "cinema", group: "cinema", title: copy("Swap the product", "Remplacer le produit", "Das Produkt tauschen", "Cambiar el producto"), line: copy("The product in the first picture is replaced by the second.", "Le produit de la première image est remplacé par le second.", "Das Produkt im ersten Bild wird durch das zweite ersetzt.", "El producto de la primera imagen se sustituye por el de la segunda."), models: ["product-swap"] },
  { id: "product-in-hand", shelf: "cinema", group: "cinema", title: copy("Holding the product", "Le produit en main", "Das Produkt in der Hand", "Con el producto en la mano"), line: copy("The person holds the product.", "La personne tient le produit.", "Die Person hält das Produkt.", "La persona sostiene el producto."), models: ["product-in-hand"] },
  { id: "color-line-art", shelf: "cinema", group: "cinema", title: copy("Color a drawing", "Colorier un dessin", "Eine Zeichnung kolorieren", "Colorear un dibujo"), line: copy("Line art takes on color.", "Un dessin au trait prend de la couleur.", "Eine Strichzeichnung bekommt Farbe.", "Un dibujo a línea toma color."), models: ["color-line-art"] },
  { id: "exploded-view", shelf: "cinema", group: "cinema", title: copy("Exploded view", "Vue éclatée", "Explosionsdarstellung", "Vista explosionada"), line: copy("The object comes apart, then goes back together.", "L'objet se démonte, puis se remonte.", "Das Objekt fällt auseinander und setzt sich wieder zusammen.", "El objeto se separa y vuelve a unirse."), models: ["exploded-view"] },

  { id: "relight-reference", shelf: "finish", group: "finish", title: copy("Relight from a reference", "Rééclairer depuis une référence", "Neu beleuchten nach einer Referenz", "Reiluminar desde una referencia"), line: copy("The light on the picture follows a reference picture and a sentence.", "La lumière de l'image suit une image de référence et une phrase.", "Das Licht im Bild folgt einem Referenzbild und einem Satz.", "La luz de la imagen sigue una imagen de referencia y una frase."), models: ["magnific-relight"] },
  { id: "skin", shelf: "finish", group: "finish", title: copy("Skin", "Peau", "Haut", "Piel"), line: copy("Skin detail on a portrait.", "Le détail de la peau sur un portrait.", "Hautdetail auf einem Porträt.", "Detalle de piel en un retrato."), models: ["magnific-skin"] },
  { id: "creative-upscale", shelf: "finish", group: "finish", title: copy("Creative upscale", "Agrandissement créatif", "Kreatives Vergrößern", "Ampliación creativa"), line: copy("A sentence guides a larger picture.", "Une phrase guide une image plus grande.", "Ein Satz führt ein größeres Bild.", "Una frase guía una imagen más grande."), models: ["magnific-upscale"] },
  { id: "sharpen-clip", shelf: "finish", group: "finish", intent: "vid-finaliser", title: copy("Sharpen a clip", "Rendre un plan plus net", "Einen Clip schärfen", "Afilar un clip"), line: copy("Each source frame is enhanced.", "Chaque image source est améliorée.", "Jedes Quellbild wird verbessert.", "Cada fotograma de origen se mejora."), models: ["topaz-astra", "topaz-starlight"] },
  { id: "hdr", shelf: "finish", group: "finish", title: copy("HDR", "HDR", "HDR", "HDR"), line: copy("The clip gains a wider range of light.", "Le plan gagne une plus large plage de lumière.", "Der Clip gewinnt einen weiteren Lichtumfang.", "El clip gana un rango de luz más amplio."), models: ["ltx-hdr"] },

  { id: "voice-from-recording", shelf: "son", group: "sound", title: copy("Voice from a recording", "Voix depuis un enregistrement", "Stimme aus einer Aufnahme", "Voz desde una grabación"), line: copy("A short recording becomes a voice that reads a line.", "Un court enregistrement devient une voix qui lit une réplique.", "Eine kurze Aufnahme wird eine Stimme, die einen Satz liest.", "Una grabación corta se vuelve una voz que lee una frase."), models: ["fish-voice-clone", "heygen-voice"] },
  { id: "directed-voice", shelf: "son", group: "sound", title: copy("Directed voice", "Voix dirigée", "Geführte Stimme", "Voz dirigida"), line: copy("One line, read with a direction.", "Une réplique, lue avec une direction.", "Ein Satz, mit einer Regieanweisung gelesen.", "Una frase, leída con una dirección."), models: ["drama3-directed"] },
  { id: "dialogue", shelf: "son", group: "sound", title: copy("A dialogue", "Un dialogue", "Ein Dialog", "Un diálogo"), line: copy("A short dialogue, read aloud.", "Un court dialogue, lu à voix haute.", "Ein kurzer Dialog, laut gelesen.", "Un diálogo corto, leído en voz alta."), models: ["drama3-dialogue"] },
  { id: "clean-voice", shelf: "son", group: "sound", title: copy("Clean the voice", "Nettoyer la voix", "Die Stimme säubern", "Limpiar la voz"), line: copy("Noise drops out of a voice recording.", "Le bruit sort d'un enregistrement de voix.", "Rauschen fällt aus einer Stimmaufnahme.", "El ruido sale de una grabación de voz."), models: ["veed-clean-audio"] },
  { id: "clean-clip-sound", shelf: "son", group: "sound", title: copy("Clean the clip's sound", "Nettoyer le son du plan", "Den Ton des Clips säubern", "Limpiar el sonido del clip"), line: copy("Noise drops out of a clip.", "Le bruit sort d'un plan.", "Rauschen fällt aus einem Clip.", "El ruido sale de un clip."), models: ["veed-clean-video"] },
  { id: "isolate-voice", shelf: "son", group: "sound", title: copy("Isolate the voice", "Isoler la voix", "Die Stimme isolieren", "Aislar la voz"), line: copy("The voice is kept, and the rest drops out.", "La voix reste, et le reste sort.", "Die Stimme bleibt, der Rest fällt weg.", "La voz se queda, y el resto sale."), models: ["eleven-isolate"] },
  { id: "translate-clip", shelf: "son", group: "sound", title: copy("Translate a clip", "Traduire un plan", "Einen Clip übersetzen", "Traducir un clip"), line: copy("The speech is spoken in another language.", "La parole est dite dans une autre langue.", "Die Sprache wird in einer anderen Sprache gesprochen.", "El habla se dice en otro idioma."), models: ["heygen-translate"] },
  { id: "music", shelf: "son", group: "sound", title: copy("Music", "Musique", "Musik", "Música"), line: copy("A song from a sentence.", "Une chanson depuis une phrase.", "Ein Lied aus einem Satz.", "Una canción desde una frase."), models: ["sonilo-song"] },
  { id: "sound-from-text", shelf: "son", group: "sound", intent: "son-bruitage-ouvert", title: copy("Sound from a sentence", "Son depuis une phrase", "Ton aus einem Satz", "Sonido desde una frase"), line: copy("A sentence becomes a sound.", "Une phrase devient un son.", "Ein Satz wird ein Ton.", "Una frase se vuelve un sonido."), models: ["seed-audio-text"] },
  { id: "sound-from-picture", shelf: "son", group: "sound", title: copy("Sound from a picture", "Son depuis une image", "Ton aus einem Bild", "Sonido desde una imagen"), line: copy("A picture and a sentence become a sound.", "Une image et une phrase deviennent un son.", "Ein Bild und ein Satz werden ein Ton.", "Una imagen y una frase se vuelven un sonido."), models: ["seed-audio-image"] },
  { id: "sound-from-clip", shelf: "son", group: "sound", title: copy("Sound from a clip", "Son depuis un son", "Ton aus einem Ton", "Sonido desde un sonido"), line: copy("A recording and a sentence become a sound.", "Un enregistrement et une phrase deviennent un son.", "Eine Aufnahme und ein Satz werden ein Ton.", "Una grabación y una frase se vuelven un sonido."), models: ["seed-audio-clip"] },
  { id: "change-voice", shelf: "son", group: "sound", title: copy("Change a voice", "Changer une voix", "Eine Stimme ändern", "Cambiar una voz"), line: copy("A recording is spoken again in another voice.", "Un enregistrement est redit dans une autre voix.", "Eine Aufnahme wird in einer anderen Stimme noch einmal gesprochen.", "Una grabación se vuelve a decir con otra voz."), models: ["eleven-speech-to-speech"] },

  { id: "outfit", shelf: "cast", group: "story", title: copy("Person and outfit", "Personne et tenue", "Person und Kleidung", "Persona y ropa"), line: copy("The person and the outfit become one picture.", "La personne et la tenue deviennent une image.", "Person und Kleidung werden ein Bild.", "La persona y la ropa pasan a ser una imagen."), models: ["outfit-combine"] },
  { id: "thumbnail", shelf: "creer", group: "story", title: copy("Thumbnail", "Vignette", "Vorschaubild", "Miniatura"), line: copy("A wide still from a picture and a short line.", "Une image large à partir d'une photo et d'une courte phrase.", "Ein breites Standbild aus einem Foto und einem kurzen Satz.", "Una imagen ancha a partir de una foto y una frase corta."), models: ["thumbnail"] },
  { id: "contact-sheet", shelf: "cast", group: "story", title: copy("Contact sheet", "Planche contact", "Kontaktbogen", "Hoja de contactos"), line: copy("Several views of one person.", "Plusieurs vues d'une personne.", "Mehrere Ansichten einer Person.", "Varias vistas de una persona."), models: ["contact-sheet"] },
  { id: "contact-references", shelf: "cast", group: "story", title: copy("Contact sheet from references", "Planche contact depuis des références", "Kontaktbogen aus Referenzen", "Hoja de contactos desde referencias"), line: copy("A person, a place and a prop become one sheet.", "Une personne, un lieu et un accessoire deviennent une planche.", "Person, Ort und Requisit werden ein Bogen.", "Una persona, un lugar y un objeto se vuelven una hoja."), models: ["contact-step-1"] },
  { id: "turnaround", shelf: "cast", group: "story", title: copy("Turnaround", "Tour de personnage", "Rundumansicht", "Giro de personaje"), line: copy("The same person, seen all the way around.", "La même personne, vue tout autour.", "Dieselbe Person, einmal herum gesehen.", "La misma persona, vista por completo."), models: ["turnaround-sheet"] },
  { id: "consistent-shots", shelf: "cast", group: "story", title: copy("Consistent shots", "Plans cohérents", "Einheitliche Einstellungen", "Planos coherentes"), line: copy("The same person across several shots.", "La même personne sur plusieurs plans.", "Dieselbe Person über mehrere Einstellungen.", "La misma persona en varios planos."), models: ["consistent-shots"] },
  { id: "talking-from-line", shelf: "video", group: "story", title: copy("Talking picture", "Image qui parle", "Sprechendes Bild", "Imagen que habla"), line: copy("A picture speaks a written line.", "Une image dit une réplique écrite.", "Ein Bild spricht einen geschriebenen Satz.", "Una imagen dice una frase escrita."), models: ["heygen-talking-photo"] },
  { id: "talking-from-voice", shelf: "video", group: "story", title: copy("Talking picture from a voice", "Image qui suit une voix", "Bild folgt einer Stimme", "Imagen que sigue una voz"), line: copy("A picture follows a voice recording.", "Une image suit un enregistrement de voix.", "Ein Bild folgt einer Stimmaufnahme.", "Una imagen sigue una grabación de voz."), models: ["h3-lipsync", "veed-fabric"] },
  { id: "speak-the-line", shelf: "video", group: "story", title: copy("Speak the line", "Dire la réplique", "Den Satz sprechen", "Decir la frase"), line: copy("A picture follows a voice and a written line.", "Une image suit une voix et une réplique écrite.", "Ein Bild folgt einer Stimme und einem geschriebenen Satz.", "Una imagen sigue una voz y una frase escrita."), models: ["sync-talking-image"] },
  { id: "widen-frame", shelf: "video", group: "story", title: copy("Widen the frame", "Élargir le cadre", "Den Rahmen erweitern", "Ampliar el encuadre"), line: copy("The clip widens from a written direction.", "Le plan s'élargit depuis une direction écrite.", "Der Clip wird aus einer schriftlichen Angabe weiter.", "El clip se amplía desde una indicación escrita."), models: ["h3-reframe"] },
  { id: "reframe-clip", shelf: "video", group: "story", title: copy("Reframe the clip", "Recadrer le plan", "Den Clip neu rahmen", "Reencuadrar el clip"), line: copy("The same clip in another frame.", "Le même plan dans un autre cadre.", "Derselbe Clip in einem anderen Rahmen.", "El mismo clip en otro encuadre."), models: ["ltx-reframe"] },
  { id: "extend-frame", shelf: "video", group: "story", title: copy("Extend the frame", "Étendre le cadre", "Den Rahmen ausdehnen", "Extender el encuadre"), line: copy("The clip grows into a horizontal or vertical frame.", "Le plan grandit vers un cadre horizontal ou vertical.", "Der Clip wächst in einen horizontalen oder vertikalen Rahmen.", "El clip crece hacia un encuadre horizontal o vertical."), models: ["aspect-extend"] },
  { id: "new-set-light", shelf: "retoucher", group: "story", title: copy("New set and light", "Nouveau décor et nouvelle lumière", "Neues Set und neues Licht", "Nuevo decorado y nueva luz"), line: copy("The clip gets a new set and a new light.", "Le plan reçoit un nouveau décor et une nouvelle lumière.", "Der Clip bekommt ein neues Set und ein neues Licht.", "El clip recibe un decorado nuevo y una luz nueva."), models: ["beeble-switchx"] },
  { id: "edit-clip", shelf: "retoucher", group: "story", title: copy("Edit a clip", "Retoucher un plan", "Einen Clip bearbeiten", "Editar un clip"), line: copy("Change what happens in a moving picture.", "Changer ce qui se passe dans une image en mouvement.", "Ändern, was in einem bewegten Bild geschieht.", "Cambiar lo que ocurre en una imagen en movimiento."), models: ["omni-flash-edit", "kling4-video-edit"] },
  { id: "edit-with-still", shelf: "retoucher", group: "story", title: copy("Edit with a still", "Retoucher avec une image", "Mit einem Standbild bearbeiten", "Editar con una imagen"), line: copy("A still guides the change in the clip.", "Une image guide le changement dans le plan.", "Ein Standbild führt die Änderung im Clip.", "Una imagen guía el cambio en el clip."), models: ["kling-omni-edit"] },
  { id: "restage-clip", shelf: "retoucher", group: "story", title: copy("Restage the clip", "Replacer le plan", "Den Clip neu inszenieren", "Reescenificar el clip"), line: copy("A still and a keyframe restage the clip.", "Une image et une image clé replacent le plan.", "Ein Standbild und ein Keyframe setzen den Clip neu in Szene.", "Una imagen y un fotograma clave reescenifican el clip."), models: ["runway-aleph"] },
  { id: "change-shot", shelf: "retoucher", group: "story", title: copy("Change the shot", "Changer le plan", "Die Einstellung ändern", "Cambiar el plano"), line: copy("A sentence changes the shot.", "Une phrase change le plan.", "Ein Satz ändert die Einstellung.", "Una frase cambia el plano."), models: ["seedance-video-edit"] },
  { id: "picture-to-shot", shelf: "video", group: "story", intent: "vid-wan", title: copy("Picture to shot", "Image vers un plan", "Bild zur Einstellung", "Imagen a plano"), line: copy("One picture becomes a shot.", "Une image devient un plan.", "Ein Bild wird eine Einstellung.", "Una imagen se vuelve un plano."), models: ["kling4-i2v", "seedance-i2v"] },
  { id: "extend-shot", shelf: "video", group: "story", title: copy("Extend the shot", "Prolonger le plan", "Die Einstellung verlängern", "Alargar el plano"), line: copy("The clip continues from a sentence, for a chosen length.", "Le plan continue depuis une phrase, pour une durée choisie.", "Der Clip läuft aus einem Satz weiter, für eine gewählte Länge.", "El clip continúa desde una frase, durante una duración elegida."), models: ["seedance-extend"] },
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
