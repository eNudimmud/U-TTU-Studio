# G*BOY HQ — état au 10.11.2026, 22:40 (heure de Zurich)

## Statut : BLOQUÉ côté Comfy Cloud, 0 crédit dépensé
- Toute mise en file est refusée par Comfy Cloud : `POST /api/prompt failed: Subscription or credits required to queue workflows` (HTTP 402, `api.subscription_required`).
- Refusé pour les deux types de job :
  1. Pixal3D multi-vues (template `3d_pixal3d_multi_views`, GPU cloud, 0 crédit API)
  2. Tripo H3.1 multi-vues (nœud API `TripoMultiviewToModelNode`, devis environ 127 crédits)
- Le journal de facturation montre `credit_added 5000` le 10.11 à 21:28 (heure de Zurich), un « admin-grant », et non 10 000. Aucune dépense depuis. File du compte : 0 job.
- Hypothèse : le compte n'a pas d'abonnement actif, ou ces crédits offerts ne permettent pas de lancer des workflows. JD doit vérifier sur cloud.comfy.org → Settings → Workspace / Plan.

## Prêt à relancer (rien à refaire)
- Vues découpées dans la planche 6336 et mises au carré en 2048 : `in_front.png`, `in_left_p4.png` (tourné vers la gauche de l'image), `in_back.png`, `in_right_p2.png`. Convention Tripo : [front, left, back, right], où « left » = le sujet regarde vers la gauche de l'image. Contrôle visuel : `in_order_check.png`.
- Déjà envoyées sur Comfy Cloud (input) :
  - front `79082103661a1d2e9e57de223716028e4dd9ef6236faa02cf1a25faba39c9d9e.png`
  - left `5899fa12ae14db2b6140bfdba74665469820b18f1d3c8a67960cba2e7275c9a2.png`
  - back `260bfbd01090123e43c3e57f14b3e8a1e2d44c90987dbca46fae35863c7ef835.png`
  - right `094bd267cade8a501dd925348f4fa0c16dcbbb933830abc7229dc4af91ad48e5.png`
  - planche entière `f497e6dd36e725d0652e166998fe9b0e4ec09dd25298dfcb8fe247322bf0cd3e.png`
- Workflow API prêt : `wf_tripo31_mv.json` (Tripo v3.1, géométrie « detailed », texture « detailed », PBR, environ 127 crédits estimés).
- Plan B pas cher : le template Pixal3D multi-vues avec la planche (`364.image` = nom de la planche ci-dessus). Les coordonnées de découpe du template correspondent déjà à notre planche 6336×2688. Seulement du temps GPU.

## Choix du modèle (avant le blocage)
1. Tripo H3.1 multi-vues : prend les 4 vues, donc les oreilles, la cape et les chaussures sont contraintes de tous les côtés. Textures PBR HD. Environ 127 crédits.
2. Pixal3D multi-vues (open source, sur GPU) en comparaison si besoin.
Rodin Gen2.5 (158), Hunyuan3D API (190) et Meshy 7.1 (362) sont gardés en réserve.

## Pas encore fait
Import dans Blender, statistiques, rendus de tour complet, compare.png : en attente d'un GLB.


---

# Run du 10.11.2026, 23:53 (heure de Zurich) : Tripo v3.1, une seule vue, texturé (FAIT)

## Route
- ComfyUI local sur le box (http://127.0.0.1:8188, CPU), nœud partenaire `TripoImageToModelNodeV2`, clé Comfy de JD passée seulement dans le corps de la requête (jamais écrite ; masquée dans `prompt_tripo_v31_front.json`).
- Une seule exécution, prompt_id `ed2ce93c-1005-4afd-88f8-d0da871951c4`, statut success, environ 110 s.
- Entrée : `in_front.png` (vue de face découpée dans la planche 6336, mise au carré en 2048, la plus propre).

## Réglages
model_version v3.1-20260211, texture on, PBR on, texture_quality **standard**, geometry_quality **standard**, face_limit -1 (auto), quad off, smart_low_poly off, auto_size on, seeds 42/42, orientation default, texture_alignment original_image.
- Gardés en standard exprès : d'après le barème du nœud, « detailed » texture coûte +0,10 $ (environ +21 crédits) et « detailed » géométrie +0,20 $ (environ +42 crédits). Les deux ensemble doublent le prix (0,60 $ au lieu de 0,30 $).

## Coût réel (vérifié)
- Solde api.comfy.org (`/customers/balance`) : 5113,35 avant, puis 5083,35 après, soit **-30 cents = 0,30 $ ≈ 63 crédits** (à 211 crédits par dollar). C'est le prix du barème (30 crédits Tripo × 0,01 $).
- Il reste environ 50,83 $, soit environ 10 700 crédits. Dépensé sur le plafond de 2 500 : environ 63.

## Fichiers
- `tripo_v31_front.glb` (44 Mo)
- `render_front.png`, `render_tq.png`, `render_side.png`, `render_back.png` : Cycles CPU, 64 échantillons, débruité, caméra orthographique, 768×1024
- `compare.png` : chaque rendu à côté de son crop de référence (face, 3/4, profil, dos). Version réduite : `compare_small.png`.
- `stats_tripo_v31_front.json`, scripts `render_turn.py`, `prompt_tripo_v31_front.json` (clé masquée)

## Statistiques
- 1 objet, **1 471 892 triangles**, 760 435 sommets, 1 jeu d'UV
- Textures PBR **2048²** : Base Color, ORM (occlusion, rugosité, métal), Normal GL
- Taille : 0,122 × 0,183 × 0,35 m. `auto_size` en a fait une figurine de 35 cm, à mettre à l'échelle (×3 à ×4 pour un enfant). Le personnage regarde vers +X dans Blender.
- **Pas étanche** : 48 624 arêtes de bord, 177 composantes séparées (la plus grande fait 35 725 sommets). Maillage triangulé « soupe », sans topologie propre.

## Verdict face aux références
Bon, nettement au-dessus des essais précédents (rig Modal et projection).
- **Oreilles :** les deux sont là, pointues, bien placées. ✔
- **Capuche :** bonne forme, ouverture sombre, yeux blancs lumineux bien rendus. ✔
- **Cape :** bonne silhouette de face et de 3/4, avec le nœud du cou et ses pans. ✘ De dos, une collerette froncée a été inventée au niveau de la nuque (la réf montre une capuche lisse qui coule dans la cape). De profil, la cape est un peu moins ample derrière que sur la réf.
- **Chaussures :** baskets violettes avec semelle blanche et lacets, très proches. ✔
- **Mains :** noires, avec des doigts modélisés et une pose proche de la réf, mais collées au corps et aux shorts. ~
- **Texture :** propre, pas de bavures sur les zones cachées. ✘ Le grain de feutre ou de laine de la cape est perdu (surface lisse), et les couleurs sortent plus claires et moins saturées : la cape tire vers le corail et le t-shirt vers un jaune pâle. Ça vient en partie de l'éclairage, mais pas seulement.
- **Dos :** c'est la vue la moins fidèle, ce qui est normal avec une seule vue (le dos a été deviné).

## Pour le rig
- Pas utilisable tel quel : 1,47 M de triangles, pas étanche, 177 morceaux, aucune boucle d'arêtes aux articulations, et la cape n'est pas séparable proprement du corps.
- À faire avant de rigger : retopo ou décimation vers 20 à 60 k triangles (Quadriflow ou remesh voxel dans Blender, gratuit), rebake des textures 2048, échelle ×3,5, puis séparer la cape en objet tissu pour le ragdoll et l'animation.
- La symétrie est presque parfaite à l'œil, donc un rig symétrique est possible.

## Recommandation
- Assez bon comme **base visuelle** à rigger, après une retopo locale gratuite.
- Pour mieux coller à la réf (dos, profil de la cape, couleurs) : **un seul run Tripo H3.1 multi-vues** avec les 4 vues déjà prêtes (`in_*.png`).
  - Environ 63 crédits en standard, ou environ 127 en geometry et texture « detailed ».
  - À ne lancer qu'avec le feu vert de JD.

---

# Nettoyage « asset de jeu » : gboy_clean.glb (11.11.2026, 00:15, heure de Zurich), local et gratuit

## Résultat
- `gboy_clean.glb` : **3,86 Mo**, 2 objets, aucune transformation résiduelle, origine aux pieds.
  - Le personnage fait 1,37 m de haut, comme hood_kid, pour pouvoir réutiliser son rig.
  - Axes glTF : +Y en haut, le personnage regarde vers +Z (dans Blender : -Y avant, Z en haut).
- **GBOY_body : 40 004 triangles**, avec 2 matériaux : GBOY_body et GBOY_eyes.
- **GBOY_cape : 11 994 triangles**, objet séparé.
  - C'est la partie rouge sous 0,62 × la hauteur. Le nœud du cou reste sur le corps, et la capeline des épaules reste avec la capuche.
- Total : **51 998 triangles**, au lieu de 1 471 892.
- Textures (un seul atlas 2048 partagé, en JPEG q92 dans le GLB) :
  - base color
  - ORM (occlusion R, rugosité G, métal B)
  - normal (tangent, convention OpenGL)
  - emissive (seulement le blanc des yeux)
- Fichiers de travail dans `clean/` : `gboy_clean.blend`, textures PNG `gboy_*.png`, bakes bruts `bake_*_raw.png`, `bake_pos.exr`, scripts `step1` à `step9`.

## Méthode
1. Import du GLB Tripo, transformations appliquées, rotation de -90° autour de Z, mise à l'échelle à 1,37 m, pieds à z = 0.
2. Remesh voxel à 5 mm : maillage fermé et étanche, trous bouchés, environ 174 k faces. Les oreilles, la capuche, les doigts et les lacets tiennent.
3. Classement de chaque face par la couleur du high-poly la plus proche (BVH) et par la hauteur : cape ou corps.
4. Yeux (demande de JD) : voir plus bas.
5. Décimation (collapse) : corps à 40 k triangles, cape à 12 k. Puis smart UV project et pack, un seul atlas pour les deux objets.
6. Bake Cycles CPU « selected to active » depuis le high-poly (extrusion 1,5 cm, rayon 5 cm, marge 8 px) : base color et ORM en émission, normal en tangent. Environ 12 s au total.
7. Export glTF, images en JPEG.

## Yeux (demande de JD : blanc à plat, affleurant, zéro relief)
- Sur le high-poly Tripo, les yeux étaient des boules qui sortaient jusqu'à 4,2 cm du visage (bien visible de profil).
- Correction :
  - Ajustement d'une surface lisse (quadrique) sur le visage noir autour des yeux.
  - Tous les sommets des yeux ramenés sur cette surface, sur le high-poly comme sur le low-poly, avec un raccord lissé sur un anneau.
  - Normal map forcée à plat sur la zone des yeux.
  - Blanc des yeux repeint dans la base color : ellipses mesurées sur le high-poly (8,9 × 9,5 cm à l'échelle 1,37 m), bord anticrénelé, entourées du noir du visage.
  - ORM uniforme dans la zone. L'émission blanche donne le côté « lumineux » de la réf.
- Les références n'ont **ni iris, ni pupille, ni reflet**, seulement deux ovales blancs pleins sur un visage noir. Je n'en ai donc pas ajouté, pour coller à la réf.
- Avant/après en gros plan, de face et de profil, à côté de la réf : `eyes_compare.png`.

## Qualité du bake face au high-poly (`clean_compare.png`)
- Silhouette : quasi identique sous les 4 angles. Les oreilles, la capuche et son bord roulé, le nœud, les plis de la cape, les doigts et les chaussures avec lacets sont conservés.
- Couleurs et détails : fidèles, y compris les plis du short et les lacets grâce à la normal map.
- Pertes :
  - De très légers creux dans la géométrie entre les yeux et sous les yeux (raccord de l'aplatissement). C'est à peine visible au rendu.
  - Un bord granuleux au fond de la capuche, autour du visage. Le défaut existe déjà sur le Tripo, et le remesh l'a gardé. Il est dans l'ombre.
  - Beaucoup de petits îlots UV (smart project sur un maillage décimé) : il y a des coutures, mais elles ne se voient pas au rendu.
  - La cape est une coque fermée fine (environ 1 cm), pas une seule nappe.
  - 10 triangles de bordure de la cape portent le matériau du corps (même atlas, sans effet visible).
- Défauts hérités du Tripo une vue : collerette froncée inventée à la nuque, couleurs un peu plus claires que la réf, grain de feutre absent.

## Pour le rig (pas encore fait)
- Le corps est un maillage fermé à 40 k triangles, sans trous, à la bonne échelle, debout en pose neutre, presque symétrique : prêt pour un rig hood_kid ou un auto-weight.
- Les mains sont collées aux cuisses par endroits (héritage du Tripo). Il faudra des poids propres, ou les décoller avant de rigger.
- La cape est séparée, prête pour des os de tissu ou une simulation Rapier.

## Rig (gboy_rigged.glb) — 2026-11-11, local/gratuit (Blender 5.3 CPU)

- **Fichier** : `gboy_rigged.glb` (4,7 Mo, skin unique "GBOY_Rig", 35 joints, textures 2048 JPEG conservées : basecolor/ORM/normal/emissive). Source : `rig/gboy_rigged.blend`, scripts `rig/rig_gboy.py`, `rig/poses.py`, `rig/export.py`, `rig/verify.py`.
- **Échelle/orientation** : 1,37 m (comme hood_kid), pieds à l'origine, glTF +Y haut, face vers +Z. Pas de bone root (la racine = `hips`), tous les os sont deform, pas d'IK/contraintes.
- **Os (35)** : hips, spine, chest, neck, head, ear.L/R, shoulder.L/R, upper_arm.L/R, forearm.L/R, hand.L/R, thigh.L/R, shin.L/R, foot.L/R, toe.L/R + 4 chaînes de cape × 3 os (cape_L, cape_BL, cape_BR, cape_R .1-.3, parentées à chest, à 0/60/120/180° autour du dos).
- **Séparation mains/cuisses** : léger écartement géométrique (bras +12 mm vers l'extérieur, short −6 mm vers l'intérieur dans la zone de contact), suppression des 135 faces "mixtes" bras/corps sous z 0,55 puis bouchage (12 faces) → bras et short ne sont plus reliés topologiquement.
- **Poids** : bone heat auto (os de cape désactivés), puis corrections : tête+capuche rigides (head=1 au-dessus de z 0,86, fondu neck→head 0,78–0,86), yeux suivent la tête, oreilles fondues depuis z 1,22, bras procéduraux (projection sur segments, fondu coude/épaule), aucun poids de bras sur les sommets non-bras sous z 0,62 (cause des "voiles" étirés corrigée), pieds foot/toe, max 4 influences, normalisés, 0 sommet non pondéré. Cape : poids procéduraux angle × hauteur (bords avant → chaînes L/R, haut → chest).
- **Test de poses** (`pose_test.png`, 5 poses × 3 vues) : repos, bras levés, accroupi, tête tournée, chute. Verdict : OK pour ragdoll — plus d'étirement mains↔short (0 arête étirée >4× au test), tête/capuche rigides, cape suit. Défauts restants mineurs : un peu de froissement manche/col de capuche aux épaules en bras levés, intersections cape/jambes en accroupi/chute (normal sans physique), genoux très pliés un peu pincés.
- **Vérif** : réimport Blender OK — 1 armature 35 os, GBOY_body 40 540 tris / GBOY_cape 11 994 tris, modificateur Armature, 35 vertex groups, max 4 influences ; pose test après réimport déforme correctement. Pour Rapier : créer les colliders (capsules) par os côté Three.js ; chaînes de cape à piloter par joints sphériques.
