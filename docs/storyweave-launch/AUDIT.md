# StoryWeave — audit d'ouverture publique

Date : 9 novembre 2026. Branche lue : `main` à `33d774d` (merge de #284). Aucun code d'application n'a été modifié. Le drapeau public n'a pas été ouvert. Aucun appel payant Comfy ou autre modèle n'a été lancé.

## Statut après implémentation (9 novembre)

La porte publique n'est pas ouverte. `STORYBOARD_CLOSED` reste vrai. Les liens de `creation-bar.tsx`, `project-chain.tsx` et `home.tsx` n'ont pas été changés. Aucun service payant n'a été appelé. Les statuts ci-dessous décrivent le code de cette branche, pas un compte réel.

| Finding | Statut | Preuve |
| --- | --- | --- |
| 1 Solde, refus, confirmation | partiel | Le premier clic Filmer lit le solde et affiche illisible, vide, trop bas ou non mesuré, sans envoi. Le second clic appelle `onStart`. `confirmRun` retourne `false` sur chaque refus et sur un échec d'envoi, et pose le message. Un 402 d'abonnement réel et un débit réel restent **NON VÉRIFIÉS**. |
| 2 Base du devis | corrigé dans l'outil | L'agent affiche le plafond 3 comme plafond, pas comme estimation fraîche (`agentCost`). La prise affiche le chiffre facturé et le plafond. La copie de facturation n'a pas été réécrite. |
| 3 Glisser et recalage | corrigé | La piste est lue avant les écouteurs. L'écart est calculé sur le tableau après le mouvement. Accepter recale. Refuser laisse le son. Test unitaire d'inversion 10 s / 8 s. |
| 4 Export monté | corrigé sur média local | `buildCut` pose image, voix, musique et texte. L'e2e écrit un MP4 réel (h264, aac, 2 s, départ 0, texte « Hello there » dans l'image). Pas un export de compte réel. |
| 5 Fichiers groupés | corrigé pour les sources connues | Le zip refuse de se télécharger si un fichier manque, et nomme le manque. Une génération réelle n'a pas été groupée : **NON VÉRIFIÉ** sur un média Comfy. |
| 6 Versions | corrigé | La version publiée porte le tableau, le montage et la conversation. Un JSON illisible retourne `null` et n'écrase pas. Une ancienne version sans montage ni conversation s'ouvre. |
| 7 Quatre tailles | partiel | 390, 844×390, 1024×600 et 1280×800 : pas de défilement horizontal, cibles d'au moins 44 px, vérifié par l'e2e. L'en-tête ne replie plus Cinéma / Anime sur le titre. La feuille courte laisse la timeline. La page d'attente (promesse sous le portrait, bouton coupé à 1024) n'a pas été redessinée. |
| 8 Feuille téléphone | partiel | La feuille défile. Le script n'est plus écrasé par une fiche plus haute que l'écran. Non revu touche par touche. |
| 9 Split, lecture, références | corrigé | Split coupe au temps, avec une raison visible s'il ne peut pas. La lecture branche l'audio quand une URL existe. Une pièce jointe est stockée comme chemin `Projets/…`, pas seulement comme nom. |
| 10 Poignées 44 px | corrigé | La zone de trim est de 44 px. Le dessin reste une prise fine. |
| 11 Durée réécrite | corrigé | La réponse dit quelle durée a été ramenée, et pourquoi. |
| 12 Cinéma / Anime | corrigé | Le même `UniverseSwitch` que le studio. Plus d'emplacement vide. |
| 13 Annuler un rendu | partiel, assumé | Stop abandonne un tour non envoyé. Un job déjà parti ne s'annule pas depuis cet écran. Pas de nouvelle route. |
| 14 Porte | non fait, voulu | Le booléen ouvrirait encore l'ancien tableau. Les quatre changements de liens sont listés plus bas et ne sont pas appliqués. |
| 15 Envoyer vide | corrigé | Le bouton est désactivé et la raison est visible. |
| 16 Menu Version | partiel | Non recontrôlé pixel à pixel après la feuille. |
| 17 Chaîne de l'attente | non fait | Le texte d'attente n'a pas été réécrit dans cette passe. |
| 18 Titre du document | corrigé | `?storyboard=sw` a sa propre description. La page reste `noindex`. |
| 19 JSON illisible | corrigé | Montage, versions et conversation : vide seulement si le fichier est blanc. Illisible : phrase, pas d'écrasement. |
| 20 Pistes tassées à 44 px | partiel | Un clip plus court que la cible peut encore paraître plus long que son temps. Non modifié : le temps stocké ne change pas. |
| 21 `performance.measure` | partiel | Un script dans l'en-tête avale cette seule exception sur les pages qui l'exécutent. Le document 404 de Next (`html#__next_error__`, `?storyboard=0`) ne lance pas les scripts de l'application : l'exception reste sur `next dev`. Le serveur de production de la CI (`next start`) ne contient pas ce profileur. **NON VÉRIFIÉ** ici par un `next start`. L'assertion du test n'a pas été affaiblie. |

