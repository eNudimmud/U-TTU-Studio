# « Personnage animé » : volet technique Blender (Bender, 10.11.2026)

Légende : **[M]** = mesuré ici (Blender 5.3.0 headless, CPU seul, machine partagée) · **[P]** = prix ou affirmation publiés (source en lien) · **[NV]** = non vérifié.

## 1. Pipeline `autorig.py` (aucun GPU, aucun appel payant)
Commande : `blender -b -P autorig.py -- in.glb out/ --tris 30000 --lowpoly remesh --height 1.1`.

Tests : Cesium Man (CC‑BY 4.0, subdivisé à 1,79 M tris, tourné à 90/0/135°, ×37) et hood_kid (1,25 M tris, couleurs bakées, −90°, ×0,01).

Temps par étape, 8 cœurs **[M]** :

| Étape | Cesium | hood_kid |
|---|---|---|
| Import GLB | 3,4 s | 2,1 s |
| Normalisation (axes PCA, haut, face, échelle, pieds à z=0) | 0,3 s | 0,2 s |
| Nettoyage (fusion, îlots flottants) | 7,6 s | 5,1 s |
| Repères (entrejambe, cou, épaules, coudes, poignets…) | 2,0 s | 2,4 s |
| Remesh voxel puis décimation à 30 k tris | 1,6 s | 3,0 s |
| UV et bake de la couleur 2048² (Cycles CPU) | 3,5 s | 3,3 s |
| Skinning | 0,5 s (heat direct) | 3,6 s (heat direct échoue → proxy voxel) |
| Armature, 3 animations, export GLB+FBX, ragdoll, passes depth/edges | 1,0 s | 1,0 s |
| Rendus de preuve | 1,4 s | 1,6 s |

Totaux **[M]** (à 2 et 4 cœurs, lancés avec `--noproof`, donc sans les rendus de preuve) :

| Configuration | Cesium | hood_kid |
|---|---|---|
| 8 cœurs | 21,2 s | 22,5 s |
| 4 cœurs | 22,6 s | 22,6 s |
| 2 cœurs | 28,0 s | 26,4 s |

