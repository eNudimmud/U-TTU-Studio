# U*TTU Studio

**CINÉMA · ANIME · 3D** — un atelier gratuit à installer chez soi. Choisis ton outil, puis le modèle si la tâche en utilise un. Aucun compte U*TTU, aucun abonnement au studio. Le calcul cloud se règle directement chez le fournisseur.

[Ouvrir la prévisualisation de la PR](https://u-ttu-studio-git-docs-sov-5440be-jean-daniels-projects-f48ba4e8.vercel.app/) pour préparer le texte, tester le pinceau et exporter des images localement. Vercel peut demander une connexion. Le rendu nécessite une installation locale.

## Utiliser le studio sans clé

- **Recadrer** est disponible dans les trois espaces. Choisis une image, règle le format et le zoom, puis déplace l’image au doigt, à la souris ou avec les flèches. Vérifie les dimensions et exporte le PNG.
- **Anime → Palette** extrait jusqu’à cinq couleurs. Copie leurs codes ou télécharge le nuancier.
- **3D → Vues** assemble une planche PNG. Charge la face et au moins une autre vue du même objet. Garde les images originales pour la reconstruction 3D.
- **Cinéma → Retouche** permet de peindre une zone et d’exporter le masque.

Ces opérations restent dans le navigateur. Enregistre ton résultat avant de changer d’outil. Les médias importés ne sont pas enregistrés dans le brouillon.

## Première image avec FLUX

La PR [#433](https://github.com/eNudimmud/U-TTU-Studio/pull/433) porte la V1. Le premier parcours utilise **FLUX 3.1** en API directe. Il reste à valider sur un compte BFL avant de le qualifier en production. Les [autres modèles](registry/README.md) sont des fiches consultables.

1. Installe [Node.js 24](https://nodejs.org/) et Git. Dans un terminal, lance ces commandes.

```sh
git clone --branch docs/sovereign-native-first https://github.com/eNudimmud/U-TTU-Studio.git
cd U-TTU-Studio
npm ci
npm run dev
```

2. Ouvre [le studio local](http://127.0.0.1:3000). Tu peux préparer ton texte sans clé. Pour le rendu, crée une [clé API BFL](https://dashboard.bfl.ai/), puis crée ou complète `.env.local` à la racine. Ajoute `BFL_API_KEY=` suivi de ta clé. Garde ce fichier privé sur ta machine et redémarre `npm run dev`. N’utilise jamais de préfixe `NEXT_PUBLIC_`.
3. Dans **Cinéma → Image**, décris ton plan. Touche **FLUX 3.1 Fast** pour changer le modèle ou choisir Quality. Le format et le prix estimé sont visibles près du texte. **Style** ajoute seulement les indications que tu choisis de valider.
4. Choisis **Créer** puis vérifie le texte, le fournisseur et le [prix estimé](https://bfl.ai/blog/flux-3-1) avant de confirmer une image. Télécharge le PNG avant de quitter. Si l’envoi est incertain, vérifie d’abord ton compte BFL.

## Retoucher une photo

Dans **Cinéma**, ouvre **Retouche**. Choisis une photo, peins la zone à modifier ou sélectionne **Image entière**. Décris le changement. Tu peux exporter le masque sur ta machine sans lancer de rendu. Après confirmation de la retouche, BFL reçoit la **photo de travail entière**, le masque éventuel, le texte et les réglages. Le masque indique où modifier l’image. Il ne cache aucune partie de la photo au fournisseur.

Les modèles marqués **Brouillon uniquement** permettent de préparer et copier le texte. Les descriptions restent séparées par espace et par outil pendant la session. [Écrans et état des fonctions](docs/sovereign/ROADMAP.md) · [Outils par fournisseur](docs/sovereign/OUTILS.md).

Le serveur écoute sur la boucle locale. Ne l’expose pas à Internet. La génération distante ne garantit ni traitement en Europe ni confidentialité absolue. [Conditions techniques](https://docs.bfl.ai/api_integration/integration_guidelines).

## Avec Hermes

Si [Hermes](https://hermesagent.com/docs/user-guide/features/mcp) est installé, tu peux aussi lui donner accès au [MCP officiel BFL](https://docs.bfl.ai/api_integration/mcp_integration).

```sh
hermes mcp add bfl --url https://mcp.bfl.ai --auth oauth
hermes mcp list
```

Termine l’autorisation dans le navigateur. Dans **Réglages → Installation, clé et Hermes → Hermes MCP**, copie la consigne de découverte. Elle demande uniquement `studio_models_list` et `studio_tools_list` avec les entrées et les tarifs disponibles. Les rendus via cet agent utilisent les crédits de l’organisation BFL Studio. Cette session OAuth reste indépendante de la clé API du bouton de génération. Garde la confirmation manuelle pour chaque dépense.

## Vérifier sans dépenser

Avec Node 24 et FFmpeg, lance `npm run verify` puis `npm run build`. Pour le test du navigateur, installe Chromium avec `npx playwright install chromium` et lance `npm run test:e2e -- --project=desktop --project=mobile`. Le processus de test charge une clé fictive, intercepte les appels au fournisseur et renvoie une icône locale. Les anciennes suites liées aux écrans retirés restent dans Git.

[Manifeste](MANIFESTO.md) · [Roadmap et captures](docs/sovereign/ROADMAP.md) · [Architecture](docs/sovereign/ARCHITECTURE.md) · [État de la PR](docs/sovereign/CHECKPOINT.json) · [Documentation](docs/README.md) · [Licence du code](LICENSE)

Besoin d’aide pour l’installation ? [HelveticVault](https://enudimmud.github.io/helvetic-vault/fr/).