## Verdict

**NO-GO pour l'ouverture publique.**

Le constat d'origine, sur `main` avant cette branche : l'export n'était pas une vidéo montée, le glisser jetait, Filmer pouvait partir sans montrer un solde illisible, et publier n'enregistrait pas le montage ni la conversation. Le tableau de statut ci-dessus dit ce que cette branche a changé. L'ouverture reste non : aucun compte réel n'a été débité, le 402 n'a pas été vu, et les quatre liens publics ne sont pas activés. On n'enlève pas une fonction pour écrire « prêt ».

## Ce qui a été regardé

- Source, tests et docs sur `main`.
- Interface locale `http://127.0.0.1:3000`, Chrome, agent simulé, fixture de rendu locale. Les captures sont dans `docs/storyweave-launch/captures/`. Chaque constat d'interface ci-dessous cite une capture inspectée ou un fichier:ligne.
- Lecture seule du site public, sans compte et sans suivre de session.

Ce qui reste **NON VÉRIFIÉ** : un vrai envoi Comfy, un vrai débit, un vrai 402 d'abonnement, un solde nul sur un compte réel, le téléchargement groupé de médias générés par le studio, et l'usage interactif de la production. Un MP4 local, généré dans le navigateur à partir d'une image et d'un son synthétiques, a été ouvert : h264, aac, durée 2 s, départ à 0, texte brûlé dans l'image. Ce n'est pas un export d'un compte.

## Route et drapeau

`?storyboard=sw` est un drapeau de fonction. Ce n'est pas une authentification et ce n'est pas une protection.

- `STORYBOARD_CLOSED` est `true` (`src/app/storyboard/closed.ts:6`). `/storyboard` montre la page d'attente.
- `asked === "sw"` monte StoryWeave même si la page est fermée (`src/app/storyboard/[[...id]]/page.tsx:68-72`). Un cookie `?storyboard=0` ne referme pas cette porte (commentaire de la même page, ligne 68).
- Passer `STORYBOARD_CLOSED` à `false` restaure l'ancien tableau (`StoryboardApp`), pas StoryWeave. Les deux interrupteurs sont distincts.
- En production, `https://www.uttu-studio.app/storyboard?storyboard=sw` répond 307, puis 307, puis 200 sur `https://u-ttu-studio.vercel.app/storyboard?storyboard=sw`. Le HTML final porte `data-storyboard-gate="sw"` et `data-storyweave`. Il ne porte pas `data-storyboard-holding`. `/storyboard` sur le même hôte porte `data-storyboard-gate="closed"` et le texte d'attente. Le drapeau est donc joignable sans compte. L'application interactive n'a pas été exercée en production.
- Le titre de page de `?storyboard=sw` reste celui de l'attente (`page.tsx:45-47`). `robots` est `noindex` pour les deux.

La barre de création envoie vers `/storyboard` et, tant que le drapeau est fermé, annonce « bientôt » (`src/components/app/creation-bar.tsx:167`). La chaîne de projet cache le lien StoryWeave (`src/components/app/project-chain.tsx:70`). L'accueil envoie « voir la suite » vers `/storyboard` (`src/components/landing/home.tsx:141`), donc vers la page d'attente.

## Inventaire

Légende : **tenu** = le code et l'interface font ce qui a été décidé ; **partiel** = une partie est là ; **absent** = la décision n'est pas réalisée.

| Décision | État | Preuve |
| --- | --- | --- |
| Conversation avec Uttu, devis avant envoi | Partiel | Le devis s'affiche avant l'écriture. L'arrêt avant l'envoi ne poste pas. Le chiffre affiché peut être le plafond, pas une mesure. La conversation disparaît au rechargement. |
| Panneaux personnage, lieu, scène | Partiel | Script, Audio, Cast, Lieux, Accessoires, fiche de plan. Audio ne enregistre rien. Cast et Lieux restent vides si le nom n'est pas une référence liée. |
| Quatre pistes, toujours | Tenu | `TRACKS` = video, voice, music, text (`src/lib/storyweave/timeline.ts:8`). Vues vides et remplies : 4 pistes. |
| Export = vidéo montée | Absent | `audio: []` (`storyweave.tsx:253`). Sans prise, le message est « Nothing filmed to export yet. » |
| Téléchargement groupé de chaque élément, avec tous ses fichiers | Partiel | Le zip existe. Les sons n'ont pas de source, donc lecture et téléchargement sont désactivés. |
| Déplacer un plan : Uttu propose le recalage, puis seulement l'accepte | Absent | Le glisser lève `parentElement` sur un événement déjà nul. Même si le commit passait, la question est calculée sur le tableau d'avant le déplacement. |
| Publier = version enregistrée, pas une publication sociale | Partiel | Le menu dit qu'il n'y a pas de lien public. La version ne contient que le tableau. |
| Garder les tableaux et versions déjà faits | Tenu pour les tableaux | La page d'attente le dit. Un fichier de montage illisible redevient vide sans message. |

