# U*TTU Studio

**Préparer un plan, choisir son modèle et retrouver ses prises dans un seul studio.** Notre objectif est de rendre la création multimodale accessible sur sa machine, sur son serveur ou auprès du fournisseur choisi. Commencer par CINEMA, ANIME et 3D. L’agent Hermes reste facultatif. Les guides seront accessibles sans compte.

**What works today** · The shipping app still uses Comfy for generation. This branch documents the migration to provider-native workflows and self-hosted models. Research entries are not live tools.

[Manifeste](MANIFESTO.md) · [État du code](docs/sovereign/AUDIT.md) · [Architecture](docs/sovereign/ARCHITECTURE.md) · [Plan de livraison](docs/sovereign/ROADMAP.md) · [Veille](docs/sovereign/UPDATE_STRATEGY.md) · [Reprendre le travail](docs/sovereign/WORK_HANDOFF.md)

## Explorer les modèles · branche de recherche

[Consulter la matrice des capacités](registry/README.md) · [Lancer et comprendre la veille](docs/sovereign/UPDATE_STRATEGY.md)

Les fiches distinguent la documentation, les vérifications et les essais. Avec Node 24, on peut comparer des voies sans clé ni achat. Pour chercher comment séparer les calques d’une image sur sa machine, depuis la racine du dépôt :

~~~sh
npm ci
node registry/cli.ts check
node registry/cli.ts explore '{"project":"advertising","operation":"layers","inputs":["image"],"output":"image","localOnly":true}'
node registry/cli.ts show ming02-layer
~~~

Le sélecteur donne des pistes et explique ses exclusions. Les essais de rendu, l’installation guidée et l’interface native restent à réaliser.

## Current application · version actuelle

Open-source AI film studio on ComfyUI. Cinema and Anime share one chain: Cast, Set, Shoot, Edit, Finish. You write the shot, keep named references for people and places, then stage, shoot and cut. Every render runs on **your** Comfy account and is paid with **your** Comfy credits. The app shows « ≈ X credits estimated » before it spends one.

StoryWeave Alpha is public at `/storyboard`: talk through the idea, lay out the board, then cut on a timeline.

Live: <https://uttu-studio.app> (landing) · studio: <https://uttu-studio.app/studio>, which opens on <https://u-ttu-studio.vercel.app/studio> because Comfy login is allowlisted there for now · source: [MIT](LICENSE) · languages: English (default), French, German, Spanish. A language chosen in the top bar is kept.

<p>
<img src="docs/screenshots/readme-studio-1280.webp" width="49%" alt="Studio entry: the creation bar, Uttu and the tools">
<img src="docs/screenshots/readme-outils-1280.webp" width="49%" alt="Tools by family">
</p>
<p>
<img src="docs/screenshots/readme-cast-1280.webp" width="49%" alt="Cast">
<img src="docs/screenshots/readme-prise-1280.webp" width="49%" alt="Shoot">
</p>

## Cinema and Anime

Two doors, the same five steps. Cinema uses models tuned for live action. Anime uses models tuned for animation.

| | Path |
| --- | --- |
| Cinema | `/studio/cinema/cast` |
| Anime | `/studio/anime/cast` |
| Guide | `/guide`, `/guide/cinema`, `/guide/anime` |

The default catalogue is **48 tools** paid with credits (`NOMBRE_OUTILS_CREDITS` in `src/lib/outils/nombre.ts`: the Router cards, plus place scouting). The Tools cards also list imported Comfy Cloud workflows (`src/lib/workflow-import/`). Those are billed in credits, but Comfy queues them (`POST /api/prompt`) only for an account with an active Comfy Cloud subscription: without one, Comfy answers 402 `subscription_inactive`, partner nodes included. Each model says which kind it is: « Credits only » (Router) or « Cloud subscription + credits » (Cloud workflow); a card opens on its credits-only model when it has one, and a Cloud workflow checks the account (`GET /customers/cloud-subscription-status`) before anything is sent. Uttu’s knowledge pack and `tests/outils-nombre.test.ts` stay in lockstep with that catalogue count. The landing page count is `NOMBRE_OUTILS`: the Tools cards of the build (one card per job, 61 on a credits build).

Cast, Set, Shoot and Finish in the **ANIME** and **CINEMA** sections keep specialised GPU workflows and need a Comfy Cloud subscription:

- Anime: Krea 2 Turbo plus a style LoRA, Wan 2.2 with AniSora, Real-ESRGAN anime.
- Cinema: Klein and Qwen stills, LTX or MiniMax H3 takes, SeedVR2 finish.

