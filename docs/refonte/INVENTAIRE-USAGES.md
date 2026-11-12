# Inventaire des usages

Phase 1, `main` à `3b7f32d`. Rien de cette liste n’est abandonné. « Masqué » veut dire : le code reste, l’écran ne propose pas un bouton qui ne peut pas aboutir, ou un nœud partenaire tant que la règle est le poids ouvert.

Les devis sont ceux du registre au 7 novembre 2026. Ils ne sont pas une nouvelle mesure.

## Routes

| Adresse | Aujourd’hui | Dans la refonte |
| --- | --- | --- |
| `/` | Accueil public, anglais par défaut, quatre langues | Conservée, hors établi |
| `/studio` | Bulle de création, portes Cinéma et Anime, porte Film, 44 outils annoncés en production, Uttu, chaîne en hash | L’écran unique |
| `/studio/legacy` | Le même établi, avec cette base d’URL | Alias, puis redirection |
| `/studio/cinema` et `/studio/anime` | Redirigent vers `…/cast` | Alias vers l’écran unique, univers déjà choisi |
| `/studio/{cinema\|anime}/{cast,set,shoot,edit,finish}` | L’établi des sections | Le pas correspondant |
| `/studio/{cinema\|anime}/prompts` | Promptothèque pleine page | Panneau du même écran |
| `/studio/{cinema\|anime}/bible` | Bible du projet | Mémoire du projet, ouverte depuis le rail |
| `/studio/{section}/{step}/{outil}` | Outil avancé de la section | « Plus d’outils » du pas |
| `/mon-studio` | Projets, ZIP, dossier Obsidian | Conservée. Le rail y mène |
| `/guide`, `/guide/cinema`, `/guide/anime`, `/guide/tools` | Guide public | Conservées. Renvoi replié dans l’établi |
| `/guide/cgi` | Redirige vers `/guide/cinema` | Alias conservé |
| `/anime`, `/look` | Redirigent vers `/studio/anime/cast` | Alias vers l’univers Anime |
| `/anime/bible`, `/look/bible` | Redirigent vers `/studio/anime/bible` | Alias vers la bible |
| `/studio/cgi` | Redirige vers `/studio/cinema/cast` | Alias Cinéma |
| `/storyboard` et `/storyboard/…` | Page d’attente. `?storyboard=sw` ouvre l’aperçu. `?storyboard=0` répond 404 | Entrée secondaire du pas Plan. Le drapeau reste |
| `/envoi-direct/essai` | Essai technique, non indexé | Hors navigation. Le chemin d’envoi reste |
| `/api/repere`, `/api/repere/mapillary` | Repérage | Appelé depuis Décor |
| `/envoi-direct/{jeton,comfy,etat}` | Envoi des fichiers vers Comfy, sans les garder | Inchangé |
| `/studio-agent/chat`, `/studio-agent/interpret` | Uttu | Inchangé. Un seul champ dans l’écran |

Hash encore reconnus sur `/studio` (`src/lib/studio-route.ts`) : personnage, décor, prise, montage, finaliser, outils, photos, sphère, fiches, et leurs alias (cast, set, take, edit, finish, look, lora, bibliothèque…). Photos, sphère et fiches ouvrent déjà le personnage. Ils continuent d’atterrir.

## L’établi d’aujourd’hui, pièce par pièce

