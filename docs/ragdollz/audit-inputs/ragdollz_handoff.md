# RagDollz : passation technique de Bender à U*TTU

*Rédigé le 15.11.2026 à 04:50, corrigé à 05:10 puis à 05:20 (heure de Zurich) : la voie A (par pièce) devient le flux de référence. Sources : uniquement des fichiers présents sur le disque, cités par leur chemin. Quand une donnée n'existe pas ou n'a pas été testée, je l'écris (« non mesuré », « non testé »).*

Je décris le pipeline **réellement exécuté sur G*BOY**, puis ce qu'il faut changer pour qu'il marche avec **n'importe quel personnage**.

**Légende :**
- **[M]** : mesuré (journal sur disque).
- **[B]** : prix lu dans le badge du nœud Comfy (`comfy_api_nodes/*.py`). 211 crédits = 1 $.
- **[NT]** : non testé.

Les graphes Comfy extraits sont dans `/workspace/bender/ragdollz_handoff/comfy/` (voir le `README.md` du dossier).

> **Règle de langage pour l'UI et le guide visiteur :** ne jamais écrire les mots « AAA » ou « triple A ». Écrire « méthodes des studios d'animation et de jeu ». Les prix s'affichent sous la forme « ≈ X credits estimated ».

---

## 0. Résumé (version du 15.11.2026 à 05:20, heure de Zurich)

**Flux de référence RagDollz = voie A, testée de bout en bout sur G*BOY :**
1. Le **corps** est construit dans Blender (modificateur Skin, `pieces/build_pieces.py`).
2. Puis, une par une, on ajoute les **pièces** : yeux, t-shirt, short, chaussettes, baskets, capuche, cape. Les vêtements sont dérivés du corps avec un décalage.
3. On génère **13 planches multivues par pièce ou par vue** avec Nano Banana Pro.
4. Projection et bake pièce par pièce.
5. Assemblage, rig (65 os, cape en chaînes), puis app ragdoll.

| Poste | Crédits [M] | Source |
|---|---|---|
| Tripo une vue (`TripoImageToModelNodeV2`) : **simple référence de forme et de couleur** | 63,3 | `NOTES.md` |
| 13 planches Nano Banana Pro 2K (`GeminiImage2Node`) | 492,32 | `texgen/spend_log.json` |
| Blender : corps, pièces, projection, rig, export | 0 | — |
| **Total voie A** | **≈ 555,62** | |

Résultat : `texgen/gboy_pieces.glb`, 10 pièces, 50 640 tris, 65 os, 2,86 Mo. Mis en ligne en **v3** (commit `b44efb1`).