### Conversation

Préparer l'intention ne poste pas. L'envoi n'a lieu qu'après « Go ahead » (`src/components/storyweave/use-turn.ts:164-178`). Si le devis n'est pas mesuré, l'écran et le plafond d'approbation prennent `U11_AGENT_CEILING` (3) et l'affichent comme une estimation (`use-turn.ts:209-213`, libellé `messages/storyboard/en.json` clé `storyboard.md.credits`).

Capture `captures/quote-1280x800.jpg` : « ≈ 3 credits estimated », « Nothing is spent without your OK. », « Go ahead » et « Not now ». L'agent de cette capture est simulé. Le « 3 » n'est pas un devis lu sur un compte.

Le champ vide a un bouton Envoyer toujours actif (`conversation.tsx:148`). `send` sort sans rien dire si le texte est vide (`use-turn.ts:123-124`).

Les messages vivent dans un `useState` (`storyweave.tsx:60`). Après rechargement, le tableau et la version restent, la bulle du visiteur non. Sonde locale : 1 bulle avant, 0 après, 2 plans encore là. Capture `captures/reload-1280x800.jpg`.

Une pièce jointe est ajoutée au texte par son nom de fichier (`storyweave.tsx:349-352`). Elle n'est pas versée comme référence.

### Panneaux

`captures/board-1280x800.jpg` : à 1280×800 la conversation, le panneau (Script, Audio, Cast 0, Places 0, Props 0) et les quatre pistes tiennent ensemble. Les plans disent « not filmed yet ». Voix « Morni… » et « Kai ». Musique « No music yet ». Texte du titre.

`captures/script-390x844.jpg` : le script montre la narration, « Uttu's proposal », Keep, et « Rewrite · ≈ 3 credits estimated ». Ce 3 est le plafond passé directement (`panel.tsx:182`). La seconde scène est coupée par la timeline.

`captures/audio-390x844.jpg` et `captures/audio-1280x800.jpg` : « 2 sounds · 0 recorded », lecture et téléchargement présents, « not recorded », « Record them · price shown before launch ». Le clic n'enregistre pas : il écrit « The price is shown before launch. Nothing is sent. » (`panel.tsx:204`). `cuesOf` est appelé sans table de sources (`panel.tsx:95`), donc `recorded` reste faux et `source` reste nul (`script.ts:58-64`).

La fiche de plan (`captures/shot-1280x800.jpg`) : « Film shot 2 », « MiniMax H3 · 5 s · 16:9 · one take », bouton « Film shot 2 ≈ 4 credits estimated », « Not now », et le texte qui dit qu'un rendu lancé va au bout. Le 4 est la mesure facturée H3 16:9 5 s (`src/lib/render/billed-quote.ts:39-54`, `credits: 4`, plafond 6). Le bouton n'imprime que le 4, via `quoteCredits` (`src/lib/prise/rendu.ts:26-31`) puis le libellé « estimated ». Le plafond 6 et le solde ne sont pas sur la fiche.

Le bouton est actif parce que le plan n'a pas de référence `qui`/`ou` sans image (`storyweave.tsx:358`, `panel.tsx:294`). « Kai » est le locuteur du dialogue, pas une carte. `devisPlan` ne bloque que les références sans id (`src/lib/storyboard/devis.ts:40-46`).

### Quatre pistes

Vides : `captures/chat-390x844.jpg` (« No voice yet », « No music yet »). Remplies : `captures/board-1280x800.jpg`. Débordement horizontal mesuré à 0 sur ces vues.

La lecture anime une tête de lecture (`timeline.tsx:42-58`). Elle ne joue ni l'image ni le son.

« Split » est libellé comme une coupe à la tête de lecture et appelle `duplicateOperation` (`storyweave.tsx:192-200`). Supprimer un clip vidéo archive le plan entier (`storyweave.tsx:203-212`).

Les poignées de trim font 14 px de large (`storyweave.css:236-239`). Le test e2e ne les voit pas : il mesure boutons, liens et champs, avec un seuil de 43,5 px (`e2e/storyboard-page.spec.ts:23-27`).

