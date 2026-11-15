# RagDollz — audit du pipeline et workflow Comfy

15 novembre 2026. Rapport seulement. Aucun crédit dépensé pour cet audit. Aucun code d'application. Les graphes du dossier `graphs/` sont des brouillons : ils ne contiennent pas de clé, et ils ne sont pas à lancer avant l'accord de JD.

Les prix s'écrivent « ≈ X credits estimated ». 211 crédits = 1 dollar (règle déjà utilisée par Bender, et `creditsPerUsd: 211` dans le studio).

Deux marques dans le texte :

- **Fait** : mesuré sur G*BOY, lu dans un fichier du dépôt, ou lu le 15.11.2026 dans le catalogue Comfy ou une doc officielle. La source est citée.
- **Hypothèse** : pas encore testé sur un personnage RagDollz. À ne pas vendre comme un résultat.

---

## 1. Ce que JD demande

**Fait.** Phrase de JD, le 15.11.2026, dans `docs/ragdollz/audit-inputs/INTENT_JD.md` :

on part d'une image du personnage, on en fait une vue multi-angles, puis une planche par élément (le corps, ensuite les vêtements, ensuite les accessoires), on modélise les éléments, on les assemble, on rigge. G*BOY est un exemple simple. On ne sait pas encore si le pipeline ira pour tous les personnages.

Tripo sert de référence de forme et de couleur. Tripo n'est pas la géométrie des pièces.

Le contre-exemple est dans `failed_test/` : une planche où le mannequin a été effacé, envoyée à Tripo, donne un bloc fermé, le t-shirt soudé au short, et des bords abîmés. On ne refait pas ça.

Le visiteur paie avec sa clé Comfy. Il n'a pas besoin d'un abonnement Comfy Cloud. Les deux voies prévues sont le Router, ou un ComfyUI sans écran qui reçoit la clé dans `extra_data.api_key_comfy_org`, comme Bender.

---

## 2. Ce qui a marché sur G*BOY, et qu'il faut garder

Source principale : `docs/ragdollz/audit-inputs/ragdollz_handoff.md`. La voie A est le flux de référence (v3, commit `b44efb1`). La voie B est l'alternative (géométrie de la v5, commit `2ba99b6`).

### À garder

1. **L'ordre corps, puis couches.** Le corps est construit d'abord. Chaque vêtement est une couche par-dessus, pas un deuxième personnage. L'assemblage est alors gratuit : tout est déjà dans le même repère, à la même échelle.

2. **La fonction de couche, pas les chiffres de G*BOY.** Dans `bender_scripts/build_pieces.py`, `piece_from()` prend des faces du corps, les décale le long des normales, puis `solidify` leur donne 4 mm d'épaisseur. C'est ce qui a produit des pièces séparées, avec un intérieur et un ourlet. Les coordonnées, les hauteurs et les décalages du t-shirt, du short et des chaussettes sont, eux, écrits pour G*BOY. On garde la fonction. On jette les nombres en dur.

3. **Les planches Nano Banana Pro calées sur un rendu argile.** `GeminiImage2Node`, modèle `gemini-3-pro-image-preview`, 2K. Treize planches, 492,32 crédits, aucune relance. Le recalage silhouette va de 0,90 à 0,998 (`ragdollz_handoff.md`, §1bis). La première image de chaque appel est le rendu argile. Le modèle peint dessus. Il ne redessine pas la pose. Le graphe complet est `audit-inputs/comfy/07_nano_banana_pro_piece_sheet_full.json`.

4. **Une seule référence Tripo pour la forme et la couleur.** Une vue standard : 63,3 crédits mesurés (`NOTES.md`). Quatre vues en qualité detailed : 126,6 crédits mesurés, 177 s, environ 1,89 million de triangles, textures PBR 4K (`01_tripo_multiview_to_model.json`). Le dos d'une seule vue est inventé. Les quatre vues corrigent ça. `auto_size` change la taille du modèle : il faut toujours remettre à l'échelle dans Blender.

5. **La projection de texture, gratuite.** On cuit la couleur sur la pièce dans Blender. On ne rappelle pas `TripoTextureNodeV2`. Sur G*BOY, ce re-texturage était à 43 crédits par pièce au badge de l'époque, pour de petites textures (`ragdollz_handoff.md`, §5). Le badge lu le 15.11.2026 sur un graphe sans images de référence est tombé à environ 21 crédits. On ne s'en sert toujours pas.

6. **Le rig dans Blender, à 0 crédit.** Corps d'abord. Les vêtements copient les poids du corps. Os de torsion. Chaînes pour la cape. Passe sur les sommets sans poids. Le transfert a fait passer le glissement du t-shirt, bras levé, de 76,7 mm (v4) à 31,4 mm (v5). Le heat de Blender échoue sans message vers 1 m : on calcule à ×10, puis on vérifie. `autorig/autorig.py` place déjà des repères sur un humanoïde quelconque (testé sur Cesium Man et hood_kid, CPU, environ 22 à 28 s, pic 3,1 Go). Il ne sait pas encore gérer des pièces ni une cape.

