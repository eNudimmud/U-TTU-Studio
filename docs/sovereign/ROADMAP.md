# V1 · Du texte libre au rendu

## Direction présentée en maquette le 27 décembre 2026

Une image occupe le centre. En dessous, un champ libre et une action principale. **+** ouvre les outils de l’espace. **Exemples** permet d’observer un cadrage ou un geste avant de l’ajouter au texte. L’icône en haut à droite ouvre les réglages. Le résultat remplace l’illustration, sans recadrage.

## Captures de la branche

![Cinéma à 1280 px, avec un exemple issu des images du dépôt et le champ libre](screens/1280.jpg)

| Espace | Téléphone · 390 px | Ordinateur · 1280 px | État sur la PR |
| --- | --- | --- | --- |
| Cinéma | [Voir](screens/390.jpg) | [Voir](screens/1280.jpg) | Création FLUX 3.1 en essai local, paiement après confirmation |
| Anime | [Voir](screens/anime-mobile.jpg) | [Voir](screens/anime.jpg) | Préparation et copie du texte |
| 3D | [Voir](screens/3d-mobile.jpg) | [Voir](screens/3d.jpg) | Préparation et copie du texte |
| Retouche de Cinéma | [Voir](screens/retouche-mobile.jpg) | [Voir](screens/retouche.jpg) | Pinceau et export du masque locaux, envoi BFL en essai |

[Paysage](screens/844.jpg) · [Tablette](screens/1024.jpg) · [Outils](screens/outils.jpg) · [Optique](screens/library.jpg) · [Réglages](screens/settings.jpg) · [Hermes](screens/guide.jpg)

Les images proviennent du dépôt. Les [tests du parcours](../../e2e/sovereign.spec.ts) utilisent une réponse simulée de BFL. Le studio démarre sans référence imposée, garde les brouillons séparés et vérifie l’envoi avant la dépense. En retouche, seule une photo choisie par l’utilisateur peut être transmise. Le masque délimite la modification et la photo entière reste visible du fournisseur.

## Ordre des travaux

1. **Sur la PR** · [Vérifier l’interface](https://u-ttu-studio-git-docs-sov-5440be-jean-daniels-projects-f48ba4e8.vercel.app/) et les [outils retenus](OUTILS.md). Le guide couvre l’installation locale et la découverte des outils BFL dans Hermes. Aucun service Comfy dans le parcours.
2. **Premier essai réel** · Après autorisation du coût, lancer une image FLUX 3.1 Fast de 1 MP sur une installation privée. Vérifier le PNG et le débit. Demander un accord distinct pour l’essai de retouche. Aucune fusion automatique.
3. **Calcul local** · Évaluer Animagine 4 puis TRELLIS.2 sur du matériel compatible après contrôle des licences.
4. **Vidéo et 3D** · Rester dans la [sélection V1](../../registry/README.md). Priorité à Kling 3.0 Omni et 4.0, puis 4.5 selon l’accès bêta. Confirmer séparément le brouillon et le rendu final. Vérifier les entrées des fournisseurs 3D.

La passerelle [WORLDS et vidéo vers 3D](ARCHITECTURE.md#labo-worlds--vidéo-vers-3d) reste une piste de laboratoire. Seul le contrat des médias est anticipé. Aucun espace, service ou moteur de jeu supplémentaire dans la V1.

[Point de reprise](CHECKPOINT.json) · [Veille limitée](UPDATE_STRATEGY.md)
