# Promptothèque · Framing · shots (draft v2)

Status: design notes behind `src/lib/sections/framing.ts`. **Moving examples (Nov 2026):** the ten moves (pan, tilt, push-in, tracking, crane, arc, dolly zoom, rack focus, handheld, long take) are now short muted Grok Imagine loops instead of start/end pairs or text panels; see `MOTION-AUDIT.md` and `motion-manifest.json`. The **pair** and **text** modes below are history. Illustration prompts below are documentation only and never ship in the app. Illustrations were made with Grok Imagine edits only (see `images/manifest.json`); no Comfy. v1 (76 entries) is kept in `v1/`.
Source: `framing-source.json` in this folder (full draft data, including the illustration prompts). Images: `illustrations-manifest.json`.
Locales: `fr`, `en`, `de`, `es`, English by default. Copy fragments are in English and framing-only (no subject, place, style or palette). The **illustration prompts** describe the frozen base and are never copied or shown, the same split as `setting`/`movement` in `styles.ts`.

> **Copy prompts are reusable.** Copy prompts describe only camera, framing, lens or movement with generic subject words (the main subject, a second subject, the foreground element, the background). They never name the reference scene; scene wording lives only in illustration.prompt. Movement cards say what to do in video and, where useful, in a still. Rebuild: `python3 build2.py && python3 rewrite_prompts.py && python3 md2.py`.

## Counts after dedup

| Family | Before | After |
|---|---|---|
| Shot sizes | 12 | 9 |
| Camera angles and heights | 13 | 10 |
| Point of view and relational shots | 9 | 3 |
| Composition | 11 | 6 |
| Lens and focus | 12 | 9 |
| Camera movement | 19 | 9 |
| **Total cards** | **76** | **46** |

Rule applied: **one card per distinct visual result**.
- Merged entries keep all their EN/FR/DE/ES pro terms as search aliases on the surviving card.
- Where a merged entry still has a useful copy text of its own (a tight close-up, a crash zoom, a follow shot), it stays as a **variant** fragment on the card. The visible text is unchanged; it just doesn't get a second image.
- Movements are kept only when the result is genuinely distinct.

## Merge list (30 merges)

| Merged | Into | Why |
|---|---|---|
| `establishing-shot` (shot-size) | `extreme-wide-shot` | An establishing shot is a role in the edit, not a size; on the hall it is the same far view. |
| `master-shot` (shot-size) | `wide-shot` | A master is the wide coverage framing; the still is identical to the wide shot. |
| `clean-single` (relational) | `medium-close-up` | A clean single is a single framed alone, in practice a medium close-up with nobody else in frame. |
| `choker` (shot-size) | `close-up` | A tight close-up is a variant of the close-up; kept as a variant fragment, not a second image. |
| `reaction-shot` (relational) | `close-up` | A reaction shot is an editing role; the still is a close-up of the listener. |
| `macro` (lens-focus) | `insert` | Both give one small detail filling the frame; macro becomes the extreme variant of the insert. |
| `normal-lens` (lens-focus) | `eye-level` | The base image is already eye level on a normal lens: same picture. |
| `static` (movement) | `eye-level` | A still cannot show the absence of movement; the base image is the static reference. |
| `hip-level` (angle) | `low-angle` | A level hip-height camera reads as a mild low angle; kept as a variant fragment. |
| `birds-eye` (angle) | `overhead` | Bird's-eye, top shot and overhead give the same top-down image on this scene (overhead test succeeded). |
| `ground-level` (angle) | `worms-eye` | Both put the lens on the floor; worm's-eye is the readable version. |
| `roll` (movement) | `dutch-angle` | A roll frozen in a still is a Dutch angle; the roll survives as a motion variant. |
| `dirty-single` (relational) | `over-the-shoulder` | A dirty single and an OTS are the same picture: a blurred shoulder in the foreground edge, a face beyond. |
| `reverse-shot` (relational) | `over-the-shoulder` | The reverse is the OTS from the other side; same visual result, explained in the definition. |
| `fifty-fifty` (relational) | `two-shot` | The base already shows the two people facing each other in a 50/50 profile two-shot. |
| `group-shot` (relational) | `two-shot` | Group shot cannot be shown without adding people; kept as a search alias of the two-shot. |
| `lead-room` (composition) | `rule-of-thirds` | Lead room is the person on a third with space in the gaze direction: same picture. |
| `low-horizon` (composition) | `rule-of-thirds` | A low horizon is the horizon placed on the lower third; hard to show inside the hall anyway. |
| `headroom` (composition) | `negative-space` | Generous headroom is negative space above the head; tight headroom is the tight close-up variant. |
| `diagonal` (composition) | `leading-lines` | A diagonal composition on this scene is made by the floor boards and beams, i.e. leading lines. |
| `ultra-wide` (lens-focus) | `wide-angle` | One wide-angle card; the 16 mm fragment is the forceful version, 24 mm a variant. |
| `depth-staging` (composition) | `deep-focus` | Staging in depth only reads when all layers are sharp: same picture as deep focus. |
| `whip-pan` (movement) | `pan` | A whip pan is a very fast pan; a still cannot show speed. Variant fragment. |
| `pull-back` (movement) | `push-in` | Same move reversed: one pair read in both directions. |
| `zoom` (movement) | `push-in` | Pair stills of a zoom and a push-in look nearly the same; the perspective difference is the dolly-zoom card. |
| `crash-zoom` (movement) | `push-in` | A very fast zoom; speed cannot be shown. Variant fragment. |
| `follow` (movement) | `tracking` | Follow and lateral tracking keep the person the same size while the background slides; same pair. |
| `steadicam` (movement) | `tracking` | Steadicam is a rig, not a different picture; variant fragment. |
| `pedestal` (movement) | `crane` | A vertical rise; on stills the crane pair already shows it. Variant fragment. |
| `aerial` (movement) | `crane` | A drone flight over the hall reads as a crane rising to overhead. Variant fragment. |

