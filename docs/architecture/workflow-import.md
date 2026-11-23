# Workflow import

Adding a tool is a manifest plus the converted graph beside it: `src/workflows/<group>/<id>/manifest.ts` (exporting `manifest`) and `graph.api.json`.

The studio index `src/lib/workflow-import/catalog.gen.ts` is generated from that folder by `node scripts/index-workflows.mjs`. Do not edit the index by hand. The unit test fails when the folder and the index disagree.

This contract is what a later Gaming section builds on. A new sprite sheet, PBR map or mesh tool is a new manifest in `src/workflows/gaming/<id>/`. It does not get a new runner, a new quote table or a new confirm dialog.

STUDIO_INTENT wins over the old Cast / Set / Shoot / Edit pipeline. Story production (a character, a place, a prop, a shot, a voice) is an action on the matching StoryWeave tab. Anything else is a quick tool in a purpose group.

## Manifest (schema 1)

```ts
type Locale = "en" | "fr" | "de" | "es";
type Copy = Record<Locale, string>;
type PurposeGroup = "edit" | "video" | "sound" | "3d" | "finish" | "gaming" | "cinema" | "story";
type StoryTab = "characters" | "locations" | "props" | "scenes" | "audio";
type Billing = "partner" | "mixed" | "gpu";
type Output = "image" | "video" | "audio" | "mesh";

type Control =
  | { kind: "text" | "textarea"; key: string; required: boolean; label: Copy }
  | { kind: "file"; key: string; media: "image" | "video" | "audio" | "mesh"; required: boolean; label: Copy; max?: number }
  | { kind: "select"; key: string; required: boolean; label: Copy; options: { value: string; label: Copy; credits?: number; high?: number }[]; defaultValue?: string }
  | { kind: "number"; key: string; required: boolean; label: Copy; min: number; max: number; step?: number; defaultValue: number }
  | { kind: "toggle"; key: string; label: Copy };

type Price =
  | { source: "unavailable" }
  | {
      source: "estimate_credits";
      /** Declared rate or flat figure. Not a live Comfy call. */
      unit: "run" | "second" | "image" | "layer" | "minute" | "frames";
      credits: number;
      /** Top of a declared range. Absent means the same as credits. */
      high?: number;
      /** frames: credits apply to each block of this many frames (Beeble is 30 / 30). */
      per?: number;
      /** Quantity used when the visitor has not set one. Per-second tools default to 5. */
      exampleQuantity?: number;
      /** A language-model step in the template is not inside credits. */
      llmExtra?: boolean;
    };

interface WorkflowManifest {
  schema: 1;
  /** Shelf order. Lower comes first. Unique across the folder. */
  rank: number;
  /** Studio id. Lowercase, hyphenated. This is the #outils/<id> address. */
  id: string;
  /** Official Comfy Cloud template id. */
  template: string;
  group: PurposeGroup;
  placement:
    | { surface: "storyweave"; tab: StoryTab }
    | { surface: "quick" };
  billing: Billing;
  /** CPU nodes a mixed template runs locally (BiRefNet). Empty otherwise. */
  localCpu: string[];
  /** Custom ComfyUI nodes the headless runtime must already have. */
  customNodes: string[];
  /** Partner node class names, from the template graph. */
  partnerNodes: string[];
  model: string;
  output: Output;
  title: Copy;
  line: Copy;
  inputs: Control[];
  price: Price;
  /** Public path. A placeholder until a real result exists. */
  thumbnail: string;
  /** True while the picture is not a real result. The card flags it. */
  thumbnailPlaceholder: boolean;
  /** Voice upload: the visitor confirms they may use it. Same rule as the catalogue. */
  consent?: boolean;
  /** seedance-faces: Seedance often refuses a real face. */
  warning?: "seedance-faces";
  /** Set only when this template is already a Router tool id in src/lib/router/catalog.ts. */
  routerTool?: string;
  /** Filled only from a real API graph. Key matches an input key. */
  slots?: { key: string; node: string; input: string }[];
}
```