| Usage | Où il vit | Où il va |
| --- | --- | --- |
| Bulle « Qu’est-ce qu’on tourne ? » | `/studio`, `creation-bar` + `barre-fil`. Image par défaut Klein, jusqu’à 7 références, devis avant envoi | Le champ du pas en cours. Les références du personnage et du décor sont celles du projet. Le plafond de 7 références du plan reste dans Plan |
| Porte Film | Barre et rail, ouvre `#prise` | Retirée de la barre. Le contenu (plans, qui, où) est le pas Plan |
| Cast / personnage | `#personnage` (`CastStage`) et `/studio/…/cast` | Pas Personnage |
| Décor | `#scene` (`DecorStage`) et `/studio/…/set` | Pas Décor |
| Prise / plans | `#prise` (`FilmPlans`) et `/studio/…/shoot` | Pas Plan |
| Montage | `#montage` (`FilmMontage`) : pistes, coupe, voix, musique, effets, export MP4 dans le navigateur (960×540 ou 540×960, 12 i/s, 60 s) | Pas Montage. L’export local reste sans rendu |
| Finaliser une prise | `#finaliser` (`FilmFinish`) et `/studio/…/finish` | Pas Finaliser. SeedVR2 en cinéma (image ≈ 2, vidéo ≈ 42 par 5 s dans `finish.ts`). Real-ESRGAN anime en anime (image ≈ 1, vidéo ≈ 3 par 5 s) |
| Finaliser le montage entier | `finaliseMontage` dans `studio-session.tsx`. En poids ouverts : SeedVR2. Sinon : le graphe RTX de `src/lib/montage/finaliser.ts` (mesuré 4,1 crédits pour 5 s le 14 octobre 2026) | Le même pas, sur le fichier déjà monté. RTX reste hors écran tant que le mode poids ouverts est la règle |
| Cinéma / Anime comme portes | `SectionSwitch` vers deux routes. Les sections ont chacune leur chrome | Sélecteur du même écran |
| Promptothèque | `/studio/{univers}/prompts`, 58 directions | Panneau permanent |
| Bible, style, lexique, prompts du projet | Notes du coffre, et bible des sections | Mémoire du projet, ouverte depuis le rail |
| Outils | `/studio#outils`, familles Créer, Retoucher, Vidéo, 3D, Son | « Plus d’outils » du pas. Tableau plus bas |
| Repérer un lieu | Carte 3D (OpenStreetMap) et photos de rue (Panoramax, Wikimedia Commons, KartaView, Mapillary), auteur et licence. Hors catalogue, famille 3D | Décor |
| Maquette 3D et cadrage | Plateau, personnages au doigt, caméra. Le rendu ne part qu’au plan (« Caméra maîtrisée », LTX-2.3, ≈ 15–30 crédits estimés) | Plan |
| Sphère 360° | Visionneuse du repérage, et ancien hash `#sphere` qui ouvre le personnage | Décor, dans le repérage. Le hash ouvre le personnage, comme aujourd’hui |
| Conversation | Bulle sur `/studio`, et `ConversationDock` sur les sections | Un seul Uttu, replié |
| Uttu | Panneau « Demander à Uttu ». Simulateur sans compte. Avec compte : ≈ 0,2 crédit estimé par message, avant le premier envoi. Uttu ne lance rien | Le même panneau, replié. Le nom reste Uttu |
| Guide | `/guide` et sous-pages, aussi un bouton dans la barre | Page publique conservée. Renvoi replié dans l’établi |
| Mon studio | `/mon-studio`. IndexedDB `uttu-coffre`. ZIP. Dossier Obsidian sur Chrome et Edge bureau. Fiches `Projets/<slug>/{Cast,Decors,Lieux,Prises,Sequences}` | Rail + la même page pour le dossier et le ZIP |
| Compte Comfy | Feuille Crédits, session ou clé, stockée dans le navigateur. Le relais ne garde rien | La même feuille. Pas de solde inventé |
| Langues | EN par défaut, FR, DE, ES. Le choix reste | Inchangé. Les maquettes sont en français pour la relecture |
| Storyboard / StoryWeave | `/storyboard` en attente. Aperçu `?storyboard=sw`. Les planches déjà écrites restent dans le coffre | Entrée du pas Plan, même drapeau |
| Références nommées | Nom + jusqu’à 3 photos, rôles personnage, décor, objet, style | Le projet. Le plan les reprend |
| Fichiers déposés | Photos, MP4, MOV, WebM, sons. Avec compte : qualité d’origine jusqu’à 200 Mo, stockage privé, effacés une fois chez Comfy | Inchangé |
| Recherche d’outils | Rail et champ | Dans « Plus d’outils » |
| Suivi d’un rendu | Reçu local, récupération, jamais d’annulation d’un job lancé | Inchangé. La PR 1 du plan clarifie seulement le 402 `subscription_required` |
| Essai d’envoi direct | `/envoi-direct/essai` | Hors menu |

