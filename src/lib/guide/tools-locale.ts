/** German and Spanish blurbs for /guide/tools. English and French live in tools.json. */

export interface ToolBlurb {
  name: string;
  one: string;
  tip: string;
  cost: string;
}

export const TOOL_DE: Record<string, ToolBlurb> = {
  "gpt-image-2": { name: "Schnelles Bild · GPT Image 2", one: "Ein Standbild aus einem Satz. Zuerst wird Luma Photon Flash versucht; antwortet es nicht, läuft dieselbe Karte auf GPT Image 2 weiter.", tip: "Sag wer, was getragen, wo und welches Licht. Das Angebot vor der Bestätigung ist die Zahl von GPT Image 2.", cost: "≈ 1,19 Credits geschätzt (Luma) · ≈ 1,5 Credits geschätzt (GPT Image 2)" },
  "seedream-55": { name: "Fotobild · Seedream 5.5", one: "Ein fotografisches Standbild. In Besetzung und Kulisse kannst du einen transparenten Hintergrund verlangen, für eine Figur oder ein Requisit.", tip: "Nenne Motiv, Objektiv und Licht. Transparente Ausgabe ist PNG, nicht JPEG.", cost: "≈ 6,03 Credits geschätzt" },
  "seedream-modify": { name: "Bearbeiten · Seedream 5.5", one: "Ändert, was du beschreibst, und behält den Rest des Bildes. Dasselbe Modell wie das Fotobild.", tip: "Beschreibe das fertige Bild, keine Streichliste.", cost: "≈ 8,44 Credits geschätzt" },
  "qwen-image-3": { name: "Detailliertes Bild · Qwen Image 3", one: "Ein Bild, das einem langen Prompt folgt, lesbarer Text inklusive.", tip: "Schreib den Satz auf dem Bild in Anführungszeichen und sag, wo er sitzt.", cost: "≈ 9,05–12,07 Credits geschätzt" },
  "flux-3": { name: "Hochwertiges Bild · FLUX 3 Image", one: "Ein ausgearbeitetes Standbild aus Text, auf dem Modell BFL FLUX 3 Image.", tip: "Ein dichter Satz: Motiv, Kleidung oder Set, Licht, Objektiv.", cost: "≈ 14,48–21,12 Credits geschätzt" },
  "ideogram": { name: "Bild mit Schrift · Ideogram 4.5", one: "Poster, Titel und lesbare Schrift.", tip: "Setz die genauen Wörter in Anführungszeichen und sag die Größe im Bild.", cost: "≈ 9,05–18,1 Credits geschätzt" },
  "bria-widen": { name: "Erweitern · Bria", one: "Verlängert ein Bild über seine Ränder und füllt den neuen Raum.", tip: "Sag, was im neuen Raum erscheinen soll, nicht nur „erweitern“.", cost: "≈ 6,03–10,55 Credits geschätzt" },
  "bria-cutout": { name: "Freistellen · Bria", one: "Entfernt den Hintergrund und lässt ein transparentes Bild.", tip: "Freistellen, bevor du eine Figur als Referenz wiederverwendest.", cost: "≈ 3,8 Credits geschätzt" },
  "bria-season": { name: "Jahreszeit ändern · Bria", one: "Derselbe Ort, im Frühling, Sommer, Herbst oder Winter.", tip: "Nenne die Jahreszeit im Prompt. Die Anlage des Orts bleibt.", cost: "≈ 12,07 Credits geschätzt" },
  "seedvr2": { name: "Bild finalisieren · SeedVR2", one: "Schärfer und größer. Nichts wird neu gezeichnet.", tip: "Finalisiere nur Bilder, die du behältst. Ein neues Detail ist ein neues Bild davor.", cost: "≈ 2,11 Credits geschätzt" },
  "flashvsr": { name: "Video finalisieren · FlashVSR", one: "Macht eine Einstellung größer, ohne sie neu zu zeichnen.", tip: "Finalisiere die Takes, die du behältst. Das Angebot folgt der Länge.", cost: "≈ 12,66 Credits geschätzt für 5 s" },
  "pruna": { name: "Video aus Text · Pruna", one: "Eine kurze Einstellung aus einem Satz, ohne Referenzbild.", tip: "Schreib Einstellung, Handlung und Kamera in wenigen Sätzen im Präsens.", cost: "≈ 22,65–37,7 Credits geschätzt" },
  "veo": { name: "Veo-Einstellung · Veo 3.1 lite", one: "Das andere Modell von Video aus Text: eine kurze Einstellung aus einem Satz.", tip: "Öffne Modell wechseln bei Video aus Text, wenn du Veo statt Pruna willst.", cost: "≈ 25,32–42,2 Credits geschätzt" },
  "wan-27": { name: "Bild animieren · Wan 2.7", one: "Ein Bild wird lebendig. Die anderen Modelle dieser Karte haben ihr eigenes Angebot.", tip: "Beschreibe eine Handlung und eine Kamerabewegung. Das Bild zeigt die Szene schon.", cost: "≈ 105,5–158,25 Credits geschätzt" },
  "restyle": { name: "Einstellung umstylen", one: "Dieselbe Bewegung, ein anderer Look. Das Modell ist BFL video edit.", tip: "Nenne den neuen Look in sichtbaren Worten. Die Bewegung bleibt die des Clips.", cost: "≈ 45,25 Credits geschätzt für 5 s" },
  "heygen": { name: "Stimme · HeyGen", one: "Eine Stimme aus dem Text, den du schreibst.", tip: "Kurze Sätze. Satzzeichen setzen die Pausen. Das Angebot folgt der Textlänge.", cost: "≈ 2,26 Credits geschätzt" },
  "pika-music": { name: "Musik · Pika", one: "Musik aus einer Beschreibung.", tip: "Genre, Stimmung, Tempo und Instrumente.", cost: "≈ 2,27–4,53 Credits geschätzt" },
  "dialogue": { name: "Dialog", one: "Zwei Stimmen, die einander antworten, eine Zeile je Stimme.", tip: "Schreib kurze Zeilen. Das Angebot folgt der Textlänge.", cost: "≈ 24,14 Credits geschätzt" },
  "sfx": { name: "Geräusch", one: "Atmosphäre oder ein Effekt aus einer Beschreibung.", tip: "Nenne Quelle, Raum und Abstand.", cost: "≈ 2,46 Credits geschätzt" },
  "widen-video": { name: "Videobild erweitern · Luma Ray 3.2", one: "Macht aus einer Einstellung 16:9, 9:16 oder 1:1, indem die Ränder erzeugt werden. Das Bild im ursprünglichen Rahmen bleibt.", tip: "Wähle den weiteren Rahmen auf der Karte. Das Angebot folgt der Länge der Einstellung.", cost: "≈ 126,6 Credits geschätzt für 5 s" },
  "lip-sync": { name: "Lippensynchron · Sync 3", one: "Passt den Mund an eine neue Stimme an. Der Rest der Einstellung bleibt.", tip: "Bring die Einstellung und die Stimme mit. Das Angebot folgt der Länge der Einstellung.", cost: "≈ 200,65 Credits geschätzt für 5 s" },
  "scout": { name: "Ort erkunden", one: "Ein echter Ort wird deine Kulisse: eine 3D-Ansicht plus Straßenfotos. Es läuft im Browser.", tip: "Nimm ein Foto als Start, dann bau die Kulisse mit einem Werkzeug, das ein Angebot zeigt.", cost: "kein Rendering" },
  "uttu": { name: "Uttu", one: "Sie kennt die Werkzeuge, die Angebote und die Ausnahme Anime und Kino. Sie schlägt vor. Du startest.", tip: "Sag wer, wo, was passiert. Mit einem Comfy-Konto zahlt dieses Konto die Nachricht.", cost: "≈ 0,2 Credits geschätzt, höchstens" },
};