Not merged on purpose:
- Close-up vs extreme close-up: the face vs the eyes only.
- High angle vs overhead: an oblique view vs 90° top-down.
- Low angle vs worm's-eye: a mild upward view vs lens on the floor.
- Shallow vs deep focus.
- Foreground framing vs over-the-shoulder: an object edge vs a person's shoulder. Foreground framing is also the end frame of the rack focus.
- Push-in vs dolly zoom: the dolly zoom is the card that shows the perspective change a zoom does not make.
- Handheld and long take: both text-only, but genuinely different instructions for video.

## The cards

Modes:
- **generate**: one new image edit.
- **reuse-base**: the frozen base itself.
- **tested**: keep the successful test output.
- **pair**: start/end frames, each reused or generated.
- **text**: no image.

### Shot sizes (9)

**`extreme-wide-shot`** — EN Extreme wide shot (EWS) · extreme long shot · FR Plan de grand ensemble · DE Supertotale · Panorama (Weit) · ES Gran plano general  
The place dominates; people are tiny or barely visible.  
Copy: `Extreme wide shot: very distant camera, wide lens; the main subject tiny, under one tenth of the frame height, the surroundings filling the rest of the frame.`  
Aliases (search): `establishing-shot` EN Establishing shot · FR Plan de situation · plan d'exposition · DE Establishing Shot · Einführungseinstellung · ES Plano de situación · plano de establecimiento  
Illustration: **generate**  
Illustration prompt: `Extreme wide shot: camera pulled 40 m back down the hall on an 18 mm lens, so the whole hall, the arch and the lake read at once; both people are tiny, each less than one tenth of the frame height, standing in the middle of the floor.`  
Note: Imagine must invent the surroundings beyond the hall (outside view or a much deeper interior); the most likely entry to drift.  

**`wide-shot`** — EN Wide shot (WS) · long shot (LS) · FR Plan d'ensemble · DE Totale · ES Plano general  
The whole setting is readable; people are small but identifiable.  
Copy: `Wide shot: the main subject seen whole, about one third of the frame height, plenty of the surroundings visible around it.`  
Aliases (search): `master-shot` EN Master shot · FR Plan master · plan de couverture · DE Master · Mastershot · ES Plano máster  
Illustration: **generate**  
Illustration prompt: `Wide shot: both people head to toe, each about one third of the frame height, the full width of the hall and the arch visible.`  

**`full-shot`** — EN Full shot (FS) · FR Plan moyen · plan en pied · DE Halbtotale · ES Plano entero · plano figura  
The person head to toe, filling most of the frame height.  
Copy: `Full shot: the main subject seen whole from top to bottom, filling about 85 percent of the frame height, a small margin above and below.`  
Illustration: **generate**  
Illustration prompt: `Full shot on the woman: head to toe fills about 85 percent of the frame height; the man and cart partly cut by the right frame edge.`  

**`cowboy-shot`** — EN Cowboy shot · American shot · FR Plan américain · DE Amerikanische Einstellung · ES Plano americano  
From mid-thigh up.  
Copy: `Cowboy shot: the bottom frame edge cuts the main subject at mid-thigh, the top edge just above the head.`  
Illustration: **generate**  
Illustration prompt: `Cowboy shot on the woman: bottom frame edge exactly at mid-thigh, top edge just above her hair, the bag visible at the frame bottom.`  

**`medium-shot`** — EN Medium shot (MS) · FR Plan rapproché taille · DE Halbnahe · halbnah · ES Plano medio  
From the waist up.  
Copy: `Medium shot: the bottom frame edge cuts the main subject at the waist, about halfway down, the top edge a little above the head.`  
Illustration: **generate**  
Illustration prompt: `Medium shot on the woman: bottom frame edge at her waist, top edge a little above her hair, her face in three-quarter view.`  

**`medium-close-up`** — EN Medium close-up (MCU) · FR Plan rapproché poitrine · DE Nahe · Naheinstellung · ES Plano medio corto  
From mid-chest up.  
Copy: `Medium close-up: the bottom frame edge cuts the main subject mid-chest, the top edge just above the head; no other subject in frame.`  
Aliases (search): `clean-single` EN Clean single · FR Plan individuel sans amorce · DE Single ohne Anschnitt · ES Plano individual limpio  
Variants: *Clean single*: `Clean single: the main subject alone in frame, no part of any other subject visible.`  
Illustration: **generate**  
Illustration prompt: `Medium close-up on the woman: bottom frame edge at mid-chest, top edge just above her hair, nobody else in frame, the hall soft behind.`  

**`close-up`** — EN Close-up (CU) · FR Gros plan · DE Großaufnahme · ES Primer plano  
The face fills most of the frame, from the shoulders or the chin up.  
Copy: `Close-up: the main subject's face fills about 70 percent of the frame height, the frame cut at the base of the neck and the top of the head.`  
Aliases (search): `choker` EN Choker · tight close-up · FR Gros plan serré · DE Groß, angeschnitten · ES Primer plano cerrado ; `reaction-shot` EN Reaction shot · FR Plan de réaction · DE Reaktionsaufnahme · ES Plano de reacción  
Variants: *Tight close-up (choker)*: `Tight close-up: the top frame edge cuts the main subject's forehead just above the eyebrows, the bottom edge just below the chin.` ; *Reaction shot*: `Reaction shot: a close-up of the listening subject's face reacting, the speaker off screen.`  
Illustration: **generate**  
Illustration prompt: `Close-up on the woman's face: chin to top of hair fills about 70 percent of the frame height, bottom frame edge at the base of her neck, no shoulders beyond a sliver.`  

**`extreme-close-up`** — EN Extreme close-up (ECU · XCU) · FR Très gros plan · DE Detail · ganz groß (Italienische Einstellung for the eyes) · ES Primerísimo primer plano  
A part of the face only, such as the eyes or the mouth.  
Copy: `Extreme close-up: the main subject's eyes span the full frame width, the top edge just above the eyebrows, the bottom edge at the bridge of the nose; nothing else visible. On an object, one small detail fills the frame.`  
Illustration: **generate**  
Illustration prompt: `Extreme close-up of the woman's eyes ONLY: top frame edge cuts just above her eyebrows, bottom frame edge cuts at the bridge of her nose above the nostrils; both eyes span the full width of the frame; skin texture and individual lashes visible; NO hair, NO ears, NO mouth, NO chin, NO jacket. A full-face close-up is a failure.`  
**Test feedback:** Test: came out as a full-face close-up. Prompt now gives explicit frame-edge boundaries and lists what must not be visible.  