## Configurations déjà écrites

| Geste | Graphe actuel | Devient |
| --- | --- | --- |
| Image cinéma | `qwenImageGraph`, templates `image_qwen_image_2_1_t2i` et `_image_edit`, 1920×1088 | Geste principal Cinéma |
| Image anime | `animeImageGraph`, checkpoint `wai-illustrious-sdxl`, IP-Adapter PLUS 0,55, ControlNet union en `anime_lineart` si une structure est fournie | Geste principal Anime |
| Plan cinéma | LTX-2.5 image vers vidéo | Geste principal du pas Plan en Cinéma |
| Plan anime | Wan 2.2 14B, poids AniSora haut et bas, sans LoRA d’accélération non qualifié | Geste principal du pas Plan en Anime |
| Neuf lignes `anime-*` du registre | `still: null`, filtre `anime25d` jamais armé par `filtreOutils` : invisibles et non branchées (`docs/ANIME_STUDIO.md`) | Masquées. Le graphe vivant est `anime-graph.ts`, pas ces lignes. On ne les présente pas comme un second anime |

## Outils hors du catalogue, comptés dans les 44

`NOMBRE_OUTILS_TOUS` vaut 44 avec les partenaires et 33 en poids ouverts, plus le repérage et la maquette (`OUTILS_HORS_CATALOGUE = 2`). La production du 7 novembre 2026 affiche la série des 44 sur `/studio`. Les sections Cinéma/Anime, elles, filtrent déjà `openWeightsOnly: true`.

## Catalogue — les 69 entrées

Une ligne par entrée de `src/lib/outils/catalogue.ts`. Le devis « registre a–b (mesure|hypothese) » est le couple `credits` / `high`. Une variante partage la carte de son intention (`intentDe`) : à l’écran, un seul bouton, les autres modèles sont un choix dedans, et seulement s’ils sont ouverts.