`id` matches `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`. `template` is the Comfy id, which may contain underscores. Two manifests cannot share an `id` or a `template`. A template already in `TEMPLATES_OFFICIELS` or `OUTILS` is a duplicate and is rejected.

Controls stay simple: text, a file, a select, a number, a toggle. No node names on the sheet. A select may give every option its own `credits` and `high` (the same declared estimate, not a live call). The price line and the confirm dialog follow the open choice. `defaultValue` is that choice; without it, the control opens on the first option.

## Folder

```
src/workflows/<group>/<id>/manifest.ts
src/workflows/<group>/<id>/graph.api.json
public/workflows/placeholder.svg
```

`<group>` is the purpose group (`gaming`, `video`, `sound`, `edit`, `finish`, `cinema`, `story`, `3d`). A character turnaround lives in `src/workflows/story/turnaround-sheet/` because its purpose group is `story`.

`graph.api.json` is the official template converted to ComfyUI API (prompt) format. The converter is `src/lib/workflow-import/ui-to-api.ts`. It resolves links, flattens subgraphs to `parentId:innerId`, writes widget values onto inputs, and drops Note, MarkdownNote, Reroute and Primitive* nodes. `scripts/convert-workflow-templates.ts` reads `templates/<name>.json` from the public `Comfy-Org/workflow_templates` repo (or a local cache) and writes the file. It does not call Comfy.

Node classes are checked against `src/lib/workflow-import/comfy-nodes.json`, vendored from ComfyUI `nodes.py`, `comfy_extras` and `comfy_api_nodes` (the sha is in that file). `scripts/write-workflow-gaps.ts` records unknown classes and missing required inputs in `gaps.gen.ts`. A gap refuses the run before any POST.

## Who lists it

StoryWeave stays as it is. Its tool hook is `studioToolBindings` (`src/lib/storyweave/studio-tools.ts`): catalogue rows only, drawn by the shot desk and the sound desk, run with `runOutil`. These imports are not catalogue rows. They are not added to that hook, and no StoryWeave component, layout or flow changes for them.

`placement.surface: "storyweave"` remains in the schema for a later hook that already exists. `actionsForTab(tab)` reads it and returns nothing for this thirty, because every row here is `quick`. Nothing in StoryWeave calls `actionsForTab`.

| Billing | Credits shelf on the tools page | Subscription shelf |
|---|---|---|
| `partner` | Yes, when `placement.surface` is `quick` | No |
| `mixed` | Same as partner. The card names the CPU node. | No |
| `gpu` | Never | Yes, with no credit figure |

`creditsWorkflows()` returns partner and mixed quick tools only. `subscriptionWorkflows()` returns `gpu` only. The home shelves of the existing catalogue are unchanged. Imported tools render in their own purpose rows (`data-import-outil`), so the catalogue count stays the catalogue's.

## Price

The figure is the inventory's free `estimate_credits` reading, stored on the manifest. The app does not call Comfy to price a tool.

| unit | Quote |
|---|---|
| `run` | `credits`, ceiling `high` or `credits` |
| `second` | rate × seconds (default 5, or `exampleQuantity`) |
| `image` | rate × images (default `exampleQuantity` or 1) |
| `layer` | rate × layers (default 1) |
| `minute` | rate × minutes (default 1) |
| `frames` | rate × blocks of `per` frames (default one block) |

`plus` is a flat number of credits added after the rate. It is inside the displayed total, so a run of 284 plus 39 per image shows `≈ 323 credits estimated` at one image and scales when the count changes. A declared range sets `high`. The sheet and the confirm line show `≈ low–high credits estimated`, and both ends scale with the chosen length. A wide range that must not underquote is stored as the upper figure alone. `source: "unavailable"` has no quote. A missing quote never becomes 0 and never enables a paid run.