L'emplacement demandé de 8 s sur le premier plan est devenu 5 s à l'écran (`captures/script-390x844.jpg`, « 0:00–0:05 »). `withQuotableDurations` remplace par 5 toute durée non tarifée autre que 5 (`src/lib/storyboard/u11-agent.ts:115-121`). La réponse d'Uttu ne le dit pas.

### Export et fichiers

`onExport` ne met dans la vidéo que la prise, l'affiche ou une image, et passe `audio: []` (`storyweave.tsx:240-265`). Sans média, le journal affiche « Nothing filmed to export yet. » Capture `captures/after-move-1280x800.jpg`. Aucun MP4 n'a été produit dans cet audit. L'encodage réel avec image et son est **NON VÉRIFIÉ**.

`onFinish` envoie le fichier au montage du studio avec `confirmed: true` après une confirmation locale (`storyweave.tsx:267-284`). Ce chemin n'a pas été exercé : rien n'était filmé.

Le zip saute les URL qui échouent (`panel.tsx:32-39`). Sans URL, le groupe n'a rien à donner. Le téléchargement groupé d'un élément généré, avec tous ses fichiers, est **NON VÉRIFIÉ** sur de vrais médias.

### Déplacement et recalage

`onPointerDown` lit `event.currentTarget` plus tard, dans l'écouteur `pointermove` (`timeline.tsx:108-123`). React a alors remis `currentTarget` à nul. Le glisser lève `Cannot read properties of null (reading 'parentElement')`. Sonde locale : l'ordre reste « Shot 1 » puis « Shot 2 », `[data-sw-resync]` reste à 0, douze exceptions de ce texte. Le badge « 1 Issue » de `captures/after-move-1280x800.jpg` est l'overlay du serveur de développement pour cette exception, pas un contrôle du produit.

Le code qui suivrait un commit pose la même question sur le tableau d'avant le mouvement (`storyweave.tsx:176-189` appelle `propose(sb, frozen)`). `freezeAudio` fige la voix là où elle est (`timeline.ts:220-231`). `audioDrift` ne voit un écart que si ces positions ne collent plus aux plans (`timeline.ts:235-257`). Comparaison locale des deux fonctions, sans interface : contre le tableau d'avant, aucun écart ; contre le tableau après inversion des deux plans, `voice:shot-a` 0→8 et `voice:shot-b` 10→0. `acceptResync` existe (`timeline.ts:261-263`) et n'est pas atteint par ce geste.

### Publier

`publishVersion` copie le tableau, sans champ d'URL (`src/lib/storyweave/versions.ts:35-38`). Le menu le dit (`captures/versions-1280x800.jpg`, texte coupé par l'affiche : « A version stays in this project. There is no public link. »). La sonde a écrit « Version 1 · saved 01:58 AM », encore là après rechargement (`captures/reload-1280x800.jpg`).

La restauration réécrit le tableau sous l'id courant (`storyweave.tsx:362`). Elle ne restaure ni `SwEdit` ni la conversation. Une version publiée peut donc se rouvrir avec le montage d'une autre session.

Un JSON de montage ou de versions illisible redevient vide (`timeline.ts:59-62`, test `parseVersions("{")`). Rien n'est annoncé. Les tableaux d'histoire eux-mêmes ne sont pas effacés par la page d'attente (`captures/hold-1280x800.jpg` : « Nothing is deleted or migrated. »).

### Crédits, solde, échec

Filmer appelle `lancer`, qui remplit la file sans ouvrir `StoryboardConfirm` (`storyboard-page.tsx:206-214`). StoryWeave ne reçoit pas `notice` ni `echecs` (`storyboard-page.tsx:282-285`).

`tournerPlan` appelle `confirmRun` puis retourne `true` (`studio-session.tsx:1869-1870`). `confirmRun` relit le solde et `priseGate`. Solde nul : blocage, `setNotice`, retour (`studio-session.tsx:1734-1739`, `billed-quote.ts:149`). Un solde illisible produit la phrase « Solde illisible… ». Cette phrase n'est pas dans l'arbre StoryWeave.

Sonde locale, fixture de rendu, aucun POST vers un hôte payant : trois réponses **401** de `GET /api/billing/balance` (chemin seulement). Le clic « Film shot 2 » n'a produit aucun POST `/api/prompt`, aucun dialogue de confirmation, aucun texte de solde, aucun journal. Le bouton restait affiché avec « ≈ 4 credits estimated » (`captures/after-move-1280x800.jpg`). `balance()` retourne `null` si la lecture échoue (`src/lib/render/client.ts:363-378`).

Un 402 d'abonnement réel, un solde nul sur un compte réel, et la reprise d'un rendu interrompu depuis cet écran sont **NON VÉRIFIÉS**. La copie dit qu'un rendu déjà lancé va au bout (`captures/shot-1280x800.jpg`). `cancelRun` n'est pas branché ici.

