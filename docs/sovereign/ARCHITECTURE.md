# Architecture de la V1

Le navigateur part d’un texte libre. L’utilisateur peut ajouter une suggestion issue des exemples locaux. Le [scénario](../../registry/selection.ts) filtre les [fiches](../../registry/index.ts). La fenêtre de réglages reprend les options de la fiche et calcule l’estimation. Seule une fiche reliée à un adaptateur propose un envoi. Changer d’espace ne déclenche rien.

Le serveur local garde les secrets. Il refuse les requêtes externes et les combinaisons absentes de la fiche. Pour un rendu confirmé, il envoie une fois le texte, les paramètres et, uniquement en retouche, la photo de travail entière avec son masque éventuel à l’API officielle, suit la tâche puis renvoie l’image au navigateur. En cas d’incertitude, vérifier l’historique fournisseur avant une nouvelle commande. Aucune substitution d’outil, de compte ou de prix.

Les deux autres voies sont l’exécution locale des poids ouverts et les outils MCP officiels dans Hermes. Le [guide](../../README.md) distingue l’accès OAuth de l’agent et la clé API directe. Le studio ne dépend ni de l’agent ni d’un compte U*TTU. Le cloud applique les règles et tarifs du fournisseur.

Comfy est retiré de la V1 dès la première livraison. Le code historique et les archives de recherche restent consultables, hors du chemin d’exécution. Aucun effacement des projets de l’utilisateur.

## Labo WORLDS · Vidéo vers 3D

Kling sert à préparer le mouvement, le rythme et les effets visuels. La prise reste une référence. Hermes pourra piloter Blender via MCP et transposer animations, effets et comportements dans Godot en priorité, Unity ou Unreal. Le moteur calculera le jeu en temps réel.

Le [contrat commun](../../registry/media.ts) réutilise le clip ou les images clés déjà extraites, avec l’identifiant de la prise et le temps en millisecondes. Chaque adaptateur déclare ce qu’il accepte. Pour Meshy 7.5, Tripo 3.5 ou TRELLIS.2, vérifier les entrées compatibles avant de transmettre une vue ou une série cohérente. Aucun envoi implicite du clip.

L’export local associe `reference.json` aux seuls fichiers sélectionnés. L’extraction vidéo, les connexions aux moteurs et l’exécution par un agent restent hors V1. [Tests du contrat](../../tests/sovereign-media.test.ts).

[Choix des outils](OUTILS.md) · [Audit historique](AUDIT.md) · [Ordre des travaux](ROADMAP.md)