The card reuses `pricePhrase`. With no length chosen, a per-second or per-image rate keeps `per second` or `per image`. Once the visitor sets a length or a count, the sheet and the confirm dialog show the scaled total as `≈ X credits estimated`. The model name stays on the card next to that figure. Tools that do the same job sit together, cheapest first. An `llmExtra` flag adds a short line that the language-model step is not inside the number. No second price table. These figures are declared readings. The app does not call Comfy to price a tool.

## Confirm, then the existing client

A paid run calls `spendAllowed(ceiling, confirmed)` from `src/lib/creation/quotes.ts`. `confirmed` is true only after the existing confirm dialog (`data-tool-ask`). The sheet does not submit on the first click.

The run uses the session `RenderClient` (`src/lib/render/client.ts`) through `runImported`. That client already attaches the visitor's Comfy key (`extra_data.api_key_comfy_org` for a pasted key, `auth_token_comfy_org` for a session). The import engine does not read, store or log the key, and it does not open its own connection to Comfy. With no key linked, `runImported` returns before any upload. The open-weights guard is checked on the graph before the upload as well.

## Execution path

`executionPlan(manifest)` picks the path. `submitImported` is the only function that may call the client, and only after the plan says so.

### `partner`

1. If `routerTool` is set and `creditRoute(routerTool)` exists, the plan is `router`. The caller uses `runRouterJob` (`src/lib/router/run.ts`). None of the first thirty set `routerTool`: they are not in the Router catalogue.
2. Otherwise the plan is `headless`. `client.submit(graph)` posts the API graph to `/api/prompt`. Partner nodes bill the visitor's credits. The graph has no GPU checkpoint, so this is the GPU-less ComfyUI path (the same client the studio already uses for a partner graph).
3. HTTP 402 is classified by the client (`isSubscriptionRequiredType`, including `PAYMENT_REQUIRED`). The engine turns that into `RenderError` code `subscription` and does not start a second run. There is no silent fallback onto another model.

### `mixed`

Same headless path as partner. `localCpu` names the CPU node (BiRefNet on the animated sprite sheet). The partner nodes are the visitor's credits. The CPU node is not a GPU subscription and the tool stays on the credits shelf. The card says which CPU node runs locally.

### `gpu`

The plan is `gpu-queue`. It is never a credits tool and never shows `≈ X credits estimated`.

- `gpuQueueEnabled()` is false (the production default): `submitImported` refuses before any POST, code `subscription`.
- The tools-page sheet and `runImported` keep a GPU workflow disabled even when the queue flag is on. It stays on the subscription shelf and never shows `≈ X credits estimated`.
- A 402 `PAYMENT_REQUIRED` still comes back as `subscription` from the existing client. No second attempt.

### Refusals before any POST

| Code | When |
|---|---|
| `confirm` | Quote exists and `confirmed` is not true |
| `no-quote` | `price.source` is `unavailable` |
| `missing` | A required control is empty |
| `consent` | A voice file is present and consent is not given |
| `unwired` | No API graph was supplied, a required file has no slot, or `gaps.gen.ts` lists an unknown class or a missing required input |
| `custom-nodes` | The manifest lists custom nodes the caller did not pass in `runtimeNodes` |
| `subscription` | Billing is `gpu` and the GPU queue is off, or the client returned 402 `PAYMENT_REQUIRED` |
| `open-weights` | The existing graph guard refuses a partner node (`graphVerdict`). The default build has this guard on. Nothing is posted. |

`runtimeNodes` defaults to an empty list. A template that needs KJNodes, Essentials, LayerStyle or another custom pack is listed and priced, and it does not submit until the headless runtime reports those nodes.

An open-weights build refuses a partner graph inside `client.submit` before the network. Pass `openWeightsMode: false` on the client only in a credits build (`NEXT_PUBLIC_OPEN_WEIGHTS_MODE=off`), which is the existing switch. The engine does not grow a second switch.

## Thumbnail

