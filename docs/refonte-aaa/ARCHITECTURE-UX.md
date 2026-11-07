# Architecture UX — un studio, deux univers

Phase 1. Les maquettes sont dans [maquettes/](maquettes/). Elles montrent une session en cours. Elles n’envoient rien.

## L’écran

La disposition validée est dans [cible-imagine/STRUCTURE-ECRANS.md](cible-imagine/STRUCTURE-ECRANS.md). Les images de [cible-imagine/ecrans/](cible-imagine/ecrans/) montrent ce squelette seulement : on n’en reprend ni les clichés, ni les libellés anglais, ni les erreurs. Douze écrans, une seule application. Les maquettes cliquables sont [maquettes/cinema.html](maquettes/cinema.html) et [maquettes/anime.html](maquettes/anime.html).

En haut : le logo, l’univers, la commande, Promptothèque, Mon studio, les avis, le compte. La commande dit « Que veux-tu créer ? » à l’accueil, « Décris ton plan… » ensuite. À gauche, un seul pas actif : Personnage, Décor, Plan, Montage ou Finaliser. Au centre, l’image. À droite, l’inspecteur : le modèle, les réglages, un seul bouton principal, le devis en « ≈ X crédits estimés ». En bas, le graphe du film (un personnage, un lieu, le nombre de plans) et la bande des prises.

L’accueil n’a pas le rail. Deux images, Cinéma et Anime, puis les cinq pas en typographie, puis la Promptothèque sur le côté. La bande « Ton film » reste en bas.

La Promptothèque est un outil à part. On filtre, on ouvre une fiche, on copie. Rien ne se glisse dans un plan. Chaque direction a sa propre image, la même scène de base passée dans le style.

Sur 390 px de large, le rail devient une barre en bas et l’inspecteur un tiroir. La bande « Ton film » reste au-dessus de cette barre. En 844×390, l’inspecteur est aussi un tiroir. En 1024×600, il reste à droite. Le bouton « Créer le personnage » tient en entier dans le panneau, aux quatre formats.

Le sélecteur change la configuration et l’habillage. Il ne change pas de route. Les deux fichiers HTML montrent les deux peaux du même outil.

## Les deux configurations

Le sélecteur écrit un choix durable sur le projet. Les pas suivants le relisent.

| | Cinéma | Anime |
| --- | --- | --- |
| Image | Qwen Image 2.1, photoréaliste, 1920×1088 | SDXL WAI-Illustrious ; IP-Adapter PLUS à 0,55 si une image de référence est là ; ControlNet `anime_lineart` si un dessin de structure est là |
| Plan | LTX-2.5 à partir de l’image gardée | Wan 2.2 14B + AniSora à partir de l’image gardée |
| Finaliser | SeedVR2 sur la prise gardée (image ou vidéo). Le montage entier, en poids ouverts, passe aussi par SeedVR2 | Real-ESRGAN anime sur la prise gardée. Le dessin est agrandi, pas redessiné |
| Habillage | Fond `#0e0e0c`, texte `#f3f0e8`. Un titre Instrument Serif, le reste en sans. Le pas actif a un filet de 2 px. Les panneaux flottent : flou et ombre douce, sans lueur dorée | Fond `#10141c`, texte `#f6f3ec`. Le bouton principal est rouge, plein, sans lueur. Les panneaux flottent. L’image est en couleur. « WAI-Illustrious · encre fine » est le réglage du modèle, pas l’habillage |

Les noms de modèles restent dans une ligne sous le geste, dite en clair : « référence 0,55 », « traits guidés ». IP-Adapter PLUS et ControlNet `anime_lineart` sont le réglage du tableau, pas des boutons de l’écran.

Les autres modèles ouverts (huit angles, lumière, volume, voix, musique) sont dans l’inspecteur du pas qui les utilise. Voir l’inventaire.

## Les modes

