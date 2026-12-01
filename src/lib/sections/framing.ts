// Framing · shots: camera-only cards for the prompt library. Generated from docs/framing/framing-source.json.
// Copy prompts describe only camera, framing, lens or movement, never a scene. The illustration
// prompts used to make the pictures stay in docs/framing/ and never ship in the bundle.
import type { Locale } from "../i18n/config.ts";

export const FRAMING_FAMILIES = ["shot-size", "angle", "relational", "composition", "lens-focus", "movement"] as const;
export type FramingFamily = (typeof FRAMING_FAMILIES)[number];
/** Only these two studio uses make sense for a camera card. */
export type FramingUse = "shoot" | "motion";
export type FramingTerms = Record<Locale, string>;
export type FramingArrow = "up" | "down" | "left" | "right" | "forward" | "back" | "in" | "rotate";
export interface FramingVariant { id: string; label: FramingTerms; prompt: string; arrow?: FramingArrow }
export interface FramingAlias { id: string; terms: FramingTerms }
/** A still for a framing a single picture can show; a short muted loop for a move that only reads in time. */
export type FramingImage =
  | { kind: "single"; src: string }
  | { kind: "clip"; mp4: string; webm: string; poster: string };
export interface FramingCard {
  id: string;
  family: FramingFamily;
  terms: FramingTerms;
  aliases: FramingAlias[];
  /** Camera-only, reusable copy text. */
  prompt: string;
  variants: FramingVariant[];
  uses: FramingUse[];
  image: FramingImage;
}
const T = (en: string, fr: string, de: string, es: string): FramingTerms => ({ en, fr, de, es });

