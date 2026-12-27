# V1 · Choisir l’outil et le modèle

## Maquette révisée du 27 décembre 2026

La première vue propose des actions. Le studio s’ouvre sans image d’exemple ni texte imposé. Le sélecteur à côté du texte identifie le modèle et sa variante, le format et le coût estimé quand il est connu. Un modèle non raccordé est indiqué avant toute saisie. Le panneau de réglages conserve la configuration avancée.

## Captures du studio

![Cinéma sur la prévisualisation hébergée à 1280 px](screens/1280.jpg)

| Parcours | Téléphone · 390 px | Ordinateur · 1280 px | Fonction |
| --- | --- | --- | --- |
| Cinéma | [Voir](screens/390.jpg) | [Voir](screens/1280.jpg) | Choix de l’outil, du modèle et du format |
| Image avec clé simulée | [Voir](screens/connecte-mobile.jpg) | [Voir](screens/connecte.jpg) | Création FLUX 3.1 après confirmation |
| Retouche avec clé simulée | [Voir](screens/retouche-mobile.jpg) | [Voir](screens/retouche.jpg) | Zone peinte ou photo entière |
| Anime | [Voir](screens/anime-mobile.jpg) | [Voir](screens/anime.jpg) | Dessin et vidéo en brouillon, palette et recadrage locaux |
| 3D | [Voir](screens/3d-mobile.jpg) | [Voir](screens/3d.jpg) | Objet en brouillon, planche de vues et recadrage locaux |
| Style | [Voir](screens/outils.jpg) | [Voir](screens/library.jpg) | Choix explicites à ajouter au texte |

**Sans clé, dans le navigateur** · [Recadrer](screens/recadrage.jpg) · [Extraire les couleurs](screens/palette.jpg) · [Assembler des vues](screens/vues.jpg)

[Paysage](screens/844.jpg) · [Tablette](screens/1024.jpg) · [Réglages](screens/settings.jpg) · [Hermes](screens/guide.jpg)

Les captures des outils locaux utilisent des fichiers du dépôt sélectionnés au cours du test. Les [parcours automatisés](../../e2e/sovereign.spec.ts) vérifient les fichiers PNG téléchargés, les dimensions, la séparation des outils et l’absence d’envoi externe. Le fournisseur est simulé pour le contrôle du paiement et de la retouche. Après confirmation, BFL reçoit la photo de travail entière et le masque éventuel.

## Ordre des travaux

1. **Sur la PR** · [Vérifier l’interface](https://u-ttu-studio-git-docs-sov-5440be-jean-daniels-projects-f48ba4e8.vercel.app/) et les [outils retenus](OUTILS.md). Le guide couvre l’installation locale et la découverte des outils BFL dans Hermes. Aucun service Comfy dans le parcours.
2. **Premier essai réel** · Après autorisation du coût, lancer une image FLUX 3.1 Fast de 1 MP sur une installation privée. Vérifier le PNG et le débit. Demander un accord distinct pour l’essai de retouche. Aucune fusion automatique.
3. **Calcul local** · Évaluer Animagine 4 puis TRELLIS.2 sur du matériel compatible après contrôle des licences.
4. **Vidéo et 3D** · Rester dans la [sélection V1](../../registry/README.md). Priorité à Kling 3.0 Omni et 4.0, puis 4.5 selon l’accès bêta. Confirmer séparément le brouillon et le rendu final. Vérifier les entrées des fournisseurs 3D.

La passerelle [WORLDS et vidéo vers 3D](ARCHITECTURE.md#labo-worlds--vidéo-vers-3d) reste une piste de laboratoire. Seul le contrat des médias est anticipé. Aucun espace, service ou moteur de jeu supplémentaire dans la V1.

[Point de reprise](CHECKPOINT.json) · [Veille limitée](UPDATE_STRATEGY.md)