| Mode | Ce que l’écran montre | Geste |
| --- | --- | --- |
| Personnage | La planche, ou les vues gardées | Décrire, ou partir d’une idée, ou déposer des images |
| Décor | Le lieu | Décrire, ou partir d’un repérage |
| Plan | Le personnage dans le lieu | Décrire le mouvement, tourner, garder une prise |
| Montage | Timeline image et son | Ordre, coupe, voix, musique, export dans le navigateur |
| Finaliser | La prise gardée | L’agrandir. L’original reste. Rien n’est recréé |

Un bouton s’éteint, avec la raison écrite à côté, quand le geste ne peut pas partir. Exemple : « Le rendu n’est pas fini. On ne garde pas une prise incomplète. »

## Promptothèque

Page de glossaire. On filtre par univers (Cinéma, Anime, les deux) et par famille. 88 fiches : les 58 de `src/lib/sections/styles.ts`, plus 30 propositions dans [promptotheque-nouvelles.ts](promptotheque-nouvelles.ts). Les nouvelles sont marquées « Nouvelle ». Cinq d’entre elles renforcent le gekiga à la plume et passent devant dans Anime : Vagabond, Berserk, Blame!, Junji Ito, Sin City.

Chaque fiche montre le titre, les repères, et un prompt complet en anglais, construit comme `buildStylePrompt` : le plan, le traitement, la palette, le décor, le mouvement, et ce qu’il faut éviter. Le sujet par défaut est celui du produit. Le nom de l’artiste ou de l’œuvre reste un repère : il n’entre pas dans le texte copié. « Copier » prend le bloc entier. « Copier le style seul » prend la palette et le traitement, à ajouter à un prompt qui existe déjà. Les deux boutons font au moins 44 px.

Les 88 vignettes viennent de [promptotheque/](promptotheque/), une même scène avec le style appliqué. La maquette affiche les versions web `promptotheque/web/*.webp` (640 px, moins de 200 Ko), pas les JPEG de 1280 px. La grille est l’index. La fiche montre la grande image, le prompt à copier, et « Comparer avec la scène de base » (`_base.webp`). Aucune tuile de palette. Aucune fiche de style sur Finaliser.

## Mon studio

Bibliothèque de projets, grandes vignettes, le projet en cours marqué. Ouvrir un projet recharge l’image, les prises et l’univers.

La page `/mon-studio` garde le lien Obsidian, l’export ZIP et l’import. Le navigateur de projets y mène. Les fiches `Projets/<slug>/` ne changent pas de forme dans les premières PR.

## Carte des routes

Cible. Les anciennes adresses redirigent. Rien ne répond 404 du jour au lendemain.

| Adresse voulue | Rôle |
| --- | --- |
| `/` | Accueil public. Hors de l’établi |
| `/studio` | L’écran unique. L’univers est un état du projet, pas un dossier d’URL |
| `/studio/personnage` `/decor` `/plan` `/montage` `/finaliser` | Le même écran, ouvert sur ce pas. Utile pour un lien |
| `/mon-studio` | Dossier, ZIP, lien Obsidian |
| `/guide` `/guide/cinema` `/guide/anime` `/guide/tools` | Guide public. Dans l’établi, un renvoi replié |
| `/storyboard` | Page d’attente StoryWeave tant que le drapeau est fermé. Le bypass `?storyboard=sw` reste |

Alias à conserver, le temps que les liens déjà envoyés vivent :

| Aujourd’hui | Atterrit sur |
| --- | --- |
| `/studio/cinema/*` et `/studio/anime/*` | `/studio` avec l’univers et le pas correspondants |
| `/studio/legacy`, `/studio#personnage`, `#scene`, `#prise`, `#montage`, `#finaliser`, `#outils` | Le pas ou l’outil du même écran. Un lien qui porte un projet, un plan ou un job garde son contexte |
| `/anime`, `/look`, `/anime/bible`, `/look/bible` | Univers Anime, pas Personnage, bible du projet si c’était la bible |
| `/studio/cgi`, `/guide/cgi` | Cinéma, comme aujourd’hui |
| `/studio#photos`, `#sphere`, `#fiches` | Personnage. La sphère 360° du repérage reste dans Décor |