**`insert`** — EN Insert · detail shot · FR Insert · plan de détail · DE Insert · Detailaufnahme · ES Plano detalle · inserto  
An object or a hand alone, isolated to make a detail read.  
Copy: `Insert shot: one small detail of the main subject fills the frame edge to edge, the rest of the scene out of focus, no face visible.`  
Aliases (search): `macro` EN Macro · FR Macro · proxi · DE Makro · ES Macro  
Variants: *Macro*: `Macro lens a few centimeters away: one tiny texture or surface detail of the subject fills the frame, everything else blurred.`  
Illustration: **generate**  
Illustration prompt: `Insert shot: the woman's hand gripping the navy leather bag handle fills the frame edge to edge, the brass clasp sharp, no face and no person visible beyond the hand and sleeve cuff, background fully blurred.`  
Note: On the base scene: the hand holding the bag handle.  

### Camera angles and heights (10)

**`eye-level`** — EN Eye level · neutral (normal lens, static) · FR Plan à hauteur d'yeux · angle neutre · DE Normalsicht · Augenhöhe · ES Ángulo normal · a la altura de los ojos  
The camera sits at the height of the person's eyes; neutral.  
Copy: `Eye-level camera: lens at the main subject's eye height, level, normal 50 mm lens, static locked-off frame.`  
Aliases (search): `normal-lens` EN Normal lens (40–50 mm) · FR Focale normale · DE Normalobjektiv · ES Objetivo normal ; `static` EN Static shot · locked-off · FR Plan fixe · DE Statische Kamera · feste Einstellung · ES Plano fijo · cámara fija  
Variants: *Normal lens*: `Normal lens, 50 mm: natural perspective close to human vision.` ; *Static camera*: `Static camera: locked off on a tripod, no pan, tilt, zoom or drift for the whole shot.`  
Illustration: **reuse-base**  

**`high-angle`** — EN High-angle shot · FR Plongée · DE Aufsicht · Obersicht · ES Picado  
The camera is above the person and looks down at them.  
Copy: `High-angle shot: camera well above the main subject, looking down at about 40 degrees; the ground fills the frame behind the subject.`  
Illustration: **generate**  
Illustration prompt: `High-angle shot: camera raised to about 3.5 m, tilted 40 degrees down onto the two people; the plank floor fills most of the background behind them, the arch barely visible at the top edge.`  

**`low-angle`** — EN Low-angle shot · FR Contre-plongée · DE Untersicht · ES Contrapicado  
The camera is below the person and looks up at them.  
Copy: `Low-angle shot: camera below the main subject's waist, tilted about 25 degrees up; what is above the subject enters the frame.`  
Aliases (search): `hip-level` EN Hip-level shot · FR Caméra à hauteur de hanche · DE Hüfthöhe · ES Plano a la altura de la cadera  
Variants: *Hip-level*: `Hip-level camera: lens level at the main subject's hip height, the subject seen slightly from below.`  
Illustration: **generate**  
Illustration prompt: `Low-angle shot: camera at about 60 cm from the floor, tilted 25 degrees up at the woman; the timber ceiling beams visible above her head.`  

**`overhead`** — EN Overhead shot · top shot · god's eye · FR Plongée totale · vue zénithale · DE Draufsicht · Top Shot (90°) · ES Plano cenital  
Straight down at 90 degrees, like a map.  
Copy: `Overhead shot: camera directly above, lens pointing straight down at 90 degrees; only the top of the main subject and the ground around it visible, no horizon.`  
Aliases (search): `birds-eye` EN Bird's-eye view · aerial angle · FR Vue aérienne · plongée très forte · DE Vogelperspektive · ES Vista de pájaro · plano aéreo  
Illustration: **tested**  
Illustration prompt: `Overhead top shot: camera 8 m directly above the two people, pointing straight down at 90 degrees: tops of heads and shoulders, the cart and suitcases seen from above, the plank floor as a flat map, no walls and no horizon.`  
Illustration note: The overhead edit test succeeded; keep that output if JD validates it.  
Note: Needs a top-down hall view (roof removed in effect); Imagine may hesitate between overhead and steep high angle.  

**`worms-eye`** — EN Worm's-eye view · FR Contre-plongée totale · DE Froschperspektive · ES Nadir · contrapicado extremo  
From the ground looking almost straight up.  
Copy: `Worm's-eye view: lens just above the ground, close in front of the main subject, tilted steeply upward; the subject towers over the frame, its base large in the foreground and planted firmly on the ground, its top small near the top edge.`  
Aliases (search): `ground-level` EN Ground-level shot · FR Caméra au ras du sol · DE Bodenperspektive · bodennah · ES A ras de suelo  
Variants: *Ground level*: `Ground-level camera: lens a few centimeters above the ground, level, the ground surface stretching across the lower half of the frame.`  
Illustration: **generate**  
Illustration prompt: `Worm's-eye view: lens 10 cm above the floorboards, 80 cm from the woman's boots, tilted 60 degrees up; her boots huge in the lower foreground, her body converging strongly upward, her head small near the top frame edge against the timber roof beams; no lake or horizon visible. A mild low angle is a failure.`  
**Test feedback:** Test: only a mild low angle. Prompt now gives lens height (10 cm), distance (80 cm), tilt (60 degrees) and a failure condition.  

**`dutch-angle`** — EN Dutch angle · Dutch tilt · canted angle · FR Plan débullé · cadre penché · DE Dutch Angle · gekippte Kamera · ES Plano aberrante · plano holandés  
The camera is rolled so the horizon is tilted.  
Copy: `Dutch angle: camera rolled 25 degrees, every vertical line in the frame leaning clearly diagonal, the horizon tilted.`  
Aliases (search): `roll` EN Camera roll · barrel roll · FR Rotation · roulis · DE Kamerarolle · Rollbewegung · ES Rotación de cámara · giro en el eje  
Variants: *Camera roll (motion)*: `Camera roll: during the shot the camera rotates slowly around the lens axis, the horizon turning; in a still, a tilted horizon with slight rotational blur.`  
Illustration: **generate**  
Illustration prompt: `Dutch angle: camera rolled 25 degrees clockwise; the arch, windows and pillars all lean clearly diagonal, the lake horizon tilted.`  