L'agent, s'il échoue après acceptation, répond par la chaîne `storyweave.agentFailed` (`use-turn.ts:178`). Cette chaîne ne distingue pas 402, solde et abonnement.

### Modèles

- Intention : graphe ouvert `cinema.intent.qwen3vl-8b`, fichier `qwen3vl_8b_fp8_scaled.safetensors` (`src/lib/cinema/intent-workflow.ts:22-23`). `assertSubmittable` respecte le mode open-weights.
- Prise : « fidèle » → MiniMax H3, « rapide » → LTX-2.5 (`panel.tsx:283`, `src/lib/film/reglages.ts:30-31`). H3 est traité comme poids ouverts, avec le nom MiniMax H3 (`src/lib/open-weights.ts:18-31`). Le menu de la fiche n'offre pas d'autre moteur.
- Le seul devis H3 chiffré dans le bouton est la facture 5 s (4 crédits, plafond 6). Une autre durée non tarifée est ramenée à 5 ou le total du devis reste nul et le bouton se désactive avec « price shown before launch » (`panel.tsx:297`).
- L'emplacement Anime est un `span` vide (`storyweave.tsx:333-334`, commentaire TODO). Cinéma et Anime ne changent pas le moteur ni l'aspect dans cet écran.

### Navigation et langues

Anglais par défaut (cookie `u-ttu-locale`). Les clés `storyweave` sont les mêmes en EN, FR, DE, ES : le test unitaire `storyboard-i18n` passe. Visuel : EN sur les captures d'outil ; FR sur `captures/hold-fr-390x844.jpg` (« Ton histoire, tissée plan par plan. », « StoryWeave arrive »). DE et ES n'ont pas été photographiés.

Cinéma et Anime sont deux pastilles égales sur la page d'attente (`captures/hold-1280x800.jpg`). Dans l'outil, rien ne distingue les deux looks.

Largeur 1280 : retour studio par la flèche (`storyweave.tsx:341`). Largeur 390 : le lien studio du header est masqué (`.sw-show-wide`), le panneau s'ouvre en feuille (`storyweave.css:250-262`).

## UX

| Vue | 390×844 | 844×390 | 1024×600 | 1280×800 |
| --- | --- | --- | --- | --- |
| Attente | Titre et portrait. La phrase et « Back to the studio » sont sous le portrait. La chaîne coupe « Finish ». `hold-390x844.jpg` | Copie, bouton et portrait tiennent. `hold-844x390.jpg` | Le bouton n'est qu'une bande jaune en bas. Le portrait est coupé à droite. `hold-1024x600.jpg` | Copie, bouton, portrait. `hold-1280x800.jpg` |
| Conversation vide | Grand vide, compositeur, 4 pistes. `chat-390x844.jpg` | Le titre du panneau est coupé par la timeline. `chat-844x390.jpg` | Pas de débordement horizontal. `chat-1024x600.jpg` | `chat-1280x800.jpg` |
| Tableau écrit | 4 pistes lisibles, panneau derrière « Panel ». `board-390x844.jpg` | Bulle sur le champ. Panneau haut de 89 px. `board-844x390.jpg` | Les trois zones se lisent. `board-1024x600.jpg` | Les trois zones se lisent. `board-1280x800.jpg` |
| Fiche Filmer | Bouton, prix et raison visibles. La timeline couvre le bas de la feuille. `shot-390x844.jpg` | La fiche est une bande blanche. Le bouton est hors de la scène. `shot-844x390.jpg` | La carte s'arrête à « MiniMax H3 · 5 s · 16:9 ». Le bouton et le prix sont sous la timeline. `shot-1024x600.jpg` | Bouton, prix, raison. `shot-1280x800.jpg` |

Mesure à 844×390, fiche ouverte : la scène fait 89 px de haut (`y=48`). Le champ est en `y=80`, haut 44. La bulle du visiteur est en `y=60`, haut 46 : elles se recouvrent. Le bouton Filmer est en `y=352`, haut 48, dans une fenêtre de 390 px, en dehors du panneau (`y=48`, haut 89). Capture `shot-844x390.jpg`.

À 390, la feuille de panneau ne couvre pas la timeline (`storyweave.css:250-256`). Le bas du script et le bouton d'enregistrement sont au ras des pistes (`script-390x844.jpg`, `audio-390x844.jpg`).

Le compositeur, les boutons de piste et « Film shot 2 » atteints font au moins 44 px. Les poignées de trim font 14 px. L'input fichier est visuellement masqué (`.sw-sr`, `storyweave.css:281`) et n'est pas une cible.

