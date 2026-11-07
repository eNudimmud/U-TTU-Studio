# Architecture UX — un studio, deux univers

Phase 1. Les maquettes sont dans [maquettes/](maquettes/). Elles montrent une session en cours. Elles n’envoient rien.

## L’écran

Un outil plein écran. L’image de la prise occupe le cadre, bord à bord. Les commandes flottent dessus : verre dépoli, ombre douce, rien n’est collé au bord comme une page.

```text
[ projet ]          [ Que veux-tu créer    ⌘K ]        [ Cinéma | Anime · bibliothèque · Uttu ]

rail d’icônes                                              inspector
Personnage                                                 modèle, devis, action
Décor                    L’IMAGE
Plan                     + une prise en cours de rendu
Montage
Finaliser

                    [ 01  02  03  04  ·  05 en cours ]
```

Les cinq noms sont des modes, dans un rail d’icônes. Montage remplace la bande par une timeline (piste image, piste son). Finaliser agit sur la prise gardée.

La commande est une barre flottante. ⌘K l’ouvre. La Promptothèque est une grille d’images, ouverte par une icône. Mon studio est une bibliothèque de grandes vignettes, ouverte depuis le nom du projet. Pas de colonne de formulaire, pas de carte latérale permanente, pas de liste de projets dans l’établi.

Sur un écran étroit, le rail passe en bas, l’inspector devient une feuille, la commande reste au-dessus des prises. En paysage court, l’inspector reste à droite et se resserre.

Le sélecteur change la configuration et l’habillage. Il ne change pas de route. Les deux fichiers HTML montrent les deux peaux du même outil.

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

Grille d’images, pas une carte. Filtres Personnage, Décor, Plan. Le texte apparaît au survol. Le choisir le place dans la commande. 58 directions dans le produit, quatre textes chacune. Aucune fiche sur Finaliser.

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

- [maquettes/cinema.html](maquettes/cinema.html) — noir profond, or dosé, letterbox, grain, panneaux de verre.
- [maquettes/anime.html](maquettes/anime.html) — le même outil. Papier, cadre tracé à l’encre (turbulence), trame de points, hachures, tampon.

Images : fichiers déjà dans `public/`. Le titre de prise utilise Instrument Serif, déjà dans `src/app/fonts/`. L’interface courante est en sans, 11 à 13 px. Ouvrir le fichier depuis le dépôt suffit. Aucune génération.

Captures :

![Cinéma, 1280×800](captures/cinema-1280x800.png)

![Cinéma, 390×844](captures/cinema-390x844.png)

![Cinéma, 844×390](captures/cinema-844x390.png)

![Anime, 1280×800](captures/anime-1280x800.png)

![Anime, 390×844](captures/anime-390x844.png)

![Anime, 844×390](captures/anime-844x390.png)

1280×800, 390×844 et 844×390 : débordement horizontal nul, cibles cliquables d’au moins 44 px, raison visible sur chaque bouton éteint qui est à l’écran. 1024×600 tombe dans la même composition que 1280×800.

## Hors de cet écran, et quand même là

Repérage d’un vrai lieu et maquette 3D : dans Décor et dans Plan, pas dans une famille à part. Storyboard : entrée secondaire du pas Plan, page d’attente tant que StoryWeave est fermé. Export MP4 local : Montage. Compte Comfy : feuille « Relier », jamais un solde inventé.