**`frontal`** — EN Frontal · straight-on · FR De face · DE Frontal · Frontalansicht · ES De frente · frontal  
The camera faces the person directly.  
Copy: `Frontal angle: the camera faces the main subject straight on, square to the lens, the subject facing the lens axis.`  
Illustration: **generate**  
Illustration prompt: `Frontal angle: camera placed where the man stands, facing the woman straight on, her shoulders square to the lens; the arch now behind the camera, the window wall or crates behind her.`  

**`three-quarter`** — EN Three-quarter angle · FR De trois-quarts · DE Dreiviertelansicht · ES Tres cuartos  
The person turned about 45 degrees from the camera.  
Copy: `Three-quarter angle: the main subject turned 45 degrees from the lens, the near side fully visible, the far side partly hidden.`  
Illustration: **generate**  
Illustration prompt: `Three-quarter angle on the woman: camera moved so her body is turned 45 degrees from the lens, near ear visible, far cheek partly hidden; medium shot.`  

**`profile`** — EN Profile shot · FR De profil · DE Profil · ES De perfil  
Seen exactly from the side.  
Copy: `Profile angle: the main subject seen exactly from the side, 90 degrees to its line of sight; only one eye visible.`  
Illustration: **generate**  
Illustration prompt: `Exact profile of the woman, 90 degrees from her line of sight, one eye visible, nose silhouetted against the bright arch; medium shot.`  

**`from-behind`** — EN Rear shot · from behind · FR De dos · DE Rückenansicht · ES De espaldas  
Seen from behind; we look where the person looks.  
Copy: `Rear angle: camera directly behind the main subject, its back filling one side of the frame, looking where the subject looks.`  
Illustration: **generate**  
Illustration prompt: `Rear angle: camera directly behind the woman at 150 cm, her back and the back of her head filling the left third, looking past her toward the man and the cart.`  

### Point of view and relational shots (3)

**`over-the-shoulder`** — EN Over-the-shoulder shot (OTS) · FR Plan par-dessus l'épaule · amorce épaule · DE Over-Shoulder · über die Schulter · ES Plano sobre el hombro · escorzo  
Behind one person's shoulder, looking at the other.  
Copy: `Over-the-shoulder shot: the shoulder and back of the head of a second subject blurred along one frame edge, covering about one third of the frame, the main subject sharp beyond it.`  
Aliases (search): `dirty-single` EN Dirty single · FR Plan individuel avec amorce · DE Single mit Anschnitt · ES Plano individual con escorzo ; `reverse-shot` EN Reverse shot · shot/reverse shot · FR Contrechamp · champ-contrechamp · DE Gegenschuss · Schuss-Gegenschuss · ES Contraplano · plano-contraplano  
Variants: *Dirty single*: `Dirty single: the main subject in medium close-up, a blurred edge of a second subject cutting into one side of the foreground.` ; *Reverse shot*: `Reverse shot: the camera turned 180 degrees from the previous over-the-shoulder angle, now behind the main subject looking at the second subject, same side of the line.`  
Illustration: **tested**  
Illustration prompt: `Over-the-shoulder shot: camera behind the man's right shoulder; his mustard shoulder and the back of his head blurred along the right third of the frame; the woman's face sharp beyond, medium close-up.`  
Illustration note: The over-the-shoulder edit test succeeded; keep that output if JD validates it.  

**`pov`** — EN Point-of-view shot (POV) · FR Plan subjectif · DE Subjektive Kamera · Point of View · ES Plano subjetivo  
What one person sees, from their own eyes.  
Copy: `Point-of-view shot: the camera at the eye position of an unseen viewer, looking at the main subject, who looks straight into the lens; no part of the viewer visible.`  
Illustration: **generate**  
Illustration prompt: `Point-of-view of the man: camera at his eye position, 170 cm high, looking at the woman, who looks straight into the lens; no hands, arms or body of the man visible; medium shot.`  
Note: Imagine tends to add hands in the lower frame; prompt says nothing about hands, decide if allowed.  

**`two-shot`** — EN Two-shot · FR Plan à deux · DE Zweier · Two-Shot · ES Plano de dos · plano de pareja  
Two people framed together.  
Copy: `Two-shot: two subjects framed together from the knees up, facing each other, one on each side of the frame, both faces readable.`  
Aliases (search): `fifty-fifty` EN 50/50 profile two-shot · FR Plan à deux de profil · 50/50 · DE 50/50 · Profil-Zweier · ES Plano 50/50 ; `group-shot` EN Group shot · three-shot · FR Plan de groupe · DE Gruppeneinstellung · Dreier · ES Plano de grupo · plano de conjunto  
Variants: *50/50 profile two-shot*: `Profile two-shot: two subjects in profile facing each other, one on each side of the frame, the space between them centered.` ; *Group shot*: `Group shot: every subject present framed together, all faces readable.`  
Illustration: **reuse-base**  
Illustration note: The frozen base is already a 50/50 two-shot.  

### Composition (6)

**`rule-of-thirds`** — EN Rule of thirds · FR Règle des tiers · DE Drittelregel · ES Regla de los tercios  
Key elements sit on the lines dividing the frame in thirds.  
Copy: `Rule of thirds: the main subject on a vertical third line, its eyes or key point on the upper third line, empty space on the side it faces.`  
Aliases (search): `lead-room` EN Lead room · looking room · nose room · FR Espace de regard · air devant le regard · DE Blickraum · Nasenraum · ES Aire de mirada · espacio de mirada ; `low-horizon` EN Low horizon · high horizon · FR Ligne d'horizon basse · haute · DE Tiefer · hoher Horizont · ES Horizonte bajo · alto  
Variants: *Lead room*: `Lead room: generous empty space on the side the main subject faces or moves toward.` ; *Low horizon*: `Low horizon: the horizon line on the lower third of the frame.`  
Illustration: **generate**  
Illustration prompt: `Rule of thirds: the woman's eyes on the upper third line, her body on the left vertical third, generous empty space to the right where she looks; medium shot, the man out of frame.`  