États vides tenus : pistes voix et musique, cast à 0, « not filmed yet », « not recorded ». Le devis et le refus de filmer ont une phrase. L'échec de solde, lui, n'a pas d'état : l'écran ne change pas.

Focus : Envoyer, Filmer et les pistes sont des boutons. Split et Delete désactivés portent une raison dans `#sw-tl-why`, elle-même en `.sw-sr`. Le clavier n'a pas été parcouru touche par touche au-delà de ces rôles.

## Findings

### P0 — bloque l'ouverture

1. **Filmer ne montre pas le refus de solde et ne passe pas par la feuille de confirmation.** Bouton actif avec un prix (`panel.tsx:294`, `shot-1280x800.jpg`). `lancer` saute `StoryboardConfirm` (`storyboard-page.tsx:206-214`). `confirmRun` peut `setNotice` et revenir (`studio-session.tsx:1737-1739`) pendant que `tournerPlan` retourne quand même `true` (`studio-session.tsx:1869-1870`). StoryWeave n'affiche pas `notice`. Sonde : 401 sur `/api/billing/balance`, clic sans POST, sans phrase, sans dialogue (`after-move-1280x800.jpg`).
2. **Le devis affiché peut être un plafond ou une vieille facture, présenté comme une estimation fraîche.** Agent : plafond 3 (`use-turn.ts:209-213`, `quote-1280x800.jpg`). Prise : 4 facturés le 30 octobre, plafond 6 non affiché (`billed-quote.ts:39-54`, `shot-1280x800.jpg`).
3. **Déplacer un plan ne propose pas le recalage.** Le geste jette (`timeline.tsx:117`). Le calcul, s'il était atteint, interroge le tableau d'avant le mouvement (`storyweave.tsx:176-189`). `acceptResync` n'est pas appelé.
4. **L'export n'est pas la vidéo montée des quatre pistes.** `audio: []` (`storyweave.tsx:253`). Sans prise, refus explicite (`after-move-1280x800.jpg`). Décision JD non tenue.
5. **Chaque élément généré n'est pas téléchargeable avec tous ses fichiers.** L'audio n'a pas de source (`panel.tsx:95` et `204`, `audio-1280x800.jpg`). Le zip n'a donc rien à grouper pour les voix.

### P1

6. Publier ne fige pas le montage ni la conversation (`versions.ts:35-38`, `storyweave.tsx:60` et `362`). Rechargement : `reload-1280x800.jpg`.
7. À 844×390 le champ, la bulle et le bouton Filmer se recouvrent ou sortent (`shot-844x390.jpg`, mesures ci-dessus). À 1024×600 la fiche coupe le bouton Filmer sous la timeline (`shot-1024x600.jpg`) et la page d'attente coupe « Back to the studio » (`hold-1024x600.jpg`). À 390 la promesse et le bouton d'attente sont sous le portrait (`hold-390x844.jpg`).
8. La feuille téléphone laisse la timeline manger le bas du script (`script-390x844.jpg`).
9. Split duplique (`storyweave.tsx:192-200`). La lecture ne joue pas les médias (`timeline.tsx:42-58`). Une pièce jointe ne devient pas une référence (`storyweave.tsx:349-352`).
10. Poignées de trim à 14 px (`storyweave.css:236`).
11. Durée 8 s réécrite en 5 s sans le dire (`u11-agent.ts:115-121`, `script-390x844.jpg`).
12. Emplacement Anime vide (`storyweave.tsx:333-334`). Le look du projet ne change pas les moteurs de cet écran.
13. Un rendu lancé ne s'annule pas depuis ici (copie de `shot-1280x800.jpg`). La reprise d'un job interrompu n'est pas dans cet écran.
14. Ouvrir le public avec le seul booléen actuel ramène l'ancien tableau, et les liens studio / accueil n'ouvrent pas StoryWeave (`page.tsx:69-72`, `creation-bar.tsx:167`, `project-chain.tsx:70`, `home.tsx:141`).

### P2

15. Envoyer reste actif à vide (`conversation.tsx:148`).
16. Le menu Version est coupé par l'affiche (`versions-1280x800.jpg`).
17. La chaîne de l'attente coupe « Finish » / « MONTAGE » à 390 (`hold-390x844.jpg`, `hold-fr-390x844.jpg`).
18. Le titre du document de `?storyboard=sw` reste celui de l'attente (`page.tsx:45-47`).
19. Un montage illisible redevient vide sans phrase (`timeline.ts:62`).
20. Les pistes visuelles sont tassées à 44 px minimum (`timeline.tsx:25-26`), ce qui peut décaler un clip plus court que ~1,2 s par rapport au temps stocké. Non vu sur les plans de 5 s de cette session.
21. Spec e2e `storyboard-page` : exception `performance.measure` « StoryboardPage » « cannot have a negative time stamp » sur le serveur de dev. Les assertions de porte, avant cette ligne, passent. Non revu sur un build de production.

