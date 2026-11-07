# Architecture UX — un studio, deux univers

Phase 1. Les maquettes sont dans [maquettes/](maquettes/). Elles illustrent Personnage et, au clic, les quatre autres pas. Elles n’envoient rien.

## L’écran

Une page. Une barre. Un fil.

```text
[ marque U*TTU ]     [ Cinéma | Anime ]     [ Uttu · maquette ]

Mon studio                         Que veux-tu créer ?
  projet en cours                  Personnage › Décor › Plan › Montage › Finaliser
  autres projets
                                   [ le geste de ce pas ]    [ Promptothèque ]
```

Sur un écran étroit, le rail devient le bouton « Mon studio ». La Promptothèque passe sous le geste. Uttu est un panneau, pas une deuxième barre.

Le sélecteur change la configuration et l’habillage. Il ne change pas de route. Les deux fichiers HTML existent pour montrer les deux peaux ; le produit aura un seul écran.

## Les deux configurations

Le sélecteur écrit un choix durable sur le projet. Les pas suivants le relisent.

| | Cinéma | Anime |
| --- | --- | --- |
| Image | Qwen Image 2.1, photoréaliste, 1920×1088 | SDXL WAI-Illustrious ; IP-Adapter PLUS à 0,55 si une image de référence est là ; ControlNet `anime_lineart` si un dessin de structure est là |
| Plan | LTX-2.5 à partir de l’image gardée | Wan 2.2 14B + AniSora à partir de l’image gardée |
| Finaliser | SeedVR2 sur la prise gardée (image ou vidéo). Le montage entier, en poids ouverts, passe aussi par SeedVR2 | Real-ESRGAN anime sur la prise gardée. Le dessin est agrandi, pas redessiné |
| Habillage | Obsidian Aureate : `#0f0f11`, `#17171a`, or `#c9a75b`. Un titre Instrument Serif, le reste en sans. La toile du logo reste dans le logo | Même grille. Papier, encre, hachures, cases. Le titre reste lisible. L’accent est un rouge d’encre, pas l’or |

Les noms de modèles restent dans une ligne sous le geste, dite en clair : « référence 0,55 », « traits guidés ». IP-Adapter PLUS et ControlNet `anime_lineart` sont le réglage du tableau, pas des boutons de l’écran.

Les autres modèles ouverts (image rapide, huit angles, lumière, volume, voix, musique, bruitage) vivent dans « Plus d’outils », fermé au départ, rangé sous le pas qui les utilise. Voir l’inventaire.

## Le fil

| Pas | Geste visible | Ensuite |
| --- | --- | --- |
| Personnage | Décrire, ou partir d’une idée, ou déposer des images | La prise choisie rejoint le projet |
| Décor | Décrire le lieu, ou partir d’un repérage | Le lieu reste pour les plans |
| Plan | Poser le personnage dans le décor, décrire le mouvement, tourner | On garde une prise par plan |
| Montage | Ordre, coupe, voix, musique, bruitage, export MP4 dans le navigateur | Aucun rendu pour l’export local |
| Finaliser | Améliorer la prise gardée, ou le montage déjà exporté | L’original reste |

Un pas suivant peut s’ouvrir pour regarder. Son bouton principal s’éteint, avec la raison, tant que le pas d’avant n’a rien donné. Exemple : « Aucune prise gardée. Finaliser agrandit la prise choisie. »

## Promptothèque

Panneau permanent, filtré par l’univers et par le pas. « Choisir une idée » copie le texte dans le champ. Le champ reste modifiable. 58 directions, quatre textes chacune. Aucune fiche sur Finaliser.

## Mon studio

Rail des projets. Le projet en cours est marqué. Ouvrir un projet recharge les cinq pas et l’univers de ce projet.

La page `/mon-studio` garde ce que le rail ne peut pas faire sans devenir un second établi : relier le dossier Obsidian, exporter le ZIP, importer un ZIP. Le rail y mène. Les fiches `Projets/<slug>/` ne changent pas de forme dans les premières PR.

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

- [maquettes/cinema.html](maquettes/cinema.html) — Obsidian Aureate.
- [maquettes/anime.html](maquettes/anime.html) — même ergonomie, page dessinée : encre, papier, hachures, cases.

Images : fichiers déjà dans `public/`. Police de titre : Instrument Serif déjà dans `src/app/fonts/`. Ouvrir le fichier depuis le dépôt suffit. Aucune génération.

Captures de la première vue :

![Cinéma, 1280×800](captures/cinema-1280x800.png)

![Cinéma, 390×844](captures/cinema-390x844.png)

![Anime, 1280×800](captures/anime-1280x800.png)

![Anime, 390×844](captures/anime-390x844.png)

Les quatre fenêtres 390×844, 844×390, 1024×600 et 1280×800 sont la grille de la phase 2. La phase 1 les a vérifiées sur ces maquettes (débordement horizontal nul, cibles cliquables d’au moins 44 px, raison visible sur chaque bouton éteint).

## Hors de cet écran, et quand même là

Repérage d’un vrai lieu et maquette 3D : dans Décor et dans Plan, pas dans une famille à part. Storyboard : entrée secondaire du pas Plan, page d’attente tant que StoryWeave est fermé. Export MP4 local : Montage. Compte Comfy : feuille « Relier », jamais un solde inventé.