export const TOOL_ES: Record<string, ToolBlurb> = {
  "gpt-image-2": { name: "Imagen rápida · GPT Image 2", one: "Una imagen a partir de una frase. Primero se prueba Luma Photon Flash; si no responde, la misma tarjeta sigue en GPT Image 2.", tip: "Di quién, con qué ropa, dónde y qué luz. El presupuesto antes de confirmar es la cifra de GPT Image 2.", cost: "≈ 1,19 créditos estimados (Luma) · ≈ 1,5 créditos estimados (GPT Image 2)" },
  "seedream-55": { name: "Imagen foto · Seedream 5.5", one: "Una imagen fotográfica. En Reparto y Decorado puedes pedir un fondo transparente, para un personaje o un accesorio.", tip: "Nombra el sujeto, el objetivo y la luz. La salida transparente es PNG, no JPEG.", cost: "≈ 6,03 créditos estimados" },
  "seedream-modify": { name: "Modificar · Seedream 5.5", one: "Cambia lo que describes y conserva el resto del encuadre. El mismo modelo que la imagen foto.", tip: "Describe la imagen terminada, no una lista de borrados.", cost: "≈ 8,44 créditos estimados" },
  "qwen-image-3": { name: "Imagen detallada · Qwen Image 3", one: "Una imagen fiel a un prompt largo, texto legible incluido.", tip: "Escribe la frase de la imagen entre comillas y di dónde se coloca.", cost: "≈ 9,05–12,07 créditos estimados" },
  "flux-3": { name: "Imagen de alta calidad · FLUX 3 Image", one: "Una imagen cuidada a partir del texto, en el modelo BFL FLUX 3 Image.", tip: "Una frase densa: sujeto, ropa o decorado, luz, objetivo.", cost: "≈ 14,48–21,12 créditos estimados" },
  "ideogram": { name: "Imagen con letra · Ideogram 4.5", one: "Carteles, títulos y texto legible.", tip: "Pon las palabras exactas entre comillas y di el tamaño respecto a la imagen.", cost: "≈ 9,05–18,1 créditos estimados" },
  "bria-widen": { name: "Ensanchar · Bria", one: "Extiende una imagen más allá de sus bordes y llena el espacio nuevo.", tip: "Di qué debe aparecer en el espacio nuevo, no solo «ensanchar».", cost: "≈ 6,03–10,55 créditos estimados" },
  "bria-cutout": { name: "Recortar · Bria", one: "Quita el fondo y deja una imagen transparente.", tip: "Recorta antes de reutilizar un personaje como referencia.", cost: "≈ 3,8 créditos estimados" },
  "bria-season": { name: "Cambiar la estación · Bria", one: "El mismo lugar, en primavera, verano, otoño o invierno.", tip: "Nombra la estación en el prompt. La disposición del lugar se queda.", cost: "≈ 12,07 créditos estimados" },
  "seedvr2": { name: "Finalizar una imagen · SeedVR2", one: "Más nítida y más grande. Nada se redibuja.", tip: "Finaliza solo las imágenes que conservas. Un detalle nuevo es una imagen nueva antes.", cost: "≈ 2,11 créditos estimados" },
  "flashvsr": { name: "Finalizar un vídeo · FlashVSR", one: "Hace un plano más grande, sin redibujarlo.", tip: "Finaliza las tomas que conservas. El presupuesto sigue la duración.", cost: "≈ 12,66 créditos estimados para 5 s" },
  "pruna": { name: "Vídeo desde el texto · Pruna", one: "Un plano corto a partir de una frase, sin imagen de referencia.", tip: "Escribe el encuadre, la acción y la cámara en unas frases en presente.", cost: "≈ 22,65–37,7 créditos estimados" },
  "veo": { name: "Plano Veo · Veo 3.1 lite", one: "El otro modelo de Vídeo desde el texto: un plano corto a partir de una frase.", tip: "Abre Cambiar de modelo en Vídeo desde el texto cuando quieras Veo en vez de Pruna.", cost: "≈ 25,32–42,2 créditos estimados" },
  "wan-27": { name: "Animar una imagen · Wan 2.7", one: "Una imagen cobra vida. Los otros modelos de esta tarjeta tienen su propio presupuesto.", tip: "Describe una acción y un movimiento de cámara. La imagen ya muestra la escena.", cost: "≈ 105,5–158,25 créditos estimados" },
  "restyle": { name: "Restilizar un plano", one: "El mismo movimiento, otra mirada. El modelo es BFL video edit.", tip: "Nombra la nueva mirada con palabras visuales. El movimiento sigue siendo el del clip.", cost: "≈ 45,25 créditos estimados para 5 s" },
  "heygen": { name: "Voz · HeyGen", one: "Una voz en off a partir del texto que escribes.", tip: "Frases cortas. La puntuación marca las pausas. El presupuesto sigue la longitud del texto.", cost: "≈ 2,26 créditos estimados" },
  "pika-music": { name: "Música · Pika", one: "Música a partir de una descripción.", tip: "Da género, ánimo, tempo e instrumentos.", cost: "≈ 2,27–4,53 créditos estimados" },
  "dialogue": { name: "Diálogo", one: "Dos voces que se responden, una réplica cada una.", tip: "Escribe réplicas cortas. El presupuesto sigue la longitud del texto.", cost: "≈ 24,14 créditos estimados" },
  "sfx": { name: "Efecto de sonido", one: "Un ambiente o un efecto a partir de una descripción.", tip: "Nombra la fuente, la sala y la distancia.", cost: "≈ 2,46 créditos estimados" },
  "widen-video": { name: "Ampliar un vídeo · Luma Ray 3.2", one: "Pasa un plano a 16:9, 9:16 o 1:1 generando los bordes. La imagen que ya está en el cuadro se queda.", tip: "Elige el cuadro más ancho en la tarjeta. El presupuesto sigue la duración del plano.", cost: "≈ 126,6 créditos estimados para 5 s" },
  "lip-sync": { name: "Sincronizar labios · Sync 3", one: "Ajusta la boca a una nueva voz. El resto del plano se queda.", tip: "Trae el plano y la voz. El presupuesto sigue la duración del plano.", cost: "≈ 200,65 créditos estimados para 5 s" },
  "scout": { name: "Localizar un lugar", one: "Un lugar real se vuelve tu decorado: una vista 3D, más fotos de calle. Corre en el navegador.", tip: "Usa una foto como punto de partida y luego haz el decorado con una herramienta que muestre un presupuesto.", cost: "sin render" },
  "uttu": { name: "Uttu", one: "Conoce las herramientas, los presupuestos y la excepción de Anime y Cine. Ella propone. Tú lanzas.", tip: "Di quién, dónde, qué pasa. Con una cuenta de Comfy, el mensaje lo paga esa cuenta.", cost: "≈ 0,2 créditos estimados como máximo" },
};
