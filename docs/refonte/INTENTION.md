# Intention — U*TTU Studio

Phase 1, 7 novembre 2026. Branche lue : `main` à `3b7f32d`. Site observé : <https://www.uttu-studio.app>. Ce dossier ne change pas le produit. Aucun rendu n’a été lancé.

## Pour qui

JD, en français, en Suisse. Le studio s’ouvre aujourd’hui en anglais pour un nouveau visiteur ; la langue choisie dans la barre (français, anglais, allemand, espagnol) reste. La refonte parle d’abord à la personne qui fabrique un film : un personnage, un lieu, des plans, un montage. Le jury et le guide public restent à l’entrée, hors de l’établi.

Le compte de rendu est celui de la personne, sur Comfy. Le studio ne vend rien, ne garde pas de clé côté serveur, et montre un devis avant chaque crédit.

## Pour quoi

Écrire ce qu’on veut tourner, en image puis en plan. Garder les personnages et les lieux dans le projet. Monter. Améliorer la prise qu’on a choisi de garder.

Le geste complet tient en cinq pas, toujours les mêmes :

**Personnage › Décor › Plan › Montage › Finaliser.**

## Ce qui rend le studio unique

- **Comfy, poids ouverts.** Chaque rendu part du compte Comfy de la personne. Le mode par défaut du code cache les nœuds partenaires payants (`NEXT_PUBLIC_OPEN_WEIGHTS_MODE` n’est pas `off`). Un geste du studio correspond à un graphe exporté dans `workflows/`. Le même graphe peut aller vers un ComfyUI local (`scripts/run-local.mjs`), qui refuse un nœud partenaire sans un drapeau explicite.
- **Deux configurations, pas deux produits.** Cinéma et Anime décrivent la même histoire avec les modèles les plus justes pour chaque univers. Le choix est un sélecteur. Il ne change pas de page.
  - **Cinéma** : Qwen Image 2.1, photoréaliste, cadre 1920×1088 (1080p) pour l’image. Le plan animé de cet univers part de l’image gardée avec LTX-2.5.
  - **Anime** : SDXL WAI-Illustrious, images de référence via IP-Adapter PLUS (poids 0,55), traits guidés via ControlNet `anime_lineart`. Le plan animé de cet univers part de l’image gardée avec Wan 2.2 et AniSora.
- **Finaliser améliore la prise gardée.** Agrandir, rendre net. Le son et le mouvement restent. Cette étape ne recrée pas l’image.
- **La mémoire du projet.** Mon studio vit sur l’appareil (IndexedDB, base `uttu-coffre`). Export et import ZIP. Sur ordinateur, Chrome ou Edge peuvent relier un dossier qu’Obsidian ouvre tel quel : `Projets/<projet>/` avec bible, personnages, décors, prises, montage. Safari, Firefox et le téléphone n’ont pas ce lien de dossier ; le ZIP reste le repli. Rien de ce dossier n’est une base de visiteurs.
- **La Promptothèque.** 58 directions originales (25 cinéma, 33 anime) dans `src/lib/sections/styles.ts`. Chacune donne un texte pour le personnage, le décor, le plan et le mouvement. Les noms sont des repères. Le texte décrit une image. On le modifie avant de créer. Finaliser n’a pas de fiche de style : il n’y a rien à réinventer.
- **Uttu.** L’agent du studio. Uttu propose un outil ou un plan. Uttu ne lance rien. Sans compte, Uttu chiffre un parcours. Avec le compte Comfy, une réponse passe par Comfy Router : au plus ≈ 0,2 crédit estimé par message, montré et accepté avant le premier envoi. Le nom est Uttu. Aucun autre nom.

## Ce que la production montre le 7 novembre 2026

Deux établis sont ouverts en même temps.

1. **<https://www.uttu-studio.app/studio>** — anglais par défaut. Barre : Studio, Film, My studio, recherche, Guide, langue, Uttu. Bulle « What are we shooting? ». Portes Cinema et ANIME Studio. Porte « Make a film ». Liste annoncée de **44 outils**, y compris des cartes à nœud partenaire (image haute qualité, image avec texte, image photo). Chaîne Cast › Set › Shoot › Edit › Finish en parallèle des portes.
2. **<https://www.uttu-studio.app/studio/cinema/cast>** — page en français, autre chrome : projet, liens CINEMA et ANIME, Guide, Bible, Connecter Comfy. Étapes Cast, Set, Shoot, Edit, Finish. Trois cartes (texte, références, import). La carte d’import dit « Gratuit ». Promptothèque et conversation sont des liens ou un bloc sous la page, pas le geste principal.
3. **`/anime`, `/look` et leurs bibles** redirigent vers `/studio/anime/cast` ou `/studio/anime/bible`. `/studio/cgi` et `/guide/cgi` redirigent vers le cinéma.

La personne qui arrive doit deviner quel écran est le vrai studio, pourquoi Film et Cinéma existent ensemble, et pourquoi les étapes s’appellent Cast puis, ailleurs, Personnage.

## Ce que la refonte garde

Tous les usages listés dans [INVENTAIRE-USAGES.md](INVENTAIRE-USAGES.md). Les anciens liens continuent d’atterrir. Les projets déjà sur l’appareil et dans le ZIP Obsidian restent lisibles. Les quatre langues restent. Le devis reste « ≈ X crédits estimés » (ou « mesurés » quand un vrai job a été facturé). Un bouton éteint dit pourquoi. Les cibles tactiles restent d’au moins 44 px.

## Ce que la refonte change dans l’expérience

Un seul écran de travail. Un seul fil. La Promptothèque à côté du geste. Les projets dans un rail. Cinéma ou Anime se choisit sur place. Film n’est plus une entrée à côté de Cinéma : les plans du projet se retrouvent dans Montage. Le guide et Uttu se replient dans l’écran. Les outils d’un pas vivent dans un panneau secondaire de ce pas. Les nœuds partenaires et les outils non branchés restent hors de cet écran.

Le détail est dans [ARCHITECTURE-UX.md](ARCHITECTURE-UX.md). L’ordre des changements est dans [PLAN-PHASE2.md](PLAN-PHASE2.md).

## Sources

README, `docs/DECISIONS.md`, `docs/VAULT.md`, `docs/LEXIQUE.md`, `docs/production/prompt-library.md`, `docs/ANIME_STUDIO.md`, `src/lib/sections/`, `src/lib/outils/catalogue.ts`, `src/lib/workflows/registre.ts`, et les pages publiques citées plus haut.