- Démarrage de Blender : 0,5 s **[M]**.
- Pic de RAM : 3,1 Go **[M]**, donc il faut une instance de 4 Go.
- Le mode `decimate` (garde les UV d'origine) est plus lent : 39,4 s et 29,9 s **[M]**, dont 21,4 s de décimation pour Cesium. Il est aussi moins fiable au skinning. Le remesh+bake est donc le mode par défaut.

## 2. Contenu de l'asset livré [M]
- **character_rigged.glb** : environ 1,7 à 2,1 Mo, 30 k tris, 1 texture JPEG. Validateur Khronos : 0 erreur, 1 avertissement (`NODE_SKINNED_MESH_NON_ROOT`). Ré-import vérifié : 22 os, 3 actions.
- **character_rigged.fbx** : 3,0 à 4,7 Mo, texture embarquée, 22 os et 3 prises.
- **Animations**, à 30 i/s : `Idle` (60 images), `Walk` (32, en boucle), `Wave` (48).
- **Os** (noms Mixamo sans préfixe, plus une table de correspondance VRM dans skeleton.json) : Hips, Spine, Spine1, Spine2, Neck, Head ; puis, à gauche et à droite : Shoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot, ToeBase. Total : 22.
- **ragdoll.json** :
  - 16 corps : capsules (rayon et demi‑hauteur), avec la masse répartie par volume ;
  - articulations sphériques (limite de cône) ou à charnière (axe et bornes), prévues pour `JointData` de Rapier ;
  - les coordonnées sont en Z‑up Blender, à convertir côté JS.
- **Passes** : depth et edges en PNG 512², vue de face orthographique.
- **Fichiers annexes** : skeleton.json (articulations, diagnostics, méthode de skinning), report.json (temps et RAM par étape) et proof_contact_sheet.png.

## 3. Trois façons d'exécuter

| | A. Worker Blender hébergé (ce pipeline) | B. Rig via Comfy (Tripo) | C. Auto‑rig dans le navigateur |
|---|---|---|---|
| Disponibilité | Oui, testé **[M]** | TripoRigNode et TripoRetargetNode présents sur Comfy Cloud. Pas de UniRig, Puppeteer ou MIA, ni de modèle « rig » **[M, lecture seule]** | Mesh2Motion (code MIT, rigs CC0, three.js), mais il faut placer le squelette à la main **[P/NV]** |
| Durée par personnage | Environ 27 s sur 2 vCPU **[M]**, plus le démarrage à froid **[NV]** | Non mesurée (aucun job lancé, 0 crédit) | Non mesurée |
| Coût par personnage | Voir le détail ci‑dessous | Rig 53 crédits, plus 21 crédits par animation reciblée. Pour idle, walk et wave : environ 116 crédits, soit environ 0,55 $ (1 $ = 211 crédits) **[P, d'après estimate_credits]** | 0 $ |
| Limites | Bipèdes seulement ; voir §5 | Tripo v1.0 : bipède seulement ; la spec mixamo exclut les 116 presets Tripo. Meshy n'accepte que les modèles générés par Meshy **[P]** | Aucune détection automatique des repères ; mobile lent |

Détail du coût de l'option A : prix publié × 30 s mesurées, sur 2 vCPU et 4 Go.

| Hébergeur | Coût par personnage | Conditions |
|---|---|---|
| Modal **[P]** | 0,0007 $ | 0,0020 $ avec les 60 s de keep‑alive facturées |
| Cloud Run jobs **[P]** | 0,0026 $ | Minimum facturé d'1 min |
| Fly perf‑2x **[P]** | 0,0009 $ | Région Francfort |
| Runpod **[P/NV]** | Environ 0,0005 $ | Tarif tiré d'un exemple de la doc |
| Hetzner CCX13 **[P]** | — | 36,99 €/mois, que la machine travaille ou non |

Image du worker **[M]** :
- l'archive de Blender 5.3 pèse 1,31 Go décompressée, 533 Mo en gzip ;
- la version allégée (sans les bibliothèques GPU d'OIDN) pèse 1,20 Go, 504 Mo en gzip ; elle démarre et importe bpy, vérifié ;
- il faut ajouter une image de base Debian slim et les bibliothèques X/GL **[NV]**.

## 4. Recommandation
1. **V1 : option A.** Le studio sur Vercel poste le GLB dans une file ; un worker Blender sur Modal (ou un job Cloud Run) le traite et renvoie le GLB, le FBX et ragdoll.json vers le stockage. Le navigateur affiche ensuite l'aperçu walk, wave et ragdoll en three.js + Rapier. Le coût est inférieur à 0,01 $ par personnage **[P×M]**, ce qui permet de ne pas afficher de devis payant.
2. **Option « qualité » : B, Tripo**, avec un devis d'environ 116 crédits affiché avant tout lancement. Elle n'est utile que si A échoue et que JD a rechargé ses crédits.
3. **C** : seulement en secours manuel (placement des os à la main), pas pour la V1.

## 5. Limites connues [M]
- **Capes et jupes** : elles suivent les jambes et les bras et s'étirent. Il faudrait les pondérer sur le Spine ou les simuler comme du tissu.
- **Mains** : pas de doigts ; le bras levé du Wave traverse la capuche.
- **Orientation de face** : confiance faible sur des pieds symétriques (0,17 à 0,37). Il faut un bouton « tourner de 180° ».
- **Poses difficiles** : bras collés au torse, quadrupèdes et poses non A/T ne sont pas gérés (le pipeline suppose un humanoïde debout).
- **Skinning** : le heat direct de Blender échoue silencieusement à l'échelle d'environ 1 m, d'où le contournement à 10/H, puis le proxy voxel, puis la distance inverse. La méthode utilisée est journalisée.
- **Marche** : pas d'ancrage des pieds (léger glissement).
- **Mode remesh** : il perd les arêtes vives fines (texture rebakée en 2048).
- **Démarrage à froid** : non mesuré, car aucun déploiement n'a été fait (aucune dépense).

Sources [P] :
- Modal : https://modal.com/pricing
- Cloud Run : https://cloud.google.com/run/pricing
- Fly : https://fly.io/pricing/
- Runpod : https://docs.runpod.io/serverless/pricing
- Hetzner : https://www.hetzner.com/cloud/general-purpose/
- Crédits Comfy : https://support.comfy.org/articles/5846341390-how-credits-work-in-comfy
- Mesh2Motion : https://github.com/Mesh2Motion/mesh2motion-app
- UniRig (MIT, GPU, absent du Cloud) : https://github.com/VAST-AI-Research/UniRig
- Make‑It‑Animatable (MIT) : https://github.com/jasongzy/Make-It-Animatable
- Puppeteer (Apache‑2.0) : https://github.com/Seed3D/Puppeteer
- RigAnything (non commercial) : https://github.com/Isabella98Liu/RigAnything
- Hunyuan3D‑Omni : contrôle de pose à la génération, sans rig ni skinning ; licence Tencent qui exclut l'UE et le Royaume‑Uni ; https://github.com/Tencent-Hunyuan/Hunyuan3D-Omni
