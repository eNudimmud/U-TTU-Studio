# Audit d'ergonomie — U*TTU Studio

Base lue : `652fbf0` (main après la fusion de la bibliothèque de styles, PR #281).
Production lue le même jour : https://www.uttu-studio.app
Aucune ligne de production n'est modifiée par ce document. Aucune génération n'a été payée.

## Verdict

Le studio est un seul produit pour Cinéma et Anime : mêmes étapes, mêmes boutons, mêmes états vides. Une demande de rendu, une fois le compte lié et le solde lisible, part au troisième clic après l'arrivée. Le chemin casse au moment où il devrait rassurer. Si le solde ne se lit pas, Confirmer affiche `Cannot read properties of null (reading 'credits')` et n'envoie rien. Si le solde se lit et que le compte refuse, l'interface anglaise affiche une phrase française. Autour de ça, le premier écran propose la barre, « Make a film », cinq étapes et 33 outils en même temps.

Note d'ensemble : **4 / 10**.

## Périmètre et méthode

Quatre tailles : 390×844, 844×390, 1024×600, 1280×800. Langue forcée : anglais (`en-US`, cookie `u-ttu-locale` retiré). Chrome headless, `deviceScaleFactor` 1.

Local : `next dev` sur le commit ci-dessus. Les appels vers `cloud.comfy.org`, `api.comfy.org` et `fal.ai` sont coupés. Le seul `POST /api/prompt` de la session est une réponse simulée HTTP 402 (`insufficient_credits`), après un solde simulé. Zéro avant Confirmer, un après. Production : accueil, studio, bibliothèque et Mon studio, aux tailles 1280×800 et 390×844, sans envoi.

Écrans : accueil marketing, studio (barre, outils, porte film), Cast, Set, Shoot, Edit, Finish, bibliothèque (recherche, famille, copie), Mon studio, Guide, `/studio/legacy`, `/anime`, `/look`. Cinéma et Anime sont capturés dans les mêmes états. Les captures sont dans `docs/audit-ergonomie/captures/`.

Ce qui tient déjà :

- Cinéma et Anime partagent les boutons et les titres sur l'accueil, Cast, Shoot, Edit et Finish (mesuré à 390×844 et 1280×800). Les peaux restent distinctes : toile sombre au cinéma, papier à l'anime. L'image d'exemple reste dans la carte, sur un fond neutre.
- Cast et Set désactivent la création et disent pourquoi : « A reference is missing. » Edit désactive neuf commandes et donne une raison à chacune (« The film is empty. », « Nothing to undo. »).
- Rien n'est posté avant Confirmer. Sans clé, la production affiche « To run a render, connect your Comfy account. »
- Aucune page mesurée ne dépasse en largeur (`scrollWidth` égal à la largeur de la fenêtre).
- Les contrôles mesurés font au moins 44 px, sauf le lien Edit de Finish (25×44 aux quatre tailles).
- La copie bibliothèque, sur ce commit et dans le bundle de production, est un traitement de style. Le presse-papiers de « VHS · home memory » commence par « A late-generation VHS image » et contient « Preserve the existing subjects ». Il ne contient ni coursier, ni couloir, ni plan large (`styleInstruction`, `src/lib/sections/styles.ts:754`).

## Notes par lentille

| Lentille | Note | Justification |
| --- | --- | --- |
| Orchestration intelligente | 4 / 10 | La barre choisit image ou vidéo, annonce un coût, puis demande une confirmation (`barre-fil.tsx:261`). Le visiteur doit quand même choisir entre la barre, « Make a film », les cinq étapes et 33 outils (`local-home-1280x800.jpg`). |
| Expérience sans friction | 4 / 10 | Trois clics et une phrase suffisent pour la première requête quand le solde se lit. Le même geste affiche une exception JavaScript quand le solde ne se lit pas (`local-402-1280x800.jpg`). |
| Coût d'interaction minimal | 5 / 10 | Première requête : Entrer, envoyer, confirmer. Un film fini traverse encore Cast, Set, Shoot, Edit et Finish, chacun avec sa propre confirmation. |
| Navigation fluide | 4 / 10 | Les étapes sont des ancres du même studio. `/anime` et `/look` ouvrent Cast. Retour bibliothèque ouvre toujours `/studio` (`glossary-page.tsx:49`). |
| Cohérence | 7 / 10 | Même architecture, mêmes libellés, mêmes états vides des deux côtés. Les catalogues de la bibliothèque diffèrent, ce qui est le contenu. Les peaux diffèrent, ce qui est la direction. |
| Charge cognitive basse | 3 / 10 | Le premier écran nomme Klein, ComfyUI, des mégapixels, cinq étapes vides et 33 outils (`local-home-390x844.jpg`). |
| UX sans couture | 3 / 10 | L'anglais s'interrompt sur l'exception, sur la phrase 402, sur « Atelier » et sur « Solde illisible sur ce compte. » |
| Utilisabilité | 5 / 10 | Les états vides de Cast, Edit et Finish disent quoi faire. Le lien qui sort de Finish est trop étroit, et des carrousels coupent le mot d'à côté. |
| Auto-explicatif | 4 / 10 | « What are we shooting? » et « Browse and copy. Nothing is sent to render. » sont clairs. Klein, MP, equirectangular et CGI ne le sont pas. |
| Intuitif | 4 / 10 | La barre est le bon départ. « Make a film » ouvre un plan vide, et la bibliothèque ne sait pas déposer son style dans cette barre. |

## Parcours mesurés

Première requête de rendu, compte déjà lié, solde lisible, 1280×800 :

1. `/` puis « Enter the studio ».
2. La barre devient éditable.
3. Saisie : « A red paper kite over a quiet harbour ».
4. Envoyer. Aucun `POST /api/prompt`.
5. Confirmer. Un `POST`, répondu 402. Le fil affiche : « Comfy signale un solde insuffisant pour cette requête. Vérifie que le compte de rendu connecté est celui qui affiche tes crédits. » (`local-402-credits-1280x800.jpg`).

Même geste avec un solde illisible : zéro `POST`, et le fil affiche `Cannot read properties of null (reading 'credits')` plus « Try again » (`local-402-1280x800.jpg`).

Sans clé, sur la production : la barre est précédée de « To run a render, connect your Comfy account. Connect » (`prod-studio-1280x800.jpg`). Confirmer ouvre alors la feuille de connexion (`barre-fil.tsx:264`).

Film fini, projet vide : non parcouru jusqu'au bout, aucune génération. Cast et Set bloquent sur « A reference is missing. » Edit affiche « Your film is empty » et désactive Export, lecture et le montage. Finish n'offre que « Keep a take in Edit, then finish it here. » Un film fini traverse donc les cinq étapes, chacune avec sa confirmation, après l'accueil.

Clavier, accueil studio 1280×800, huit Tab : Skip to content, marque, Studio, My studio, Search, Language, crédits, Guide. Ces cibles font au moins 44 px. Le lien Edit de Finish n'en fait pas partie.

## Cinéma et Anime

Mêmes titres et mêmes boutons, mesurés deux à deux :

- Accueil, Cast, Shoot, Edit, Finish à 390×844 et 1280×800.
- La bibliothèque change de titres parce que les recettes changent. Les contrôles (recherche, famille, Copy, retour) restent les mêmes.

La peau cinéma reste la toile sombre. La peau anime reste le papier. Les cartes d'exemple gardent leur image sur ce fond. Rien dans ces captures ne demande de les rapprocher.

## Constats

Priorité, écran, taille, constat, preuve, correction proposée, effort.

| Priorité | Écran | Taille | Constat | Preuve | Correction proposée | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | Fil de la barre | 1280×800, même code partout | Confirmer alors que le solde est illisible lance `Cannot read properties of null (reading 'credits')`. Rien n'est envoyé, et le message 402 n'apparaît pas. | `local-402-1280x800.jpg`. `creationAllowed` laisse passer un solde `null` (`src/lib/creation/quotes.ts:66`). L'envoi lit ensuite `fresh!.credits` (`src/components/app/studio-session.tsx:1509`). | Si `fresh` est nul, montrer la phrase de solde illisible et ne pas lire `.credits`. | S |
| P0 | Fil de la barre | 1280×800 | Le refus HTTP 402 s'affiche en français dans l'interface anglaise. | `local-402-credits-1280x800.jpg`. Phrase posée dans `src/lib/render/client.ts:282`. Absente de `src/lib/i18n/phrase.ts`. | Traduire cette phrase, et la variante sans type, dans le dictionnaire anglais. | S |
| P1 | En-tête, toutes les pages studio | 390×844 et 1280×800 | Le projet créé s'appelle « Atelier ». Le solde illisible est annoncé « Solde illisible sur ce compte. » Un solde lisible s'affiche `1 055 000`, groupé à la suisse. | `local-home-390x844.jpg`, `local-402-credits-1280x800.jpg`. `DEFAULT_PROJECT_NAME` dans `src/lib/coffre/project.ts:7`. Note dans `src/components/app/studio-session.tsx:753`. `formatCredits` dans `src/lib/credits.ts:12`. | Nom anglais pour un projet neuf. Mapper la note courte. Formater le nombre avec la langue active, et garder le mot « credits » à côté. | S |
| P1 | Finish | 390×844, 844×390, 1024×600, 1280×800 | Le seul lien de sortie, « Edit », mesure 25×44. | `local-finish-390x844.jpg` et les trois autres `local-finish-*`. Bouton dans `src/components/app/film/film-finish.tsx:68`. `.u-link` a une hauteur minimale et pas de largeur minimale (`src/components/app/app.css:120`). | Largeur minimale 44 px, libellé « Edit the film ». | S |
| P1 | Shoot et Cast | 390×844 | Le carrousel d'exemples coupe la carte suivante au milieu d'un mot (« A », « 1 pl »). | `local-shoot-390x844.jpg`, `local-cast-390x844.jpg`. | Laisser voir le bord de la carte suivante, sans couper son titre. | M |
| P1 | Edit | 844×390 | Le titre se coupe en « EDIT / MY / FILM », une colonne par mot, à côté d'une barre d'outils serrée. | `local-edit-844x390.jpg`. Titre dans `src/components/app/film/film-montage.tsx:321`. | Donner au titre la largeur de la rangée en format paysage. | M |
| P1 | `/anime`, `/look` | 1280×800 et 390×844 | Ces adresses ouvrent Cast, pas l'accueil anime. | `local-anime-page-1280x800.jpg`, `local-look-1280x800.jpg`. Redirections dans `src/app/anime/page.tsx:5` et `src/app/look/page.tsx:5`. | Rediriger vers `/studio?u=anime`. | S |
| P1 | Accueil studio | 390×844, 844×390, 1280×800 | Quatre départs se disputent le premier regard : la barre, « Make a film », les cinq étapes, et les 33 outils. La bibliothèque est proposée deux fois (pastille et carte). Sur le téléphone, Studio et My studio sont dans l'en-tête et dans la barre du bas. | `local-home-390x844.jpg`, `local-home-844x390.jpg`, `local-home-1280x800.jpg`. | Garder la barre et « Make a film » dans le premier écran. Un seul lien vers les outils, une seule bibliothèque, une seule navigation sur le téléphone. | M |
| P1 | Barre | toutes | Envoyer reste actif quand le champ est vide. Sa description est la ligne moteur (« Image · Klein · Powered by ComfyUI »), qui ne dit pas pourquoi rien ne part. | `src/components/app/creation-bar.tsx:173`. | Désactiver le bouton tant que le texte est vide, et le dire dans `aria-describedby`. | S |
| P1 | Bibliothèque | 1280×800 et 390×844 | Copy met le style dans le presse-papiers. Rien ne le dépose dans la barre. Retour ouvre `/studio` et perd l'étape d'où l'on vient. | `local-glossary-copied-1280x800.jpg`. Copie dans `src/components/glossary/glossary-page.tsx:38`. Retour à la ligne 49. « Use in {step} » n'existe que dans `src/components/sections/prompt-library.tsx:254`, composant qu'aucune page ne monte. | Une action « Use in the bar » qui remplit la barre déjà prévue (`fillBarre`). Retour vers l'étape quittée. | M |
| P2 | Mon studio | 1280×800 et 390×844 | « Check selected media » est désactivé. L'explication est dans un disclosure fermé. | `local-mine-1280x800.jpg`. `src/components/app/media-library.tsx:53` et `:57`. | Montrer « Select a file first » à côté du bouton désactivé. | S |
| P2 | Barre, outils, Guide | 390×844 et 1280×800 | Le premier écran parle Klein, « ≈ 1 MP (1344×768) », ComfyUI, « 360° panorama » equirectangular, « Photoreal CGI ». Le Guide dit « Anime 2.5D ». | Texte de `local-home-390x844.jpg` et `local-guide-1280x800.jpg`. | Garder le nom du moteur dans le détail. La ligne sous la barre dit « about 2 credits · image ». | M |
| P2 | Chaîne des cinq étapes | toutes les pages studio | Les cinq noms restent affichés, et chaque bouton annonce « Empty » aux lecteurs d'écran tant que l'étape est vide. | `src/components/app/project-chain.tsx:62`. | Annoncer l'étape suivante, et garder les cinq noms. | S |
| P2 | Bibliothèque, recherche | 1280×800 | Le champ cherche « Gekiga, VHS, Gondry, paper, Arcane ». | `local-glossary-390x844.jpg`. | Exemple : « a material, a mood, a reference ». | S |

Hors tableau, vérifié et tenu : la copie bibliothèque ne réinjecte plus de scène. Preuve locale, fiche VHS, 735 caractères, début cité plus haut. Le bundle de production `app/glossary/page-e0f4f8ae25ef87c3.js` contient « Preserve the existing subjects » et ne contient pas « patched work jacket ».

## Plan de correction

Trois demandes, dans cet ordre. Aucune ne change la peau du cinéma ni celle de l'anime. L'image reste dans sa carte, sur le fond neutre. Les principes retenus des outils du même métier : un départ, un coût annoncé avant l'envoi, une erreur dans la langue de l'interface, une cible assez grande pour le doigt. On ne reprend ni leurs écrans, ni leurs phrases, ni leurs mises en page.

### 1. Erreurs, langue, cibles

P0 du solde nul, P0 de la phrase 402, nom de projet, format du solde, lien Edit, bouton Envoyer vide, raison du bouton média. Effort court. Aucun changement de mise en page.

### 2. La bibliothèque entre dans la barre

Garder `styleInstruction` tel qu'il est sur `652fbf0`. Ajouter « Use in the bar » et un retour vers l'étape quittée. Effort moyen.

### 3. Un seul départ, et les petits écrans

`/anime` et `/look` ouvrent l'accueil anime. Une navigation sur le téléphone. Les carrousels ne coupent plus un titre. Le titre d'Edit tient sur une ligne en 844×390. Le premier écran garde la barre et « Make a film » ; les 33 outils passent derrière un lien. Effort moyen. La direction du cinéma et le papier de l'anime restent.

## Captures

73 images JPEG dans `captures/`. Nommage `local-{état}-{largeur}x{hauteur}.jpg` et `prod-{écran}-{taille}.jpg`. États locaux : landing, home, home-anime, cast, set, shoot, edit, finish (et le jumeau anime), glossary, mine, guide, legacy, anime-page, look, confirm, 402, 402-credits, recherche VHS, copie, filtre. Production : landing, studio, glossary, mine, en 1280×800 et 390×844.