## Matrice de tests

| Contrôle | Résultat | Nature |
| --- | --- | --- |
| `npx tsc --noEmit` | exit 0 | Vérifié sur cet arbre |
| `npm test` | 1240 tests, 1239 pass, 0 fail, 1 skip (« blender absent ») | Vérifié. Le skip n'est pas StoryWeave |
| `e2e/storyweave.spec.ts` projet desktop | pass (5,9 s) | Agent simulé, quatre pistes, devis, arrêt avant POST. Pas un rendu réel |
| `e2e/storyboard-page.spec.ts` desktop | 3 pass, 4 skip (porte fermée : U1.1, legacy, bulle), 1 fail | Le fail est l'exception `performance.measure`, reproduite seule ensuite |
| Specs U1.1, settle, cinema-p0, cinema-workspace | skip dès `STORYBOARD_CLOSED` | Non exécutées comme parcours produit. La porte les coupe |
| UI locale Chrome, agent simulé, fixture de rendu | parcours ci-dessus | Simulé. Aucun POST vers un hôte payant observé |
| 401 `/api/billing/balance` pendant le clic Filmer | observé, chemin seul | Solde local illisible. Pas un 402 d'abonnement réel |
| Glisser un plan | exception, ordre inchangé, pas de proposition | Vérifié dans le navigateur |
| `audioDrift` avant / après inversion | 0 écart avant, 2 écarts après | Vérifié en appel direct des fonctions |
| HTML public closed / sw | 200 après redirections, portes distinctes | Lecture seule. Interactif **NON VÉRIFIÉ** |
| Envoi Comfy réel, débit, 402, MP4 avec son, zip de médias générés | — | **NON VÉRIFIÉ** |

Les tests n'ont pas été modifiés pour masquer le fail.

### Cette branche

| Contrôle | Résultat |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | 1245 tests, 1244 pass, 0 fail, 1 skip |
| `e2e/storyweave.spec.ts` desktop | pass. Quatre tailles, quatre pistes, plafond nommé, durée dite, voix ouverte proposée, partenaire masqué |
| `e2e/storyweave-export.spec.ts` desktop | pass. MP4 local : h264 960×540, aac 48 kHz stéréo, durée 2,03 s, départs à 0, texte « Hello there » dans l'image, volume moyen au-dessus de −40 dB |
| `e2e/storyboard-page.spec.ts` desktop | 2 pass, 4 skip, 1 fail. Le fail est toujours `performance.measure` sur le document 404 de `next dev` |
| Couverture du catalogue | 69 outils, un binding chacun, `invoke: runOutil`. Voir `TOOLS.md` |

Les captures d'après sont dans `docs/storyweave-launch/captures/after/`. Les captures d'avant, dans `captures/`, n'ont pas été écrasées.

## Risques

**Données.** Les tableaux d'histoire ne sont pas migrés ni supprimés par la page d'attente. Une version publiée ne contient pas le montage : restaurer peut associer un ancien tableau au montage courant. La conversation ne survit pas au rechargement. Un fichier `.uttu/sw-edit-*.json` illisible efface le montage à l'écran sans toucher aux fichiers média.

**Sécurité.** Le drapeau `sw` est public. Il ne cache pas l'outil à quelqu'un qui connaît l'URL. Aucune clé, jeton ou réglage de compte n'a été lu, affiché ou photographié. Les captures d'attente montrent le bouton « CREDITS » sans chiffre. Les captures d'outil ne montrent pas de solde. Aucune session Google ou Vercel n'a été ouverte.

**Crédits.** Le bouton Filmer affiche un prix et peut appeler la file alors que le solde n'a pas été lu. Dans la sonde, rien n'est parti (0 POST). Sur un compte réel, `confirmRun` poste si le solde couvre le plafond : ce cas est **NON VÉRIFIÉ**, et l'absence de phrase en cas de refus est vérifiée. L'agent peut faire approuver « ≈ 3 credits estimated » alors que 3 est le plafond de secours. Un rendu lancé n'a pas d'annulation dans cet écran ; un second clic après un échec invisible n'a pas été prouvé idempotent de bout en bout.

## Ce que JD doit faire lui-même avant toute ouverture

Sur un preview, avec son propre compte. Cet audit ne le fait pas.

