# Architecture de la V1

Le navigateur assemble un prompt à partir des ressources locales. Le [scénario](../../registry/selection.ts) filtre les [fiches](../../registry/index.ts). Le panneau commun dessine les réglages fournis par la fiche et calcule l’estimation. Seule une fiche reliée à un adaptateur propose un envoi. Changer d’espace ne déclenche rien.

Le serveur local garde les secrets. Il refuse les requêtes externes et les combinaisons absentes de la fiche. Pour un rendu confirmé, il envoie une fois le texte et les paramètres à l’API officielle, suit la tâche puis renvoie l’image au navigateur. En cas d’incertitude, vérifier l’historique fournisseur avant une nouvelle commande. Aucune substitution d’outil, de compte ou de prix.

Les deux autres voies sont l’exécution locale des poids ouverts et les outils MCP officiels dans Hermes. Le [guide](../../README.md) distingue l’accès OAuth de l’agent et la clé API directe. Le studio ne dépend ni de l’agent ni d’un compte U*TTU. Le cloud applique les règles et tarifs du fournisseur.

Comfy est retiré de la V1 dès la première livraison. Le code historique et les archives de recherche restent consultables, hors du chemin d’exécution. Aucun effacement des projets de l’utilisateur.

[Audit historique](AUDIT.md) · [Ordre des travaux](ROADMAP.md)