7. **Le paiement par clé, sur un ComfyUI local, sans GPU.** Les nœuds Partner calculent chez le fournisseur. Bender a envoyé la clé seulement dans le corps de la requête. Le Cloud, le 10.11, a répondu 402 `subscription_required` (`NOTES.md`). Le ComfyUI local avec la même clé a débité Tripo et Nano Banana Pro. La doc actuelle dit la même chose : les crédits suffisent pour les Partner Nodes dans un ComfyUI local ; un abonnement est nécessaire pour lancer des workflows sur le Cloud.
   - https://docs.comfy.org/development/comfyui-server/api-key-integration
   - https://docs.comfy.org/interface/credits
   - https://docs.comfy.org/development/cloud/overview

8. **Les garde-fous de dépense.** Prix affiché avant le clic. Plafond vérifié avant l'envoi. Solde lu avant et après sur `https://api.comfy.org/customers/balance`. Pas de relance automatique. On ne découpe pas un modèle tant que le candidat n'est pas choisi : 116,05 crédits ont été perdus en découpant Rodin, que JD n'a pas gardé.

### Chiffres mesurés, à réutiliser tels quels

| Opération | Crédits mesurés | Affichage |
|---|---|---|
| Tripo une vue, standard | 63,3 | ≈ 64 credits estimated |
| Tripo quatre vues, detailed + PBR | 126,6 | ≈ 127 credits estimated |
| Planche Nano Banana Pro 2K, avec les références | 37,58 à 38,06 | ≈ 38 credits estimated |
| 13 planches + Tripo une vue (voie A) | 555,62 | ≈ 556 credits estimated |
| Voie B, chemin utile / total réellement dépensé | 348,15 / 780,7 | — |
| Découpe Tripo Smart Segment | 116,05 | ≈ 117 credits estimated |
| Complétion des pièces | 105,5 | ≈ 106 credits estimated |
| Rodin Gen-2.5 Extreme-High | 316,5 | ≈ 317 credits estimated |
| Blender, projection, rig, export | 0 | gratuit (crédits) |

Le badge Rodin a déjà menti : il affichait environ 159 pour un appel mesuré à 316,5. Le 15.11.2026, un devis du mode Regular (pas Extreme-High) affiche 158. On ne lance pas Rodin sur la foi du badge.

---

## 3. L'erreur à ne pas refaire

**Fait, visible.** `failed_test/contact_sheet_preview.jpg` montre une planche face et dos du t-shirt et du short, mannequin noir effacé, fond blanc. Le résultat Tripo est un bloc : t-shirt et short soudés à la taille, volume fermé (la coupe le montre), bords d'ourlet déchirés.

**Fait, écrit.** `failed_test/REPORT_executor.md` dit que la confirmation de dépense a été annulée et que 0 crédit a été dépensé. L'image et le texte ne racontent pas la même chose sur le débit. On ne tranche pas le montant. On retient le mode d'échec, que JD a désigné.

Pourquoi ça rate, d'après ce qu'on a déjà vu par ailleurs :

- Tripo, Rodin, Hunyuan, Meshy et Pixal3D construisent un volume fermé autour de la silhouette. Un vêtement seul, sans corps dedans, n'a pas de trou de cou ni de manches : le modèle bouche.
- Deux vêtements sur la même planche deviennent une seule pièce.
- Effacer le mannequin enlève l'échelle et la pose. Les pièces ne se posent plus sur le corps.

**Conséquence pour les graphes.** Aucun graphe de ce dossier n'envoie un vêtement détouré à un nœud 3D. La planche d'un élément garde le corps visible. Elle sert à la couleur et au masque. Le nœud 3D ne voit que le personnage entier, ou le corps entier.

---

## 4. Ce qui n'est pas générique

**Fait.** Presque toute la géométrie de la voie A est écrite pour G*BOY.

| Morceau | Générique ? | Où |
|---|---|---|
| `piece_from()` + `solidify` | La méthode, oui | `build_pieces.py` |
| Sphères du corps, prédicats, décalages, cape en nappe, nœud, côtes | Non | le même fichier |
| Positions d'os, grille de cape | Non | `rig_pieces.py`, et `stageD` décrit dans le handoff |
| Liste des 13 vues et matières du prompt | Non | `views.py`, graphe 07 |
| Upload, plafond, solde avant/après | Oui | `gen3d.py` |
| Repères d'un humanoïde, un seul mesh, 22 os | Oui | `autorig/autorig.py` |
| Cape, doigts, pièces séparées, twists | Non | `autorig/SPEC_BLENDER.md` §5 |
| Manifeste `pieces_manifest.json` | Proposé, jamais lu par un script | handoff §3.2 |

**Fait.** La voie B n'a pas non plus de pièces creuses. Smart Segment a coupé le corps en deux malgré le texte d'indice (`body_head_skin` + jambes). Les noms sont `tripo_part_0` … `tripo_part_8`. Un humain a fait la correspondance. Complete Mesh Parts abîme les surfaces visibles : G*BOY n'a gardé la version complétée que pour la capuche, le corps et le t-shirt. Le corps a ensuite été refusionné dans Blender (stage C), avec des volumes de remplissage en coordonnées absolues de G*BOY.

**Fait.** Le budget mobile de 30 000 triangles n'est pas tenu (voie A : 50 640 ; v5 : 112 000). Pas de KTX2, pas de Meshopt, pas de LOD. Les yeux de la direction artistique de G*BOY sont des ovales blancs plats, sans iris. Tripo une vue et Rodin les ont bombés. Le multivue detailed les a mieux gardés.

