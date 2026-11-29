# Repérage 3D (DÉCOR)

Un seul outil de lieu, « Repérer un lieu », dans l'écran DÉCOR. On cherche un lieu (nom, adresse,
coordonnées, lien de carte ou fichier KML/KMZ/GeoJSON), on cadre la vue en 3D, on choisit un rendu,
puis on capture.

L'ancienne carte 2D (MapLibre, photos de rue, « Garder ce lieu ») est fondue dans cet outil depuis la v2 :
plus de bloc en double sous l'entrée, plus de devis « ≈ 13 crédits » (guide de maquette non mesuré).
Ce que la carte 2D apportait est repris dans la feuille 3D :

- ouverture d'un fichier de lieu (KML, KMZ, GeoJSON), lu localement ;
- photos de rue libres autour du lieu (Panoramax, puis Mapillary si un jeton est configuré), avec
  précédente / suivante, « Chercher jusqu'à 1000 m », vue 360° recadrable (Photo Sphere Viewer) ;
- le pâté de maisons autour de la vue (`Lieux/<id>.quartier.json`) part avec chaque capture : la
  maquette de PRISE l'affiche comme avant.

## Pourquoi pas Google

Les conditions de Google Maps Platform interdisent de capturer ou d'exporter Street View, Map Tiles
et Photorealistic 3D Tiles, et de les envoyer à un modèle d'IA (voir
`/workspace/concours/STREETVIEW-CONDITIONS.md`, hors dépôt). Cet outil n'utilise aucune donnée Google.

## Pile technique

| Rôle | Source | Licence / conditions |
| --- | --- | --- |
| Bâtiments, routes, eau, parcs (monde) | OpenStreetMap via les tuiles vectorielles OpenFreeMap (schéma OpenMapTiles, z14) | ODbL 1.0, « © contributeurs OpenStreetMap », « OpenFreeMap © OpenMapTiles » |
| Relief (monde) | Terrain Tiles, Mapzen / Tilezen sur AWS Open Data (Terrarium, z13) | Attribution requise : voir https://github.com/tilezen/joerd/blob/master/docs/attribution.md |
| Sol en Photo-carte (Suisse) | SWISSIMAGE, WMTS swisstopo (z16, et z17 au centre : ≈ 0,8 m par pixel, 450 m autour du lieu, 300 m sur téléphone) | OGD swisstopo, « © swisstopo » |
| Relief (Suisse) | swissALTI3D, profil DTM2 de geo.admin (au plus 16 lignes, 40 requêtes/min, cache par lieu). Terrain Tiles reste le repli. | OGD swisstopo, « Relief : swissALTI3D © swisstopo » |
| Bâtiments réels, toits compris (Suisse) | swissBUILDINGS3D 3.0, 3D Tiles `3d.geo.admin.ch/.../v1/20260520/`, b3dm + Draco | OGD swisstopo, « Bâtiments : swissBUILDINGS3D 3.0 © swisstopo » |
| Recherche de lieu | Photon (komoot), données OSM | Utilisation raisonnable : envoi à la validation seulement, 1 requête/s, cache 10 min |
| Photo de rue compagne | Panoramax (puis Mapillary si un jeton est configuré) | Auteur et licence affichés sous la photo |
| Rendu | three.js (MIT), décodage @mapbox/vector-tile (BSD-3) et pbf (BSD-3) | — |

Pas de Cesium ni de compte ion (ni de librairie 3D Tiles : `3d-tiles-renderer` exige three ≥ 0.167) : le moteur (`src/components/app/reperage/engine.ts`) est chargé à la
demande (`import()` + `next/dynamic`, `ssr: false`) et ne pèse rien tant que l'outil n'est pas ouvert.
Les coordonnées et liens sont lus localement : ils n'atteignent jamais le géocodeur.

## Toits réels en Suisse (swissBUILDINGS3D)

Quand le lieu est en Suisse (`inSwitzerland`), la ville OSM s'affiche d'abord, puis les vrais bâtiments
swisstopo la remplacent autour du lieu (« Toits réels swisstopo en chargement… » sur la vue, puis
« Toits réels swissBUILDINGS3D : N bâtiments » sous le nom du lieu). Code : `src/lib/repere3d/swiss-buildings.ts`
(fonctions pures, testées) et `decodeSwiss` / `loadSwiss` dans le moteur.

- **Lecture** : le tileset racine, puis ses tilesets externes, sont parcourus et seules les tuiles de
  contenu qui touchent le cercle sont gardées, les plus proches d'abord (rayon 560 m, 160 tuiles max ;
  téléphone 360 m, 70 tuiles). Seul l'hôte `3d.geo.admin.ch` en https est suivi.
