# Techniques des studios AAA vs notre pipeline G*BOY

*Recherche du 11 novembre 2026. But : confirmer ce qui est déjà bon, et savoir quoi ajouter ou changer pour un pipeline de qualité et optimisé.*

**Notre pipeline actuel :** planche DA 4 vues → Tripo v3.1 multi-vues (127 cr) → Smart Segment (~116) + Complete Mesh Parts (~106) → Blender : nettoyage, décimation à ~110 k tris, bake des normal maps, re-projection de la texture 4K, rig 65 os, chaînes d'os pour la cape → app web Three.js + Rapier. Dépense réelle sur G*BOY : 780,7 cr, dont 316,5 pour le candidat Rodin et 116 de découpe Rodin perdue.

**Ce que G*BOY a montré :** 9 pièces, dont **le corps/la tête et les jambes séparés** (d'où la coupure à la taille). 18 textures WebP (couleur + normale par pièce, 1K-2K), donc 9 matériaux. La cape a 1 793 arêtes ouvertes (une seule face). Le t-shirt tire quand le bras monte.

---

## 1. Ce que font les studios AAA, étape par étape

### Concept et planche (model sheet)
- Planche **orthographique, même échelle sur toutes les vues, pose en A** (bras à 30-45°), bras et jambes décollés du corps. L'épaule reste proche de son repos et se déforme mieux que depuis une pose en T. [Vi3W A-pose vs T-pose](https://vi3w.in/guides/a-pose-vs-t-pose), [Zetta3D](https://zetta3d.ai/kb/rigging-and-animation/t-pose-vs-a-pose)
- Le stylisé AAA (Blizzard / Overwatch) mise sur **silhouette lisible et grandes formes** avant le détail fin. [GDC Vault, The Art of Overwatch](https://www.gdcvault.com/play/1024268/The-Art-of-Overwatch-Evolving), [Cook & Becker, Designing Overwatch](https://www.cookandbecker.com/en/article/378/designing-overwatch.html)
- Chez Riot, le modèle démarre dès la pré-production, **en parallèle des tests de rig et d'animation**. On valide la déformation tôt, pas à la fin. [Riot, Champion Rework Pipeline](https://archive.runeterra.net/na/riot-official/uQhBJ94M)

### Corps de base + couches de vêtements
- Méthode standard : un **corps de base complet et continu**, retopologisé tôt, puis les vêtements par-dessus en couches (Marvelous Designer → ZBrush). [80.lv, Tiefling Rogue](https://80.lv/articles/001agt-tiefling-rogue-from-original-concept-to-3d-character), [80.lv, Grown Up Ellie](https://80.lv/articles/the-making-of-re-imagined-ellie)
- Couches empilées dans un **ordre fixe** (t-shirt couche 1, veste couche 2) pour que l'extérieur reste toujours au-dessus. [80.lv, The Punisher](https://80.lv/articles/the-punisher-clothes-production-retopology-texturing)
- Personnage modulaire : **chaque vêtement est un mesh séparé qui partage le même squelette** que le corps. [Forum Epic, clothing](https://forums.unrealengine.com/t/help-with-clothing/1212814)
- MetaHuman : vêtements construits **sur le corps de référence**, poids transférés depuis le corps, puis cartes de poids peintes. [Epic, Parametric Clothing](https://dev.epicgames.com/documentation/en-us/unreal-engine/creating-parametric-clothing-for-fab), [CLO → MetaHuman](https://support.clo3d.com/hc/en-us/articles/53322960594969-CLO-to-MetaHuman-USD-Garment-Integration-Workflow)

### Retopologie
- Des **boucles d'arêtes aux articulations** (épaule, aisselle, coude, genou) : un anneau avant, un sur et un après le pli. Plus de densité sous l'aisselle. Les pôles vont dans les zones plates. [Polycount, Topology](http://wiki.polycount.com/wiki/Topology), [Polycount, ShoulderTopology](http://wiki.polycount.com/wiki/ShoulderTopology)
- **Aligner la topologie des vêtements sur celle du corps** en dessous. La déformation est identique et rien ne traverse. [80.lv, Stylized Character Tips](https://80.lv/articles/stylized-character-production-tips-and-tricks)

### UV, densité de texels, bake
- **Densité de texels homogène** entre les pièces. Les faces cachées sont supprimées pour libérer de la place UV. [Polycount, Texture Baking](http://wiki.polycount.com/wiki/Texture_Baking), [discussion Polycount](https://polycount.com/discussion/209021/how-do-you-get-small-details-into-textures-normals)
- Bake avec une **cage**, pas une simple distance, pour éviter rayons ratés et coutures. Il faut **la même base tangente (MikkTSpace)** entre le bake et le moteur, et **trianguler avant le bake**. [Polycount, Normal Map Technical Details](http://wiki.polycount.com/wiki/Normal_Map_Technical_Details), [Houdini, Bake Geometry Textures](http://www.sidefx.com/docs/houdini/nodes/cop/bakegeometrytextures-2.0.html)

### Faces cachées sous les vêtements
- On **supprime ou masque le corps sous les vêtements** pour économiser et éviter le *poke-through*. On coupe **en retrait du bord** du vêtement, avec une marge, sinon un trou apparaît quand ça bouge. [half4, Clothing Zone Culling](https://half4.xyz/index.php/2020/10/22/character-clothing-zone-culling/), [Athian, Layered Clothing](https://athiangames.com/docs/dynamic-mesh-occluder/layered-clothing)

### Skinning, os de torsion, correctifs
- MetaHuman : **128 os déformants**, os de torsion, et **os correctifs pilotés par RBF** (14 drivers, 58 os pilotés) plutôt que des blendshapes. Une correction s'applique ainsi au corps **et** aux vêtements. [GDC 2021, Rigging the MetaHumans](https://confpad.io/conferences/gdc-2021/rigging-the-metahumans), [Epic, Maya Pose Editor](https://dev.epicgames.com/documentation/metahuman/maya-pose-editor?lang=), [Deep dive RBF (vidéo)](https://www.youtube.com/watch?v=GiIRmHEhips)
- Le skinning linéaire perd du volume (épaule qui s'écrase, effet « papier de bonbon » en torsion). D'où les os de torsion et les correctifs. Three.js n'a **pas** de dual-quaternion skinning officiel. [three.js PR DQS](https://github.com/mrdoob/three.js/pull/25902), [SIGGRAPH Skinning course](https://skinning.org/direct-methods.pdf)
- **Transfert de poids robuste corps → vêtement** (recherche Epic, SIGGRAPH Asia 2023) : on copie seulement les correspondances sûres et on « inpainte » le reste. Il existe un code Python libre et un add-on Blender. [Projet](https://www.dgp.toronto.edu/~rinat/projects/RobustSkinWeightsTransfer/), [code](https://github.com/rin-23/RobustSkinWeightsTransferCode), [add-on Blender](https://github.com/sentfromspacevr/robust-weight-transfer), [Blender Data Transfer](https://docs.blender.org/manual/en/latest/modeling/modifiers/modify/data_transfer.html)
- Insomniac (Spider-Man) : **auto-rigger modulaire maison** + os + blendshapes, tissu via Marvelous Designer. [Rigging Dojo, Sol Brennan](https://www.riggingdojo.com/2019/01/01/get-to-know-sol-brennan-character-td-at-insomniac-games-marvel-spider-man/), [GDC Vault, Many Faces](https://www.gdcvault.com/play/1025987)

### Tissu : simulation vs chaînes d'os
- Naughty Dog (Uncharted 4) : beaucoup de « faux tissu », avec **déformation par shader, blendshapes correctifs, wrinkle maps et collisions**, plutôt qu'une simulation complète partout. [Naughty Dog Tech Art (PDF)](https://www.realtimerendering.com/advances/other/2016/naughty_dog/NaughtyDog_TechArt_Final.pdf), [Polycount UC4 cloth](https://polycount.com/discussion/162035/uncharted-4-cloth-deformation-technique)
- Unreal : la cape collisionne avec des **capsules (tapered capsules) de l'asset physique**, les mêmes que pour le ragdoll. [Epic, Physics Asset Editor](https://dev.epicgames.com/documentation/en-us/unreal-engine/physics-asset-editor-in-unreal-engine---tools-and-profiles), [Chaos Cloth kinematic collider](https://www.michellemolina3d.com/blog/chaos-cloth-kinematic-collider-in-unreal-engine-55-for-metahuman)

### Budgets et livraison web
- Web : **Meshopt** pour les meshes skinnés, **KTX2/Basis** pour les textures (UASTC pour les normales, ETC1S pour la couleur). Elles restent compressées en mémoire GPU, ce qui compte sur mobile. On ajoute des **LOD** chargés à la demande et on mesure sur l'appareil cible. [Optimize glTF for Three.js](https://www.akshaypachouri.com/blog/threejs-gltf-optimization-draco-ktx2/), [MessyPoly, GLB optimisation](https://www.messypoly.com/learn/optimize-glb-three-js)

---

## 2. Ce qu'on fait déjà comme les AAA ✅

| AAA | Nous | Statut |
|---|---|---|
| Planche multi-vues cohérente | DA 4 vues → Tripo multi-vues | ✅ (résolution source trop faible : 290-415 px de large) |
| Vêtements en pièces séparées, même squelette | 9 pièces, 1 skin de 65 os | ✅ |
| High-poly → low-poly + bake normal map | 2 M → 110 k tris, normales cuites | ✅ (sans cage) |
| Texture unique fidèle | Re-projection de la 4K d'origine | ✅ (bien mieux que le re-texturing Tripo) |
| Chaînes d'os pour pièces souples | Cape en chaînes d'os | ✅ |
| Ragdoll à base de capsules | Rapier, rotules motorisées | ✅ |
| Tests en poses extrêmes | Tests manuels de JD sur téléphone | ⚠️ pas encore automatisés |

## 3. Ce qu'il faut ajouter ou changer (par priorité)

| # | Changement | Coût | Règle |
|---|---|---|---|
| **1** | **Corps en un seul mesh continu.** Fusionner toutes les pièces « peau/combinaison » (tête, torse, bras, jambes), souder, remesh voxel **du corps seul**, puis décimer et cuire depuis le haute définition. Dans le prompt Smart Segment, demander « body (head, torso, arms, legs) as ONE part ». | Gratuit | Supprime la coupure Rayman |
| **2** | **Rig d'abord le corps, puis transfert de poids robuste vers chaque vêtement** (Robust Weight Transfer ou Data Transfer « Nearest Face Interpolated »), normaliser, max 4 influences, lisser. Interdire à l'os du bras d'influencer le bas du t-shirt. | Gratuit | Le t-shirt ne tire plus |
| **3** | **Os de torsion** (haut du bras ×2, avant-bras ×2, cuisse) et **os d'aide à l'épaule/aisselle** pilotés par la rotation du bras (version simple d'un RBF de MetaHuman, calculée dans le JS à chaque frame). | Gratuit | L'épaule garde son volume |
| **4** | **Capsules de collision pour la cape** (dos, omoplates, haut des bras, tête) + limites d'angle par maillon + pas de traversée du plan du dos. Mêmes capsules que le ragdoll Rapier. | Gratuit | La cape arrête de traverser |
| **5** | **Supprimer la peau cachée sous les vêtements** (rayons depuis l'extérieur), **avec une marge** de 1-2 cm en retrait des ourlets. | Gratuit | Moins de tris, plus de poke-through |
| **6** | **Épaisseur ou double face** sur cape, capuche et bords de t-shirt (la cape a 1 793 arêtes ouvertes). | Gratuit | On ne voit plus l'intérieur vide |
| **7** | **Atlas de textures** : 9 matériaux / 18 textures → 1-2 matériaux (atlas 4K couleur + 4K normale), densité de texels homogène, **KTX2** + **Meshopt**. Le GLB passe sous ~4-5 Mo, avec moins de mémoire GPU et moins de draw calls sur mobile. | Gratuit | Plus fluide sur téléphone |
| **8** | **Bake avec cage + MikkTSpace + triangulation avant bake.** | Gratuit | Moins de coutures sur les normales |
| **9** | **LOD** : LOD0 ~60-80 k tris (desktop), LOD1 ~25-30 k (mobile). | Gratuit | Budget mobile |
| **10** | **Banc de poses automatique** (bras levés, croisés, accroupi, à l'envers, tenu par un pied), rendu en planche à chaque build. | Gratuit | Défauts vus avant JD |
| **11** | **Planche « prête pour la 3D »** : pose en A, ≥1 000-2 000 px par vue, vraie vue droite, 3/4, lumière plate. Possible de régénérer la planche en HD (Nano Banana) à partir de la DA, avec validation de JD. | Gratuit si JD dessine, sinon payant (petit coût image) | Moins de détails inventés |
| **12** | **Complete Mesh Parts seulement sur les pièces à zones cachées** (dos sous la cape, cou sous la capuche). Pour le reste, garder la géométrie de la segmentation. | Économise ~106 cr si inutile | Surfaces visibles intactes |
| **13** | **Un générateur à la fois** : Tripo d'abord (127), Rodin (317) seulement en second avis. Ne jamais lancer une découpe avant que le choix soit définitif. | Économise ~430 cr par personnage | Pas de crédits perdus |
| 14 | *(Plus tard)* Vrais correctifs de forme (shape keys pilotés) pour épaules et hanches, wrinkle maps du t-shirt. | Gratuit, plus long | Qualité « héros » |
| 15 | *(Plus tard)* Simulation tissu de la cape (verlet sur GPU ou Rapier) au lieu des chaînes, si les chaînes ne suffisent pas. | Gratuit, coût CPU | Cape plus naturelle |

**À ne pas faire :** re-texturer chaque pièce chez Tripo (43 cr/pièce, textures minuscules), ou relancer la segmentation pour corriger un seul problème qui se règle dans Blender.

## 4. Pipeline cible (version optimisée)

1. Planche prête pour la 3D (pose A, HD, 4-5 vues) → validation.
2. Tripo v3.1 multi-vues (127). Rodin en option (317).
3. Smart Segment (~116) avec un prompt « corps = une pièce ». Complete Mesh Parts (~106) seulement si des zones cachées comptent.
4. Blender (gratuit, worker Modal) : fusion du corps, remesh, peau cachée supprimée avec marge, épaisseur des tissus, décimation, UV atlas, bake avec cage, re-projection 4K.
5. Rig : corps → os de torsion + aide épaule → transfert robuste des poids vers les vêtements → chaînes cape + capsules.
6. Banc de poses automatique, puis export GLB Meshopt + KTX2 + LOD.
7. App ragdoll.

**Coût cible par personnage : 243 à 349 crédits** (~1,15 à 1,65 $), contre 780,7 pour G*BOY.
