# Workflow import

Adding a tool is one file: `src/workflows/<group>/<id>/manifest.ts`, exporting `manifest`.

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
  | { kind: "select"; key: string; required: boolean; label: Copy; options: { value: string; label: Copy }[] }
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

Controls stay simple: text, a file, a select, a number, a toggle. No node names on the sheet.

## Folder

```
src/workflows/<group>/<id>/manifest.ts
public/workflows/placeholder.svg
```

`<group>` is the purpose group (`gaming`, `video`, `sound`, `edit`, `finish`, `cinema`, `story`, `3d`). Placement on a StoryWeave tab does not change the folder: a character turnaround lives in `src/workflows/story/turnaround-sheet/` because its purpose group is `story`.

## Who lists it

| Billing | Credits shelf | Subscription shelf | StoryWeave |
|---|---|---|---|
| `partner` | Yes, when `placement.surface` is `quick` | No | Only when `surface` is `storyweave` |
| `mixed` | Same as partner. The card names the CPU node. | No | Same |
| `gpu` | Never | Yes | The tab still lists it, marked as a Comfy subscription, with no credit figure |

`creditsWorkflows()` returns partner and mixed quick tools only. `subscriptionWorkflows()` returns `gpu` only. `actionsForTab(tab)` is the StoryWeave hook. The panel calls it for Characters, Locations, Props, Scenes and Audio. There is no second tool list inside StoryWeave.

A story-production workflow is an action on that tab, not also a quick tool. The home shelves of the existing catalogue are unchanged. Imported quick tools render in their own purpose rows (`data-import-outil`), so the catalogue count stays the catalogue's.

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

`source: "unavailable"` has no quote. A missing quote never becomes 0 and never enables a paid run.

The visible line reuses `pricePhrase` (`≈ X credits estimated`, with `per second` or `per image` when that is the unit). A range is `≈ low–high credits estimated`. An `llmExtra` flag adds a short line that the language-model step is not in the figure. No second price table.

## Confirm, then the existing client

A paid run calls `spendAllowed(ceiling, confirmed)` from `src/lib/creation/quotes.ts`. `confirmed` is true only after the existing confirm dialog (`data-tool-ask`). The sheet does not submit on the first click.

The run uses the session `RenderClient` (`src/lib/render/client.ts`). That client already attaches the visitor's Comfy key (`extra_data.api_key_comfy_org` for a pasted key, `auth_token_comfy_org` for a session). The import engine does not read, store or log the key, and it does not open its own connection to Comfy.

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

- `gpuQueueEnabled()` is false (the production default): refuse before any POST, code `subscription`.
- `gpuQueueEnabled()` is true: `client.submit` the graph on the Cloud GPU queue. A 402 `PAYMENT_REQUIRED` still comes back as `subscription` from the existing client. No second attempt.

### Refusals before any POST

| Code | When |
|---|---|
| `confirm` | Quote exists and `confirmed` is not true |
| `no-quote` | `price.source` is `unavailable` |
| `missing` | A required control is empty |
| `consent` | A voice file is present and consent is not given |
| `unwired` | No API graph was supplied, or a slot does not match one |
| `custom-nodes` | The manifest lists custom nodes the caller did not pass in `runtimeNodes` |
| `subscription` | Billing is `gpu` and the GPU queue is off, or the client returned 402 `PAYMENT_REQUIRED` |
| `open-weights` | The existing graph guard refuses a partner node (`graphVerdict`). The default build has this guard on. Nothing is posted. |

`runtimeNodes` defaults to an empty list. A template that needs KJNodes, Essentials, LayerStyle or another custom pack is listed and priced, and it does not submit until the headless runtime reports those nodes.

An open-weights build refuses a partner graph inside `client.submit` before the network. Pass `openWeightsMode: false` on the client only in a credits build (`NEXT_PUBLIC_OPEN_WEIGHTS_MODE=off`), which is the existing switch. The engine does not grow a second switch.

## Thumbnail

`public/workflows/placeholder.svg` is the shared picture. Every manifest sets `thumbnailPlaceholder: true` and points at it until a real result replaces both. The card sets `data-thumb-placeholder` and the picture's accessible name says it is a placeholder. It is not a result.