## Ce qui quitte la barre

| Entrée actuelle | Devenir |
| --- | --- |
| Film | Retirée. Les plans et le montage sont les pas Plan et Montage |
| Cinéma et Anime comme deux routes | Un sélecteur |
| Outils comme catalogue d’accueil | « Plus d’outils » dans le pas |
| Guide dans la barre du studio | Renvoi replié. La page publique reste |
| Conversation en second champ sous Cinéma/Anime | Un seul Uttu, replié |
| Cast, Set, Shoot, Edit, Finish comme libellés du travail en français | Personnage, Décor, Plan, Montage, Finaliser |

## Vocabulaire

Mots tenus hors de l’établi, parce qu’ils ont déjà perdu JD : Look, Standard, lanterne, Rythme anime. Les termes de métier (plan, prise, montage, repérage) restent, avec une phrase quand ils apparaissent la première fois. Les devis disent « ≈ X crédits estimés ». Le mot « gratuit » ne désigne pas un geste.

## Habillages

- [maquettes/cinema.html](maquettes/cinema.html) — noir, typographie hiérarchisée, filet laiton seulement sur le pas actif. L’image tient le cadre. La barre de commande passe sur l’image, avec un scrim. Les panneaux flottent : flou et ombre douce, sans lueur. Grain très léger sur l’image.
- [maquettes/anime.html](maquettes/anime.html) — le même outil, en couleur. Nuit bleue, bouton principal rouge plein, sans papier ni trame. Le gekiga reste le préréglage du modèle, sous le libellé « WAI-Illustrious · encre fine ».

Sur Décor, le curseur d’heure suit l’image : la halle est en Jour, le port au soleil couchant est en Soir. Le volume de caméra est un cône en perspective, avec une caméra qu’on fait glisser. Les vignettes de référence du cast montrent le corps entier.

Les captures de cette passe sont dans [captures/v8/](captures/v8/) pour la Promptothèque, et dans [captures/v7/](captures/v7/) pour le reste. Celles de [captures/v6/](captures/v6/), [captures/v5/](captures/v5/), [captures/v4/](captures/v4/) et de [captures/v3/](captures/v3/) restent.

Images de la v6 : dix nouvelles planches validées remplacent les précédentes dans `illustrations/`. Elles servent les films, pas l’index de la Promptothèque. Le titre de prise utilise Instrument Serif, déjà dans `src/app/fonts/`. L’interface courante est en sans, 11 à 13 px. Ouvrir le fichier depuis le dépôt suffit. Aucune génération.

Captures de la Promptothèque. Chaque image montre une fiche ouverte, avec le prompt réel :

![Encre au pinceau, nouvelle, Anime](captures/v3/glossaire-encre-pinceau.png)

![Hachures denses, nouvelle, Anime](captures/v3/glossaire-hachures.png)

![Gekiga, direction déjà réglée](captures/v3/glossaire-gekiga.png)

![Néon dans la pluie, nouvelle, Cinéma](captures/v3/glossaire-neon-pluie.png)

![Noir, direction déjà réglée](captures/v3/glossaire-film-noir.png)

![Promptothèque, 390 px de large](captures/v3/glossaire-390.png)

Les boutons Copier font au moins 44 px. Le nom du repère n’est pas dans le prompt.

## Hors de cet écran, et quand même là

Repérage d’un vrai lieu et maquette 3D : dans Décor et dans Plan, pas dans une famille à part. Storyboard : entrée secondaire du pas Plan, page d’attente tant que StoryWeave est fermé. Export MP4 local : Montage. Compte Comfy : feuille « Relier », jamais un solde inventé.
