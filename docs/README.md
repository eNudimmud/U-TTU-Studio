# U*TTU Studio — nouvelle direction

**Sovereign Creative Infrastructure — Native First.** La refonte cible est documentée ci-dessous ; le logiciel actuel reste Comfy-based jusqu'à migration validée. Les anciennes restrictions Comfy-only décrivent le legacy et ne sont plus des contraintes de la cible.

Ordre de lecture : [Manifeste](../MANIFESTO.md) · [Architecture](../docs/sovereign/ARCHITECTURE.md) · [Roadmap](../docs/sovereign/ROADMAP.md) · [Mises à jour](../docs/sovereign/UPDATE_STRATEGY.md) · [Reprise agent](../docs/sovereign/WORK_HANDOFF.md) · [Checkpoint](../docs/sovereign/CHECKPOINT.json).

## Documentation de l'implémentation historique (encore en service)


The English description of the product, and how to run and test it, is the root [README](../README.md). This folder is the working archive: decision logs, measurements, contest notes, and screenshots. Many files are in French and describe an earlier screen. When a note and the app disagree, the app and the tests win.

## Current product

| Doc | What it is |
| --- | --- |
| [WORKFLOWS.md](WORKFLOWS.md) | How a studio gesture maps to an exported Comfy graph |
| [COMFY-STACK.md](COMFY-STACK.md) | Comfy Cloud is the only render host |
| [ANIME_STUDIO.md](ANIME_STUDIO.md) | Why the Anime look changes the prompt and does not invent a render |
| [STORYBOARD.md](STORYBOARD.md) | The board, and how StoryWeave relates to it |
| [storyweave/DIRECTOR-PARITY.md](storyweave/DIRECTOR-PARITY.md) | StoryWeave Alpha behaviour |
| [GLOSSARY.md](GLOSSARY.md), [LEXIQUE.md](LEXIQUE.md) | Cinema and Anime words |
| [QA.md](QA.md) | Dated delivery notes, not a live status page |
| [implementation/README.md](implementation/README.md) | How a lot is specified and tested. Comfy stays mocked in CI |

## Architecture

[architecture/](architecture/) holds contracts and the technical state (`ETAT-TECHNIQUE.md`, `CINEMA_ENGINE.md`, `CINEMA_WORKFLOWS.md`, `CONTRACTS.md`). Treat dated sections as history.

## History, on purpose

These stay in git so a later change can see what was measured or decided. They are not instructions for the current screen.

- [DECISIONS.md](DECISIONS.md) — decision register, last updated 2026-10-08
- [CINEMA-STUDIO-BRIEF.md](CINEMA-STUDIO-BRIEF.md) — October product notes (Look / Plateau / Take)
- `docs/audit-*`, `docs/RAPPORT-R*.md`, `docs/mesures/` — audits and billed-run notes
- `docs/production/` — contest dossier and section captures
- `docs/preuves/`, `docs/screenshots/`, `docs/test/`, `docs/refonte/` — images. The largest files in the tree live here; see the repository audit for what is worth moving out later
- `docs/storyweave-launch/` — launch notes from before StoryWeave Alpha was public

Do not add a new render host, a server-side Comfy key, or a paid call to prove a doc. CI mocks Comfy.