export const FRAMING_CARDS: FramingCard[] = [
  {
    id: "extreme-wide-shot",
    family: "shot-size",
    terms: T("Extreme wide shot (EWS) · extreme long shot", "Plan de grand ensemble", "Supertotale · Panorama (Weit)", "Gran plano general"),
    aliases: [{ id: "establishing-shot", terms: T("Establishing shot", "Plan de situation · plan d'exposition", "Establishing Shot · Einführungseinstellung", "Plano de situación · plano de establecimiento") }],
    prompt: "Extreme wide shot: very distant camera, wide lens; the main subject tiny, under one tenth of the frame height, the surroundings filling the rest of the frame.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/extreme-wide-shot.webp" },
  },
  {
    id: "wide-shot",
    family: "shot-size",
    terms: T("Wide shot (WS) · long shot (LS)", "Plan d'ensemble", "Totale", "Plano general"),
    aliases: [{ id: "master-shot", terms: T("Master shot", "Plan master · plan de couverture", "Master · Mastershot", "Plano máster") }],
    prompt: "Wide shot: the main subject seen whole, about one third of the frame height, plenty of the surroundings visible around it.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/wide-shot.webp" },
  },
  {
    id: "full-shot",
    family: "shot-size",
    terms: T("Full shot (FS)", "Plan moyen · plan en pied", "Halbtotale", "Plano entero · plano figura"),
    aliases: [],
    prompt: "Full shot: the main subject seen whole from top to bottom, filling about 85 percent of the frame height, a small margin above and below.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/full-shot.webp" },
  },
  {
    id: "cowboy-shot",
    family: "shot-size",
    terms: T("Cowboy shot · American shot", "Plan américain", "Amerikanische Einstellung", "Plano americano"),
    aliases: [],
    prompt: "Cowboy shot: the bottom frame edge cuts the main subject at mid-thigh, the top edge just above the head.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/cowboy-shot.webp" },
  },
  {
    id: "medium-shot",
    family: "shot-size",
    terms: T("Medium shot (MS)", "Plan rapproché taille", "Halbnahe · halbnah", "Plano medio"),
    aliases: [],
    prompt: "Medium shot: the bottom frame edge cuts the main subject at the waist, about halfway down, the top edge a little above the head.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/medium-shot.webp" },
  },
  {
    id: "medium-close-up",
    family: "shot-size",
    terms: T("Medium close-up (MCU)", "Plan rapproché poitrine", "Nahe · Naheinstellung", "Plano medio corto"),
    aliases: [{ id: "clean-single", terms: T("Clean single", "Plan individuel sans amorce", "Single ohne Anschnitt", "Plano individual limpio") }],
    prompt: "Medium close-up: the bottom frame edge cuts the main subject mid-chest, the top edge just above the head; no other subject in frame.",
    variants: [
      { id: "clean-single", label: T("Clean single", "Plan individuel sans amorce", "Single ohne Anschnitt", "Plano individual limpio"), prompt: "Clean single: the main subject alone in frame, no part of any other subject visible." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/medium-close-up.webp" },
  },
  {
    id: "close-up",
    family: "shot-size",
    terms: T("Close-up (CU)", "Gros plan", "Großaufnahme", "Primer plano"),
    aliases: [{ id: "choker", terms: T("Choker · tight close-up", "Gros plan serré", "Groß, angeschnitten", "Primer plano cerrado") }, { id: "reaction-shot", terms: T("Reaction shot", "Plan de réaction", "Reaktionsaufnahme", "Plano de reacción") }],
    prompt: "Close-up: the main subject's face fills about 70 percent of the frame height, the frame cut at the base of the neck and the top of the head.",
    variants: [
      { id: "choker", label: T("Tight close-up (choker)", "Gros plan serré", "Groß, angeschnitten", "Primer plano cerrado"), prompt: "Tight close-up: the top frame edge cuts the main subject's forehead just above the eyebrows, the bottom edge just below the chin." },
      { id: "reaction-shot", label: T("Reaction shot", "Plan de réaction", "Reaktionsaufnahme", "Plano de reacción"), prompt: "Reaction shot: a close-up of the listening subject's face reacting, the speaker off screen." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/close-up.webp" },
  },
  {
    id: "extreme-close-up",
    family: "shot-size",
    terms: T("Extreme close-up (ECU · XCU)", "Très gros plan", "Detail · ganz groß (Italienische für die Augen)", "Primerísimo primer plano"),
    aliases: [],
    prompt: "Extreme close-up: the main subject's eyes span the full frame width, the top edge just above the eyebrows, the bottom edge at the bridge of the nose; nothing else visible. On an object, one small detail fills the frame.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/extreme-close-up.webp" },
  },
  {
    id: "insert",
    family: "shot-size",
    terms: T("Insert · detail shot", "Insert · plan de détail", "Insert · Detailaufnahme", "Plano detalle · inserto"),
    aliases: [{ id: "macro", terms: T("Macro", "Macro · proxi", "Makro", "Macro") }],
    prompt: "Insert shot: one small detail of the main subject fills the frame edge to edge, the rest of the scene out of focus, no face visible.",
    variants: [
      { id: "macro", label: T("Macro", "Macro · proxi", "Makro", "Macro"), prompt: "Macro lens a few centimeters away: one tiny texture or surface detail of the subject fills the frame, everything else blurred." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/insert.webp" },
  },
  {
    id: "eye-level",
    family: "angle",
    terms: T("Eye level · neutral (normal lens, static)", "Plan à hauteur d'yeux · angle neutre", "Normalsicht · Augenhöhe", "Ángulo normal · a la altura de los ojos"),
    aliases: [{ id: "normal-lens", terms: T("Normal lens (40–50 mm)", "Focale normale", "Normalobjektiv", "Objetivo normal") }, { id: "static", terms: T("Static shot · locked-off", "Plan fixe", "Statische Kamera · feste Einstellung", "Plano fijo · cámara fija") }],
    prompt: "Eye-level camera: lens at the main subject's eye height, level, normal 50 mm lens, static locked-off frame.",
    variants: [
      { id: "normal-lens", label: T("Normal lens", "Focale normale", "Normalobjektiv", "Objetivo normal"), prompt: "Normal lens, 50 mm: natural perspective close to human vision." },
      { id: "static", label: T("Static camera", "Plan fixe", "Statische Kamera · feste Einstellung", "Plano fijo · cámara fija"), prompt: "Static camera: locked off on a tripod, no pan, tilt, zoom or drift for the whole shot." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/eye-level.webp" },
  },
  {
    id: "high-angle",
    family: "angle",
    terms: T("High-angle shot", "Plongée", "Aufsicht · Obersicht", "Picado"),
    aliases: [],
    prompt: "High-angle shot: camera well above the main subject, looking down at about 40 degrees; the ground fills the frame behind the subject.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/high-angle.webp" },
  },
  {
    id: "low-angle",
    family: "angle",
    terms: T("Low-angle shot", "Contre-plongée", "Untersicht", "Contrapicado"),
    aliases: [{ id: "hip-level", terms: T("Hip-level shot", "Caméra à hauteur de hanche", "Hüfthöhe", "Plano a la altura de la cadera") }],
    prompt: "Low-angle shot: camera below the main subject's waist, tilted about 25 degrees up; what is above the subject enters the frame.",
    variants: [
      { id: "hip-level", label: T("Hip-level", "Caméra à hauteur de hanche", "Hüfthöhe", "Plano a la altura de la cadera"), prompt: "Hip-level camera: lens level at the main subject's hip height, the subject seen slightly from below." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/low-angle.webp" },
  },
  {
    id: "overhead",
    family: "angle",
    terms: T("Overhead shot · top shot · god's eye", "Plongée totale · vue zénithale", "Draufsicht · Top Shot (90°)", "Plano cenital"),
    aliases: [{ id: "birds-eye", terms: T("Bird's-eye view · aerial angle", "Vue aérienne · plongée très forte", "Vogelperspektive", "Vista de pájaro · plano aéreo") }],
    prompt: "Overhead shot: camera directly above, lens pointing straight down at 90 degrees; only the top of the main subject and the ground around it visible, no horizon.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/overhead.webp" },
  },
  {
    id: "worms-eye",
    family: "angle",
    terms: T("Worm's-eye view", "Contre-plongée totale", "Froschperspektive", "Nadir · contrapicado extremo"),
    aliases: [{ id: "ground-level", terms: T("Ground-level shot", "Caméra au ras du sol", "Bodenperspektive · bodennah", "A ras de suelo") }],
    prompt: "Worm's-eye view: lens just above the ground, close in front of the main subject, tilted steeply upward; the subject towers over the frame, its base large in the foreground and planted firmly on the ground, its top small near the top edge.",
    variants: [
      { id: "ground-level", label: T("Ground level", "Caméra au ras du sol", "Bodenperspektive · bodennah", "A ras de suelo"), prompt: "Ground-level camera: lens a few centimeters above the ground, level, the ground surface stretching across the lower half of the frame." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/worms-eye.webp" },
  },
  {
    id: "dutch-angle",
    family: "angle",
    terms: T("Dutch angle · Dutch tilt · canted angle", "Plan débullé · cadre penché", "Dutch Angle · gekippte Kamera", "Plano aberrante · plano holandés"),
    aliases: [{ id: "roll", terms: T("Camera roll · barrel roll", "Rotation · roulis", "Kamerarolle · Rollbewegung", "Rotación de cámara · giro en el eje") }],
    prompt: "Dutch angle: camera rolled 25 degrees, every vertical line in the frame leaning clearly diagonal, the horizon tilted.",
    variants: [
      { id: "roll", label: T("Camera roll (motion)", "Rotation · roulis", "Kamerarolle · Rollbewegung", "Rotación de cámara · giro en el eje"), prompt: "Camera roll: during the shot the camera rotates slowly around the lens axis, the horizon turning; in a still, a tilted horizon with slight rotational blur.", arrow: "rotate" },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/dutch-angle.webp" },
  },
  {
    id: "frontal",
    family: "angle",
    terms: T("Frontal · straight-on", "De face", "Frontal · Frontalansicht", "De frente · frontal"),
    aliases: [],
    prompt: "Frontal angle: the camera faces the main subject straight on, square to the lens, the subject facing the lens axis.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/frontal.webp" },
  },
  {
    id: "three-quarter",
    family: "angle",
    terms: T("Three-quarter angle", "De trois-quarts", "Dreiviertelansicht", "Tres cuartos"),
    aliases: [],
    prompt: "Three-quarter angle: the main subject turned 45 degrees from the lens, the near side fully visible, the far side partly hidden.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/three-quarter.webp" },
  },
  {
    id: "profile",
    family: "angle",
    terms: T("Profile shot", "De profil", "Profil", "De perfil"),
    aliases: [],
    prompt: "Profile angle: the main subject seen exactly from the side, 90 degrees to its line of sight; only one eye visible.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/profile.webp" },
  },
  {
    id: "from-behind",
    family: "angle",
    terms: T("Rear shot · from behind", "De dos", "Rückenansicht", "De espaldas"),
    aliases: [],
    prompt: "Rear angle: camera directly behind the main subject, its back filling one side of the frame, looking where the subject looks.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/from-behind.webp" },
  },
  {
    id: "over-the-shoulder",
    family: "relational",
    terms: T("Over-the-shoulder shot (OTS)", "Plan par-dessus l'épaule · amorce épaule", "Over-Shoulder · über die Schulter", "Plano sobre el hombro · escorzo"),
    aliases: [{ id: "dirty-single", terms: T("Dirty single", "Plan individuel avec amorce", "Single mit Anschnitt", "Plano individual con escorzo") }, { id: "reverse-shot", terms: T("Reverse shot · shot/reverse shot", "Contrechamp · champ-contrechamp", "Gegenschuss · Schuss-Gegenschuss", "Contraplano · plano-contraplano") }],
    prompt: "Over-the-shoulder shot: the shoulder and back of the head of a second subject blurred along one frame edge, covering about one third of the frame, the main subject sharp beyond it.",
    variants: [
      { id: "dirty-single", label: T("Dirty single", "Plan individuel avec amorce", "Single mit Anschnitt", "Plano individual con escorzo"), prompt: "Dirty single: the main subject in medium close-up, a blurred edge of a second subject cutting into one side of the foreground." },
      { id: "reverse-shot", label: T("Reverse shot", "Contrechamp · champ-contrechamp", "Gegenschuss · Schuss-Gegenschuss", "Contraplano · plano-contraplano"), prompt: "Reverse shot: the camera turned 180 degrees from the previous over-the-shoulder angle, now behind the main subject looking at the second subject, same side of the line." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/over-the-shoulder.webp" },
  },
  {
    id: "pov",
    family: "relational",
    terms: T("Point-of-view shot (POV)", "Plan subjectif", "Subjektive Kamera · Point of View", "Plano subjetivo"),
    aliases: [],
    prompt: "Point-of-view shot: the camera at the eye position of an unseen viewer, looking at the main subject, who looks straight into the lens; no part of the viewer visible.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/pov.webp" },
  },
  {
    id: "two-shot",
    family: "relational",
    terms: T("Two-shot", "Plan à deux", "Zweier · Two-Shot", "Plano de dos · plano de pareja"),
    aliases: [{ id: "fifty-fifty", terms: T("50/50 profile two-shot", "Plan à deux de profil · 50/50", "50/50 · Profil-Zweier", "Plano 50/50") }, { id: "group-shot", terms: T("Group shot · three-shot", "Plan de groupe", "Gruppeneinstellung · Dreier", "Plano de grupo · plano de conjunto") }],
    prompt: "Two-shot: two subjects framed together from the knees up, facing each other, one on each side of the frame, both faces readable.",
    variants: [
      { id: "fifty-fifty", label: T("50/50 profile two-shot", "Plan à deux de profil · 50/50", "50/50 · Profil-Zweier", "Plano 50/50"), prompt: "Profile two-shot: two subjects in profile facing each other, one on each side of the frame, the space between them centered." },
      { id: "group-shot", label: T("Group shot", "Plan de groupe", "Gruppeneinstellung · Dreier", "Plano de grupo · plano de conjunto"), prompt: "Group shot: every subject present framed together, all faces readable." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/two-shot.webp" },
  },
  {
    id: "rule-of-thirds",
    family: "composition",
    terms: T("Rule of thirds", "Règle des tiers", "Drittelregel", "Regla de los tercios"),
    aliases: [{ id: "lead-room", terms: T("Lead room · looking room · nose room", "Espace de regard · air devant le regard", "Blickraum · Nasenraum", "Aire de mirada · espacio de mirada") }, { id: "low-horizon", terms: T("Low horizon · high horizon", "Ligne d'horizon basse · haute", "Tiefer · hoher Horizont", "Horizonte bajo · alto") }],
    prompt: "Rule of thirds: the main subject on a vertical third line, its eyes or key point on the upper third line, empty space on the side it faces.",
    variants: [
      { id: "lead-room", label: T("Lead room", "Espace de regard · air devant le regard", "Blickraum · Nasenraum", "Aire de mirada · espacio de mirada"), prompt: "Lead room: generous empty space on the side the main subject faces or moves toward." },
      { id: "low-horizon", label: T("Low horizon", "Ligne d'horizon basse · haute", "Tiefer · hoher Horizont", "Horizonte bajo · alto"), prompt: "Low horizon: the horizon line on the lower third of the frame." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/rule-of-thirds.webp" },
  },
  {
    id: "centered-symmetric",
    family: "composition",
    terms: T("Centered symmetrical framing", "Cadrage centré symétrique", "Zentralperspektive · symmetrische Kadrierung", "Encuadre centrado simétrico"),
    aliases: [],
    prompt: "Centered symmetrical framing: the main subject dead center, the camera square to the background, both halves of the frame mirroring each other, one-point perspective.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/centered-symmetric.webp" },
  },
  {
    id: "frame-within-frame",
    family: "composition",
    terms: T("Frame within a frame", "Surcadrage · cadre dans le cadre", "Rahmen im Rahmen", "Marco dentro del marco · encuadre dentro del encuadre"),
    aliases: [],
    prompt: "Frame within a frame: an opening or shape between the lens and the main subject surrounds it, its edges forming a second frame inside the image.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/frame-within-frame.webp" },
  },
  {
    id: "negative-space",
    family: "composition",
    terms: T("Negative space", "Espace négatif · cadre vide", "Negativraum", "Espacio negativo"),
    aliases: [{ id: "headroom", terms: T("Headroom (tight / generous)", "Air au-dessus de la tête", "Kopfraum · Kopffreiheit", "Aire sobre la cabeza · espacio de cabeza") }],
    prompt: "Negative space: the main subject small, under one fifth of the frame height, pushed toward one edge, at least two thirds of the frame empty.",
    variants: [
      { id: "headroom", label: T("Generous headroom", "Air au-dessus de la tête", "Kopfraum · Kopffreiheit", "Aire sobre la cabeza · espacio de cabeza"), prompt: "Generous headroom: a wide empty band between the top of the main subject and the top frame edge." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/negative-space.webp" },
  },
  {
    id: "leading-lines",
    family: "composition",
    terms: T("Leading lines", "Lignes directrices · lignes de fuite", "Führungslinien", "Líneas guía · líneas de fuga"),
    aliases: [{ id: "diagonal", terms: T("Diagonal composition", "Composition en diagonale", "Diagonalkomposition", "Composición diagonal") }, { id: "vanishing-point", terms: T("Deep vanishing-point space", "Espace en point de fuite profond", "Tiefer Fluchtpunkt · tiefe Raumflucht", "Espacio en punto de fuga profundo") }],
    prompt: "Leading lines: camera placed on the axis of the strongest lines in view, so they converge on the main subject.",
    variants: [
      { id: "diagonal", label: T("Diagonal composition", "Composition en diagonale", "Diagonalkomposition", "Composición diagonal"), prompt: "Diagonal composition: the main subject and the main lines run from one corner of the frame to the opposite corner." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/leading-lines.webp" },
  },
  {
    id: "foreground-frame",
    family: "composition",
    terms: T("Foreground framing · amorce", "Amorce", "Vordergrund-Anschnitt", "Primer término · escorzo"),
    aliases: [],
    prompt: "Foreground framing: a foreground element about 30 cm from the lens, heavily blurred, covers one side of the frame; the main subject sharp beyond it.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/foreground-frame.webp" },
  },
  {
    id: "wide-angle",
    family: "lens-focus",
    terms: T("Wide-angle lens (16–24 mm)", "Grand angle · courte focale", "Weitwinkel", "Gran angular"),
    aliases: [{ id: "ultra-wide", terms: T("Ultra-wide lens (14–18 mm)", "Très grand angle", "Superweitwinkel", "Ultra gran angular") }],
    prompt: "Wide-angle lens, 16 mm, camera close to the main subject: strong perspective stretch, near things large, the background tiny and far away, verticals bowing at the frame edges.",
    variants: [
      { id: "wide-24", label: T("Wide-angle 24 mm", "Grand angle 24 mm", "Weitwinkel 24 mm", "Gran angular 24 mm"), prompt: "Wide-angle lens, 24 mm: more of the surroundings in frame, mild perspective stretch." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/wide-angle.webp" },
  },
  {
    id: "telephoto",
    family: "lens-focus",
    terms: T("Telephoto lens · compression", "Longue focale · téléobjectif (écrasement des plans)", "Teleobjektiv · Telekompression", "Teleobjetivo · compresión"),
    aliases: [],
    prompt: "Telephoto lens, 300 mm, camera far from the main subject: compressed perspective, the background four to five times larger than with a normal lens and right behind the subject; very narrow field of view.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/telephoto.webp" },
  },
  {
    id: "fisheye",
    family: "lens-focus",
    terms: T("Fisheye lens", "Fish-eye", "Fischauge", "Ojo de pez"),
    aliases: [],
    prompt: "Fisheye lens, 8 mm: 180 degree field of view, strongly curved straight lines, a circular dark vignette at the corners.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/fisheye.webp" },
  },
  {
    id: "anamorphic",
    family: "lens-focus",
    terms: T("Anamorphic lens", "Objectif anamorphique", "Anamorphot · anamorphotisches Objektiv", "Lente anamórfica"),
    aliases: [{ id: "anamorphic-flare", terms: T("Anamorphic flare · horizontal flare", "Flare anamorphique · flare horizontal", "Anamorphotischer Flare · horizontaler Lichtstreifen", "Destello anamórfico · flare horizontal") }],
    prompt: "Anamorphic lens look: 2.39:1 letterboxed frame, out-of-focus highlights stretched into vertical ovals, a thin horizontal flare streak across bright lights, slight barrel bend at the edges.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/anamorphic.webp" },
  },
  {
    id: "shallow-dof",
    family: "lens-focus",
    terms: T("Shallow depth of field", "Faible profondeur de champ", "Geringe Schärfentiefe", "Poca profundidad de campo"),
    aliases: [],
    prompt: "Shallow depth of field, 85 mm at f/1.4: only the main subject's eyes, or its nearest key point, in focus; anything a meter in front of or behind it is a soft blur.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/shallow-dof.webp" },
  },
  {
    id: "deep-focus",
    family: "lens-focus",
    terms: T("Deep focus", "Grande profondeur de champ · deep focus", "Große Schärfentiefe · Tiefenschärfe", "Foco profundo · gran profundidad de campo"),
    aliases: [{ id: "depth-staging", terms: T("Staging in depth", "Mise en scène en profondeur · étagement des plans", "Staffelung in die Tiefe", "Puesta en escena en profundidad") }],
    prompt: "Deep focus, 24 mm at f/16: everything sharp from the nearest foreground element to the far background, with distinct foreground, middle ground and background layers.",
    variants: [
      { id: "depth-staging", label: T("Staging in depth", "Mise en scène en profondeur · étagement des plans", "Staffelung in die Tiefe", "Puesta en escena en profundidad"), prompt: "Staging in depth: distinct foreground, middle ground and background layers, the main subject in the middle layer." },
    ],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/deep-focus.webp" },
  },
  {
    id: "rack-focus",
    family: "lens-focus",
    terms: T("Rack focus · focus pull", "Bascule de point · changement de point", "Schärfenverlagerung", "Cambio de foco · rack focus"),
    aliases: [],
    prompt: "Rack focus: in video, focus shifts during the shot from a foreground element to the main subject in the middle ground, framing unchanged; in a still, the foreground element strongly blurred and the main subject sharp.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "clip", mp4: "/promptotheque/framing/rack-focus.mp4", webm: "/promptotheque/framing/rack-focus.webm", poster: "/promptotheque/framing/rack-focus-poster.webp" },
  },
  {
    id: "split-diopter",
    family: "lens-focus",
    terms: T("Split diopter", "Bonnette dioptrique fendue · split diopter", "Split-Diopter", "Split diopter · lente de dioptría partida"),
    aliases: [],
    prompt: "Split diopter: one subject very close to the lens on one half of the frame and another far away on the other half, both sharp, a soft blurred seam between the halves.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/split-diopter.webp" },
  },
  {
    id: "tilt-shift",
    family: "lens-focus",
    terms: T("Tilt-shift lens", "Objectif à bascule · tilt-shift", "Tilt-Shift-Objektiv", "Objetivo basculante · tilt-shift"),
    aliases: [],
    prompt: "Tilt-shift lens: a slanted plane of focus, a thin horizontal band of sharpness across the main subject, top and bottom of the frame strongly blurred, miniature look.",
    variants: [],
    uses: ["shoot", "motion"],
    image: { kind: "single", src: "/promptotheque/framing/tilt-shift.webp" },
  },
  {
    id: "pan",
    family: "movement",
    terms: T("Pan", "Panoramique horizontal", "Schwenk", "Paneo · panorámica horizontal"),
    aliases: [{ id: "whip-pan", terms: T("Whip pan · swish pan", "Panoramique filé", "Reißschwenk", "Barrido · paneo rápido") }],
    prompt: "Pan: the camera stays in place and rotates smoothly horizontally toward the main subject; in a still, slight horizontal motion blur in the pan direction.",
    variants: [
      { id: "whip-pan", label: T("Whip pan", "Panoramique filé", "Reißschwenk", "Barrido · paneo rápido"), prompt: "Whip pan: an extremely fast pan sideways, the image smearing into horizontal motion blur between two framings.", arrow: "right" },
    ],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/pan.mp4", webm: "/promptotheque/framing/pan.webm", poster: "/promptotheque/framing/pan-poster.webp" },
  },
  {
    id: "tilt",
    family: "movement",
    terms: T("Tilt", "Panoramique vertical", "Neigeschwenk · vertikaler Schwenk", "Tilt · panorámica vertical"),
    aliases: [],
    prompt: "Tilt: the camera stays in place and rotates smoothly upward from the base of the main subject to its top; in a still, a steep upward camera angle.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/tilt.mp4", webm: "/promptotheque/framing/tilt.webm", poster: "/promptotheque/framing/tilt-poster.webp" },
  },
  {
    id: "push-in",
    family: "movement",
    terms: T("Push-in · dolly in", "Travelling avant", "Ranfahrt · Kamerafahrt nach vorn", "Travelling de acercamiento · dolly in"),
    aliases: [{ id: "pull-back", terms: T("Pull-back · dolly out", "Travelling arrière", "Rückfahrt", "Travelling de alejamiento · dolly out") }, { id: "zoom", terms: T("Zoom in / zoom out", "Zoom avant / zoom arrière", "Zoom · Zoomfahrt", "Zoom in · zoom out") }, { id: "constant-zoom", terms: T("Constant zoom · continuous zoom", "Zoom constant · zoom continu", "Konstanter Zoom · Dauerzoom", "Zoom constante · zoom continuo") }, { id: "crash-zoom", terms: T("Crash zoom · snap zoom", "Zoom brusque · zoom éclair", "Crash-Zoom · Schnellzoom", "Zoom brusco") }],
    prompt: "Push-in: the camera travels slowly forward toward the main subject, from a wide framing to a medium close-up, steady speed, no cut.",
    variants: [
      { id: "pull-back", label: T("Pull-back", "Travelling arrière", "Rückfahrt", "Travelling de alejamiento · dolly out"), prompt: "Pull-back: the camera travels slowly backward away from the main subject, revealing more of the surroundings.", arrow: "back" },
      { id: "zoom", label: T("Zoom in", "Zoom avant / zoom arrière", "Zoom · Zoomfahrt", "Zoom in · zoom out"), prompt: "Zoom in: the camera stays in place, the lens zooms smoothly tighter on the main subject, perspective unchanged.", arrow: "in" },
      { id: "crash-zoom", label: T("Crash zoom", "Zoom brusque · zoom éclair", "Crash-Zoom · Schnellzoom", "Zoom brusco"), prompt: "Crash zoom: a sudden very fast zoom in onto the main subject.", arrow: "in" },
    ],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/push-in.mp4", webm: "/promptotheque/framing/push-in.webm", poster: "/promptotheque/framing/push-in-poster.webp" },
  },
  {
    id: "tracking",
    family: "movement",
    terms: T("Tracking shot · lateral track", "Travelling latéral", "Parallelfahrt · seitliche Kamerafahrt", "Travelling lateral"),
    aliases: [{ id: "follow", terms: T("Follow shot · leading shot", "Travelling d'accompagnement · suivi", "Begleitfahrt · Verfolgungsfahrt", "Travelling de seguimiento") }, { id: "steadicam", terms: T("Steadicam · gimbal", "Steadicam", "Steadicam", "Steadicam") }],
    prompt: "Tracking shot: the camera moves sideways parallel to the main subject, keeping it the same size while the background slides past; in a still, a sharp subject over a background streaked by motion.",
    variants: [
      { id: "follow", label: T("Follow shot", "Travelling d'accompagnement · suivi", "Begleitfahrt · Verfolgungsfahrt", "Travelling de seguimiento"), prompt: "Follow shot: the camera moves with the main subject at a constant distance behind it as it moves.", arrow: "forward" },
      { id: "steadicam", label: T("Steadicam", "Steadicam", "Steadicam", "Steadicam"), prompt: "Steadicam shot: the camera floats smoothly at the main subject's height, gliding through the space with it, no shake.", arrow: "forward" },
    ],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/tracking.mp4", webm: "/promptotheque/framing/tracking.webm", poster: "/promptotheque/framing/tracking-poster.webp" },
  },
  {
    id: "crane",
    family: "movement",
    terms: T("Crane shot · jib", "Mouvement de grue", "Kranfahrt", "Movimiento de grúa · plano de grúa"),
    aliases: [{ id: "pedestal", terms: T("Pedestal · boom up/down", "Élévation · descente verticale", "Vertikalfahrt · Pedestal", "Movimiento vertical · pedestal") }, { id: "aerial", terms: T("Aerial shot · drone shot", "Plan aérien · plan drone", "Luftaufnahme · Drohnenflug", "Plano aéreo · plano con dron") }],
    prompt: "Crane shot: the camera rises smoothly from eye level to high above, tilting down onto the main subject and revealing the space below.",
    variants: [
      { id: "pedestal", label: T("Pedestal", "Élévation · descente verticale", "Vertikalfahrt · Pedestal", "Movimiento vertical · pedestal"), prompt: "Pedestal up: the camera rises vertically while staying level, without tilting.", arrow: "up" },
      { id: "aerial", label: T("Aerial / drone", "Plan aérien · plan drone", "Luftaufnahme · Drohnenflug", "Plano aéreo · plano con dron"), prompt: "Aerial shot: the camera flies high above and moves slowly forward over the location.", arrow: "forward" },
    ],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/crane.mp4", webm: "/promptotheque/framing/crane.webm", poster: "/promptotheque/framing/crane-poster.webp" },
  },
  {
    id: "arc",
    family: "movement",
    terms: T("Arc shot · orbit", "Travelling circulaire", "Kreisfahrt", "Travelling circular · órbita"),
    aliases: [],
    prompt: "Arc shot: the camera circles 90 degrees around the main subject at a constant distance, keeping it centered.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/arc.mp4", webm: "/promptotheque/framing/arc.webm", poster: "/promptotheque/framing/arc-poster.webp" },
  },
  {
    id: "corkscrew",
    family: "movement",
    terms: T("Corkscrew camera · spiral move", "Caméra en tire-bouchon · travelling hélicoïdal", "Korkenzieherfahrt · spiralförmige Kamerafahrt", "Cámara en sacacorchos · travelling helicoidal"),
    aliases: [],
    prompt: "Corkscrew camera: the camera travels in a continuous helix around the main subject, circling while rising or descending, the path a tightening or widening spiral, no cut.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/corkscrew.mp4", webm: "/promptotheque/framing/corkscrew.webm", poster: "/promptotheque/framing/corkscrew-poster.webp" },
  },

  {
    id: "dolly-zoom",
    family: "movement",
    terms: T("Dolly zoom · Vertigo effect · contra-zoom", "Travelling compensé · effet Vertigo", "Vertigo-Effekt · Dolly-Zoom", "Efecto vértigo · dolly zoom"),
    aliases: [],
    prompt: "Dolly zoom: the camera moves back while zooming in; the main subject stays exactly the same size in frame while the background grows and looms closer.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/dolly-zoom.mp4", webm: "/promptotheque/framing/dolly-zoom.webm", poster: "/promptotheque/framing/dolly-zoom-poster.webp" },
  },
  {
    id: "handheld",
    family: "movement",
    terms: T("Handheld", "Caméra à l'épaule", "Handkamera", "Cámara en mano · cámara al hombro"),
    aliases: [],
    prompt: "Handheld camera: operated on the shoulder, small natural shake and micro reframing, no stabilizer.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/handheld.mp4", webm: "/promptotheque/framing/handheld.webm", poster: "/promptotheque/framing/handheld-poster.webp" },
  },
  {
    id: "long-take",
    family: "movement",
    terms: T("Long take · oner · sequence shot", "Plan-séquence", "Plansequenz", "Plano secuencia"),
    aliases: [],
    prompt: "Long take: the whole action in one continuous shot with no cut, the camera moving through the space.",
    variants: [],
    uses: ["motion", "shoot"],
    image: { kind: "clip", mp4: "/promptotheque/framing/long-take.mp4", webm: "/promptotheque/framing/long-take.webm", poster: "/promptotheque/framing/long-take-poster.webp" },
  },
];

/** Appended to every copied framing prompt: only the camera may change. */
export const FRAMING_PRESERVE =
  "Keep the existing subjects, identities, setting, action, objects and style unchanged. Change only the camera position, angle, lens, focus, framing or movement described above.";

export function framingInstruction(card: FramingCard, variant?: FramingVariant): string {
  return `${(variant ?? card).prompt.trim()}\n\n${FRAMING_PRESERVE}`;
}

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Search by term and alias in all four languages, plus variant names. Framing only: never style cards. */
export function searchFraming(query: string, family: FramingFamily | "all" = "all"): FramingCard[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return FRAMING_CARDS.filter(card => {
    if (family !== "all" && card.family !== family) return false;
    if (!words.length) return true;
    const hay = fold([
      card.id,
      ...Object.values(card.terms),
      ...card.aliases.flatMap(alias => Object.values(alias.terms)),
      ...card.variants.flatMap(variant => Object.values(variant.label)),
    ].join(" "));
    return words.every(word => hay.includes(word));
  });
}

export function framingImages(card: FramingCard): string[] {
  return card.image.kind === "single" ? [card.image.src] : [card.image.mp4, card.image.webm, card.image.poster];
}

export function isFramingFamily(value: string): value is FramingFamily {
  return (FRAMING_FAMILIES as readonly string[]).includes(value);
}