1. Accepter un devis d'Uttu et vérifier que le chiffre vient d'une mesure, pas du plafond 3.
2. Filmer un plan qui a une image. Lire le solde avant, le plafond, et le débit après.
3. Provoquer un solde illisible, un solde trop bas, et un 402 d'abonnement. Vérifier qu'une phrase apparaît et qu'un second geste ne reposte pas.
4. Déplacer un plan qui a une voix. Uttu doit demander avant de recaler. Refuser, et vérifier que le son ne bouge pas.
5. Exporter un tableau qui a image et son. Ouvrir le fichier : les quatre pistes doivent y être.
6. Télécharger un personnage, un lieu et un plan générés : tous les fichiers liés, dans le même paquet.
7. Publier, recharger, rouvrir un tableau ancien et une version ancienne. Le montage et les répliques doivent être ceux de cette version.
8. Reprendre un rendu interrompu sans le relancer à l'aveugle.

## Lot unique, dans cet ordre

Un seul lot. Pas de chantier séparé pour l'esthétique.

1. **Solde et confirmation, avant tout envoi depuis StoryWeave.** Afficher dans l'outil le refus de `priseGate` (illisible, vide, trop bas, 402, abonnement) et un chemin de reprise déjà existant (feuille crédits, récupération). Ne pas appeler `lancer` tant que ce refus n'est pas visible. Ne pas imprimer le plafond 3 ni la facture 4 comme une estimation fraîche : montrer la base (mesuré, facturé, plafond) et le plafond qui bloque. `tournerPlan` ne doit pas retourner le succès quand `confirmRun` est resté sur place.
2. **Déplacement.** Garder l'élément cible avant la fin de l'événement, pour que le glisser ne jette plus. Calculer l'écart sur le tableau **après** le déplacement. Persister le figé seulement comme proposition. `acceptResync` reste le seul geste qui recale. Refuser laisse le son où le visiteur l'a laissé.
3. **Export monté et fichiers groupés.** La vidéo exportée emporte image, voix, musique et texte quand ces médias existent. Le panneau Audio obtient une vraie source par réplique, et le téléchargement de l'élément (personnage, lieu, plan, voix) met tous les fichiers associés dans le même zip. Tant que (3) n'est pas là, l'outil ne se dit pas prêt : on ne retire pas la décision pour débloquer la porte.
4. **Versions.** La version publiée inclut le montage (`SwEdit`) et la conversation. Restaurer remet les trois. Un fichier illisible affiche une phrase et ne remplace pas le montage par du vide.
5. **Ensuite seulement, les libellés et la tenue.** Split coupe au temps ou change de libellé. La durée réécrite est dite. Les poignées atteignent 44 px. À 844×390 et 390×844, le champ, la fiche Filmer et le bouton d'attente restent visibles et non couverts. L'emplacement Anime suit le look du projet, ou le contrôle n'est pas là.
6. **En dernier, la porte.** Les changements minimaux sont listés ci-dessous. Ils ne font pas partie de cet audit et ne doivent pas précéder 1 à 3.

Hors lot : refonte d'architecture, nouvelles pistes, nouveau moteur, reprise des PR #112 et #278.

## Changements minimaux de porte, non faits

À faire seulement après le lot, et seulement si JD ouvre.

1. `src/app/storyboard/[[...id]]/page.tsx` : le rendu de `/storyboard` devient le même que la branche `asked === "sw"` (lignes 69-72). Mettre `STORYBOARD_CLOSED` à `false` seul monterait `StoryboardApp`, l'ancien tableau.
2. `src/components/app/creation-bar.tsx:167` : le lien storyboard vise cette même adresse. Aujourd'hui il vise `/storyboard` et, porte fermée, la page d'attente.
3. `src/components/app/project-chain.tsx:70` : le lien StoryWeave, aujourd'hui retiré quand la porte est fermée, vise la même adresse.
4. `src/components/landing/home.tsx:141` : le lien d'attente vise la même adresse au moment de l'ouverture. Aujourd'hui il ouvre la page d'attente.
5. `?storyboard=sw` reste un drapeau. On ne le décrit pas comme un secret. `?storyboard=0` reste la fermeture déjà prévue.

Ces quatre liens n'ont pas été changés. `page.tsx` a reçu le titre de `?storyboard=sw` seulement. `STORYBOARD_CLOSED` n'a pas bougé.

## Liste d'ouverture

À faire plus tard, seulement si JD ouvre. Rien de cette liste n'est appliqué ici.

1. Les quatre changements de route ci-dessus, dans cet ordre, après que JD a validé un compte réel.
2. Sur le preview, avec la clé de JD : un devis dont la base est dite, un plan filmé, un solde illisible, un solde trop bas, un 402, un déplacement puis un refus de recalage, un export réel, un zip groupé, une version rouverte, un tableau ancien.
3. Tant que (2) n'est pas fait, l'outil n'est pas ouvert. Le drapeau `?storyboard=sw` reste le seul accès.