`public/workflows/placeholder.svg` is the shared picture. Every manifest sets `thumbnailPlaceholder: true` and points at it until a real result replaces both. The card sets `data-thumb-placeholder` and the picture's accessible name says it is a placeholder. It is not a result.

The card picture itself is keyed by job id in `src/lib/outils/vignettes.ts`, like the catalogue cards: a job listed there shows its 640x400 still (and its loop) instead of the family glyph. A manifest clears `thumbnailPlaceholder` and points `thumbnail` at that still only when the picture is a real result of that workflow; a composed picture leaves the manifest on the placeholder.

## Placement of the first thirty

Every row is a quick tool on the tools page, in the purpose group below. Story production (a character, a place, a shot, a voice) uses the `story` or `sound` group. It does not add a control to StoryWeave.

| # | Template | Studio id | Group | Billing |
|---|---|---|---|---|
| 1 | `api_minimax_h3_max_recast` | `h3-max-recast` | story | partner |
| 2 | `template_seedance2_0_viral_videos_character_swap` | `seedance-character-swap` | story | partner |
| 3 | `templates-sprite_sheet` | `sprite-sheet` | gaming | partner |
| 4 | `template_purz_nb2_single_image_sprite_sheet` | `sprite-sheet-animated` | gaming | mixed (BiRefNet CPU) |
| 5 | `api_google_nano_banana_create_turnaround_sheet` | `turnaround-sheet` | story | partner |
| 6 | `api_kling4_video_edit` | `kling4-video-edit` | story | partner |
| 7 | `template_seedance2_storyboard_to_video` | `storyboard-to-video` | story | partner |
| 8 | `api_tripo_p2_multiview_to_model` | `tripo-p2-multiview` | gaming | partner |
| 9 | `api_hunyuan3d_retopo_uv` | `hunyuan-retopo-uv` | gaming | partner |
| 10 | `api_meshy_t2_5_smart_topology_i2m` | `meshy-smart-topology` | gaming | partner |
| 11 | `api_patina_material_t2m` | `patina-material` | gaming | partner |
| 12 | `api_bytedance_seedream_5_0_layer_separation` | `seedream-layers` | edit | partner |
| 13 | `api_fishaudio_drama3_directed` | `drama3-directed` | sound | partner |
| 14 | `templates-multiple_consistent_shots-nb_pro` | `consistent-shots` | story | partner |
| 15 | `template_3x3_contact_sheet` | `contact-sheet` | story | partner |
| 16 | `templates_3d_match_game_art_style.app` | `game-art-sprite` | gaming | partner |
| 17 | `templates-2x2_grid-iso_miniatures` | `iso-miniatures` | gaming | partner |
| 18 | `api_kling_motion_control3` | `kling-motion-control` | story | partner |
| 19 | `api_seedance2_5_video_editing` | `seedance-video-edit` | story | partner |
| 20 | `api_beeble_switchx_video_edit` | `beeble-switchx` | story | partner |
| 21 | `api_veed_fabric_1_0` | `veed-fabric` | story | partner |
| 22 | `api_minimax_h3_max_camera_control` | `h3-camera-orbit` | story | partner |
| 23 | `template_horizontal_vertical_extension` | `aspect-extend` | story | partner |
| 24 | `api_kling4_r2v` | `kling4-reference-video` | story | partner |
| 25 | `api_fishaudio_voice_clone_tts` | `fish-voice-clone` | sound | partner |
| 26 | `api_elevenlabs_speech_to_speech` | `eleven-speech-to-speech` | sound | partner |
| 27 | `api_sonilo_music1_5` | `sonilo-song` | sound | partner |
| 28 | `templates-color_illustration` | `color-line-art` | cinema | partner |
| 29 | `video_wan21_scail2_character_replacement` | `scail2-replacement` | story | gpu |
| 30 | `api_magnific_skin_enhancer` | `magnific-skin` | finish | partner |

`storyboard-to-video` sits in the Story group. It is not a home button that turns a sentence into a film.