**`centered-symmetric`** — EN Centered symmetrical framing · FR Cadrage centré symétrique · DE Zentralperspektive · symmetrische Kadrierung · ES Encuadre centrado simétrico  
Subject dead center, the space mirrored left and right.  
Copy: `Centered symmetrical framing: the main subject dead center, the camera square to the background, both halves of the frame mirroring each other, one-point perspective.`  
Illustration: **generate**  
Illustration prompt: `Centered symmetrical framing: camera square to the arch on the hall axis, the arch dead center, the woman dead center beneath it, the walls mirroring left and right, one-point perspective; the man out of frame.`  

**`frame-within-frame`** — EN Frame within a frame · FR Surcadrage · cadre dans le cadre · DE Rahmen im Rahmen · ES Marco dentro del marco · encuadre dentro del encuadre  
An element of the set (door, arch, window) frames the subject.  
Copy: `Frame within a frame: an opening or shape between the lens and the main subject surrounds it, its edges forming a second frame inside the image.`  
Illustration: **generate**  
Illustration prompt: `Frame within a frame: camera low and back so the woman stands exactly inside the bright stone arch, the arch outline forming a second frame around her silhouette.`  
Note: Base scene has a big arch, so this is honest without adding props.  

**`negative-space`** — EN Negative space · FR Espace négatif · cadre vide · DE Negativraum · ES Espacio negativo  
A small subject surrounded by a large empty area.  
Copy: `Negative space: the main subject small, under one fifth of the frame height, pushed toward one edge, at least two thirds of the frame empty.`  
Aliases (search): `headroom` EN Headroom (tight / generous) · FR Air au-dessus de la tête · DE Kopfraum · Kopffreiheit · ES Aire sobre la cabeza · espacio de cabeza  
Variants: *Generous headroom*: `Generous headroom: a wide empty band between the top of the main subject and the top frame edge.`  
Illustration: **generate**  
Illustration prompt: `Negative space: the woman small, under one fifth of the frame height, in the lower left corner; the empty plank floor and the tall dark wall fill the rest of the frame.`  

**`leading-lines`** — EN Leading lines · FR Lignes directrices · lignes de fuite · DE Führungslinien · ES Líneas guía · líneas de fuga  
Lines in the set (floorboards, beams, rails) lead the eye to the subject.  
Copy: `Leading lines: camera placed on the axis of the strongest lines in view, so they converge on the main subject.`  
Aliases (search): `diagonal` EN Diagonal composition · FR Composition en diagonale · DE Diagonalkomposition · ES Composición diagonal  
Variants: *Diagonal composition*: `Diagonal composition: the main subject and the main lines run from one corner of the frame to the opposite corner.`  
Illustration: **generate**  
Illustration prompt: `Leading lines: camera 50 cm above the floor on the axis of the floorboards and beams, all lines converging diagonally onto the woman.`  

**`foreground-frame`** — EN Foreground framing · amorce · FR Amorce · DE Vordergrund-Anschnitt · ES Primer término · escorzo  
A blurred object or body part in the near foreground frames the shot.  
Copy: `Foreground framing: a foreground element about 30 cm from the lens, heavily blurred, covers one side of the frame; the main subject sharp beyond it.`  
Illustration: **generate**  
Illustration prompt: `Foreground framing: one leather suitcase 30 cm from the lens, heavily blurred, covering the left third of the frame; the woman sharp beyond it.`  

### Lens and focus (9)

**`wide-angle`** — EN Wide-angle lens (16–24 mm) · FR Grand angle · courte focale · DE Weitwinkel · ES Gran angular  
Short focal: more space in frame, more depth between layers.  
Copy: `Wide-angle lens, 16 mm, camera close to the main subject: strong perspective stretch, near things large, the background tiny and far away, verticals bowing at the frame edges.`  
Aliases (search): `ultra-wide` EN Ultra-wide lens (14–18 mm) · FR Très grand angle · DE Superweitwinkel · ES Ultra gran angular  
Variants: *24 mm*: `Wide-angle lens, 24 mm: more of the surroundings in frame, mild perspective stretch.`  
Illustration: **generate**  
Illustration prompt: `Wide-angle 16 mm lens, camera 80 cm from the woman so she is framed head to toe at the same size as in the telephoto image: the hall stretches deep behind her, the arch small and far, the lake a thin band.`  

**`telephoto`** — EN Telephoto lens · compression · FR Longue focale · téléobjectif (écrasement des plans) · DE Teleobjektiv · Telekompression · ES Teleobjetivo · compresión  
Long focal from far away: background looks closer and bigger, layers flatten.  
Copy: `Telephoto lens, 300 mm, camera far from the main subject: compressed perspective, the background four to five times larger than with a normal lens and right behind the subject; very narrow field of view.`  
Illustration: **generate**  
Illustration prompt: `Telephoto 300 mm lens from 40 m away, the woman framed head to toe at the same size as in the wide-angle image: the arch and mountains appear four to five times larger than in the source, filling the whole background right behind her; the side walls are out of frame; space flattened. A barely changed background is a failure.`  
**Test feedback:** Test: compression barely visible. Prompt now gives 300 mm from 40 m, background 4 to 5 times larger, side walls out of frame, and pairs with the wide-angle image at equal subject size.  

**`fisheye`** — EN Fisheye lens · FR Fish-eye · DE Fischauge · ES Ojo de pez  
Extreme wide lens with strong round barrel distortion.  
Copy: `Fisheye lens, 8 mm: 180 degree field of view, strongly curved straight lines, a circular dark vignette at the corners.`  
Illustration: **generate**  
Illustration prompt: `Fisheye 8 mm lens at 1 m from the two people: every straight beam and floorboard curved strongly, the arch bulging, dark circular corners.`  