| Id | Nom affiché | Où aujourd’hui | Où dans la refonte |
| --- | --- | --- | --- |
| `img-klein` | Image rapide | onglets cast, decor · famille creer · `/studio#outils/img-klein` · devis registre 3–6 (mesure) | Panneau secondaire · image |
| `img-qwen` | Image détaillée | onglets cast, decor · famille creer · `/studio#outils/img-qwen` · devis registre 3–5 (mesure) | Panneau secondaire · image (le geste principal Cinéma reste Qwen Image 2.1 en 1080p) |
| `img-flux3` | Image haute qualité · partenaire | onglets cast, decor · famille creer · `/studio#outils/img-flux3` · devis registre 14–22 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `img-ideogram` | Image avec texte · partenaire | onglets decor · famille creer · `/studio#outils/img-ideogram` · devis registre 18–28 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `img-gpt` | Image qui suit la consigne · partenaire | famille creer · `/studio#outils/img-gpt` · devis registre 1–2 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `img-seedream` | Image photo · partenaire | famille creer · `/studio#outils/img-seedream` · devis registre 10–15 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `img-nano` | Image polyvalente · partenaire | famille creer · `/studio#outils/img-nano` · devis registre 12–18 (hypothese) | Masqué. Option éteinte et nœud partenaire. |
| `img-refs` | Image avec références | onglets cast · famille creer · `/studio#outils/img-refs` · devis registre 2–4 (mesure) | Personnage · depuis des images |
| `img-360` | Panorama 360° | onglets decor · famille creer · `/studio#outils/img-360` · devis registre 20–30 (mesure) | Décor |
| `img-croquis` | Du croquis à l’image | onglets decor · famille creer · `/studio#outils/img-croquis` · devis registre 17–26 (mesure) | Décor |
| `vid-ltx-image` | Vidéo depuis une image · variante de `vid-wan` | onglets prise · famille creer · `/studio#outils/vid-ltx-image` · devis registre 18–27 (mesure) | Plan · choix ouvert. En Cinéma, le geste principal du pas reste LTX-2.5. |
| `vid-texte` | Vidéo depuis un texte | onglets prise · famille creer · `/studio#outils/vid-texte` · devis registre 5–8 (mesure) | Plan |
| `vid-raccord` | Raccord début → fin | onglets prise · famille creer · `/studio#outils/vid-raccord` · devis registre 7–11 (mesure) | Plan |
| `vid-h3-refs` | Vidéo fidèle aux références | onglets prise · famille creer · `/studio#outils/vid-h3-refs` · devis registre 4–6 (mesure) | Plan |
| `vid-multi` | Keyframes fidèles | onglets prise · famille creer · `/studio#outils/vid-multi` · devis registre 14–21 (mesure) | Plan |
| `vid-transition-style` | Transition de style | onglets prise · famille creer · `/studio#outils/vid-transition-style` · devis registre 7–11 (mesure) | Plan |
| `vid-h3-audio` | Vidéo sur un son | onglets prise · famille creer · `/studio#outils/vid-h3-audio` | Masqué, pas branché. Le plan calé sur un son n’est pas encore disponible. |
| `vid-kling` | Vidéo cinéma avec son · partenaire · variante de `vid-wan` | famille creer · `/studio#outils/vid-kling` · devis registre 177–266 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-seedance` | Vidéo de référence · partenaire · variante de `vid-wan` | famille creer · `/studio#outils/vid-seedance` · devis registre 352–528 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-wan` | Animer une image | onglets prise · famille creer · `/studio#outils/vid-wan` · devis registre 8–13 (mesure) | Plan · choix de mouvement |
| `vid-fasth3` | Vidéo fidèle au lieu · variante de `vid-h3-refs` | onglets prise · famille creer · `/studio#outils/vid-fasth3` · devis registre 8–12 (mesure) | Plan |
| `vid-pika` | Vidéo fidèle, son inclus · variante de `vid-h3-refs` | onglets prise · famille creer · `/studio#outils/vid-pika` · devis registre 8–12 (mesure) | Plan, comme choix de la vidéo fidèle. Quitte le menu de la session si Comfy refuse le poids. |
| `vid-vidu` | Vidéo à références multiples · partenaire · variante de `vid-h3-refs` | famille creer · `/studio#outils/vid-vidu` · devis registre 100–151 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-h3max` | Vidéo haute définition · partenaire · variante de `vid-wan` | famille creer · `/studio#outils/vid-h3max` · devis registre 181–272 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `3d-ouvert` | Image en volume | onglets cast, decor, prise · famille 3d · `/studio#outils/3d-ouvert` · devis registre 17–25 (mesure) | Personnage et Décor |
| `3d-tripo` | Image → 3D détaillé · partenaire · variante de `3d-ouvert` | famille 3d · `/studio#outils/3d-tripo` · devis registre 232–348 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `3d-hunyuan` | Image → 3D matières · partenaire · variante de `3d-ouvert` | onglets cast · famille 3d · `/studio#outils/3d-hunyuan` · devis registre 190–285 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `3d-meshy` | Image → 3D jeu · partenaire · variante de `3d-ouvert` | famille 3d · `/studio#outils/3d-meshy` · devis registre 362–543 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `3d-uv` | Déplier les UV · partenaire | famille 3d · `/studio#outils/3d-uv` | Masqué, pas branché. Déposer un volume 3D n’est pas encore possible. |
| `3d-parties` | Séparer en parties · partenaire | famille 3d · `/studio#outils/3d-parties` | Masqué, pas branché. Déposer un volume 3D n’est pas encore possible. |
| `3d-monde` | Monde 3D | onglets decor · famille 3d · `/studio#outils/3d-monde` | Masqué, pas branché. Afficher ce type de volume 3D n’est pas encore possible. |
| `son-voix-ouverte` | Voix | onglets montage · famille son · `/studio#outils/son-voix-ouverte` · devis registre 3–5 (mesure) | Montage |
| `son-voix` | Voix · partenaire · variante de `son-voix-ouverte` | onglets montage · famille son · `/studio#outils/son-voix` · devis registre 24.14–36.21 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-dialogue` | Dialogue · partenaire | onglets montage · famille son · `/studio#outils/son-dialogue` · devis registre 4–6 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-musique-ouverte` | Musique | onglets montage · famille son · `/studio#outils/son-musique-ouverte` · devis registre 3–6 (mesure) | Montage |
| `son-musique` | Musique · partenaire · variante de `son-musique-ouverte` | onglets montage · famille son · `/studio#outils/son-musique` · devis registre 16–24 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-bruitage-ouvert` | Bruitage | onglets montage · famille son · `/studio#outils/son-bruitage-ouvert` · devis registre 2–3 (mesure) | Montage |
| `son-bruitage` | Bruitage · partenaire · variante de `son-bruitage-ouvert` | onglets montage · famille son · `/studio#outils/son-bruitage` · devis registre 2.46–3.69 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-clone` | Changer de voix | famille son · `/studio#outils/son-clone` | Masqué, pas branché. Changer de voix n’est pas encore disponible. |
| `son-transcrire` | Transcrire · partenaire | onglets montage · famille son · `/studio#outils/son-transcrire` | Masqué, pas branché. Le studio range des images, des vidéos et des sons, pas encore du texte seul. |
| `son-musique-video` | Musique pour une vidéo · partenaire | onglets montage · famille son · `/studio#outils/son-musique-video` · devis registre 10–15 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-bruitage-video` | Bruitage d’une vidéo · partenaire | onglets montage · famille son · `/studio#outils/son-bruitage-video` · devis registre 15–18 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `son-separer` | Séparer voix et musique | onglets montage · famille son · `/studio#outils/son-separer` · devis registre 1–1 (mesure) | Montage |
| `txt-decrire` | Décrire une image | famille creer · `/studio#outils/txt-decrire` | Masqué, pas branché. Le studio range des images, des vidéos et des sons, pas encore du texte seul. |
| `ret-modifier` | Modifier | onglets cast, decor · famille retoucher · `/studio#outils/ret-modifier` · devis registre 5–8 (mesure) | Montage |
| `ret-finaliser` | Agrandir et rendre net | onglets cast, decor · famille retoucher · `/studio#outils/ret-finaliser` · devis registre 2–3 (mesure) | Finaliser · image |
| `ret-elargir` | Élargir | onglets decor · famille retoucher · `/studio#outils/ret-elargir` · devis registre 5–8 (mesure) | Montage |
| `ret-detourer` | Détourer | onglets cast · famille retoucher · `/studio#outils/ret-detourer` · devis registre 1–1 (mesure) | Personnage |
| `ret-gommer` | Gommer une zone | famille retoucher · `/studio#outils/ret-gommer` | Masqué, pas branché. Peindre la zone à effacer n’est pas encore possible. |
| `ret-vectoriser` | Vectoriser · partenaire | famille retoucher · `/studio#outils/ret-vectoriser` | Masqué, pas branché. Ce format de dessin n’est pas encore accepté. |
| `ret-eclairer-ouvert` | Changer la lumière | onglets cast · famille retoucher · `/studio#outils/ret-eclairer-ouvert` · devis registre 4–6 (mesure) | Personnage |
| `ret-lumiere-image` | Copier la lumière d’une image · variante de `ret-eclairer-ouvert` | onglets cast · famille retoucher · `/studio#outils/ret-lumiere-image` · devis registre 3–6 (mesure) | Personnage · variante du changement de lumière |
| `ret-eclairer` | Changer la lumière · partenaire · variante de `ret-eclairer-ouvert` | onglets cast · famille retoucher · `/studio#outils/ret-eclairer` · devis registre 18–27 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `ret-angles-perso` | Huit angles du personnage | onglets cast · famille retoucher · `/studio#outils/ret-angles-perso` · devis registre 11–17 (mesure) | Personnage |
| `ret-angles-decor` | Huit angles du décor | onglets decor · famille retoucher · `/studio#outils/ret-angles-decor` · devis registre 9–14 (mesure) | Décor |
| `ret-camera` | Déplacer la caméra | onglets cast, decor · famille retoucher · `/studio#outils/ret-camera` · devis registre 3–5 (mesure) | Personnage et Décor |
| `vid-animer` | Animer une image · variante de `vid-wan` | onglets prise · famille video · `/studio#outils/vid-animer` · devis registre 4–8 (hypothese) | Plan · choix de mouvement |
| `vid-prolonger` | Prolonger | onglets prise · famille video · `/studio#outils/vid-prolonger` · devis registre 6–10 (mesure) | Plan |
| `vid-parler` | Faire parler | onglets prise, montage · famille video · `/studio#outils/vid-parler` · devis registre 8–13 (mesure) | Montage |
| `vid-finaliser` | Agrandir une vidéo | onglets prise, montage · famille video · `/studio#outils/vid-finaliser` · devis registre 42–63 (mesure) | Finaliser · vidéo |
| `vid-prolonger-grok` | Prolonger avec consigne · partenaire · variante de `vid-prolonger` | famille video · `/studio#outils/vid-prolonger-grok` · devis registre 136–204 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-recadrer` | Élargir une vidéo | onglets prise · famille video · `/studio#outils/vid-recadrer` · devis registre 28–45 (hypothese) | Plan |
| `vid-detourer` | Détourer une vidéo · partenaire | famille video · `/studio#outils/vid-detourer` · devis registre 63–95 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-levres` | Synchroniser les lèvres · partenaire | onglets montage · famille video · `/studio#outils/vid-levres` · devis registre 280–420 (mesure) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-doubler` | Doubler une prise · partenaire | onglets montage · famille video · `/studio#outils/vid-doubler` · devis registre 165–248 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |
| `vid-effacer` | Effacer un objet | onglets prise · famille video · `/studio#outils/vid-effacer` · devis registre 25–38 (mesure) | Plan |
| `vid-fluidifier` | Fluidifier | onglets montage · famille video · `/studio#outils/vid-fluidifier` · devis registre 2–4 (mesure) | Montage |
| `vid-mouvement` | Copier un mouvement | onglets prise · famille video · `/studio#outils/vid-mouvement` · devis registre 17–25 (mesure) | Plan |
| `vid-genjutsu` | Genjutsu — remplacer un personnage · partenaire | onglets prise · famille video · `/studio#outils/vid-genjutsu` · devis registre 480–720 (hypothese) | Masqué. Nœud partenaire : reste au dépôt, hors première vue, hors envoi. |