`scail2-replacement` is the subscription shelf only. It never appears among credits tools. Recast is the credits path for the same job.

Seedance character swap keeps the warning that Seedance often refuses a real face. Sample files are not added, and no copy names a character.

## Batch 2

Forty-six more official templates use the same folder and the same confirm path. A second model for the same job is kept. Only an exact copy (same template, same model, same settings) would be skipped. None of this batch is that.

Purpose groups stay the ones above. Cast, Shoot and Story are `story`. Sound is `sound`. Gaming is `gaming`. Edit stays `edit`. Upscale, relight and HDR are `finish`. Pub & Marque (a subject with a product, an exploded view) is `cinema`, the picture group. The sofa swap is `edit`, because it changes a picture, and it stays closed: no evaluable price.

Within a group, alternatives for one job are neighbours, cheapest first. The card shows the model name and `≈ X credits estimated`. Seedance 2.5 at 1080p, the seven-shot Kling sheet and Seedance extend stay, at the expensive end of their job.

## Atelier d'import (conception validée par JD le 22.11.2026)

Le pipeline complet est décrit dans la Page « Atelier d'import Comfy — conception ». Rien n'est importé sans la validation de JD (fiche du lundi), rien n'est dépensé sans son oui écrit sur un montant, rien ne fusionne sans son OK.

### B1 — relevé du catalogue

- `src/lib/workflow-import/upstream.ts` : fonctions pures (lecture de `templates/index.json`, des empreintes des fichiers de workflow, de la liste Router de `docs.comfy.org/llms.txt`, des versions ComfyUI ; comparaison de deux relevés ; note en français).
- `scripts/upstream-snapshot.ts [sortie.json] [--no-schemas]` : écrit un relevé daté (par défaut `src/lib/workflow-import/upstream/snapshot.json`). Sources publiques seulement : aucun compte Comfy, aucun crédit.
- `scripts/upstream-diff.ts <avant.json> <après.json> [--json]` : nouveaux, modifiés (`usage` exclu : il bouge chaque jour) et retirés, pour les templates et les modèles Router, plus les nouvelles versions ComfyUI.
- Le relevé versionné sert de point de départ. La routine quotidienne compare un relevé frais à celui-ci et écrit la note dans le Vault ; elle ne modifie pas le dépôt.

### B2 — compte dérivé

- Les tests lisent le nombre de workflows dans le dossier `src/workflows/` au lieu d'un « 81 » écrit en dur : un import ajoute un dossier, l'index suit, aucun nombre à modifier.
- `scripts/convert-workflow-templates.ts --template <nom> --to src/workflows/<groupe>/<id>` convertit un template qui n'a pas encore de manifeste (`src/lib/workflow-import/convert-target.ts` refuse un template déjà importé, un id déjà pris, un dossier ou un groupe inconnu). Sans argument, le script garde son comportement : il rafraîchit les templates déjà importés.

### B7 — fiche de validation, registre daté, verrou

- `src/lib/workflow-import/validation.ts` : fonctions pures. La fiche du lundi liste chaque candidat avec son métier (carte visée), son modèle, son chemin (« Crédits seuls » ou « Abonnement Cloud + crédits »), son prix (« ≈ X crédits estimés », estimation gratuite), sa licence et pourquoi il est utile, puis deux cases : « Importer » et « Écarter ». Aucune case cochée = en attente, le candidat revient la semaine suivante. Les deux cases cochées = fiche refusée.
- Une fiche ne part pas tant qu'un champ est « à compléter » : le tri remplit métier, licence et raison avant.
- `src/lib/workflow-import/upstream/registre.json` : registre versionné, en ajout seul. Chaque ligne garde la décision (coché / en attente / écarté), la date où elle a été enregistrée, la fiche d'origine et l'empreinte du template. Une fiche déjà enregistrée est refusée. Un candidat écarté ne revient que si son template change ; un candidat coché ne revient pas.
- Verrou : `assertValidated` refuse tout candidat dont la dernière décision n'est pas « coché » (« … n'est pas coché par JD … : rien n'est importé. »). `convert-workflow-templates.ts --template` l'appelle avant tout téléchargement ou écriture. Rafraîchir les templates déjà importés n'en a pas besoin.
- `scripts/upstream-validation.ts` : `candidats <avant> <après> [--out]` (candidats bruts depuis deux relevés B1), `fiche <candidats.json> [--date] [--out]`, `appliquer <fiche.md> [--date]` (écrit le registre), `statut <template:nom | router:id>`. Rien n'y télécharge, n'importe ni ne dépense.