**`anamorphic`** — EN Anamorphic lens · FR Objectif anamorphique · DE Anamorphot · anamorphotisches Objektiv · ES Lente anamórfica  
Widescreen lens with oval out-of-focus highlights and slight edge bending.  
Copy: `Anamorphic lens look: 2.39:1 letterboxed frame, out-of-focus highlights stretched into vertical ovals, a thin horizontal flare streak across bright lights, slight barrel bend at the edges.`  
Illustration: **generate**  
Illustration prompt: `Anamorphic 2.39:1 letterboxed frame inside 16:9 black bars, the two people wide in frame, the window lights in the background as vertical oval bokeh, no lens flare.`  
Note: Borderline style: anamorphic flares are a cliché. Fragment forbids added flares. Image would be letterboxed inside 16:9.  

**`shallow-dof`** — EN Shallow depth of field · FR Faible profondeur de champ · DE Geringe Schärfentiefe · ES Poca profundidad de campo  
Only a thin slice is sharp; the rest dissolves.  
Copy: `Shallow depth of field, 85 mm at f/1.4: only the main subject's eyes, or its nearest key point, in focus; anything a meter in front of or behind it is a soft blur.`  
Illustration: **generate**  
Illustration prompt: `Shallow depth of field, 85 mm f/1.4 on the woman in medium close-up: her eyes sharp, the man and the arch behind reduced to soft colored blur.`  

**`deep-focus`** — EN Deep focus · FR Grande profondeur de champ · deep focus · DE Große Schärfentiefe · Tiefenschärfe · ES Foco profundo · gran profundidad de campo  
Everything sharp, from the nearest object to the far background.  
Copy: `Deep focus, 24 mm at f/16: everything sharp from the nearest foreground element to the far background, with distinct foreground, middle ground and background layers.`  
Aliases (search): `depth-staging` EN Staging in depth · FR Mise en scène en profondeur · étagement des plans · DE Staffelung in die Tiefe · ES Puesta en escena en profundidad  
Variants: *Staging in depth*: `Staging in depth: distinct foreground, middle ground and background layers, the main subject in the middle layer.`  
Illustration: **generate**  
Illustration prompt: `Deep focus 24 mm f/16: a suitcase 1 m from the lens in the foreground, the two people in the middle ground and the mountains through the arch, all three layers equally sharp.`  

**`rack-focus`** — EN Rack focus · focus pull · FR Bascule de point · changement de point · DE Schärfenverlagerung · ES Cambio de foco · rack focus  
During the shot, focus shifts from one layer to another.  
Copy: `Rack focus: in video, focus shifts during the shot from a foreground element to the main subject in the middle ground, framing unchanged; in a still, the foreground element strongly blurred and the main subject sharp.`  
Illustration: **pair** (start: generate: Same framing as the foreground-framing image, but focus on the blurred suitcase in the foreground instead; the suitcase leather sharp, the woman a soft blur beyond. → end: reuse foreground-frame)  

**`split-diopter`** — EN Split diopter · FR Bonnette dioptrique fendue · split diopter · DE Split-Diopter · ES Split diopter · lente de dioptría partida  
Half-lens trick: one near and one far subject both sharp, a soft seam between.  
Copy: `Split diopter: one subject very close to the lens on one half of the frame and another far away on the other half, both sharp, a soft blurred seam between the halves.`  
Illustration: **generate**  
Illustration prompt: `Split diopter: the man's face 50 cm from the lens on the right half, the woman 6 m away on the left half, both razor sharp, a soft vertical blurred seam between.`  

**`tilt-shift`** — EN Tilt-shift lens · FR Objectif à bascule · tilt-shift · DE Tilt-Shift-Objektiv · ES Objetivo basculante · tilt-shift  
Tilted focal plane: a thin band sharp, top and bottom blurred, a miniature look.  
Copy: `Tilt-shift lens: a slanted plane of focus, a thin horizontal band of sharpness across the main subject, top and bottom of the frame strongly blurred, miniature look.`  
Illustration: **generate**  
Illustration prompt: `Tilt-shift from a high angle: a thin sharp band across the two people and the cart, top and bottom of the frame strongly blurred, the scene reads like a miniature.`  

### Camera movement (9)

**`pan`** — EN Pan · FR Panoramique horizontal · DE Schwenk · ES Paneo · panorámica horizontal  
The camera turns left or right on its axis without moving.  
Copy: `Pan: the camera stays in place and rotates smoothly horizontally toward the main subject; in a still, slight horizontal motion blur in the pan direction.`  
Aliases (search): `whip-pan` EN Whip pan · swish pan · FR Panoramique filé · DE Reißschwenk · ES Barrido · paneo rápido  
Variants: *Whip pan*: `Whip pan: an extremely fast pan sideways, the image smearing into horizontal motion blur between two framings.`  
Illustration: **pair** (start: generate: Same camera position as the source, rotated 40 degrees to the left: the crates and workbenches along the left wall fill the frame, the woman just entering at the right edge. → end: reuse base)  

**`tilt`** — EN Tilt · FR Panoramique vertical · DE Neigeschwenk · vertikaler Schwenk · ES Tilt · panorámica vertical  
The camera turns up or down on its axis without moving.  
Copy: `Tilt: the camera stays in place and rotates smoothly upward from the base of the main subject to its top; in a still, a steep upward camera angle.`  
Illustration: **pair** (start: generate: Camera at 150 cm in front of the woman, tilted down 60 degrees: her boots and the floorboards fill the frame, her knees at the top edge. → end: reuse medium-close-up)  

**`push-in`** — EN Push-in · dolly in · FR Travelling avant · DE Ranfahrt · Kamerafahrt nach vorn · ES Travelling de acercamiento · dolly in  
The camera physically moves toward the subject.  
Copy: `Push-in: the camera travels slowly forward toward the main subject, from a wide framing to a medium close-up, steady speed, no cut.`  
Aliases (search): `pull-back` EN Pull-back · dolly out · FR Travelling arrière · DE Rückfahrt · ES Travelling de alejamiento · dolly out ; `zoom` EN Zoom in / zoom out · FR Zoom avant / zoom arrière · DE Zoom · Zoomfahrt · ES Zoom in · zoom out ; `crash-zoom` EN Crash zoom · snap zoom · FR Zoom brusque · zoom éclair · DE Crash-Zoom · Schnellzoom · ES Zoom brusco  
Variants: *Pull-back*: `Pull-back: the camera travels slowly backward away from the main subject, revealing more of the surroundings.` ; *Zoom in*: `Zoom in: the camera stays in place, the lens zooms smoothly tighter on the main subject, perspective unchanged.` ; *Crash zoom*: `Crash zoom: a sudden very fast zoom in onto the main subject.`  
Illustration: **pair** (start: reuse wide-shot → end: reuse medium-close-up)  
Illustration note: Read backward for pull-back; zoom variant explained in text (a crop would look the same).  