## Lecture rapide des masques

- **Nœud partenaire.** Flux, Ideogram, GPT Image, Seedream, Nano Banana, Kling, Seedance, Vidu, H3 Max, Tripo, Hunyuan, Meshy, voix et musique et bruitage partenaires, doublage, lèvres, détourage vidéo, Genjutsu, et les autres lignes marquées partenaire. Présents dans le dépôt. Absents de la première vue et de l’envoi tant que le mode poids ouverts tient.
- **Pas branché.** Vidéo calée sur un son, UV, pièces 3D, monde en nuage de points, changement de voix, transcription, description d’image, gomme peinte, vectorisation. La raison déjà écrite dans `messages/fr.json` (`outils.why`) est celle qu’on garderait si un jour l’outil s’allume.
- **Licence.** Le choix « personnage » de Hunyuan 3D 2.1 est masqué en poids ouverts (licence hors UE, Royaume-Uni, Corée du Sud). Le volume ouvert reste TRELLIS.2.
- **Anime 2.5D du registre.** Neuf lignes sans graphe branché. Le chemin anime qui tourne est celui des sections.

## Ce qui n’est pas un usage

Blender distant (`docs/BLENDER-MCP.md`) n’est pas construit. Il n’entre pas dans l’écran. La formation d’un fichier de personnage (LoRA) n’a pas d’enregistrement sur Comfy Cloud : la planche de vues la remplace, décision déjà prise. On ne la réintroduit pas.
