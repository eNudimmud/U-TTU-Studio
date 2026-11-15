# Créer un personnage riggé de qualité dans U*TTU Studio
*Le guide court, de zéro au personnage qui bouge*

**L'idée en une phrase :** on génère le personnage en 3D à partir de **plusieurs vues cohérentes** de ta DA, puis on le **découpe en vêtements séparés**, sauf le **corps, qui reste toujours d'un seul tenant**. Ensuite le studio nettoie, allège, rigge et exporte.

> Pourquoi en plusieurs parties ? Un vêtement séparé se plie, se rigge et se corrige indépendamment, sans déformer le reste. Pourquoi le corps en un seul bloc ? Si on coupe le corps (jambes d'un côté, torse de l'autre), on voit une **coupure à la taille façon Rayman** dès que le personnage bouge.

---

## Étape 1 · Préparer ta planche (gratuit, c'est l'étape la plus importante)

Ce que le générateur ne voit pas, il l'invente. Une bonne planche = un bon modèle.

- **4 vues minimum, même échelle, même hauteur** : face, profil gauche, dos, profil droit. Une **vue 3/4** en plus aide beaucoup (seul Rodin l'exploite).
- **Pose neutre en A** : bras écartés du corps à environ 30-45°, jambes légèrement écartées. Les bras ne doivent jamais toucher le torse, sinon le générateur les soude au corps.
- **Vues orthographiques** (pas de perspective), personnage centré, **fond uni** (blanc ou transparent).
- **Bonne résolution** : au moins **1 000 px de haut par personnage**, idéalement 2 000. Sous 800 px, les détails fins (lacets, coutures) sont inventés par la machine.
- **Couleurs plates et lumière neutre** : pas d'ombre portée forte ni de reflet, sinon ils finissent imprimés dans la texture.
- **Visage neutre**, bouche fermée, yeux ouverts.
- **Vérifie la cohérence** : même nœud, même longueur de cape, mêmes couleurs sur toutes les vues. Une incohérence = une pièce bizarre.
- Si une vue manque (par ex. le profil droit), le studio peut miroiter le profil gauche. Ça marche si le personnage est à peu près symétrique.

## Étape 2 · Penser le découpage avant de générer (gratuit)

Écris la liste des pièces que tu veux. Exemple G*BOY :

| Garder en **une seule pièce** | Pièces **séparées** |
|---|---|
| **Corps** : tête + cou + torse + bras + mains + jambes (toute la « peau », ou la combinaison noire) | Capuche, cape, nœud, t-shirt, short, chaussettes, baskets |

Règles simples :
- **Le corps ne se coupe jamais** à la taille, au cou ou aux épaules.
- **Un vêtement = une pièce** s'il doit bouger ou se plier différemment (cape, jupe, capuche).
- **Accessoires rigides** (lunettes, casque, badge) : une pièce à part, attachée à un seul os.
- **Pas trop de pièces** : 6 à 10 suffisent. Chaque pièce en plus coûte du temps et du poids.

## Étape 3 · Générer le modèle 3D (payant, crédits Comfy)

| Option | Crédits | Quand la choisir |
|---|---|---|
| **Tripo v3.1 multi-vues** (géométrie + texture détaillées, PBR) | **127** | **Par défaut.** Fidèle aux couleurs de la DA, yeux plats, texture 4K. |
| Rodin Gen-2.5 Extreme-High | 317 | Détail plus net, utilise aussi la vue 3/4. Yeux parfois bombés à aplatir. |
| Hunyuan3D 3.1 multi-vues | 190 | Troisième avis si les deux premiers ratent. |

Conseil : commence par **Tripo seul (127)**. Ne lance Rodin que si le résultat ne te convient pas. Le studio affiche toujours le prix **avant** de lancer, et le solde **avant/après**.

## Étape 4 · Découper en pièces (payant)

| Opération | Crédits | Utile pour |
|---|---|---|
| **Découpe intelligente** (Tripo Smart Segment) | **~116** | Séparer les vêtements à partir de ta liste de pièces. |
| **Compléter les pièces** (Tripo Complete Mesh Parts) | **~106** | **Seulement** si des zones cachées comptent (le dos sous la cape, le cou sous la capuche). Ça abîme un peu les surfaces visibles : on le garde uniquement pour les pièces qui en ont besoin. |
| Re-texturer une pièce | 43 / pièce | **À éviter** : les textures reviennent toutes petites. Le studio **re-projette gratuitement** la texture 4K d'origine à la place. |

**Le piège du corps :** la découpe automatique sépare souvent les jambes du torse. Le studio **refusionne toujours toutes les pièces « corps » en une seule** avant la suite (gratuit). Vérifie l'aperçu : la taille ne doit montrer aucune ligne.

**Budget typique :** 127 + 116 = **243 crédits** (~1,15 $). Avec compléter : **349** (~1,65 $). 211 crédits = 1 $.

## Étape 5 · Nettoyage et allègement (gratuit, automatique)

Le studio, dans Blender :
1. Refusionne le corps et répare les trous.
2. **Supprime la peau cachée sous les vêtements** (moins de triangles, plus aucune peau qui traverse le t-shirt).
3. Allège : de ~2 millions à **~60-110 k triangles** au total, puis cuit le détail fin dans des *normal maps* pour que ça reste beau.
4. Re-projette la texture 4K d'origine.
5. Ne touche **pas** aux yeux s'ils sont déjà plats et à fleur (tu choisis).

## Étape 6 · Rig (gratuit, automatique)

1. Squelette humanoïde (~65 os) placé sur le corps, avec **os de torsion** aux avant-bras et haut des bras et un **os d'aide à l'épaule**, pour que l'épaule ne s'écrase pas quand le bras monte.
2. Le **corps** est riggé en premier, avec soin.
3. Les **vêtements copient les poids du corps** juste en dessous (transfert de poids). C'est ça qui évite que le t-shirt « tire » quand on lève le bras.
4. Cape, capuche et pièces souples : **chaînes d'os** + **volumes de collision** simples (capsules sur le dos, les épaules et les bras) pour qu'elles ne traversent pas le corps.
5. Tests automatiques en poses extrêmes (bras levés, accroupi, tête en bas) avec captures.

## Étape 7 · Export et app (gratuit)

- Export **GLB** optimisé web : textures compressées, idéalement 1 à 2 matériaux seulement.
- Aperçu ragdoll intégré : attrape-le, secoue-le, tiens-le par un pied.
- Téléchargement du GLB riggé et lien vers l'app ragdoll autonome.

---

## Pièges fréquents

| Problème | Cause | Solution |
|---|---|---|
| Coupure à la taille « Rayman » | Corps découpé en plusieurs pièces | Corps toujours en **une pièce** (refusion auto) |
| Le t-shirt tire quand le bras monte | Poids du vêtement peints à part, pas copiés du corps | Transfert des poids du corps + os de torsion |
| La cape traverse les épaules | Pas de collision | Capsules de collision + limites d'angle sur la chaîne |
| Bras soudés au torse | Bras collés au corps sur la planche | Pose en A sur la planche |
| Détails flous ou inventés | Vues trop petites | ≥ 1 000 px de haut par vue |
| Yeux qui ressortent | Le générateur les bombe | Aplatissement auto (option), à vérifier en gros plan |
| On voit l'intérieur d'un vêtement | Tissu à une seule face | Épaisseur ou rendu double face sur ces pièces |
| Facture qui gonfle | Relances sans réfléchir | Un seul générateur d'abord, prix affiché avant chaque lancement |

**Récap des coûts pour un personnage :** planche 0 · génération 127 · découpe 116 · (compléter 106) · nettoyage, rig, export **0**. Soit **243 à 349 crédits** (~1,15 à 1,65 $).