**Hypothèse.** Un corps paramétrique est faisable en reliant deux morceaux qui existent déjà : les repères de `autorig.py` (entrejambe, cou, épaules, coudes, poignets) et le modificateur Skin de `build_pieces.py`, avec des rayons lus sur la référence Tripo. Personne ne l'a écrit. Tant que ce lien n'existe pas, un visiteur avec un autre personnage n'obtient pas les couches.

---

## 5. Le catalogue Comfy au 15.11.2026

Lecture seule. Catalogue vivant relevé à 10:38 UTC, 3899 nœuds. Les devis viennent de `estimate_credits` sur les templates officiels ou sur un petit graphe. Rien n'a été soumis. L'outil prévient que ses prix peuvent être en retard sur le fournisseur. Quand une mesure G*BOY existe, elle gagne.

Templates officiels : https://github.com/Comfy-Org/workflow_templates

### 5.1 Planches (image)

| Candidat | Nœud exact | Cohérence des vues | Crédits | Où ça tourne |
|---|---|---|---|---|
| Nano Banana Pro 2K | `GeminiImage2Node`, modèle `gemini-3-pro-image-preview` | **Mesurée** quand l'image 1 est un rendu argile : IoU 0,90 à 0,998. Une planche inventée depuis un seul dessin n'a pas été mesurée. | Badge du 15.11 : ≈ 34 credits estimated par image. Mesure avec 9 images : ≈ 38 credits estimated. | Partner Node. Tête sans GPU. |
| Nano Banana 2.1 | `GeminiNanoBanana2V2` | Non mesurée sur RagDollz. | Badge : ≈ 15 credits estimated par image. Le Router du studio, modèle `vertexai/gemini-nano-banana-2.1`, est à 13–18 dans `src/lib/router/catalog.ts`. | Partner, ou Router pour la variante 2.1. |
| GPT Image 2, qualité basse | `OpenAIGPTImageNodeV2`, modèle `gpt-image-2` | Non mesurée. Le studio a mesuré ≈ 1,5 crédit sur le Router en 1024, qualité basse (`catalog.ts`, `img-klein`). Badge du nœud le 15.11 : ≈ 1 credit par image. | Le moins cher. | Router, sans abonnement. |
| Qwen Image 3 Edit | `QwenImageEditApi`, `qwen-image-3.0` | Non mesurée pour une planche ortho. | Badge : ≈ 10 credits estimated. | Partner. Le Router a `qwen/qwen-image-3.0` vers 9–12 crédits pour du texte vers image. |
| Seedream 5.5 | `ByteDanceSeedreamNodeV3` | Non mesurée. | Badge : ≈ 11 credits estimated par image. Router : environ 6 à 11 selon la taille (`catalog.ts`). | Partner ou Router. |
| Séparation de calques Seedream | `ByteDanceSeedreamLayerSeparationNodeV2` | Découpe une **image** en calques transparents. Pas un mesh. | Badge : ≈ 6 credits estimated par image. | Partner. Inutile pour la 3D des pièces. |
| Template « 360 Full-body Turnaround » | `templates-character_sheet`, deux `GeminiImage2Node` | Gros plan 9:16 + corps entier 16:9. Pas les quatre vues ortho de Tripo. Déjà noté dans `docs/DECISIONS.md` (7.10.2026). | Deux fois ≈ 34 credits estimated par image. L'estimateur ne donne pas un total de run. | Partner. |
| Template « Character Turnaround Sheet » | `api_google_nano_banana_create_turnaround_sheet` | Décrit comme une planche ortho. Non testée ici. | Badge : ≈ 61 credits estimated par image. Total de run non chiffré. | Partner. Plus cher que notre graphe 01, sans mesure. |
| Qwen multi-angles | template `template_qwen_multiangle.app` + nœud communautaire [ComfyUI-qwenmultiangle](https://github.com/jtydhr88/ComfyUI-qwenmultiangle) | Le nœud écrit un prompt de caméra. L'image vient d'un modèle Qwen local et d'un LoRA. | 0 crédit Partner sur le template. | **GPU** pour le modèle local. Le nœud de caméra seul ne peint pas. |
| Tripo Image to Multiview | `TripoImageToMultiviewNode` | Quatre vues prévues pour Tripo. Style illustré non mesuré. Sens « gauche » à vérifier. | Doc : environ 0,10 dollar. Badge : ≈ 21 credits estimated. https://docs.comfy.org/built-in-nodes/TripoImageToMultiviewNode | Partner. Tête sans GPU. |

**Choix.** Pour une planche qui doit coller au dessin : `GeminiImage2Node` en 2K, graphe 01, puis graphes 03 et 04. C'est le seul peintre mesuré sur G*BOY. Pour quatre vues déjà séparées, bon marché, quitte à accepter le style de Tripo : graphe 02, ≈ 21 credits estimated, et on regarde avant de continuer.

### 5.2 Modéliser

Tous ces nœuds sortent un GLB (ou FBX) **fermé**. Aucun n'a produit, dans nos essais, une couche de vêtement ouverte.

| Candidat | Nœud ou template | Pièces creuses ? | Crédits | Visiteur sans abonnement Cloud |
|---|---|---|---|---|
| Tripo H3.1 multivue, standard | `TripoMultiviewToModelNode`, template `api_tripo3_1_multiview_to_model` | Non. Référence solide. | Badge du 15.11 : ≈ 63 credits estimated. | Tête ComfyUI + clé. Pas sur le Router. |
| Tripo H3.1 multivue, detailed | même nœud, graphe 06 | Non. Meilleure référence mesurée. | Mesuré 126,6. Badge du 15.11 : ≈ 127 credits estimated. | Idem. |
| Tripo une vue | `TripoImageToModelNodeV2` | Non. Dos inventé. | Mesuré 63,3. Badge : ≈ 63 credits estimated. | Idem. |
| Tripo P1 multivue | `TripoP1MultiviewToModelNode`, template `api_tripo_p1_mv_to_model` | Non. Bas poly, non testé sur G*BOY. | Badge du template le 15.11 : ≈ 127 credits estimated. Le matin, `REPORT_executor.md` annonçait ≈ 106 (texturé) et ≈ 84 (géométrie seule). Deux devis, zéro dépense. On ne choisit pas. | Idem. |
| Tripo P2 multivue | `TripoPSeriesMultiviewToModelNode`, template `api_tripo_p2_multiview_to_model` | Non. Quads, jusqu'à 50 000 faces, intéressant **pour un corps**, pas pour une chemise. | Badge : ≈ 232 credits estimated. Le studio porte le même ordre de grandeur (`registre.ts`). | Idem. |
| Rodin Gen-2.5 | `Rodin3D_Gen25_Image` | Non. Sur G*BOY : yeux bombés, non retenu. | Regular, badge du 15.11 : 158. Extreme-High mesuré : 316,5. | Idem. |
| Hunyuan3D 3.x | `TencentImageToModelNode`, template `api_hunyuan3d_image_to_model` | Non. Une face obligatoire, autres vues en option. Non lancé sur G*BOY. | Badge : 190. | Idem. |
| Hunyuan3D Part | `Tencent3DPartNode`, template `api_hunyuan3d_part` | Morceaux d'un solide, en FBX. Pas des couches. | Badge : 127. | Idem. |
| Meshy 7.1 image | `MeshyImageToModelNode`, template `api_meshy7_1_image_to_model` | Non. A-pose possible. | Badge : 362. Le handoff donne 363 à 423 pour le multi-image. | Idem. Le rig Meshy n'accepte qu'un modèle Meshy. |
| Pixal3D multi-vues | template `3d_pixal3d_multi_views` | Non. Mesh texturé, volume fermé. | 0 crédit Partner. | **GPU Cloud**, donc abonnement. Le 10.11 le Cloud a refusé la file sans abonnement (`NOTES.md`). |
| Hunyuan3D 2.0 multivue ouvert | template `3d_hunyuan3d_multiview_to_model` | Non. | 0 crédit Partner. | GPU. Le studio note que la licence communautaire Hunyuan 3D exclut l'UE, le Royaume-Uni et la Corée du Sud (`src/lib/open-weights.ts`). |
| SPAR3D | Router `stability/stable-point-aware-3d` | Non. Une image, maquette. | 8,44 dans `src/lib/router/nov15.ts`. | Router, sans abonnement. Insuffisant pour un personnage à rigger (handoff et `REPORT_executor.md`). |
| Stable Fast 3D | cité le 11.11 et dans `REPORT_executor.md` comme modèle Router | Non, une image. | Pas dans `src/lib/router/catalog.ts` au 15.11. | À revérifier avant de le proposer. |

**Choix.** Un seul appel `TripoMultiviewToModelNode` sur le personnage entier (ou sur le corps entier). Standard d'abord (graphe 05, ≈ 63 credits estimated). Detailed seulement si le standard ne suffit pas (graphe 06, ≈ 127 credits estimated). Les éléments ne passent pas par ce nœud.

Un article de recherche, [Fashion-3DLR](https://arxiv.org/html/2607.23189), dit produire des vêtements non fermés, et montre Tripo qui bouche ou aplatit les vêtements. Ce n'est pas un nœud Comfy. On ne peut pas l'appeler depuis le studio.

### 5.3 Découper, compléter, alléger

| Nœud | Rôle réel | Crédits | Décision |
|---|---|---|---|
| `TripoSmartSegmentNode` | Coupe un solide. Le corps de G*BOY est sorti en deux. L'indice texte ne garantit rien. Sortie 0 = id de segmentation, seule entrée valable pour la complétion. | Mesuré 116,05. Badge : ≈ 116 credits estimated. | Pas dans le flux recommandé. Utile seulement si la dérivation depuis le corps échoue. |
| `TripoMeshCompleteNode` | Ferme les zones cachées et abîme le visible. Prix fixe. | Mesuré 105,5. Badge : ≈ 106 credits estimated. | Pas par défaut. |
| `TripoRetopologyNode` | Remaille un modèle, 500 à 20 000 faces. | Badge : ≈ 63 credits estimated. | Blender décime déjà pour 0 crédit. |
| `TripoTextureNodeV2` | Re-texture une pièce. | Badge du 15.11 sans images de référence : ≈ 21 credits estimated. Handoff : 43. | On ne le propose pas. |
| `Tencent3DPartNode` | Parties d'un solide. | 127. | Pas une couche de tissu. |
| `TencentModelTo3DUVNode` | UV si moins de 30 000 faces. | Non devisé ici. Le catalogue studio porte 42 pour l'outil « 3d-uv », non mesuré. | UV et bake restent dans Blender, comme sur G*BOY. |

### 5.4 Rigger

| Voie | Ce qu'elle fait | Limite | Crédits | Calcul |
|---|---|---|---|---|
| Blender, `autorig.py` + règles de la v5 | Repères, poids, et — quand ce sera écrit — transfert vers les couches et chaînes de cape | La cape et les pièces ne sont pas dans `autorig.py` aujourd'hui | 0 | CPU. Pas de GPU. |
| `TripoRigNode` | Un mesh, un squelette. v1.0 : bipède. v2.5 : d'autres morphologies. Spec Mixamo possible. | Pas de couches, pas de transfert de poids, pas de chaîne de cape. Les presets d'animation Tripo ne se posent pas sur un rig Mixamo v1.0. | Badge : ≈ 53 credits estimated. | Partner. |
| `MeshyRigModelNode` | Rig un modèle **Meshy** | Même limite, et il faut avoir payé Meshy avant | Badge : 60. | Partner. |
| [UniRig](https://github.com/VAST-AI-Research/UniRig) / [nœud Comfy](https://github.com/PozzettiAndrea/ComfyUI-UniRig) | Squelette et poids sur un mesh | CUDA, 8 Go de VRAM d'après le dépôt. Pas de pièces ni de cape. | 0 Partner | GPU. Hors du parcours « clé seule ». |
| [Wrapper Hunyuan3D](https://github.com/kijai/ComfyUI-Hunyuan3DWrapper) | Image vers mesh local | CUDA, roues Windows, licence territoriale citée plus haut | 0 Partner | GPU. Volume fermé. |

**Choix.** Le rig RagDollz reste dans Blender, à 0 crédit. `TripoRigNode` ne répond pas à « assembler puis rigger des couches ».

### 5.5 Ce qu'aucun nœud ne fait aujourd'hui

**Fait.** Il n'existe pas, dans le catalogue Partner lu le 15.11, de nœud qui sorte un vêtement creux, ajusté à un corps, avec le cou, les manches et l'ourlet ouverts. Les nœuds 3D ferment le volume. Les nœuds de découpe coupent ce volume. Seedream sépare des pixels. Fill Holes et les réparations de mesh ferment des trous : c'est l'inverse de ce qu'on veut pour un ourlet.

La géométrie des couches reste un script Blender à généraliser. Le dire clairement évite de promettre un bouton Comfy qui n'existe pas.

---

## 6. Workflow recommandé

Il suit la phrase de JD. La modélisation des vêtements n'est pas un appel Tripo par planche : c'est la méthode qui a produit des couches, étendue au-delà de G*BOY.

Le visiteur n'a pas de GPU à fournir. Les nœuds ci-dessous sont des Partner Nodes. Ils tournent sur un ComfyUI sans écran, clé dans `extra_data` à l'envoi. Le Router du studio, au 15.11, ne porte pas Tripo. Il porte les images bon marché et SPAR3D.

### Étape 0 — L'image

Le visiteur dépose le dessin. 0 crédit. Contrôles gratuits, déjà écrits dans `guide_personnage_rigge.md` : pose en A, bras décollés, fond uni, au moins 1 000 px de haut par vue, lumière plate. S'il n'y a qu'une image, l'étape 1 invente les autres côtés : il faut le dire à l'écran.

### Étape 1 — La vue multi-angles

Deux graphes, à ne pas lancer ensemble.

- **Style du dessin.** `graphs/01_turnaround_nano_banana_pro.json`. `GeminiImage2Node`, 2K, 16:9, quatre panneaux : face, gauche, dos, droite. Bras à 30–45°. Fond blanc. ≈ 34 credits estimated au badge (une image en entrée). La mesure à ≈ 38 credits estimated vaut pour un appel avec beaucoup de références.
- **Vues déjà séparées, moins cher.** `graphs/02_tripo_image_to_multiview.json`. `TripoImageToMultiviewNode`. ≈ 21 credits estimated. Quatre fichiers. On vérifie le style et le sens gauche/droite avant l'étape 4.

Découpe d'une planche en quatre carrés : nœud local `ImageCropV2` (l'ancien `ImageCrop` est marqué déprécié). Les boîtes se mesurent sur l'image. Elles ne sont pas dans un graphe, pour ne pas lancer un mauvais recadrage. Fond blanc, 2048, comme Bender. 0 crédit.

**Hypothèse.** Une planche Nano Banana inventée depuis un seul dessin sera assez stable pour Tripo. Ce n'est pas la mesure G*BOY. La mesure G*BOY, c'est une planche peinte sur un rendu argile.

### Étape 2 — La planche du corps

`graphs/03_body_sheet.json`. Même personnage, même pose, même échelle, sans vêtement ni accessoire. Le corps reste un seul bloc, de la tête aux pieds. ≈ 38 credits estimated si on retient la mesure avec références, ≈ 34 credits estimated au badge sec.

Cette planche décrit le corps. Elle ne part à Tripo que si JD valide l'essai, et seulement comme **un** modèle de corps, pas comme une pièce parmi d'autres.

**Hypothèse.** Le modèle gardera les proportions du personnage habillé. Non mesuré.

### Étape 3 — Une planche par vêtement, puis par accessoire

`graphs/04_element_sheet_on_body.json`.

L'image 1 est le rendu argile Blender de la vue, comme dans le graphe 07 de Bender. Le corps reste dans le cadre. Le prompt l'écrit : ne pas effacer le mannequin, ne pas sortir le vêtement seul. Les matières viennent de la liste du personnage, pas du texte G*BOY.

≈ 38 credits estimated par planche.

**Ordre réel.** Ces planches-là attendent le rendu argile, donc un premier mesh. Les planches des étapes 1 et 2, elles, peuvent sortir avant. C'est le seul écart avec une lecture strictement linéaire, et c'est ce qui a permis le recalage de 0,90 à 0,998. Une planche libre, avant le mesh, ne se projette pas.

Pour un accessoire rigide (lunettes, badge), même graphe, même règle : l'accessoire est porté, le corps reste.

### Étape 4 — Modéliser les éléments

**Référence 3D, une fois.**

- D'abord `graphs/05_tripo_multiview_reference_standard.json`. Quatre vues du personnage entier. ≈ 63 credits estimated.
- Si le dos, la cape ou les couleurs ne suffisent pas : `graphs/06_tripo_multiview_reference_detailed.json`. ≈ 127 credits estimated, chiffre mesuré.

Tripo reste la référence de forme et de couleur. On remet à l'échelle dans Blender. On ne lance pas Rodin en parallèle.

**Corps.** Blender, 0 crédit. Repères de `autorig.py`, modificateur Skin, rayons pris sur la référence. Contrôle : un seul mesh, 0 bord ouvert, 0 arête non-manifold. Yeux plats seulement si la direction artistique le demande. Ce script générique **n'existe pas encore**. `build_pieces.py` montre la méthode, avec des nombres de G*BOY.

**Vêtements.** Blender, 0 crédit. Masque = différence entre le rendu argile et la planche de l'étape 3 (la voie A le fait déjà par filtre de palette). `piece_from()` décale ces faces et donne l'épaisseur. Le mannequin n'est jamais effacé de la planche, et le vêtement n'est jamais envoyé à Tripo.

**Accessoires qui ne sont pas une couche** (cape, capuche, nœud). Sur G*BOY, la capuche et les baskets ont été extraites de la référence, la cape était une nappe procédurale. Pour un autre personnage : extraction par masque de couleur sur la référence, puis épaisseur. **Hypothèse** que le masque suffit quand les couleurs se distinguent. Si tout est noir, le masque vient de la planche de l'élément, pas de la couleur du Tripo.

**Ce qu'on ne fait pas.** Tripo par pièce. Smart Segment. Complete Mesh Parts. Re-texturage Tripo. Hunyuan Part. Meshy. Pixal3D, parce qu'il demande un GPU Cloud.

### Étape 5 — Assembler

0 crédit. Les couches partent du corps, donc elles sont déjà à la bonne place. On nomme les pièces, on règle l'ordre des couches, on compte les sommets qui traversent au repos. La voie A n'avait pas d'étape d'assemblage séparée pour cette raison. Des GLB Tripo séparés, eux, n'ont ni la même taille ni la même pose (`auto_size`, et le test raté).

### Étape 6 — Rigger

0 crédit Comfy. CPU Blender.

1. Os placés depuis les repères de `autorig.py`. Noms à figer (le handoff propose les noms Mixamo, plus les twists et `cape_k.j`).
2. Poids du corps (heat à ×10).
3. Transfert des poids du corps vers chaque vêtement. On retire les os qui ne doivent pas tirer (le bras ne tire pas le bas du t-shirt).
4. Accessoire rigide : un os. Cape ou jupe : chaînes, plus des capsules de collision. `autorig.py` ne le fait pas : la cape suivrait les jambes.
5. Passe sur les sommets à poids nul.
6. Banc de poses. Le script G*BOY existe ; il lit des noms `GBOY_*`.

Export GLB, 4 influences, Y vers le haut. Atlas, KTX2, Meshopt et LOD sont souhaités et **pas encore faits** sur G*BOY. 0 crédit, mais du travail Blender.

`TripoRigNode` (≈ 53 credits estimated) reste un secours si un jour on n'a qu'un seul mesh et pas de cape. Ce n'est pas le rig de ce pipeline.

---

## 7. Prix par personnage

N = nombre de vêtements + nombre d'accessoires. Les planches Pro sont comptées à la mesure G*BOY, ≈ 38 credits estimated. La référence detailed est le chiffre mesuré, ≈ 127 credits estimated.

**Intention complète** (planche d'ensemble + planche du corps + une planche par élément + référence detailed + Blender) :

≈ 38 × (2 + N) + 127 credits estimated

| Personnage | N | Total |
|---|---|---|
| G*BOY-like : t-shirt, short, chaussettes, baskets, capuche, cape | 6 | ≈ 431 credits estimated |
| Trois éléments | 3 | ≈ 317 credits estimated |
| Corps seul, sans couche | 0 | ≈ 203 credits estimated |

Le plafond de 400 cité dans le handoff est un choix de JD. À N = 6, l'intention complète le dépasse. Réduire les planches, ou ne passer en detailed qu'après un standard raté, le fait redescendre.

**Si la texture du Tripo suffit** et que les planches d'éléments ne servent qu'en cas de couleur fausse : une planche d'ensemble (≈ 38 credits estimated) + référence detailed (≈ 127 credits estimated) = ≈ 165 credits estimated, puis Blender. Les planches d'éléments deviennent un supplément de ≈ 38 credits estimated chacune. C'est moins fidèle à la phrase « une planche par élément ». C'est le prix plancher utile.

**Voie A réelle de G*BOY**, pour comparaison : ≈ 556 credits estimated (13 planches, pas une par élément, et un Tripo une vue). La géométrie était le script en dur.

**Voie B réelle** : 780,7 crédits dépensés, dont 348,15 utiles. Elle ne donne pas des couches creuses.

Aucun de ces totaux n'inclut le coût d'une machine pour le ComfyUI sans écran ni pour Blender. Sur l'autorig seul, Modal a été mesuré sous un centime par personnage (`SPEC_BLENDER.md`). La chaîne complète de G*BOY n'a pas de devis d'hébergement. **Hypothèse** : quelques minutes de CPU, 0 crédit Comfy.

---

## 8. Comment un visiteur paie, sans abonnement

**Fait.**

- Partner Nodes dans un ComfyUI local ou sans écran : crédits du compte, clé dans `extra_data.api_key_comfy_org`. Pas d'abonnement. Bender l'a fait les 10 et 11.11. La doc le dit (liens au §2).
- Lancer le graphe sur `cloud.comfy.org` : abonnement payant. 402 mesuré le 10.11. La doc Cloud v1 le redit.
- Router, catalogue du studio au 15.11 (`src/lib/router/catalog.ts`) : GPT Image 2, Qwen Image, Seedream, Nano Banana 2.1, et `stability/stable-point-aware-3d` à 8,44 crédits. Pas Tripo, pas Rodin, pas Meshy, pas Hunyuan 3.x, pas `GeminiImage2Node` Pro.
- Le handoff (11.11) dit que Nano Banana Pro était sur le Router sous l'id `gemini-3-pro-image`, d'après un relevé U*TTU, et que Bender ne l'a pas revérifié. `REPORT_executor.md` (15.11 au matin) répète `vertexai/gemini-3-pro-image`. Ce id n'est pas dans `catalog.ts` aujourd'hui. **À revérifier avant de promettre la planche Pro sur le Router.** En attendant, la planche Pro passe par le ComfyUI sans écran, avec la clé du visiteur.
- Les modèles ouverts (Pixal3D, Hunyuan 2, Qwen local, UniRig) demandent un GPU. Ce n'est pas le parcours « clé Comfy, sans abonnement », sauf si le studio héberge ce GPU lui-même. Ce n'est pas décidé ici.

La clé ne s'écrit pas dans les graphes, ni dans un journal. Le studio l'injecte au moment du `POST /prompt`.

---

## 9. Risques

1. **Le script de couches générique n'existe pas.** Sans lui, les graphes Comfy donnent des images et un GLB solide. Ils ne donnent pas un personnage en pièces. C'est le vrai trou.

2. **Planche libre instable.** Nano Banana Pro est mesuré sur un rendu argile, pas sur un dessin unique. Le tour de l'étape 1 peut bouger une cape ou une oreille. On le regarde avant de payer la 3D.

3. **Gauche / droite.** Bender : dans `image_left`, le sujet regarde vers la gauche de l'image. La doc de `TripoImageToMultiviewNode` dit « left-side view » sans cette phrase. Un essai à ≈ 21 credits estimated tranche ça. Un miroir faux fait une 3D tordue.

4. **Couleurs proches.** Le masque par couleur a marché sur G*BOY (cape rouge, t-shirt moutarde). Un personnage tout noir demandera le masque de la planche, pas la couleur du Tripo.

5. **Corps habillé pris pour le corps.** Si on ne fait que le Tripo du personnage habillé, la surface est le vêtement. La couche doit naître d'un corps en dessous, pas de ce solide. D'où la planche du corps, et le Skin à l'intérieur de la référence.

6. **Badges faux ou en retard.** Rodin l'a déjà fait. Les devis du 15.11 peuvent diverger d'un débit réel (la planche Pro : 34 au badge, 38 mesuré). On affiche le prix haut, on lit le solde avant et après, on ne relance pas tout seul.

7. **Plafond.** ≈ 431 credits estimated pour six éléments dépasse 400. C'est à JD de fixer le plafond ou le nombre de planches.

8. **Territoire et GPU.** Les poids ouverts Hunyuan 3D sont marqués inutilisables dans l'UE par le studio. On ne les propose pas au visiteur comme raccourci.

9. **Yeux et pose.** Bras collés au corps : mains soudées. Yeux bombés sur une vue unique et sur Rodin. La planche en A et le contrôle des yeux restent dans Blender.

10. **Le rig automatique actuel mange la cape.** `autorig.py` et UniRig peignent la cape sur les jambes. Il faut les chaînes, qui ne sont pas encore génériques.

---

## 10. Quoi tester en premier, après l'accord de JD

Rien de cette liste n'a été lancé pour l'audit. On s'arrête après chaque ligne et on regarde.

**Essai 1 — vues Tripo, sans 3D.** Graphe 02 sur l'image du personnage. ≈ 21 credits estimated. On regarde : le style tient-il, la gauche est-elle la bonne, les bras sont-ils décollés. Si c'est faux, on n'enchaîne pas.

**Essai 2 — une référence standard.** Graphe 05, seulement si l'essai 1 est bon. ≈ 63 credits estimated. Cumul ≈ 84 credits estimated. Ensuite, dans Blender, à 0 crédit : est-ce qu'un masque et un décalage sortent **un** t-shirt creux, posé sur un corps. C'est la question ouverte. Si le t-shirt est encore un bloc, on arrête. On ne « répare » pas en rachetant un Tripo par pièce.

**Essai 3, seulement si JD veut d'abord le style du dessin.** Graphe 01, une planche, pas de 3D. ≈ 34 credits estimated au badge, à confirmer par le solde. On compare à l'essai 1.

**Sondes encore moins chères, non mesurées sur un personnage.** Une image Router, pour voir si une planche ortho bon marché existe, avant Pro :

- GPT Image 2, qualité basse : ≈ 1,5 credits estimated (chiffre facturé dans le catalogue studio).
- Qwen Image Edit : ≈ 10 credits estimated (badge Partner).
- Seedream 5.5 : ≈ 11 credits estimated par image (badge).
- Nano Banana 2.1 : ≈ 15 credits estimated par image (badge).

Aucune de ces quatre n'a la mesure de recalage de Pro. On n'en lance qu'une, on compare, on jette les autres.

**On ne lance pas, tant que l'essai 2 n'a pas répondu :**

- Tripo detailed, ≈ 127 credits estimated.
- Les planches d'éléments, ≈ 38 credits estimated chacune.
- Rodin, 158 à 317.
- Smart Segment, ≈ 117 credits estimated.
- Complete Mesh Parts, ≈ 106 credits estimated.
- Tripo P2, ≈ 232 credits estimated.
- Hunyuan Part, 127.
- Meshy, 362.
- Un Tripo par vêtement. Le test raté a déjà montré le bloc.

Detailed et les planches d'éléments viennent après, si le t-shirt creux de l'essai 2 existe. Pour six éléments, le palier d'après serait : detailed à la place du standard (+ environ 64 crédits) et six planches (≈ 228 credits estimated). On ne les additionne pas dans le premier oui.

---

## 11. Graphes livrés

Tous au format API. Pas de clé. Retirer `_note` avant un `POST /prompt`. Les `{{...}}` sont à remplir par le studio.

| Fichier | Rôle | Prix à annoncer |
|---|---|---|
| `graphs/01_turnaround_nano_banana_pro.json` | Planche 4 vues, style du dessin | ≈ 34 credits estimated (badge) ; ≈ 38 credits estimated si le débit rejoint la mesure G*BOY |
| `graphs/02_tripo_image_to_multiview.json` | 4 vues Tripo séparées | ≈ 21 credits estimated |
| `graphs/03_body_sheet.json` | Planche du corps, mannequin-corps visible | ≈ 38 credits estimated |
| `graphs/04_element_sheet_on_body.json` | Une planche d'élément, corps gardé, calée sur l'argile | ≈ 38 credits estimated |
| `graphs/05_tripo_multiview_reference_standard.json` | Référence 3D du tout, standard | ≈ 63 credits estimated |
| `graphs/06_tripo_multiview_reference_detailed.json` | Même référence, qualité mesurée sur G*BOY | ≈ 127 credits estimated |

Il n'y a pas de graphe d'assemblage ni de rig : ces étapes sont du Blender, à 0 crédit, et le script générique reste à écrire. Il n'y a pas de graphe « vêtement seul vers Tripo ».

---

## 12. Sources

Fichiers lus dans ce dépôt :

- `docs/ragdollz/audit-inputs/INTENT_JD.md`
- `docs/ragdollz/audit-inputs/ragdollz_handoff.md`
- `docs/ragdollz/audit-inputs/bender_scripts/NOTES.md`, `build_pieces.py`, `rig_pieces.py`, `gen3d.py`
- `docs/ragdollz/audit-inputs/comfy/` (graphes 01 à 07 et README)
- `docs/ragdollz/audit-inputs/autorig/SPEC_BLENDER.md`, `autorig.py`
- `docs/ragdollz/audit-inputs/guide_personnage_rigge.md`, les notes de méthode des studios dans le même dossier, `proposition_uttu.md`
- `docs/ragdollz/audit-inputs/failed_test/REPORT_executor.md` et `contact_sheet_preview.jpg`
- `src/lib/router/catalog.ts`, `src/lib/router/nov15.ts`, `src/lib/open-weights.ts`, `docs/DECISIONS.md` (feuille personnage, 7.10.2026)

Docs et dépôts :

- https://docs.comfy.org/development/comfyui-server/api-key-integration
- https://docs.comfy.org/interface/credits
- https://docs.comfy.org/development/cloud/overview
- https://docs.comfy.org/built-in-nodes/TripoImageToMultiviewNode
- https://github.com/Comfy-Org/workflow_templates
- https://github.com/VAST-AI-Research/UniRig
- https://github.com/PozzettiAndrea/ComfyUI-UniRig
- https://github.com/kijai/ComfyUI-Hunyuan3DWrapper
- https://github.com/jtydhr88/ComfyUI-qwenmultiangle
- https://arxiv.org/html/2607.23189

Devis `estimate_credits` du 15.11.2026, 0 crédit débité : templates `api_tripo3_1_multiview_to_model`, `api_tripo_p1_mv_to_model`, `api_tripo_p2_multiview_to_model`, `api_hunyuan3d_image_to_model`, `api_hunyuan3d_part`, `api_meshy7_1_image_to_model`, `3d_pixal3d_multi_views`, `3d_hunyuan3d_multiview_to_model`, `template_qwen_multiangle.app`, `templates-character_sheet`, `api_google_nano_banana_create_turnaround_sheet`, plus les petits graphes des nœuds cités au §5.
