# Proposition pour U*TTU : outil « Personnage riggé » dans U*TTU Studio

*Proposition à valider avec JD et U*TTU. Aucun code n'est écrit avant validation du nom et du parcours.*

## En bref
Un outil **autonome** sur la **page de base du studio** (pas dans CAST). Il transforme une planche de personnage en **personnage 3D riggé, en pièces, prêt pour le ragdoll**. C'est le pipeline validé sur G*BOY, avec les corrections apprises (corps d'un seul tenant, poids transférés, collisions de cape).

- **Nom** : à choisir par JD. Pistes : « Personnage 3D riggé », « Rig Studio », « De la planche au pantin ».
- **Workers** :
  - **Génération et découpe** : ComfyUI local, Partner Nodes (Tripo v3.1 multi-vues, Tripo Smart Segment / Complete Mesh Parts, Rodin Gen-2.5 en option), payés avec les crédits Comfy du compte.
  - **Nettoyage, rig et export** : notre **worker Blender auto-rig** hébergé sur **Modal**, en CPU, derrière un endpoint **authentifié**. Gratuit côté crédits Comfy. Le coût Modal reste à confirmer avec JD avant mise en service.
- **Guide intégré** : `guide_personnage_rigge.md`, affiché en panneau d'aide à chaque étape.

## Parcours utilisateur (7 écrans)

| # | Étape | Ce que l'utilisateur fait | Ce qu'il voit | Coût affiché |
|---|---|---|---|---|
| 1 | **Planche** | Dépose une planche 4 vues, ou 4-5 images séparées | Découpage auto des vues (face, gauche, dos, droite, 3/4), contrôle qualité : résolution par vue, pose A ou non, fond, cohérence. Feu vert, orange ou rouge, avec conseils (« bras collés au corps », « vue trop petite : 410 px »). Option « miroiter le profil gauche » si la vue droite manque. | 0 |
| 2 | **Pièces** | Coche ou édite la liste des pièces. Le **corps est verrouillé en une seule pièce** (avec un cadenas et une info-bulle : « évite la coupure à la taille ») | Liste pré-remplie depuis la planche (capuche, cape, t-shirt…) + type de chaque pièce : *suit le corps*, *souple (chaîne)* ou *rigide* | 0 |
| 3 | **Génération** | Choisit le générateur et clique « Générer » | Carte de prix **avant** lancement : Tripo 127 (défaut), Rodin 317, ou les deux. Solde actuel → solde après. Barre de progression, puis aperçu 3D tournant **côte à côte avec la planche**. | 127 / 317 |
| 4 | **Choix** | Choisit un candidat, ou relance (prix affiché) | Comparaison face/profil/dos et gros plan des yeux | 0 |
| 5 | **Découpe** | Valide la découpe | Aperçu éclaté des pièces avec couleurs. Option « compléter les zones cachées » **par pièce**, proposée seulement pour les pièces recouvertes (dos sous la cape). Alerte si la découpe a coupé le corps : refusion auto gratuite. | ~116 (+~106 si compléter) |
| 6 | **Rig et finition** | Clique « Rigger » (gratuit). Options : aplatir les yeux, budget (mobile 30 k / web 110 k / HD) | Étapes en direct : fusion du corps → peau cachée retirée → allègement et bake → rig → poids transférés → cape et collisions. Puis le **banc de poses** : 6 vignettes (bras levés, accroupi, à l'envers, tenu par un pied…) à valider. | 0 |
| 7 | **Résultat** | Joue avec le ragdoll dans la page, télécharge | Ragdoll interactif, poids du fichier, nombre de triangles, boutons : télécharger GLB, ouvrir l'app autonome, envoyer vers CAST (plus tard) | 0 |

## Affichage des coûts (règles)
- Le prix est affiché **avant** chaque action payante, en crédits **et** en dollars (211 cr = 1 $), avec le solde avant et après.
- **Plafond par personnage** réglable (défaut 400 cr). Le studio refuse de lancer une étape qui le dépasse.
- **Rien ne part sans clic explicite** de l'utilisateur. Pas de relance automatique en cas d'échec : on affiche l'échec et le prix de la relance.
- Coût **réel** mesuré (solde avant/après) et enregistré par étape dans l'historique du personnage. Certains badges de prix du Comfy sont faux (Rodin, Hunyuan), donc on affiche le prix **haut**.
- Récap final : « Ce personnage a coûté 243 crédits (1,15 $) ».
- Les étapes Blender/Modal sont marquées « gratuit (crédits) ». Leur coût de calcul est suivi à part une fois validé.

## Garde-fous
- La découpe n'est jamais lancée tant que le candidat n'est pas confirmé. Sur G*BOY, une découpe lancée avant le choix final a perdu 116 cr.
- Le re-texturing par pièce Tripo (43 cr/pièce) n'est **pas proposé** : on re-projette la texture d'origine, gratuitement.
- La DA n'est envoyée qu'aux Partner Nodes choisis, jamais à des démos tierces.
- Le worker Modal est authentifié et ne garde pas les fichiers après la livraison (à confirmer).

## Hors périmètre v1
Simulation tissu complète, correctifs de forme sculptés, animation faciale, envoi direct vers CAST.

## À décider
1. **Nom** de l'outil (JD).
2. Validation du **parcours en 7 écrans** (JD + U*TTU).
3. **Plafond** par défaut (400 cr ?).
4. Coût et **mise en service du worker Modal** : il faut le go de JD, et aucun moyen de paiement n'est ajouté par un agent.
5. Qui fait l'UI (U*TTU) et qui fait le worker Blender (Bender).