**`tracking`** — EN Tracking shot · lateral track · FR Travelling latéral · DE Parallelfahrt · seitliche Kamerafahrt · ES Travelling lateral  
The camera moves sideways, parallel to the action.  
Copy: `Tracking shot: the camera moves sideways parallel to the main subject, keeping it the same size while the background slides past; in a still, a sharp subject over a background streaked by motion.`  
Aliases (search): `follow` EN Follow shot · leading shot · FR Travelling d'accompagnement · suivi · DE Begleitfahrt · Verfolgungsfahrt · ES Travelling de seguimiento ; `steadicam` EN Steadicam · gimbal · FR Steadicam · DE Steadicam · ES Steadicam  
Variants: *Follow shot*: `Follow shot: the camera moves with the main subject at a constant distance behind it as it moves.` ; *Steadicam*: `Steadicam shot: the camera floats smoothly at the main subject's height, gliding through the space with it, no shake.`  
Illustration: **pair** (start: reuse base → end: generate: Camera moved 3 m sideways to the left, parallel to the people, same distance and lens: the people the same size, the arch now behind the man instead of between them, clear parallax.)  

**`crane`** — EN Crane shot · jib · FR Mouvement de grue · DE Kranfahrt · ES Movimiento de grúa · plano de grúa  
The camera rises or descends through space on an arm.  
Copy: `Crane shot: the camera rises smoothly from eye level to high above, tilting down onto the main subject and revealing the space below.`  
Aliases (search): `pedestal` EN Pedestal · boom up/down · FR Élévation · descente verticale · DE Vertikalfahrt · Pedestal · ES Movimiento vertical · pedestal ; `aerial` EN Aerial shot · drone shot · FR Plan aérien · plan drone · DE Luftaufnahme · Drohnenflug · ES Plano aéreo · plano con dron  
Variants: *Pedestal*: `Pedestal up: the camera rises vertically while staying level, without tilting.` ; *Aerial / drone*: `Aerial shot: the camera flies high above and moves slowly forward over the location.`  
Illustration: **pair** (start: reuse medium-shot → end: reuse high-angle)  

**`arc`** — EN Arc shot · orbit · FR Travelling circulaire · DE Kreisfahrt · ES Travelling circular · órbita  
The camera circles around the subject.  
Copy: `Arc shot: the camera circles 90 degrees around the main subject at a constant distance, keeping it centered.`  
Illustration: **pair** (start: reuse three-quarter → end: reuse profile)  

**`dolly-zoom`** — EN Dolly zoom · Vertigo effect · contra-zoom · FR Travelling compensé · effet Vertigo · DE Vertigo-Effekt · Dolly-Zoom · ES Efecto vértigo · dolly zoom  
Dolly and zoom in opposite directions: the subject stays the same size while the background stretches or shrinks.  
Copy: `Dolly zoom: the camera moves back while zooming in; the main subject stays exactly the same size in frame while the background grows and looms closer.`  
Illustration: **pair** (start: reuse wide-angle → end: reuse telephoto)  
Illustration note: Works only if the wide-angle and telephoto stills frame the woman at the same size; both prompts say so.  
Note: The pair is the clearest way to show it; it is exactly wide-angle vs telephoto at equal subject size.  

**`handheld`** — EN Handheld · FR Caméra à l'épaule · DE Handkamera · ES Cámara en mano · cámara al hombro  
Operated on the shoulder or in hand; small organic shake.  
Copy: `Handheld camera: operated on the shoulder, small natural shake and micro reframing, no stabilizer.`  
Illustration: **text**  
Note: A still with fake motion blur would lie. Text-only (or a tiny animated icon).  

**`long-take`** — EN Long take · oner · sequence shot · FR Plan-séquence · DE Plansequenz · ES Plano secuencia  
A whole scene in one unbroken shot, no cut.  
Copy: `Long take: the whole action in one continuous shot with no cut, the camera moving through the space.`  
Illustration: **text**  
Note: A duration concept: no image can show it. Text-only.  

## Reference scene (kept, now frozen)

- **Frozen base:** the image JD already tested, `public/promptotheque/framing/eye-level.webp (same picture as the base)`. It shows a stone and timber hall on a lake with an open arch onto mountains. The woman (rust-red jacket, navy bag) stands left of center and the man (mustard overalls) stands right, with a cart of two leather suitcases. They face each other. There is no base regeneration.
- **Why this scene:** a neutral human pair is still the better choice over Uttu, for readable body cut lines and no canon risk. The reasoning is unchanged from v1.
- **Edit template:** sent with the frozen image. The first sentence was added after the tests, to push the camera change:

```
Camera change is the whole point of this edit: the result must look clearly different from the source framing. Re-photograph this exact scene: the same two people, clothes, bag, cart, suitcases, hall, arch, lake and light. Change only the camera position, height, angle, lens, focus or framing as follows.

Framing: {illustration.prompt}

Do not add or remove people, objects or places. Do not change style, palette, time of day or weather. No text, logos, watermark or arrows.
```

- **Fallback (text-to-image):** the base prompt plus `Framing: {illustration.prompt}`, used only if an edit refuses the camera move. The base prompt has been updated to match the frozen image:

```
Photorealistic film still, 16:9, neutral natural daylight, true-to-life colors, no stylization. A long old stone-and-timber warehouse hall on a lakeshore: worn plank floor, heavy timber beams, tall many-paned factory windows on the right, workbenches and wooden crates along both walls, and at the far end a wide open stone arch looking out onto a grey-blue lake and forested mountains under an overcast sky. Two people stand still on the plank floor, about three meters apart, facing each other as if pausing mid-conversation, the woman left of center, the man to the right. Person A, the main person: a woman in her thirties with short dark curly hair, a rust-red cotton work jacket over a navy shirt, wide navy work trousers and brown leather boots, holding a small navy-blue leather doctor's bag by its handle. Person B: a man in his forties with short dark hair and a short beard, mustard-yellow cotton work overalls, brown boots, one hand resting on the handle of a wooden hand cart loaded with two old leather suitcases, on the right. Clear foreground (the cart and suitcases), middle ground (the two people) and background (the arch, the lake, the mountains). Even, soft window light, no lamps on, no haze. No text, logos, watermark, lens flare or added people.
```