- **Décodage** : b3dm → glTF (Draco) avec `GLTFLoader` + `DRACOLoader` de three ; le décodeur Draco est
  servi par le site (`public/draco/`, Apache-2.0), aucun CDN. Les sommets passent de glTF (Y en haut) à
  ECEF (+ `RTC_CENTER`), puis en latitude, longitude et hauteur ellipsoïdale, puis dans le repère local.
- **Calage en hauteur** : en Suisse le sol est swissALTI3D (LN02). La médiane de l'écart entre la base
  de chaque bâtiment (hauteur ellipsoïdale) et ce relief retire le géoïde une fois. Sans swissALTI3D,
  la même médiane se calcule sur Terrain Tiles.
- **Couture** : bâtiments swisstopo dans le rayon, volumes OSM au-delà (centre de l'emprise), un seul
  maillage. Les couleurs swisstopo sont adoucies (toits brique, murs clairs) pour rester sobres.
- **Repli** : réseau refusé, tuile manquante ou rien de trouvé → volumes OSM, message « Toits réels
  indisponibles ». La capture attend au plus 8 s que les toits arrivent.

## Gestes

- Souris : glisser = déplacer, clic droit ou Maj + glisser = tourner et incliner, molette = zoom.
- Tactile, 1 doigt : déplacer. 2 doigts, **un seul sens à la fois** (`src/lib/repere3d/gesture.ts`) :
  tourner les doigts = pivoter, glisser les deux doigts vers le haut ou le bas = incliner, pincer = zoomer.
  Zone morte : 9° de rotation, 16 px de glissé commun, 8 % d'écart ; le premier seuil franchi gagne et reste
  jusqu'au lever des doigts. Glisser vers le haut couche la caméra vers l'horizon.
- Boutons (44 px) sous la vue, jamais sur le cadre 16:9 : tourner, incliner, rapprocher / éloigner
  (ou avancer / reculer en vue rue).

## Rendus

- **Photo-carte** : sol coloré (ou SWISSIMAGE en Suisse), volumes éclairés.
- **Volumes** : maquette grise, contours légers.
- **Trait** : lignes d'encre (profondeur + normales), aplat blanc.
- **Trait + ombres** : idem, ombres portées en trame de points.

Réglages (repliés) : azimut et hauteur du soleil, focale (FOV), épaisseur du trait, densité de trame.
Préréglages lumière : matin, midi, soir (position solaire réelle du jour, bornée au-dessus de l'horizon).

## Champs et dégagement

Sous la vue, six champs numériques : latitude, longitude, cap, inclinaison, focale (équivalent 36×24,
`focalFor = 12 / tan(fov / 2)` sur le champ vertical), hauteur au-dessus du sol. Un rayon autour de
l'œil refuse la capture s'il est dans le sol, dans un volume, trop près d'un mur, ou sous un toit.
La vue « Au sol » avance le long de la rue (puis sur le côté) jusqu'à un point dégagé, pour ne plus
se poser sous la gare de Lausanne.

## Trajet et guide

« Garder cette position de caméra » garde jusqu'à 8 poses **par partie**. Dix mouvements, chacun avec une phrase simple,
partent du cadrage courant. Le départ est doux ou à vitesse constante. Plusieurs parties partagent le lieu
déjà chargé (6 parties, 30 s au plus), sur une barre colorée avec une règle de temps. « Voir cette partie »
joue la partie active ; « Tout voir » joue la barre. « Exporter la vidéo guide », dès l'étape 2,
écrit un MP4 muet H.264 dans le navigateur, sans devis : 1280×720 en 16:9 (720×1280 si le cadre est déjà en 9:16),
24 images/s, durée de la timeline bornée entre 2 et 30 s. « Ensuite : crée le décor » reprend ce même fichier.
Uttu propose un seul mouvement à partir du cadrage (orbite si la vue est haute, poussée au niveau de la rue) :
« Prendre l’idée d’Uttu » écrit les poses, « Pas maintenant » ferme la carte. « Appliquer ce mouvement » reste le bouton du mouvement choisi. Aucun appel de modèle.
Le guide est le rendu Volumes (aplats colorés éclairés), pas le trait ni la profondeur. En Suisse,
l'orthophoto SWISSIMAGE est drapée sur le sol (WMTS gratuit, « © swisstopo » dans la ligne de
sources et dans le JSON de la capture, pas incrustée dans l'image que le modèle lirait comme une
enseigne). Le bouton « Filmer ce mouvement » ouvre le devis de `prise-previs` (« ≈ X credits estimated »)
et n'appelle Comfy qu'après confirmation.

## Capture

« Capturer ce cadrage » enregistre dans le coffre local, dossier `Lieux/` :

- `<id>-3d-<horodatage>.jpg` : image couleur 1536×864 ;
- `.depth.png` : profondeur linéaire, proche = blanc, bornes `near`/`far` dans le JSON ;
- `.lines.png` : carte de traits ;
- `.json` : lieu, caméra (lat/lng, cap, inclinaison, FOV, focale 24×36, hauteur), soleil, rendu, sources,
  attribution complète ;
- `<id>.quartier.json` : bâtiments OSM et rues autour de la vue (130 m, 70 m sur téléphone, le double
  si la vue tombe sur une place), relief relatif, pour la maquette de PRISE.

Le lieu apparaît dans la galerie DÉCOR et dans PRISE. L'image couleur est le cadre structurel du
geste « décor depuis un cadre » (InstantX + Lotus, ≈ 5 crédits) ; l'outil affiche le devis estimé et **ne lance rien** avant confirmation.

## Fiche lieu

Chaque décor créé depuis un cadrage écrit la fiche du lieu dans le projet (`Lieux/fiches.json`) : graine, ambiance, souhait, photos de rue libres (clés `rue-…` / `pano-…`, jamais les fichiers importés) et nom du décor. Une nouvelle capture à moins de 120 m reprend ces réglages (bouton « Garder les réglages du lieu », actif par défaut) pour que les plans d'un même lieu se ressemblent davantage. Les photos ne reviennent que si elles sont encore proposées autour du nouveau cadrage. La graine ne garantit pas un décor identique : la profondeur change avec l'angle. Code : `src/lib/repere3d/fiche.ts`.

## Attribution

La ligne courte reste visible sur la vue et dans chaque capture ; le détail (y compris la liste complète
des sources du relief) est sous « Sources et licences ». OpenStreetMap est toujours cité en premier.

## Tests

- `tests/reperage-3d.test.ts` : métadonnées de capture, attribution, limiteur et cache du géocodeur,
  décodage d'une tuile synthétique, soleil, détection de la Suisse.
- `tests/reperage-3d-v2.test.ts` : ECEF ↔ géodésique, glTF → repère local, découpe b3dm, parcours du
  tileset (hôte swisstopo seul), calage en hauteur, attribution swisstopo, décodeur Draco local, gestes à
  deux doigts (zone morte, rotation, inclinaison, zoom).
- `e2e/reperage-3d.spec.ts` : parcours complet hors ligne (tuiles, relief, géocodeur, swissBUILDINGS3D
  simulés), toits réels prêts, boutons sous la vue, geste de rotation sans inclinaison et l'inverse,
  plus de carte 2D en DÉCOR ; variante sans WebGL, géocodeur limité (429).
- `e2e/rue-photos.spec.ts` : photos de rue dans la feuille 3D même si la carte est refusée, avec et sans
  WebGL, précédente / suivante, cibles 44 px.
- `e2e/parcours.spec.ts` : DÉCOR → capture 3D → maquette PRISE avec le pâté de maisons.
- Les fixtures (`e2e/fixtures/reperage-tile.pbf`, `reperage-terrain.png`) sont synthétiques et
  régénérables : `node scripts/reperage/make-fixtures.mjs`. `swissbuildings-lausanne.b3dm` est une vraie
  tuile swissBUILDINGS3D de Lausanne (12 Ko, OGD « © swisstopo »).

## Limites connues

- Toits réels seulement en Suisse et seulement dans le rayon (560 m / 360 m) : au-delà, et partout ailleurs
  dans le monde, ce sont des volumes OSM à toit plat. La couture se voit en plan large.
- swissBUILDINGS3D n'a pas de textures de façade : murs et toits sont des aplats colorés.
- Le calage en hauteur est global : sur une pente forte, un bâtiment peut flotter ou s'enfoncer de 1 à 2 m.
- Hors Suisse, les hauteurs OSM sans `height`/`building:levels` retombent à une hauteur par défaut.
- Photos de rue : dépendent de Panoramax (et de Mapillary avec jeton). Si le service ne répond pas, la
  section le dit et propose de chercher plus loin.
- Le geste à deux doigts est testé par des pointeurs simulés dans Chromium ; à valider sur un vrai téléphone.

## Suites possibles

- Toits réels ailleurs quand une source ouverte existe (ex. bâtiments 3D ouverts d'autres pays).