### B3 — brouillon de manifeste

- `src/lib/workflow-import/draft.ts` : à partir du graphe converti et du relevé B1 du template, écrit un manifeste qui passe `defineWorkflow` : nœuds partenaires (classes `api` de `comfy-nodes.json`), facturation (`partner`, sinon `gpu`), sortie (nœud Save / Preview), contrôles et slots depuis `LoadImage` (picture), `LoadVideo` (clip), `LoadAudio` (sound), `Load3D` (model), et le texte du prompt (« Ce qui change » après un fichier, « Ce qu'on voit » sinon), rang suivant, vignette placeholder, prix `unavailable` ou estimation gratuite.
- Ce qu'il faut relire est listé en tête du fichier : traductions, prix, nœuds custom ou inconnus, rattachement `jobs.ts` (B4), classement RUNNABLE / CLOSED dans les tests.
- `convert-workflow-templates.ts --template … --to …` écrit le brouillon juste après le graphe, seulement pour un template coché (verrou B7).
- Contrôle sur les 81 graphes déjà importés : même facturation et mêmes slots de fichiers que les manifestes écrits à la main ; sortie identique sauf une planche (vidéo + images).

### B4 — rattachement et doublons

- `src/lib/workflow-import/attach.ts` : la « forme » d'une carte (ce qu'elle demande et ce qu'elle rend, ex. `image+text→image`). Doublon probable : même template, ou même modèle et même forme qu'une option existante. Carte proposée : une carte de `jobs.ts` qui a déjà une option de même forme et le même chemin (GPU ou crédits), classée par groupe et mots communs ; sinon « nouvelle carte » ; si seule la forme correspond, « à trancher ».
- `convert-workflow-templates.ts --template` écrit la proposition en tête du brouillon. `jobs.ts` reste modifié à la main.
- Contrôle sur `jobs.ts` (chaque option retirée de sa carte puis replacée) : la bonne carte est proposée 25 fois sur 29, en premier 23 fois sur 29.

### B5 — chemin et licence

- `src/lib/workflow-import/licence.ts` : la ligne « Licence » d'un candidat. Avec le graphe : fichiers de poids lus contre la table déjà vérifiée (`OPEN_MODEL_LICENCES` de `cinema/workflow-policy.ts`, avec sources), fichier restreint nommé, nœuds partenaires (classes `api` de `comfy-nodes.json`) → conditions du fournisseur. Sans graphe : l'index (`openSource`). Ce qui n'est pas dans la table reste « à lire », jamais deviné.
- Jumeau Router : pour un template partenaire `api_<fournisseur>_…`, le modèle Router du même fournisseur qui contient tous les mots propres du template (le plus proche d'abord). Il donne un chemin « Crédits seuls » sans abonnement Cloud ; la fiche l'affiche « à vérifier ».
- Relevé 16.10 → 22.11 : 17 jumeaux probables sur 94 nouveaux templates ; 72 lignes « nœud partenaire », 22 « poids ouverts : licence à lire ».

### B6 — nœuds à jour

- `scripts/refresh-comfy-nodes.ts [--ref vX.Y.Z] [--note sortie.md]` : clone superficiel de la version ComfyUI (la dernière publiée par défaut) dans `/tmp`, relance `vendor-comfy-nodes.py` puis `write-workflow-gaps.ts`, et écrit une note : classes nouvelles ou retirées, entrées changées, cartes qui gagnent un trou (elles disparaissent jusqu'à correction) ou qui n'en ont plus. GitHub public seulement, aucun crédit.
- `src/lib/workflow-import/nodes-diff.ts` : la comparaison, pure.
- Garde-fou : si une classe utilisée par un graphe importé perd une entrée (enfants des listes dynamiques compris), l'ancienne liste est gardée et le script sort en erreur ; `--force` écrit quand même.
- `vendor-comfy-nodes.py` suit maintenant les fonctions qui construisent les entrées pas à pas (`inputs = [...]`, `if flag: inputs.append(...)`, `extend`, `*(… if flag else [])`, une fonction qui en appelle une autre, un drapeau transmis par son nom, une boucle `range()`), avec les valeurs par défaut des drapeaux. Test : `tests/vendor-comfy-nodes.test.ts`.
- 22.11.2026 : premier essai vers v0.46.0 refusé par le garde-fou (Seedream V2, Seedance 2 Reference et Kling Omni Pro perdaient toutes leurs entrées d'options ; avec cette liste, la conversion d'un template Seedream mettait la taille dans `seed`). Après correction du lecteur : `comfy-nodes.json` passe de 258f880 (15.11) à v0.46.0 (a277b5b, 18.11), 1043 classes (+5), 47 classes avec des entrées en plus (souvent des options que l'ancien lecteur ne voyait pas), aucune perdue, aucun trou nouveau ni réparé.

### B8 — captures et résumé de PR

- `e2e/atelier-capture.spec.ts` : capture d'une carte en desktop et mobile, seulement sur demande (`ATELIER_CARD=<carte> [ATELIER_SHOTS=dossier]`), ignorée sinon. La carte est ouverte, jamais lancée : aucun appel Comfy.
- `src/lib/workflow-import/pr-summary.ts` et `scripts/import-pr-summary.ts <id> [--shots dossier] [--out pr.md]` : le résumé en français pour JD — ce que fait la carte, où elle apparaît, modèle, chemin (et jumeau Router), prix « ≈ X crédits estimés », licence, captures, reste à faire (rattachement, trous, lignes « à relire » du brouillon).

### B9 — retraits et modèle par défaut

- `src/lib/workflow-import/retirements.ts` : alertes pour la fiche du lundi — template importé retiré de l'index (retirer ou remplacer la carte), template importé modifié (reconvertir le graphe), modèle Router utilisé retiré de la liste, arrêt annoncé par un fournisseur pour un modèle utilisé (`KNOWN_SHUTDOWNS`, vérifié à la source : `openai/gpt-5-nano` le 11.12.2026). `upstream-validation.ts alertes <avant> <après>`.
- Règle du modèle par défaut : la première option d'une carte est le défaut ; les options au même tarif (même unité) vont du moins cher au plus cher ; des unités différentes ne se comparent pas sans mesure. `orderIssues` liste les écarts ; un changement d'ordre change le défaut et passe par une PR et l'OK de JD. Écart actuel : « Retoucher une image » (Ideogram 4.6 précis, 18, après Kling 4, 20).

### B10 — modèles Router

- Même chaîne pour un nouveau modèle Router (crédits seuls, sans abonnement Cloud) : il arrive sur la fiche (B7, `router:<id>`), et `scripts/router-draft.ts <owner/model>` refuse tant qu'il n'est pas coché.
- Coché : lit le schéma public (`docs.comfy.org/router-schemas/<id>.json`, gratuit) et écrit un brouillon en français — champs obligatoires, champs média, outils existants aux mêmes médias (cartes possibles), esquisse de `CreditRoute` à finir à la main. Le prix reste « à estimer » ; rien n'est branché dans l'app.
- `src/lib/workflow-import/router-draft.ts` : la lecture du schéma (`$ref` suivis) et le brouillon ; `creditRoutes()` dans `src/lib/router/catalog.ts` expose la liste des outils crédits.