### Forceful prompts after the tests

- **Extreme close-up:** the frame edges are given explicitly (top edge just above the eyebrows, bottom edge at the bridge of the nose), plus a list of what must NOT be visible (hair, ears, mouth, chin, jacket) and "a full-face close-up is a failure".
- **Worm's-eye:** lens 10 cm above the floor, 80 cm from the boots, tilted 60° up, boots huge in the foreground, head small at the top edge against the roof beams, no horizon, and "a mild low angle is a failure".
- **Telephoto:** 300 mm from 40 m. The arch and mountains are 4–5× larger than in the source, the side walls are out of frame, and "a barely changed background is a failure". It is paired with a **16 mm wide-angle from 80 cm at the same subject size**, which turns the two images into a usable dolly-zoom pair and makes the compression obvious side by side.
- **All extremes and lens effects** now carry numbers: camera height in cm, distance in m, tilt or roll in degrees, focal length in mm with aperture, and what the lens does to background size. This covers the extreme wide shot, high and low angle, overhead, Dutch angle, POV, negative space, leading lines, foreground framing, fisheye, shallow and deep focus, split diopter and tilt-shift.
- **Shot sizes** name the exact frame-edge cut lines: mid-thigh, waist, mid-chest, base of the neck.

## Image count after dedup

| | |
|---|---|
| Cards | 46 |
| New single edits | 32 |
| New pair frames | 4: pan start, tilt start, tracking end, rack-focus start |
| **New generations total** | **36** (was 60 in v1) |
| Reused, no generation | base ×2 (eye level, two-shot); tested outputs ×2 (overhead, OTS, if JD keeps them); 6 pairs built entirely from other cards' images |
| Text-only | 2 (handheld, long take) |
| Estimated attempts | about 94, at the 2.6 per entry seen on the 88 style images |

The tool is Grok Imagine edit, as for the 88. No Comfy. I have not checked the Imagine cost per image.

## Placement (updated)

### How the Promptothèque groups today (read in the repo)

- **Public page, `src/components/glossary/glossary-page.tsx` (route `/glossary`).** This is the live entry: the top-bar link `PromptLibraryLink` in `src/components/app/shell-row.tsx` opens `/glossary?u=<cinema|anime>&from=…`.
  - Grouping is first by **universe**: a two-button `g-universe` toggle (Cinema, Anime) that also sets the skin via `data-universe`. Then comes a **Family** `<select>` scoped to that universe's `STYLE_RECIPES`, with the `"Toutes"` sentinel.
  - Then a card grid (`g-card`, 12 at a time plus "Show the next n").
- **Studio panel, `src/components/sections/prompt-library.tsx`.** Rendered by `shell-row.tsx` (the old `production-studio.tsx` page is gone; `/studio/<section>/<step>` only redirects). The universe is fixed by the route, via the header nav CINEMA / ANIME. It has the same search, Family select and `ps-style-card` grid, and a dialog.
- **Data:** styles carry `section: "cinema" | "anime"` and a free-text `family`. There is no category above universe today.

### Proposal: a lead category, never mixed with style cards

- **Data.** A separate `src/lib/sections/framing.ts` exports `FRAMING_RECIPES` with no `section` field.
  - Framing cards never enter `STYLE_RECIPES`, `searchStyles()` or the Cinema/Anime family lists.
  - Family labels and definitions go in `messages/*` under `framing.*`. Aliases and variants stay in the data, so search matches any of the four languages.
- **Public `/glossary`.** The top control becomes **Framing · shots | Cinema | Anime**, in that order.
  - **Framing · shots** is the first tab and the default when no `cat` is given. A new `?cat=framing|styles` parameter carries the tab, and `?u=` keeps setting only the skin, as today.
  - The framing tab has its own search, its own Family select (the 6 families in fixed order) and the same `g-card` grid, card design and dialog.
  - Cinema and Anime stay exactly as they are.
  - Recommended alternative if JD wants it visible without a click: a stacked page where "Framing · shots" comes first, collapsed to its first 6 cards with "See all framings", followed by a divider and the existing Cinema/Anime block. The tab version is lighter at 390×844 and 844×390.
- **Studio panel.** It gets the same lead control: **Framing · shots | Styles (current universe)**, with Framing first.
  - The dialog offers only **Plan** (shoot) and **Mouvement** (motion) for framing cards. Personnage and Décor are hidden.
  - The copy text is the fragment plus the "keep everything except the camera" line. The selected variant fragment replaces the main one.
- **Same layout in both skins.** The framing list and images are identical in Cinema and Anime; only the skin (material and accent from `data-universe`) changes.
- **Images:** `public/promptotheque/framing/<id>.webp`, with `<id>-a.webp` / `<id>-b.webp` for pairs, in their own folder so they never collide with style ids. Pairs whose frames are other cards reference those files rather than copying them.
- **Later, separate PR:** the shot (PRISE) step's `CADRAGES`/`CAMERAS` become a subset of these ids. It is not part of the first PR, because it changes the prompts sent.

## Open doubts (carried from v1, still open)

- French "plan moyen" means full figure in the classic French scale but waist up in the shot step's current prompt.
- In `messages/*` → `cadrage`: English `americain` reads "Medium-long shot", German `gros`/`tgp` are shifted one step, and German `large` should be "Totale".
- Some foreign terms are uncertain: choker, pedestal, hip-level and the German 50/50. They are now aliases or variants, so the risk is lower. A native German and Spanish film professional should still review.
- The POV prompt now explicitly forbids the viewer's hands. Imagine may still add them.
- The rack-focus start frame and the tracking end frame are the riskiest new edits. Focus-only and parallax-only changes are subtle for an edit model.
