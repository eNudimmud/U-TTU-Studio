# V1 · De la référence au premier rendu

## Maquette proposée le 26 décembre 2026

En haut, le choix CINÉMA, ANIME ou 3D et le guide de connexion restent accessibles.

| Promptothèque | Plan de travail | Réglages |
| --- | --- | --- |
| Rechercher un cadrage ou un style | Voir la référence puis le résultat | Choisir un modèle et consulter sa fiche |
| Ajouter la suggestion | Écrire et corriger le prompt | Choisir Fast ou Quality et le format |
| Retrouver les exemples | Télécharger l’image | Vérifier l’envoi et confirmer le prix estimé |

Sur téléphone, garder le prompt et le lancement à portée de main. Une référence doit toujours se distinguer d’un rendu reçu.

## Écran livré sur la branche

![CINÉMA avec la promptothèque, l’exemple de plan et le panneau de génération](screens/1280.jpg)

[Mobile](screens/390.jpg) · [Paysage](screens/844.jpg) · [Tablette](screens/1024.jpg) · [Installation](screens/guide.jpg) · [ANIME](screens/anime.jpg) · [3D](screens/3d.jpg)

Les illustrations viennent des ressources du dépôt. La [suite automatisée](https://github.com/eNudimmud/U-TTU-Studio/actions/runs/52014351603) vérifie la confirmation, l’envoi unique, le téléchargement et le refus de paiement avec un double du fournisseur. L’essai réel reste à autoriser.

## Ordre de livraison

1. **Livré sur la PR, premier plan sans Comfy.** Seuls le studio local, le panneau unique, la promptothèque et l’API BFL entrent dans le parcours. Guide clé directe et option Hermes MCP. Le chemin jusqu’au téléchargement est couvert avec des réponses simulées, y compris la clé absente et le refus sans relance payante.
2. **Valider une image réelle** avec budget explicite. Vérifier la sortie et le débit BFL. Tant que cet essai manque, indiquer le statut expérimental. Aucune fusion automatique.
3. **Ouvrir le calcul local.** Essayer Animagine 4 hors ligne après installation des poids. Vérifier le matériel et la licence. Appliquer la même méthode à TRELLIS.2 en 3D.
4. **Étendre le même panneau.** Priorité vidéo à Kling Omni 3.0 et 4.0 puis 4.5 selon l’accès bêta. Évaluer ensuite les couples brouillon/final et les voies cloud 3D de la [sélection figée](../../registry/README.md). Garder le modèle et le coût visibles à chaque étape.

[État constaté](CHECKPOINT.json) · [Veille limitée](UPDATE_STRATEGY.md)