A visitor who is not signed in, or whose Comfy account has no active subscription, does not enter Cinema or Anime. The studio shows one calm screen: these universes use dedicated GPU models reserved for a Comfy subscription, and models marked « Credits only » in Tools work with credits alone. There is no standard-model fallback and no purchase button. A 402 from Comfy stays a server-side safety net and does not start another job.

Everywhere else, Edit is a timeline in the browser (voice, music, MP4 export, no render). Finish upscales what you kept; it does not regenerate the shot.

## StoryWeave Alpha

`/storyboard` is StoryWeave Alpha (`STORYBOARD_CLOSED` is `false` in `src/app/storyboard/closed.ts`). The studio bar, the project chain and the landing page link here. The label in the interface is Alpha.

- `?storyboard=legacy` opens the previous board.
- `?storyboard=sw` is StoryWeave even if the gate is closed again.
- Flip `STORYBOARD_CLOSED` to `true` to put the holding page back. Nothing already saved is deleted.

## Comfy only

There is no second render host and no key on the server. A visitor signs in with their Comfy account (the session goes out as `Authorization: Bearer`) or pastes a `comfyui-` key as fallback (`X-API-Key`). Both stay in the browser. `scripts/run-local.mjs` can point at a local ComfyUI. The same-origin relay (`src/lib/comfy-proxy.ts` for Cloud graphs, `src/lib/router/relay.ts` for Router) stores nothing.

- Router tools (`src/lib/router/catalog.ts`) are paid with that visitor’s Comfy credits. They do not need a Comfy Cloud subscription.
- Imported workflows run on the Comfy Cloud queue. They are paid in credits too, but that queue needs an active Comfy Cloud subscription. Tools marks them « Cloud subscription + credits ».
- One gesture is one exported graph in [`workflows/`](workflows). `workflows/index.json` stays equal to the registry (`tests/workflows-export.test.ts`). Universe generations still send those graphs.
- A paid button shows « ≈ X credits estimated » and waits for confirmation. The studio does not cancel a Comfy job it has started.
- `NEXT_PUBLIC_GPU_QUEUE=on` is for a build that shows the open-weight GPU tools again. The production catalogue leaves it unset.
- Regenerate the exports with `node --experimental-strip-types scripts/export-workflows.mjs`. Detail: [docs/WORKFLOWS.md](docs/WORKFLOWS.md), [docs/COMFY-STACK.md](docs/COMFY-STACK.md).

Uttu, the studio agent, suggests a tool or a plan and launches nothing. Its knowledge pack (`public/agent/knowledge.json`) is generated at build time by `scripts/agent-knowledge.mjs` from the catalogue, the Router quotes and the guide. She says which models run on credits alone and which also need a Comfy Cloud subscription. With a linked Comfy account, a message is quoted before the first send and paid by that account.

Projects stay on the device (export and import a ZIP; on a computer, Chrome or Edge can link an Obsidian folder).

## Run and test

Node 22 or newer. CI runs Node 24 (`.nvmrc`). Copy `.env.example` to `.env.local` only if you need a public URL, Mapillary, or the optional direct-send relay. The app runs with none of those set.

```bash
npm ci
npm run dev          # http://localhost:3000
npm run verify       # unit tests, then TypeScript
npm test             # unit tests only
npm run typecheck
npm run build        # writes public/agent/knowledge.json, then next build
npm run test:e2e     # Playwright. Install a browser first (below)
```

Playwright projects `desktop` and `mobile` use Chrome when `PLAYWRIGHT_CHANNEL=chrome`, otherwise the Chromium channel. Firefox and WebKit run `e2e/reliability-ux.spec.ts` only.

```bash
npx playwright install --with-deps chrome
PLAYWRIGHT_CHANNEL=chrome npx playwright test --project=desktop --project=mobile
```

Unit tests and the Playwright suite mock Comfy. They do not call Comfy Cloud and they do not spend credits. A real render is a manual check on your own account.

Local ComfyUI, open weights, no Cloud credits:

```bash
node scripts/run-local.mjs workflows/prise/prise-plan.api.json \
  --text "Uttu walks along the quay at night" \
  --image uttu-personnage.jpg=./uttu.png --image uttu-lieu.jpg=./quay.png
```

The script refuses graphs that contain partner nodes unless you pass `--allow-partner`. `COMFY_URL` defaults to `http://127.0.0.1:8188`.

## Docs and license

[docs/README.md](docs/README.md) says which notes are current and which are history. License: [MIT](LICENSE).
