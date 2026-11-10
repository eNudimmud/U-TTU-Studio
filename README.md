# U*TTU Studio

Open-source AI film studio on ComfyUI. Cinema and Anime share one chain: Cast, Set, Shoot, Edit, Finish. You write the shot, keep named references for people and places, then stage, shoot and cut. Every render runs on **your** Comfy account. The app shows a quote before it spends a credit.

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

The default build shows **35 open-weight tools** (the catalogue, plus the 3D mock-up and place scouting). Partner tools stay in the registry and stay hidden unless the build sets `NEXT_PUBLIC_OPEN_WEIGHTS_MODE=off`, which reveals all **46**. The home page and `tests/outils-nombre.test.ts` stay in lockstep with those counts.

Cast, Set and Shoot send a Comfy graph. Edit is a timeline in the browser (voice, music, MP4 export, no render). Finish upscales what you kept; it does not regenerate the shot.

## StoryWeave Alpha

`/storyboard` is StoryWeave Alpha (`STORYBOARD_CLOSED` is `false` in `src/app/storyboard/closed.ts`). The studio bar, the project chain and the landing page link here. The label in the interface is Alpha.

- `?storyboard=legacy` opens the previous board.
- `?storyboard=sw` is StoryWeave even if the gate is closed again.
- Flip `STORYBOARD_CLOSED` to `true` to put the holding page back. Nothing already saved is deleted.

## Comfy only

There is no second render host and no key on the server. A visitor connects their own Comfy Cloud account (session or API key, kept in the browser) or points `scripts/run-local.mjs` at a local ComfyUI. The same-origin relay (`src/lib/comfy-proxy.ts`) stores nothing.

- One gesture is one exported graph in [`workflows/`](workflows). `workflows/index.json` stays equal to the registry (`tests/workflows-export.test.ts`).
- A paid button shows the registry quote and waits for confirmation. The studio does not cancel a Comfy job it has started.
- Open-weights mode is the default. « Studio models only » hides partner nodes and refuses them again before send.
- Regenerate the exports with `node --experimental-strip-types scripts/export-workflows.mjs`. Detail: [docs/WORKFLOWS.md](docs/WORKFLOWS.md), [docs/COMFY-STACK.md](docs/COMFY-STACK.md).

Uttu, the studio agent, suggests a tool or a plan and launches nothing. Its knowledge pack (`public/agent/knowledge.json`) is generated at build time by `scripts/agent-knowledge.mjs`. With a linked Comfy account, a message is quoted before the first send and paid by that account.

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