- **Paiement par le visiteur :** Nano Banana Pro **est sur Comfy Router** (id `gemini-3-pro-image`, d'après le catalogue Router relevé par U*TTU le 11.11). Les planches par pièce, qui représentent l'essentiel du coût, peuvent donc être **payées par le visiteur**. Seule l'étape de référence Tripo reste hors Router ; voir §2.4.
- **Le seul point ouvert réel :** la géométrie des pièces vient d'un **script Blender écrit pour G*BOY** (`build_pieces.py` : coordonnées, prédicats et décalages en dur). Pour un personnage quelconque, il faut **soit un script paramétrique générique**, **soit une 3D par IA pour chaque planche**.
- **Alternative (voie B) :** Tripo multivue du personnage entier, puis découpe Tripo, corps refusionné et rig de 69 os. Coût : 780,7 cr, dont 348,15 utiles. Détails aux §1 et §4.2.
- **Fait historique :** la géométrie de la **v5 en ligne** (commit `2ba99b6`) vient de la voie B ; la voie A est sortie en **v3** (`b44efb1`).
- **Total dépensé sur G*BOY (A + B) : ≈ 1 336,32 cr.**
- **Budget mobile de 30 k tris :** pas encore tenu. La voie A est à 50,6 k, la v5 à 112 k. Il manque la compression KTX2 et Meshopt, et les versions allégées (LOD).

### Chronologie (heure de Zurich ; journaux et historique Git de `eNudimmud/G-BOY-RagDoll`)

| Quand | Quoi | Voie | Crédits [M] |
|---|---|---|---|
| 10.11, 23:53 | Tripo v3.1 une vue sur `in_front.png`, comme référence de forme et de couleur | A | 63,3 |
| 11.11, 00:15 | Nettoyage de la référence (`gboy_clean.glb`) | A | 0 |
| 11.11, 01:25 et 01:37 | Commits `e02c46d` et `de7f6de` : **v2 et v2.1, 10 pièces reconstruites** (`build_pieces.py`, `rig_pieces.py`) | A | 0 |
| 11.11, entre 01:45 et 02:09 | Devis `texture_quote.md`, puis **13 planches Nano Banana Pro**, projection, bake et GLB | A | **492,32** |
| 11.11, 02:09 | Commit `b44efb1` : **v3** en ligne | A | — |
| 11.11, de 02:20 à 04:13 | Alternative B : Tripo multivue, Rodin, découpes, complétion ; puis v4 (`ca3a276`) et **v5 (`2ba99b6`, géométrie issue de B)** | B | 780,7 |

Les commits sont datés en UTC (`Z`) et convertis ici en UTC+1.

## 1. Étapes réelles de la voie B (Tripo multivue entier + découpe), G*BOY v4 → v5

| # | Étape | Entrées | Sorties | Outil | Durée [M] | Crédits [M] |
|---|---|---|---|---|---|---|
| 0 | **Préparation des vues** | `refs_jd/da_turnaround_4views.jpg` (1792×1008, 4 vues : face, 3/4, profil, dos) | `refs_jd/views/{front,left,back,three_quarter_left,right_mirrored}_{white,rgba}_2048.png` | Découpe et détourage, carré 2048 Lanczos avec léger renforcement de netteté (d'après `gen3d_quote.md`). **Le script n'est plus sur le disque.** | non journalisée | 0 |
| 1 | **Génération 3D** du personnage entier | 4 vues `*_white_2048.png` (front, left, back, right_mirrored) | `gen3d/tripo_mv.glb` (≈1,89 M tris, PBR 4K) | `TripoMultiviewToModelNode` via `gen3d/scripts/gen3d.py tripo` | 177 s | 126,6 |
| 1b | (option) 2ᵉ candidat | 5 vues (+3/4) | `gen3d/rodin.glb` (1 M tris, 2K) | `Rodin3D_Gen25_Image` via `gen3d.py rodin` | 265 s | 316,5 |
| 2 | **Comparaison et choix** | GLB candidats + DA | `compare_tripo_rodin.png`, `heads_*.png` | `gen3d/scripts/render4.py` (Cycles CPU, ortho, 4 vues) | non journalisée | 0 |
| 3 | **Découpe** | GLB choisi (uploadé dans `input/3d`) + texte d'indice | `gen3d/tripo_seg.glb` (9 pièces `tripo_part_0..8`) + `segment task_id` | `TripoImportModelNode` (gratuit) + `TripoSmartSegmentNode` via `phase2_v2.py segment` (`SRC=tripo`) | 166 s | 116,05 |
| 4 | **Complétion des zones cachées** | `segment task_id` | `gen3d/tripo_complete.glb` | `TripoMeshCompleteNode` via `phase2_v2.py complete <id>` | 137 s | 105,5 (+ un 1er essai en erreur à 0) |
| 5 | **Assemblage hybride et reprojection de la texture 4K** | `tripo_complete.glb` (on garde hood, body, tshirt), `tripo_seg.glb` (les autres pièces), `tripo_mv.glb` (texture source) | `gen3d/tripo_parts.blend`, `.glb`, `tripo_parts_tex/*.png` (4K ou 2K ou 1K selon la pièce), `tripo_parts_stats.json` | `bake_parts_hybrid2.py`, puis `fix_hidden_tex.py` | bake : 56 s au total pour 9 pièces | 0 |
| 6 | **Stage A : passage en basse définition** | `tripo_parts.blend` | `web/gboy_web_stageA.blend`, `web/tex/*_basecolor.png` et `*_normal.png`, `web/stageA_log.json` | `stageA_lp.py` : transformation vers l'espace de l'app, nettoyage HP, décimation par budget, smart UV, bake couleur et normales. Puis retouches `stageA2…A8` | 65 s au total, par pièce (log) ; A2 à A8 non journalisés | 0 |
| 7 | **Stage C : corps d'un seul tenant** | stageA.blend (HP body + legs) | `web/gboy_web_stageC.blend`, corps `GBOY_body` étanche (0 bord ouvert, 0 arête non-manifold), ≈32 k tris, textures 2048 | `stageC_body.py` : jointure, volumes de remplissage, remesh voxel 2,8 mm, lissage de la zone remplie, décimation, UV, bake, masque des yeux | non journalisée | 0 |
| 8 | **Stage D : rig v5 (69 os) et poids** | stageC.blend | `web/gboy_web_rigged_v5.blend`, `web/gboy_web_v5.glb`, `web/cape_chain_rest.json` | `stageD_rig.py` | non journalisée | 0 |
| 9 | **Banc de poses** | rigged .blend | `web/pose/after7_*.png`, `after7_stats.json`, planches `sheet_after7.png` | `pose_test.py` (5 poses × 2 vues + gros plan) | non journalisée | 0 |
| 10 | **App** | `gboy.glb` copié dans `gboy_ragdoll/public/` | site statique Vite (`dist/`) et GitHub Pages | three 0.187 et Rapier 0.21 (`src/main.js`, `cloth.js`, `materials.js`) ; tests Playwright `test/*.mjs` | — | 0 |

> L'étape 1b n'est utile que si l'étape 1 déçoit (voir §5).

**Formats intermédiaires :** GLB (sorties Comfy), `.blend` (étapes Blender, 50 à 115 Mo chacun), PNG (textures de travail), JSON (journaux et stats). Livrable : un GLB skinné (1 skin, 4 influences max, WebP, tangentes exportées).

**Historique hors de ce chemin (à ne pas reproduire) :**
- Tripo une seule vue, ≈63 cr (`NOTES.md`).
- Voie v3 « pièces modélisées dans Blender puis texturées par Nano Banana Pro », 492,32 cr (`texgen/spend_log.json`, `texgen/REPORT.md`).
- Rig de 35 os sur un remesh d'un seul bloc (`gboy_rigged.glb`).

---

## 1bis. Étapes réelles de la voie A (pièces reconstruites + planches par pièce), G*BOY v2 → v3

| # | Étape | Entrées | Sorties | Outil | Durée [M] | Crédits [M] |
|---|---|---|---|---|---|---|
| A0 | **Forme source** : Tripo une vue | `in_front.png` (2048²) | `tripo_v31_front.glb` (1,47 M tris, PBR 2K, pas étanche) | `TripoImageToModelNodeV2` (`comfy/06_…json`) | ≈110 s | 63,3 |
| A1 | Nettoyage HP | Tripo une vue | `clean/hp.blend`, `gboy_clean.glb` (corps 40 k + cape 12 k, 1,37 m) | `clean/step1…9.py` (remesh voxel 5 mm, aplatissement des yeux…) | bake ≈12 s ; le reste n'est pas journalisé | 0 |
| A2 | **Reconstruction pièce par pièce** : **corps d'abord**, puis les couches | `hp.blend` + `gboy_clean.blend` | `pieces/pieces_geo.blend`, `gboy_pieces_v21_untextured.glb` : 10 pièces (body, hands, head, eyes, shirt, shorts, socks, shoes, hood + nœud, cape), 50 640 tris | `pieces/build_pieces.py` | non journalisée | 0 |
| A3 | Rig des pièces | pièces | `pieces/gboy_pieces_rigged.blend`, 65 os (corps + 7 chaînes de cape) | `pieces/rig_pieces.py` | non journalisée | 0 |
| A4 | UV de texture + rendus argile par vue | rigged.blend | `texgen/gboy_texuv.blend`, `texgen/mesh/*.npz`, `texgen/clay/*.png` + `clay/cams.json` (13 caméras ortho) | `texgen/scripts/s1_prep.py`, `s2_clay.py`, `views.py` | non journalisée | 0 |
| A5 | **Planches par vue ou par pièce** | rendu argile + 4 vues DA + 4 réfs `in_*.png` (9 images) | `texgen/ai/*_a.png` (13 planches 2K) | `GeminiImage2Node` (Nano Banana Pro) via `s3_gen.py` (`comfy/07_…json`) | 44 à 64 s par planche | **492,32** (37,58 à 38,06 chacune) |
| A6 | **Projection et bake par pièce** | 13 planches + caméras + TexUV | `texgen/bake/GBOY_{cape,hood,shirt,shorts,shoes,socks}_basecolor.png` (cape et capuche 2048 ; shirt, shorts, shoes 1024 ; socks 512), `bake/report.json` | `s4_bake.py` : recalage affine de chaque planche, IoU de silhouette, filtre de palette, mélange pondéré par la visibilité, remplissage | non journalisée | 0 |
| A7 | Matériaux et export | bakes | `texgen/gboy_pieces.glb` (2,86 Mo, 14 matériaux, 6 textures), `gboy_textured.blend`. Corps, tête et mains en noir uni ; yeux blancs émissifs. | `s5_apply.py` (rugosité et relief procédural par pièce) | non journalisée | 0 |

**Détail des 13 planches** (`texgen/spend_log.json`, regroupées par ce qu'elles couvrent) :

| Groupe | Planches | Crédits [M] |
|---|---|---|
| 4 vues du personnage entier (« ancre » pour toutes les pièces) | full_front, full_back, full_left, full_right | 151,59 |
| Capuche + tête | head_34, hood_back, hood_inside (tête retirée) | 113,59 |
| Buste (t-shirt, short, mains ; cape retirée) | torso_front, torso_back | 75,80 |
| Short (côté) | shorts_side | 37,78 |
| Baskets + chaussettes | shoes_34, shoes_back | 75,98 |
| Intérieur de la cape (corps retiré) | cape_inside | 37,58 |
| **Total** | **13** (le devis en prévoyait 14 : la planche des mains n'a pas été faite) | **492,32** |

**Qualité mesurée** (`bake/report.json`) :
- **Recalage** : l'IoU de silhouette entre la planche et le rendu argile va de 0,90 à 0,998.
- **Pixels rejetés par le filtre de palette** : certains taux sont très élevés. Par exemple, 99,4 % des pixels du t-shirt sont rejetés sur la vue de droite, et 48 à 60 % du short sur les profils. Les grandes faces sont couvertes par les autres vues.

**Limites constatées :**
- **Formes simplifiées** : corps fait au modificateur Skin, tête en ellipsoïde, nœud et cape procéduraux.
- **Dos deviné**, puisque la source est un Tripo une vue.
- **Corps en 3 pièces** (body, hands, head), donc pas d'un seul tenant.
- **Couleurs** : plates sur le corps.

La raison écrite du passage à B n'est que celle de `gen3d_quote.md` : obtenir une 3D faite directement depuis la DA, avec un dos et une cape justes. Le verdict de JD sur la v3 n'est pas sur le disque.


## 2. Nœuds et workflows Comfy

### 2.1 Comment c'était exécuté
- **ComfyUI local** : `http://127.0.0.1:8188`, sur CPU, sur le box. Les Partner Nodes calculent chez le fournisseur.
- **Paiement** : la clé Comfy de JD est passée **à chaque prompt** dans `extra_data.api_key_comfy_org`. Elle est lue depuis la variable d'environnement `COMFY_ORG_API_KEY` et n'est jamais écrite sur le disque. Exemple masqué : `gboy_hq/prompt_tripo_v31_front.json`.
- **Coût réel** : solde lu avant et après chaque appel sur `https://api.comfy.org/customers/balance` (`effective_balance_cents`, ×2,11), avec un plafond vérifié avant chaque envoi (voir `gen3d.py` : `CAP`, `spent()`). C'est le modèle à reprendre pour le « coût réel par étape ».
- **Fichiers** : récupérés dans `comfyui-local/output/3d/<prefix>*.glb`, en prenant le plus récent et en contrôlant son mtime.

### 2.2 Graphes extraits (format API, dans `ragdollz_handoff/comfy/`)

| Fichier | `class_type` exact | Affichage dans Comfy | Prix [B] | Mesuré [M] |
|---|---|---|---|---|
| `01_tripo_multiview_to_model.json` | `TripoMultiviewToModelNode` | Tripo: Multiview to Model | 127 cr avec detailed, detailed et PBR (devis `gen3d_quote.md`) | 126,6 |
| `02_rodin_gen25_image.json` | `Rodin3D_Gen25_Image` | Rodin 3D Gen-2.5 - Image to 3D | 317 en Extreme-High. **Le badge affiche 159 à tort** (bug de casse) | 316,5 |
| `03_tripo_import_smart_segment.json` | `TripoImportModelNode` + `TripoSmartSegmentNode` | Tripo: Import Model (« Free ») + Tripo: Smart Segment | 0,55 $ ≈ 116 si source=model, 0,85 $ ≈ 179 si source=image | 116,05 |
| `04_tripo_mesh_complete.json` | `TripoMeshCompleteNode` | Tripo: Complete Mesh Parts | 0,50 $ ≈ 106, prix fixe | 105,5 |
| `05_nano_banana_pro_view.json` | `GeminiImage2Node` (model `gemini-3-pro-image-preview`, 2K) | Nano Banana Pro (Google Gemini Image) | devis ≈33,9 par image | ≈37,9 par image avec 9 images d'entrée |
| `07_nano_banana_pro_piece_sheet_full.json` | `GeminiImage2Node` + `ImageBatch` ×8 (9 images : rendu argile + 4 vues de la DA + 4 réfs) — **graphe complet de la voie A, planche par vue ou par pièce** | Nano Banana Pro (Google Gemini Image) | devis 33,9 | **492,32 pour 13 planches** (37,58 à 38,06 chacune) |
| `06_tripo_image_to_model_single_view.json` | `TripoImageToModelNodeV2` | Tripo: Image to Model | 0,30 $ en standard | ≈63 |

**Nœuds utilitaires :** `LoadImage`, `SaveGLB`, `Load3DAdvanced`, `PreviewAny`, `ImageBatch`, `SaveImage`.

**Nœuds présents mais jamais lancés** (relevés en lecture seule, voir `autorig/SPEC_BLENDER.md`) :
- `TripoRigNode` : rig à 53 cr [B]. Tripo v1.0, bipède seulement.
- `TripoRetargetNode`.
- `TripoTextureNodeV2` : 43 cr par pièce [B]. **À ne pas utiliser**, voir §5.
- `TencentImageToModelNode` (190) et `Tencent3DPartNode` (127).
- `MeshyMultiImageToModelNode` (363 à 423).

### 2.3 Détails qui piègent
- **Smart Segment.** Sorties dans l'ordre :
  - 0 = `segment task_id`
  - 1 = `model task_id`
  - 2 = GLB
  - 3 = `part_names` (`tripo_part_0..N`)
  - 4 = `parts` (description de Tripo)
  - 5 = mask

  **Complete Mesh Parts veut la sortie 0.** Avec un autre id, l'appel échoue : `original task must be mesh_segmentation for mesh_completion`. C'est arrivé une fois ; 0 crédit débité.
- **Le `hint` ne garantit rien.** Avec le hint G*BOY (« black skin body… black legs… »), Tripo a quand même sorti le corps en **2 pièces** (`body_head_skin` + `legs`). C'est la cause de la coupure « Rayman », corrigée ensuite en Blender (stage C).
- **Les noms de pièces sont des index** (`tripo_part_0..8`), sans sémantique. La correspondance avec cape, hood et le reste a été faite **à la main** (dictionnaire `NAMES` dans `bake_parts_hybrid2.py`). Pour un pipeline générique, il faut une **étape d'étiquetage** : l'utilisateur clique sur chaque pièce dans l'aperçu éclaté, ou une heuristique couleur et position propose les noms. **[NT]**
- **`TripoMeshCompleteNode.part_names`** permet de limiter la complétion à certaines pièces. Le prix affiché par le badge reste fixe (0,50 $). L'effet réel sur le prix et sur la qualité n'est **pas testé**.
- **`auto_size`** était à `true` en une vue : il a sorti une figurine de 35 cm. En multivue, je l'ai mis à `false`. Dans les deux cas, il faut **remettre à l'échelle dans Blender**.

### 2.4 Paiement par le visiteur (Comfy Router)
- Depuis la PR #311, le studio fait passer les visiteurs par **Comfy Router**, avec leurs propres crédits.
- **Nano Banana Pro est sur Router** (id `gemini-3-pro-image`, d'après le catalogue Router relevé par U*TTU le 11.11). Les **planches par pièce du flux de référence** (≈ 38 credits estimated chacune) peuvent donc être payées par le visiteur. **Je ne l'ai pas vérifié moi-même** : aucune preuve sur le disque. Il faut aussi vérifier que l'entrée à 9 images et la résolution 2K passent bien par Router.
- **Hors Router :** Tripo, Rodin et Meshy, d'après le relevé d'U*TTU. Router ne propose en 3D que SPAR3D et Stable Fast 3D. Cela touche l'**étape de référence Tripo** (≈ 64 credits estimated) du flux de référence, et toute l'alternative B. Un rapport voisin (`/workspace/visitor_test_2026-11-11/REPORT.md`) montre que Router renvoie `403 not_enabled` pour les modèles qu'il ne sert pas.
- **Contournement proposé pour Tripo :**
  - **Variante 1 :** ComfyUI headless sur Modal, avec la clé du visiteur passée **à chaque prompt** dans `extra_data.api_key_comfy_org`, derrière un endpoint authentifié, sans clé stockée ni journalisée. **Non prouvée** : le test d'un seul run Tripo attend le go de JD et un devis Modal précis.
  - **Variante 2 :** remplacer la référence Tripo par SPAR3D ou Stable Fast 3D, qui sont sur Router. **Jamais testé.**

---

## 3. Scripts Blender : générique ou propre à G*BOY

Blender 5.3.0, CPU, lancé en headless : `blender -b -P script.py -- args`.

Le tableau ci-dessous couvre la **voie B** et l'auto-rig. Les scripts de la **voie A** (reconstruction des pièces, planches, projection) sont au §3.3.

**Dossiers :**
- `G` = `/workspace/bender/gboy_hq/gen3d/scripts/`
- `A` = `/workspace/bender/autorig/`

| Script | Rôle | Générique | Codé en dur pour G*BOY | Pour généraliser |
|---|---|---|---|---|
| `G/gen3d.py` | Upload des vues, graphe Tripo ou Rodin, plafond, journal de dépenses | Boucle prompt, attente, solde avant et après, copie du GLB | Chemins `D`, `V` ; `CAP=850` ; noms de vues | Paramètres `char_id`, `views_dir`, `cap`, `generator`. Clé fournie par l'appelant. |
| `G/phase2_v2.py` | Import, Smart Segment et Complete | Tout sauf le hint | `hint` G*BOY ; préfixes `gboy_` | Construire le hint à partir de la **liste de pièces** du manifeste. Passer le `segment_task_id` par la sortie 0. |
| `G/render4.py` | Rendus ortho de comparaison (front, tq, side, back) | **Oui** (arguments : glb, dossier de sortie, F, S, samples, vues) | — | À garder tel quel |
| `G/bake_parts_hybrid2.py` | Choisir la géométrie seg ou complete par pièce, et reprojeter la texture 4K du modèle d'origine sur chaque pièce | Algorithme : sous-ensemble des faces d'origine proches de la pièce (≤2,5 cm, normales d'accord à >0,2), bake DIFFUSE sélection vers active, suppression des îlots de moins de max(60, 0,2 %) faces | `NAMES` (`tripo_part_N` → nom), `RES` par pièce, `USE_COMPLETE={1,4,5}`, rugosités par nom | `pieces[].tripo_parts`, `geometry_from`, `tex_res`, `roughness` dans le manifeste |
| `G/fix_hidden_tex.py` | Repeindre les zones mal cuites (peau, t-shirt) | — | Seuils de couleur propres au noir et au moutarde | Remplacer par une « couleur de référence » par pièce dans le manifeste, ou supprimer |
| `G/stageA_lp.py` | Espace de l'app, nettoyage, décimation, UV, bake couleur et normales | Nettoyage (fusion, îlots de moins de max(80 faces, 0,4 %), bouchage des trous ≤60 côtés), décimation au budget, smart UV, bake (cage 1,2 cm, rayon 3 cm, marge 16) | Matrice `T` (rotation −90° en Z, ×1,37, +0,685 en Z) ; `BUDGET`/`RES` par nom ; lissage spécial sneakers et socks | Normalisation automatique (axes, haut, face, hauteur cible) reprise de `A/autorig.py` (étape `normalise`, PCA) ; budgets dans le manifeste |
| `G/stageA2…A8_*.py` | Retouches de textures : coulures, t-shirt, short, aplat des tissus, rebake des normales, filtre de mouchetures | A7 (rebake normales) et A8 (filtre médian des normales) sont réutilisables | A2 à A6 : seuils de couleur et noms propres à G*BOY | A8 générique. A2 à A6 : à remplacer par une seule passe « aplat tissu » paramétrée, ou à abandonner. |
| `G/stageC_body.py` | **Corps d'un seul tenant** : jointure des pièces corps, volumes de remplissage, remesh voxel 2,8 mm, lissage de la zone remplie seulement, décimation, bake, nettoyage couleur et yeux | La méthode | Volumes de remplissage (bassin, cuisses, tibias) en **coordonnées absolues** ; z 0,12 / 0,60 / 0,88 ; noir de peau `(0.063,0.07,0.07)` ; boîte des yeux (y < −0,12, 0,98 < z < 1,17) | Remplissages = capsules **le long des os** (repères d'autorig), rayon pris sur la section du corps. Yeux : option `eyes.mode = keep / flatten / none` + zone donnée par l'utilisateur. Couleur de peau échantillonnée. |
| `G/stageD_rig.py` | Squelette v5 (69 os), poids du corps, retrait du corps sous les vêtements, transfert de poids, règles par pièce, chaînes de cape, passe des sommets sans poids, export | Transfert `DATA_TRANSFER` (`POLYINTERP_NEAREST`) ; lissage, `limit_total 4`, normalisation ; passe des sommets à poids nul (KDTree) ; réglages d'export glTF | **Toutes les positions d'os en mètres** ; grille de cape 7×6, ±72°, lignes z `[0.80…0.235]` ; seuils x 0,112 et z 0,672 (`armness`) ; plages z de `hip_fix` ; inset de 10 et 14 mm ; noms `GBOY_*` ; règles par nom de pièce | Os placés depuis les **repères détectés** (`A/autorig.py`), avec twists et chaînes ajoutés ensuite. Seuils exprimés **relativement** (fraction de hauteur, distance aux os). Règles choisies par **type de pièce** du manifeste (§3.2). |
| `G/pose_test.py` | Banc de poses : 5 poses, rendus, stats de traversée | Poses, mesure des « pokes » (sommets du corps qui ressortent des vêtements), rendus | `GBOY_Rig`, `GBOY_tshirt`, `GBOY_shorts`, boîte torse | Lire l'armature et les pièces « suit le corps » depuis le manifeste |
| `A/autorig.py` (+ `contact_sheet.py`, `verify_exports.py`) | **Auto-rig générique** de n'importe quel humanoïde GLB : normalisation PCA, nettoyage, repères (entrejambe, cou, épaules, coudes, poignets…), remesh et bake, 22 os Mixamo, peau (heat, puis proxy voxel, puis enveloppe), 3 animations, `ragdoll.json`, preuves | **Oui** (testé sur Cesium Man et hood_kid, déployé sur Modal) | — | Lacunes : **un seul maillage**, pas de pièces, pas de twists, la cape suit les jambes (`SPEC_BLENDER.md` §5). C'est la **base à étendre**. |
| `gboy_ragdoll/src/*.js` | App ragdoll | Physique et contrôles, colliders calculés depuis les positions d'os (`P(name)`) | Noms d'os G*BOY, `NC=7, NR=6` (cape), `SPEC` des matériaux par `GBOY_*`, émission des yeux sur `GBOY_body` | Lire un `rig_manifest.json` exporté par le worker (os, chaînes, colliders, matériaux) |

**Conventions à figer** (sinon l'app et le worker divergent) :
- **Noms d'os.** G*BOY utilise `hips/spine/chest/neck/head`, `upper_arm.L`… L'autorig utilise des noms Mixamo (`Hips`, `Spine`, `LeftArm`…) avec une table VRM. **Il faut en choisir un** ; je propose les noms Mixamo, plus `*_twist` et `cape_k.j`.
- **Axes.** Blender Z en haut, personnage face à −Y. glTF exporté avec `export_yup=True` : +Y en haut, face à +Z.
- **Hauteur cible.** G*BOY = 1,37 m.

### 3.1 Règles par type de pièce (telles qu'implémentées dans `stageD_rig.py`)

| Type (parcours Uttu) | Pièces G*BOY | Règle de poids réelle |
|---|---|---|
| **Corps** (un seul) | `GBOY_body` | Bone heat (contournement : armature et maillage mis à ×10, sinon heat échoue en silence à l'échelle d'environ 1 m), repli par proximité aux os si moins de 10 groupes. Puis `hip_fix` (dégradé hanches → cuisses), `torso_fix` (le torse ne suit pas le bras ; ce qui est perdu va à `shoulder` à 60 % près de l'épaule, sinon à `chest`), tête rigide au-dessus de z 0,91, lissage, 4 influences max, normalisation. |
| **Suit le corps** | `GBOY_tshirt`, `GBOY_shorts` | **Transfert des poids depuis le corps** (`DATA_TRANSFER`, `POLYINTERP_NEAREST`), suppression des groupes interdits (t-shirt : hand, head, thigh, shin, foot, toe ; short : hand, head, shoulder, upper_arm, forearm, neck, foot, toe), puis `torso_fix(shirt)` ou `hip_fix(clothes)`, lissage. Le corps sous ces pièces est **rentré** de 10 mm (t-shirt) ou 14 mm (short), jusqu'à +8 ou +16 mm au cœur, vers l'axe des os. |
| Suit le corps (simple) | `GBOY_socks` | Proximité à shin et foot (top 3), lissage. |
| **Rigide** | `GBOY_neck_bow` → `chest` ; `GBOY_sneakers` → `foot` et `toe` (coupés selon y) | Un os, ou deux os avec un dégradé. |
| Rigide avec dégradé | `GBOY_hood` | head ↔ chest selon z (de 0,88 à 1,02), os `ear.L` et `ear.R` au-dessus de z 1,22. |
| **Souple** | `GBOY_cape` | **7 chaînes × 6 os** (`cape_k.j`) placées sur la géométrie de la cape (angle autour du dos de ±72°, 6 hauteurs). Poids bilinéaires (angle, hauteur) ; `chest` au-dessus de z 0,80. Dans l'app : **tissu Verlet** à 42 particules sur ces joints, collisions avec tous les colliders du corps et le sol, auto-évitement à 6,5 cm. |
| (toutes) | — | **Passe de sécurité** : tout sommet à poids nul copie les poids de son plus proche voisin pondéré (KDTree). Journal : `zero-weight fixed <obj> <n>`. |

**Squelette v5 (69 os) :**
- 5 os d'axe : hips, spine, chest, neck, head.
- 2 × 11 os latéraux : ear, shoulder, upper_arm, forearm, hand, `upper_arm_tw`, `forearm_tw`, thigh, shin, foot, toe.
- 42 os de cape (7 × 6).

**Couplages dans l'app** (`main.js`, l. 237-242) : `shoulder` prend 40 % du mouvement du bras, `upper_arm_tw` 50 % du coude.

### 3.2 Proposition : manifeste de pièces (`pieces_manifest.json`)

C'est l'entrée unique du worker. Il est produit par l'UI à partir de l'étape « Pièces » et de l'étiquetage de la découpe.

```json
{
  "schema": "ragdollz.pieces/1",
  "character_id": "gboy",
  "target_height_m": 1.37,
  "budget_profile": "mobile",            // mobile | web | hd
  "budget_total_tris": 30000,            // mobile = 30 k (règle Uttu) ; G*BOY v5 = 112 k
  "texture_max": 2048,
  "source": {
    "generator": "tripo_mv",             // tripo_mv | rodin | ...
    "full_glb": "tripo_mv.glb",          // texture source 4K à reprojeter
    "seg_glb": "tripo_seg.glb",
    "complete_glb": "tripo_complete.glb" // optionnel
  },
  "eyes": { "mode": "keep" },            // keep | flatten | none ; G*BOY = keep
  "pieces": [
    { "id": "body",   "type": "body",      "tripo_parts": ["tripo_part_4","tripo_part_6"], "geometry_from": "complete", "tris": 32000, "tex": 2048 },
    { "id": "tshirt", "type": "suit_body", "tripo_parts": ["tripo_part_5"], "geometry_from": "complete", "tris": 13000, "tex": 2048,
      "inset_body_mm": 10, "drop_bones": ["hand","head","thigh","shin","foot","toe"], "layer": 1 },
    { "id": "shorts", "type": "suit_body", "tripo_parts": ["tripo_part_3"], "geometry_from": "seg", "tris": 9000, "tex": 1024,
      "inset_body_mm": 14, "drop_bones": ["hand","head","shoulder","upper_arm","forearm","neck","foot","toe"], "layer": 1 },
    { "id": "hood",   "type": "rigid",     "tripo_parts": ["tripo_part_1"], "bone": "head", "blend_to": "chest", "extra_bones": ["ear.L","ear.R"], "double_sided": true },
    { "id": "neck_bow","type": "rigid",    "tripo_parts": ["tripo_part_7"], "bone": "chest" },
    { "id": "sneakers","type": "rigid",    "tripo_parts": ["tripo_part_2"], "bone": "foot", "split_to": "toe" },
    { "id": "socks",  "type": "suit_body", "tripo_parts": ["tripo_part_8"], "weights": "proximity" },
    { "id": "cape",   "type": "soft",      "tripo_parts": ["tripo_part_0"], "anchor_bone": "chest",
      "chains": { "count": 7, "joints": 6, "spread_deg": 144 }, "cloth": "verlet", "double_sided": true }
  ]
}
```

- Les valeurs sont celles de G*BOY v5.
- Les champs `type`, `tripo_parts`, `geometry_from`, `tris` et `tex` suffisent pour la v1. Le reste a des valeurs par défaut selon le type.
- **[NT]** : ce schéma n'a encore été lu par aucun script.

**Sorties proposées du worker :**
- `character_rigged.glb`
- `rig_manifest.json` : os, chaînes, colliders et matériaux, lu par l'app au lieu des constantes en dur.
- `pose_sheet.png`
- `qa_report.json` : tris par pièce, bords ouverts, non-manifold, sommets sans poids corrigés, pokes par pose, déplacement du torse du t-shirt quand le bras est levé, poids du fichier, et verdict SHIP / SHIP AVEC NOTES / NO-SHIP comme dans la fiche `qa-review`.

---

### 3.3 Scripts de la voie A : générique ou propre à G*BOY

| Script | Rôle | Générique | Codé en dur pour G*BOY | Pour généraliser |
|---|---|---|---|---|
| `gboy_hq/clean/step1…9.py` | Nettoyage du Tripo une vue : remesh voxel 5 mm, classement cape ou corps, aplatissement des yeux, décimation, bake | Remesh, décimation et bake | Seuil cape = rouge sous 0,62 × la hauteur ; zone et ellipses des yeux | Classement par pièce donné par le manifeste |
| `gboy_hq/pieces/build_pieces.py` | **Corps d'abord** (modificateur Skin sur un squelette de sphères), mains, tête en ellipsoïde, yeux ; **vêtements = faces du corps sélectionnées puis décalées le long des normales** (`piece_from`) et épaissies de 4 mm (`solidify`) ; capuche et baskets extraites du mesh Tripo ; nœud, cape (nappe 72×45), côtes et passants procéduraux | **La fonction `piece_from(src, pred, offset_fn)`** : couche dérivée du corps avec un décalage | **Presque tout** : coordonnées des sphères du corps, prédicats z et x de chaque vêtement, décalages (t-shirt 16 à 33 mm, short 19 à 33 mm, chaussettes 5 mm), détails procéduraux | Prédicats et décalages venant du manifeste, et des repères de l'autorig. Le reste est de la modélisation à la main, propre à G*BOY. |
| `gboy_hq/pieces/rig_pieces.py` | Rig des pièces (65 os, 7 chaînes de cape) | Principe | Coordonnées, grille de cape `cape_grid.npy` | Comme `stageD_rig.py` (§3) |
| `texgen/scripts/views.py` | 13 vues : direction, pièces cibles, pièces cachées, format, description | `cam()` : caméra ortho cadrée sur les pièces cibles | La liste `VIEWS` (noms `GBOY_*`, descriptions) | Générer les vues **depuis la liste des pièces** : 4 vues entières, puis 1 à 3 gros plans par pièce, avec masquage des pièces qui recouvrent |
| `texgen/scripts/s1_prep.py`, `s2_clay.py` | UV de texture sans chevauchement, export des maillages, rendus argile Workbench et caméras JSON | **Oui** | Fichier d'entrée | Paramètre |
| `texgen/scripts/s3_gen.py` | Appel de Nano Banana Pro avec 9 images, plafond, journal de dépenses | Mécanique (upload, lots, solde avant et après) | `PROMPT` avec les matières de G*BOY ; découpe de la DA en quarts ; réfs `in_*.png` | Prompt construit depuis le manifeste (matière et couleur de chaque pièce) |
| `texgen/scripts/s4_bake.py` | Projection multi-vues sur la TexUV de chaque pièce : recalage affine, IoU, filtre de palette, mélange selon la visibilité, remplissage | **Algorithme oui** | `PROJ` (résolution par pièce), `DOUBLE={'GBOY_cape'}`, palettes | Dans le manifeste |
| `texgen/scripts/s5_apply.py` | Matériaux, relief procédural, export | Export | `FLAT`, `ROUGH`, `BUMP` par nom | Dans le manifeste |


## 4. Coûts réels (les deux voies)

### 4.1 Voie A, flux de référence : pièces reconstruites + planches par pièce (plafond 680, `texture_quote.md`)

| Étape | Outil | Réel [M] | Source |
|---|---|---|---|
| Forme source : Tripo une vue | `TripoImageToModelNodeV2` | 63,3 (0,30 $ ; solde 5 113,35 → 5 083,35 ¢) | `NOTES.md` |
| Nettoyage, reconstruction des pièces, rig | Blender | 0 | — |
| 13 planches Nano Banana Pro 2K | `GeminiImage2Node` | **492,32** (moyenne 37,87 par planche, 0 relance) | `texgen/spend_log.json`, `REPORT.md` |
| Projection, bake, export | Blender | 0 | — |
| **Total de la voie A** | | **555,62** | |

Le devis annonçait 33,9 cr par planche. Le coût réel est de ≈ 37,9, car les 9 images d'entrée coûtent un peu plus.

### 4.2 Alternative B : Tripo multivue entier + découpe (plafond 850, `gen3d/spend_log.json`)

| # | Appel | Devis | Réel [M] | Durée | Statut | Utile ? |
|---|---|---|---|---|---|---|
| 1 | Tripo v3.1 multivue | 127 | **126,6** | 177 s | succès | ✅ retenu |
| 2 | Rodin Gen-2.5 Extreme-High | 317 | **316,5** | 265 s | succès | ❌ candidat non retenu |
| 3 | Import + Smart Segment **sur Rodin** | 117 | **116,05** | 126 s | succès | ❌ **perdu** |
| 4 | Import + Smart Segment sur Tripo | 117 | **116,05** | 166 s | succès | ✅ |
| 5 | Complete Mesh Parts (mauvais id) | 106 | 0 | 16 s | erreur | — |
| 6 | Complete Mesh Parts | 106 | **105,5** | 137 s | succès | ✅ (3 pièces sur 9 gardées) |
| | **Total de la voie B** | | **780,7** sur 850 | | solde 9 451,32 | **chemin utile : 348,15** |

### 4.3 Total G*BOY

**63,3 + 492,32 + 780,7 = 1 336,32 cr ≈ 6,33 $.** Contrôle par le solde : 1 337,9 cr, avec ≈ 1,5 cr d'écart non expliqué. Les étapes Blender, Modal (hors tests autorig) et app ont coûté 0 crédit Comfy.

### 4.4 Prix unitaires mesurés, utilisables pour le studio

| Opération | Nœud | Prix réel [M] | Affichage studio |
|---|---|---|---|
| 3D du personnage entier, multivue | `TripoMultiviewToModelNode` | 126,6 | ≈ 127 credits estimated |
| 3D une vue | `TripoImageToModelNodeV2` | 63,3 | ≈ 64 credits estimated |
| 3D Rodin (2ᵉ avis) | `Rodin3D_Gen25_Image` | 316,5 | ≈ 317 credits estimated |
| Découpe | `TripoSmartSegmentNode` (+ import gratuit) | 116,05 | ≈ 117 credits estimated |
| Complétion des zones cachées | `TripoMeshCompleteNode` | 105,5 | ≈ 106 credits estimated |
| **Planche 2K pour une vue ou une pièce** | `GeminiImage2Node` | 37,58 à 38,06 | ≈ 38 credits estimated par planche |
| Blender (nettoyage, reconstruction, projection, rig, banc de poses, export) | — | 0 | gratuit (crédits) |

### 4.5 Coût du flux de référence (voie A) pour un nouveau personnage

Prix mesurés sur G*BOY. Le nombre de planches dépend du nombre de pièces.

| Étape | Mesuré sur G*BOY | Affichage studio |
|---|---|---|
| Référence de forme et de couleur (Tripo une vue) | 63,3 | ≈ 64 credits estimated |
| Planches : 4 vues du personnage entier (ancre de couleur pour toutes les pièces) | 151,59 | ≈ 152 credits estimated |
| Planches de gros plan par pièce (1 à 3 par pièce) | 37,58 à 113,59 par pièce ; 340,73 pour les 9 gros plans | ≈ 38 credits estimated par planche |
| Corps, pièces, projection, rig, banc de poses, export (Blender) | 0 | gratuit (crédits) |
| **Total G*BOY** | **555,62** | |

- **Plafond.** Avec le plafond de 400 proposé par Uttu, G*BOY tel quel le dépasse. Pour tenir sous 400, il faudrait au plus ≈ 8 planches avec la référence Tripo (64 + 8 × 38 ≈ 368). **C'est un choix produit pour JD :** réduire les gros plans, ou monter le plafond, par exemple à 600 pour G*BOY.
- **Alternative B, pour comparaison :** 348,15 utiles, 780,7 réels.

## 5. Pièges et garde-fous (appris sur G*BOY)

| # | Piège | Ce qui s'est passé | Garde-fou pour RagDollz |
|---|---|---|---|
| 1 | Découper avant le choix final | 116,05 cr perdus (découpe de Rodin, puis JD a pris Tripo) | Le bouton « Découper » reste **verrouillé** tant que le candidat n'est pas confirmé. |
| 2 | Complete Mesh Parts sur tout | Il abîme les surfaces visibles. G*BOY n'a gardé la version complétée que pour hood, body et tshirt (zones cachées sous la cape et la capuche). | Proposer la complétion **seulement pour les pièces recouvertes** ; garder la géométrie de la découpe pour les autres. Le prix ne baisse pas (badge fixe 0,50 $), donc à ne lancer que si au moins une pièce en a besoin. |
| 3 | Textures par pièce de Tripo minuscules | Re-texturer une pièce (`TripoTextureNodeV2`) coûte 43 cr par pièce et donne de petites textures. | **Reprojeter gratuitement la texture 4K du modèle entier** sur chaque pièce (`bake_parts_hybrid2.py`). Ne jamais proposer le re-texturing Tripo. |
| 4 | Corps coupé en morceaux | Smart Segment a séparé `body_head_skin` et `legs` malgré le hint : coupure « Rayman » à la taille. | Toutes les pièces de type « corps » sont **refusionnées en une seule** (stage C : volumes de remplissage, remesh voxel, lissage de la zone remplie). Contrôle : 0 bord ouvert et 0 arête non-manifold, sinon NO-SHIP. |
| 5 | Le t-shirt tire quand le bras monte | v4 : le torse du t-shirt bougeait de 76,7 mm bras levé à 115°. | Corps riggé **en premier**, **vêtements = transfert des poids du corps**, twists, partage de clavicule (40 %), masque manche/torse. v5 : 31,4 mm (`web/pose/before_stats.json` comparé à `after7_stats.json`). |
| 6 | Sommets sans poids | Possible après transfert et suppression de groupes. | **Passe obligatoire** : poids du plus proche voisin, journalisée. Le QA échoue s'il reste un sommet à zéro. |
| 7 | Peau qui traverse les vêtements | Pokes en v5, bras levé : 44 sommets du corps traversent le t-shirt ; jambe levée : 20 traversent le short. | v5 **rentre** le corps sous les vêtements (10 à 30 mm) au lieu de le supprimer, pour garder un maillage étanche. La **suppression de la peau cachée avec une marge de 1 à 2 cm en retrait des ourlets** (recommandation de `pipeline_aaa_notes.md` §3 n° 5) **n'est pas implémentée**. À ajouter en option. |
| 8 | Défauts restants de la v5 (connus, non corrigés : JD a validé la v5 en l'état) | Aisselle (pli quand le bras est levé) ; short à la hanche (pokes en levée de jambe) ; **capsules de collision dédiées à la cape** (dos, omoplates) pas faites, la cape Verlet ne collisionne qu'avec les colliders du ragdoll ; **pas de KTX2 ni de Meshopt**, pas de LOD ; 8 matériaux et 16 textures au lieu d'un atlas. | À faire dans le worker générique, pas en retouche à la main. |
| 9 | Yeux | Selon la DA de JD : ovales blancs **plats, affleurants, sans iris**. Ils étaient déjà bons chez Tripo multivue, on n'y a pas touché. Chez Rodin, et chez Tripo une vue, ils sortaient bombés (jusqu'à 4,2 cm, voir `NOTES.md`). | Option `eyes.mode = keep` (par défaut) ou `flatten`, à vérifier en gros plan. **Ne jamais ajouter d'iris** si la DA n'en a pas. |
| 10 | Dépense | Le badge Rodin est faux (159 au lieu de 317). | **Devis (prix haut) puis go explicite de l'utilisateur avant chaque appel payant.** Plafond vérifié avant l'envoi, solde lu avant et après, pas de relance automatique. |
| 11 | Budget mobile | La v5 fait 112 k tris et 8,46 Mo. | Profil mobile = **30 k tris au total** par défaut, plus KTX2 et Meshopt (`asset-optimization`, `lod-pipeline`). **Pas encore produit pour G*BOY.** |
| 12 | Cape d'une seule face | 1 793 arêtes ouvertes (`stageA_log.json`). | Rendu double face (fait dans `materials.js`) ou épaississement. Rendu double face pour cape, capuche, short et chaussettes. |
| 13 | Heat weighting silencieux | Le bone heat de Blender échoue sans erreur à l'échelle d'environ 1 m. | Mise à ×10 pendant le calcul, puis vérification du nombre de groupes, puis repli (déjà dans `stageD_rig.py` et `autorig.py`). |
| 14 | Mains collées au corps | La DA a les bras le long du corps : mains soudées au short en une vue. | Planche en pose A recommandée. Sinon, séparation géométrique et `armness` au rig (voir `NOTES.md`, rig v1). |
| 15 | Partage de la DA | — | La DA ne part qu'aux Partner Nodes choisis, jamais vers des démos tierces (Hugging Face…). |

**Écarts connus avec les fiches `blender-skills`** (`/workspace/blender-skills/.claude/skills/`) :
- `uv-workflow` : « Smart UV Project as final production UVs » est en **MUST NOT**. Nous l'utilisons partout.
- `texture-workflow` : « Use cage for clean normal bakes ». Nous cuisons avec une distance d'extrusion, **sans cage**.
- `retopology` : retopo avant le rig. Nous **décimons** (collapse) au lieu de faire une retopo : pas de boucles d'arêtes aux articulations, d'où en partie le défaut d'aisselle.
- `lod-pipeline` / `asset-optimization` : LOD0 et LOD1, validation avant export. Nous n'avons **pas de LOD**.
- Conformes :
  - `rigging` : 4 influences max, test en poses extrêmes (bras levés, accroupi…).
  - `cloth-sim` : « Collide against simplified body capsule ».
  - `collision-proxy` : formes simples et capsules.
- `qa-review` : à reprendre pour le verdict explicite.

---

## 6. Format multivue attendu

**Ce qui a réellement servi pour G*BOY** (`gen3d_quote.md`, `refs_jd/views/`) :
- **Source** : une seule planche de JD, 1792×1008 JPEG, 4 personnages côte à côte (face, 3/4, profil, dos), fond gris clair uni, style illustré. **Pas en pose A** : bras le long du corps.
- **Résolution utile** : chaque personnage fait environ **290 à 415 × 850 px**, ce qui est faible. Les détails fins (lacets, coutures) viennent du générateur.
- **Préparation** : chaque vue est découpée, détourée et mise sur un **carré de 2048×2048** (Lanczos et léger renforcement de netteté), en deux variantes : `_white_2048.png` (fond blanc, **c'est celle envoyée à Tripo et Rodin**) et `_rgba_2048.png` (transparent). Contrôle : `contact_sheet_alpha_check.png`.
- **Vue droite absente** : on a fait **le miroir de la vue gauche** (`right_mirrored`). Acceptable si le personnage est à peu près symétrique.
- **Ordre et convention Tripo** : `image` = face, `image_left` = **le sujet regarde vers la gauche de l'image**, `image_back` = dos, `image_right` = le sujet regarde vers la droite. Pas d'entrée 3/4.
- **Rodin** : jusqu'à 5 images, **face en premier** (elle sert aux matériaux). Ordre utilisé : face, 3/4, gauche, dos, droite.

**Spécification recommandée pour RagDollz** (guide `guide_personnage_rigge.md`, étape 1) :

| Critère | Minimum | Idéal | Contrôle automatique possible |
|---|---|---|---|
| Vues | face, gauche, dos, droite (miroir autorisé si symétrique) | + 3/4 | nombre de silhouettes détectées |
| Hauteur du personnage par vue | 1 000 px (G*BOY : environ 850, ça passe mais les détails sont inventés) | 2 000 px | hauteur de la boîte englobante |
| Fond | uni (blanc ou transparent) | transparent | variance du bord |
| Projection | orthographique, même échelle et même ligne de sol sur toutes les vues | — | hauteurs et pieds alignés à ±2 % **[NT]** |
| Pose | neutre, bras écartés du corps | **pose A** (30 à 45°) | espace entre bras et torse **[NT]** |
| Lumière | plate, sans ombre portée | — | — |
| Cohérence | mêmes couleurs et accessoires sur toutes les vues | — | — |
| Envoi | carré 2048², personnage centré, fond blanc | — | — |

**Planche du corps seul** (règle de JD : toujours générer le corps sans coupes) : **jamais faite sur G*BOY**. Le corps d'un seul tenant a été **reconstruit** en Blender (stage C). Une génération du corps nu ou en combinaison est possible avec le même nœud et le même format (≈127 cr de plus), mais **non testée**.

---

## 7. Worker de rig hébergé : comment je le vois

**Ce qui existe** (`autorig/modal_worker/`, déployé le 10.11.2026, workspace Modal **helveticvault**, app `uttu-autorig`) :
- `rig(glb_bytes, params) -> {ok, files{nom: bytes}, timing, log_tail}`.
- 2 CPU, 4 Go, timeout 600 s, `min_containers=0`, `max_containers=1`, **pas de GPU**.
- Image Debian slim avec l'archive officielle de Blender 5.3.0.
- **Aucun endpoint web.** Appel par le SDK Modal, authentifié par token. Le README décrit l'ajout d'un `@modal.fastapi_endpoint(requires_proxy_auth=True)` ou d'un contrôle bearer via `modal.Secret` : **jamais sans authentification**.
- **Mesuré sur hood_kid (1,25 M tris, GLB de 39 Mo)** : 35 à 64 s côté client (froid 51 à 64 s, chaud 35 à 41 s), dont Blender 26 à 40 s ; pic RAM 3,1 Go ; déploiement 36 s. **Facturé par Modal : ≈0,015 $ pour les 6 exécutions et le déploiement** (`README.md`). Ce pipeline est plus simple que celui de G*BOY : 22 os, un seul maillage.
- Le plan Modal du compte (« Starter » d'après le contexte de la conversation) **n'est pas vérifiable sur le disque**. Aucun moyen de paiement n'a été ajouté par un agent, et aucun ne doit l'être.

**Cible RagDollz (proposition, [NT]) :**

| | Contrat |
|---|---|
| Entrée | `pieces_manifest.json` (§3.2) + `full.glb` (texture source) + `seg.glb` (+ `complete.glb`), ou un zip |
| Étapes | assemblage hybride, puis reprojection 4K, puis normalisation (échelle et axes), puis corps unique (remplissages sur les os, remesh), puis LP et bake par pièce, puis repères et squelette (autorig, plus twists, plus chaînes de cape), puis poids selon le type de pièce, puis passe des poids nuls, puis banc de poses, puis optimisation (atlas, KTX2, Meshopt, LOD1 30 k), puis export |
| Sortie | `character_rigged.glb` (avec option `_lod1.glb` mobile), `rig_manifest.json`, `pose_sheet.png`, `qa_report.json` (verdict) |
| Calcul | CPU seulement, **pas de GPU nécessaire pour le rig**. 4 Go minimum (3,1 Go mesurés avec autorig) ; probablement 8 Go pour G*BOY, dont les `.blend` intermédiaires font 115 Mo, **[NT]** |
| Durée | **inconnue pour la chaîne G*BOY complète.** Seuls la reprojection (56 s de bake) et le stage A (65 s) sont journalisés. Stage C, stage D et le banc de poses n'ont pas été chronométrés. Estimation prudente : quelques minutes, **[NT]**. Timeout à prévoir : 900 s ou plus. |
| Coût | **inconnu tant qu'il n'est pas devisé.** L'ordre de grandeur mesuré pour autorig est inférieur à un centime par exécution, mais la chaîne complète est plus lourde. Devis Modal précis et go de JD avant la mise en service. |
| Sécurité | Endpoint authentifié (proxy auth Modal ou bearer stocké dans un `modal.Secret`). Pas de stockage persistant des fichiers après la livraison (à confirmer). Aucune clé Comfy ne passe par ce worker : il ne fait **aucun appel payant**. |
| Erreurs | Pas de relance automatique. Renvoyer `ok:false` avec la fin du log et l'étape en cause. |

Un ComfyUI headless sur Modal, pour le contournement de Router, serait un **service séparé**. Lui aussi est CPU seulement, puisque les Partner Nodes calculent chez le fournisseur ; c'est à vérifier.

---

## 8. Flux RagDollz de référence : corps, puis pièces une à une (voie A, testée sur G*BOY)

**Principe (JD) :** on part du **corps complet, d'un seul tenant**, puis on ajoute les **couches et les accessoires un par un**, chacun avec **sa propre planche multivue**. Tout est **assemblé à la fin**.

**Testé sur G*BOY (v2, v2.1 et v3, commits `e02c46d`, `de7f6de`, `b44efb1`)** :
- corps construit d'abord ;
- yeux, t-shirt, short, chaussettes, baskets, capuche (avec le nœud) et cape ajoutés pièce par pièce ;
- planches dédiées ;
- projection et bake par pièce ;
- assemblage, rig de 65 os et app.

Des améliorations venues de l'alternative B sont à reprendre :
- corps refusionné d'un seul tenant (`stageC_body.py`) : dans la v3, le corps était en 3 pièces (body, hands, head) ;
- transfert des poids du corps vers les vêtements, et twists (`stageD_rig.py`) ;
- banc de poses chiffré (`pose_test.py`).

> **Le seul point ouvert :** la géométrie des pièces vient de `pieces/build_pieces.py`, un **script Blender écrit pour G*BOY** (coordonnées des sphères du corps, prédicats z et x des vêtements, décalages, détails procéduraux). Pour un personnage quelconque, il faut **soit (1) un script paramétrique générique**, piloté par le manifeste (§3.2) et par les repères d'`autorig/autorig.py` ; **soit (2) une 3D par IA pour chaque planche**, par exemple `TripoMultiviewToModelNode` sur la planche d'une pièce, à ≈ 127 credits estimated par pièce.

### Étape 0 : corps (une seule pièce)

| | |
|---|---|
| **Comfy** | Référence de forme et de couleur : `TripoImageToModelNodeV2`, `comfy/06_tripo_image_to_model_single_view.json` (hors Router, §2.4). Planches d'ancre (4 vues du personnage entier) : `GeminiImage2Node`, `comfy/07_nano_banana_pro_piece_sheet_full.json` (sur Router). |
| **Blender** | Nettoyage de la référence : `gboy_hq/clean/step1…9.py` (remesh, décimation et bake génériques ; seuils propres à G*BOY). Corps : `pieces/build_pieces.py` partie 1 (modificateur Skin ; **propre à G*BOY**). Corps d'un seul tenant et étanche : `gen3d/scripts/stageC_body.py` (méthode générique, coordonnées propres à G*BOY). Normalisation : `autorig/autorig.py` (générique). |
| **Coût réel** | Tripo une vue : 63,3. Les 4 planches d'ancre sont comptées à l'étape N (151,59). Blender : 0. |
| **Pièges** | Pose A (bras décollés, sinon mains soudées). Contrôle d'étanchéité : 0 bord ouvert, 0 arête non-manifold. Yeux plats et affleurants si la DA l'exige (`clean/step3_eyes.py`). **Garder les caméras** des rendus argile (`texgen/clay/cams.json`) : elles servent de référence de pose, d'échelle et de cadrage à toutes les planches. |

### Étape N (à répéter) : une couche ou un accessoire

Ordre utilisé sur G*BOY : t-shirt, short, chaussettes, puis tête et yeux, capuche avec nœud, baskets, cape.

| | |
|---|---|
| **Comfy** | Une ou plusieurs **planches par pièce** : `GeminiImage2Node`, `comfy/07_…json`. Les 9 images d'entrée sont le rendu argile de la pièce posée sur le corps, les 4 vues de la DA et 4 réfs. Les pièces gênantes sont masquées (`hide` dans `views.py`). |
| **Blender** | Géométrie : `pieces/build_pieces.py`. **`piece_from()` est générique** : faces du corps sélectionnées puis décalées le long des normales, épaisseur par `solidify`. Les **paramètres** sont propres à G*BOY : décalages de 16 à 33 mm pour le t-shirt, de 19 à 33 mm pour le short, de 5 mm pour les chaussettes, et 4 mm d'épaisseur. Capuche et baskets sont extraites de la référence ; nœud et cape sont procéduraux. Texture : `texgen/scripts/s1_prep.py` et `s2_clay.py` (génériques), `s4_bake.py` (algorithme générique, tables propres à G*BOY), `s5_apply.py`. |
| **Coût réel** (`texgen/spend_log.json`) | Ancre, 4 vues du personnage entier : 151,59. Capuche et tête : 113,59 (3 planches). T-shirt et short : 113,58 (3). Baskets et chaussettes : 75,98 (2). Intérieur de la cape : 37,58 (1). **13 planches, 492,32**, sans relance. |
| **Pièges : ajustement sur la couche du dessous** | **Échelle et décalage :** la couche est dérivée du corps, donc déjà à la bonne échelle. La **marge** se règle par pièce avec les décalages ci-dessus ; un *shrinkwrap* avec un *offset* est l'équivalent générique. **Test de pénétration :** compter les sommets de la couche du dessous qui ressortent, au repos et dans chaque pose (`pose_test.py`). En v5 : 0 au repos ; 44 pour le t-shirt bras levé ; 20 pour le short jambe levée. **Peau cachée :** rentrer le corps sous les vêtements (10 à 30 mm vers l'axe des os, `stageD_rig.py`) ou le supprimer avec une marge de 1 à 2 cm en retrait des ourlets. La suppression n'est pas encore implémentée. |
| **Pièges : cohérence des planches** | Même pose, même échelle et même caméra que le corps : le **rendu argile pixel-aligné** est la première image de chaque planche. Recalage affine mesuré : IoU de 0,90 à 0,998 (`bake/report.json`). Certains profils sont **rejetés** à 48-99 % par le filtre de palette, d'où 2 à 3 vues par pièce. Les 4 planches du personnage entier servent d'**ancre de couleur**, plus un filtre de palette dans `s4_bake.py`. |
| **Pièges : collisions** | Cape : tissu Verlet sur les colliders du ragdoll, 4 points par arête, auto-évitement à 6,5 cm et 3 cm de marge (README de l'app). **Les capsules dédiées au dos et aux omoplates ne sont pas faites.** L'auto-intersection est gérée entre particules seulement. Capuche : rigide sur la tête, avec un dégradé vers le buste. Prévoir un test de pénétration entre couches dans le banc. Rendu double face pour la cape et la capuche. |
| **Type de rig** | Suit le corps : transfert des poids du corps. Souple : chaînes et tissu. Rigide : un os (§3.1). |

### Assemblage → rig → banc de poses → optimisation → GLB

| Étape | Blender et outils | Coût réel | Pièges |
|---|---|---|---|
| Assemblage | Déjà en place par construction, puisque les pièces sont dérivées du corps. Ordre des couches et noms des pièces. | 0 | Pas de pénétration au repos |
| Rig | `pieces/rig_pieces.py` (v3, 65 os) ; **à remplacer par la méthode de** `gen3d/scripts/stageD_rig.py` : corps d'abord, **transfert des poids du corps** vers les vêtements, twists, clavicule à 40 %, passe des sommets à poids nul. Positions d'os propres à G*BOY, à placer depuis `autorig.py`. | 0 | Le heat échoue en silence à l'échelle d'environ 1 m. Un vêtement peint à part tire quand le bras monte (v4 : 76,7 mm ; v5 : 31,4 mm). |
| Banc de poses | `gen3d/scripts/pose_test.py` : 5 poses, pokes, déplacement du t-shirt ; verdict selon la fiche `qa-review` | 0 | Ajouter la pénétration entre couches |
| Optimisation | Atlas, KTX2 et Meshopt, LOD mobile de 30 k (fiches `asset-optimization` et `lod-pipeline`) : **pas encore fait** | 0 | v3 : 50 640 tris, 2,86 Mo, 14 matériaux |
| GLB et app | Export glTF (Y en haut, 4 influences, tangentes) ; app `gboy_ragdoll/src/*.js` | 0 | Constantes G*BOY dans l'app → `rig_manifest.json` (§3.2) |

**Total réel du flux sur G*BOY : ≈ 555,62 cr**, soit 63,3 pour la référence Tripo et 492,32 pour les planches. Toutes les étapes Blender sont gratuites. Coût Modal du worker non devisé (§7).

**Écrans d'UI :**
1. « Planche avec la liste des pièces » : corps et liste des pièces.
2. « Générer » : référence et planches, pièce par pièce, avec le prix affiché avant chaque appel.
3. « Ajuster » : assemblage et contrôle des pénétrations.
4. « Rigger et résultat » : rig, banc de poses, optimisation, GLB.

**Alternative B** (Tripo multivue entier, puis Smart Segment et Complete Mesh Parts, puis reprojection 4K) : plus fidèle en forme d'un seul coup et indépendante d'un script de géométrie. Mais elle est hors Router et coûte 348 à 781 cr. C'est la base de la v5 en ligne (§1).

## 9. Ce qui manque, ou que je ne sais pas

- **Le point ouvert principal :** géométrie des pièces générique, soit par un script paramétrique, soit par une 3D par IA pour chaque planche (§8).
- **Router :** je n'ai pas vérifié moi-même la présence de Nano Banana Pro (`gemini-3-pro-image`), ni le passage des 9 images d'entrée et de la 2K. Je m'appuie sur le catalogue d'U*TTU. Contournement pour la référence Tripo : non prouvé (§2.4).
- **Plafond de 400 :** G*BOY tel quel coûte 555,62. C'est à JD de choisir le nombre de planches ou le niveau du plafond.
- **Comptabilité :** écart d'environ 1,5 cr entre la référence Tripo (10.11, 23:53) et le départ des planches. Heures des 13 planches non journalisées.
- **Historique :** verdict de JD sur la v3 et raison écrite du passage à B absents du disque. Origine de `gboy3d/gboy_sheet_6336.png` et des réfs `in_*.png` non documentée.
- **Restes techniques à faire :**
  - corps d'un seul tenant et transfert des poids dans le flux A ;
  - suppression de la peau cachée ;
  - capsules de collision pour la cape ;
  - pénétration entre couches dans le banc de poses ;
  - KTX2, Meshopt et LOD ;
  - manifeste ;
  - durées Blender ;
  - coût Modal.