## Placement of the first thirty

StoryWeave has no import hook of its own. `actionsForTab` is that hook, and the panel renders it. Tabs follow STUDIO_INTENT: Characters, Locations, Props, Scenes, Audio. Props has no row in this thirty.

| # | Template | Studio id | Surface | Group | Billing |
|---|---|---|---|---|---|
| 1 | `api_minimax_h3_max_recast` | `h3-max-recast` | Characters | story | partner |
| 2 | `template_seedance2_0_viral_videos_character_swap` | `seedance-character-swap` | Characters | story | partner |
| 3 | `templates-sprite_sheet` | `sprite-sheet` | quick | gaming | partner |
| 4 | `template_purz_nb2_single_image_sprite_sheet` | `sprite-sheet-animated` | quick | gaming | mixed (BiRefNet CPU) |
| 5 | `api_google_nano_banana_create_turnaround_sheet` | `turnaround-sheet` | Characters | story | partner |
| 6 | `api_kling4_video_edit` | `kling4-video-edit` | Scenes | story | partner |
| 7 | `template_seedance2_storyboard_to_video` | `storyboard-to-video` | Scenes | story | partner |
| 8 | `api_tripo_p2_multiview_to_model` | `tripo-p2-multiview` | quick | gaming | partner |
| 9 | `api_hunyuan3d_retopo_uv` | `hunyuan-retopo-uv` | quick | gaming | partner |
| 10 | `api_meshy_t2_5_smart_topology_i2m` | `meshy-smart-topology` | quick | gaming | partner |
| 11 | `api_patina_material_t2m` | `patina-material` | quick | gaming | partner |
| 12 | `api_bytedance_seedream_5_0_layer_separation` | `seedream-layers` | quick | edit | partner |
| 13 | `api_fishaudio_drama3_directed` | `drama3-directed` | Audio | sound | partner |
| 14 | `templates-multiple_consistent_shots-nb_pro` | `consistent-shots` | Characters | story | partner |
| 15 | `template_3x3_contact_sheet` | `contact-sheet` | Characters | story | partner |
| 16 | `templates_3d_match_game_art_style.app` | `game-art-sprite` | quick | gaming | partner |
| 17 | `templates-2x2_grid-iso_miniatures` | `iso-miniatures` | quick | gaming | partner |
| 18 | `api_kling_motion_control3` | `kling-motion-control` | Scenes | story | partner |
| 19 | `api_seedance2_5_video_editing` | `seedance-video-edit` | Scenes | story | partner |
| 20 | `api_beeble_switchx_video_edit` | `beeble-switchx` | Locations | story | partner |
| 21 | `api_veed_fabric_1_0` | `veed-fabric` | Scenes | story | partner |
| 22 | `api_minimax_h3_max_camera_control` | `h3-camera-orbit` | Scenes | story | partner |
| 23 | `template_horizontal_vertical_extension` | `aspect-extend` | Scenes | story | partner |
| 24 | `api_kling4_r2v` | `kling4-reference-video` | Scenes | story | partner |
| 25 | `api_fishaudio_voice_clone_tts` | `fish-voice-clone` | Audio | sound | partner |
| 26 | `api_elevenlabs_speech_to_speech` | `eleven-speech-to-speech` | Audio | sound | partner |
| 27 | `api_sonilo_music1_5` | `sonilo-song` | Audio | sound | partner |
| 28 | `templates-color_illustration` | `color-line-art` | quick | cinema | partner |
| 29 | `video_wan21_scail2_character_replacement` | `scail2-replacement` | Characters | story | gpu |
| 30 | `api_magnific_skin_enhancer` | `magnific-skin` | quick | finish | partner |

`storyboard-to-video` is a Scenes action (a board the visitor already has a story for). It is not a home button that turns a sentence into a film.

`scail2-replacement` stays on Characters so the partner swaps are not the only character-replacement action, and it never appears among credits tools. Recast is the credits path for the same job.

Seedance character swap keeps the warning that Seedance often refuses a real face.
