# StoryWeave ↔ Director parity

Reference: JD's screen recording of Grok Imagine **Director** ("The Wrong Departure", phone, 2026-11)
and its share page. JD's brief: *« il faut tout reprendre, rien à laisser »*.
Key frames used below are from that recording; StoryWeave captures come from
`e2e/storyweave.spec.ts` on a **production build** (`CI=1`, `npm start`), Comfy mocked, zero paid calls.

Legend: **present** · **partial** · **missing**. "Before" is PR #286 at `bbc2933` (after merging main #287–#290);
"After" is this batch.

| # | Director feature | Before | After | Evidence (after) |
|---|---|---|---|---|
| 1 | Conversation with the agent (thread, composer, attach, mic) | present | present | `conversation.tsx`; `sbs-conversation.jpg` |
| 2 | Thinking steps ("Réflexion…") | present | present | `.sw-think` in `conversation.tsx` |
| 3 | Agent replies with next-step chips | present | present | "Read the script / Listen to the cues", e2e |
| 4 | Plain-language tool requests ("add soft piano", "change the voice of Kai") | missing | present | `src/lib/storyweave/tool-intent.ts`, `ToolCard` in `conversation.tsx`; e2e tool-card flow; `1280x800-tool-card.jpg` |
| 5 | Paid action asks first, with its cost | partial (board quote only) | present | « ≈ X credits estimated · ceiling Y » on every tool card and shot action, two-press confirm (`sound-desk.tsx` `confirmText`, `messages/storyboard/*.json`) |
| 6 | Every studio tool reachable from the story, audio first (shared registry) | partial | present | `studioToolBindings(filtreOutils())` over `OUTILS`; test "all sound tools reachable" + `bindings.length === OUTILS.length` (`tests/storyweave-tool-intent.test.ts`) |
| 7 | Voice clone (take on a voice from a recording) | missing | present | `outil-son-clone` geste + workflow, needs recording + consent checkbox; disabled card says why (e2e) |
| 8 | Video with sound from refs (H3 audio) | missing | present | `outil-vid-h3-audio` geste + workflow; shot tools list (e2e) |
| 9 | Transcribe a recording | missing | partial | `son-transcrire` visible in shot tools as **Soon** with its reason; see Deferred |
| 10 | Panel overview: title, shot count, length | present | present | `panel.tsx` overview; `sbs-panel-*.jpg` |
| 11 | Story → Script view | present | present | `sbs-script.jpg` |
| 12 | Story → Audio list (play, download each, download all) | present | present | `sbs-audio.jpg` |
| 13 | Characters as a list (small picture, name, one line) | partial (picture cards, bound refs only) | present | compact rows `.sw-person`; speakers from `dialogue.qui` listed even unbound, marked "no picture yet" (`data-sw-person`) |
| 14 | Locations list | partial | present | same rows, `data-sw-place` |
| 15 | Props list | present | present | same rows |
| 16 | Scenes / shots list | present | present | `data-sw-shot` grid, picture first |
| 17 | Shot sheet with the picture (or the take) as hero | partial | present | `ShotSheet` video/frame hero, `1280x800-*-shot.jpg` |
| 18 | Regenerate one shot ("another take") | partial | present | `data-sw-again`, reuses the film confirm with cost |
| 19 | Four tracks: picture, voice, music, text | present | present | `timeline.tsx` |
| 20 | Filmstrip thumbnails on the picture track | missing | present | `thumbOf` prop, `sbs-panel-cinema.jpg` |
| 21 | Waveforms on sound clips | missing | missing | Deferred |
| 22 | Transport + ruler seek | partial | present | ruler seeks on pointerdown, `.sw-playhead` |
| 23 | Viewer / player above the timeline (full view) | missing | present | `data-sw-viewer`, `data-sw-full` (aria-pressed); `1280x800-*-viewer.jpg` |
| 24 | Versions ("Version N · saved") | present | present | panel header |
| 25 | Export menu (film, files) | partial | present | + "all files (zip)" `data-sw-export-zip` |
| 26 | Show / hide panel | present | present | `data-sw-open-panel`, layout toggle |
| 27 | Published share link | missing | missing | Deferred (JD's decision) |
| 28 | Stop a running render | partial | present | "Stop waiting" bar `data-sw-stop-waiting`: stops waiting, frees the UI, result lands in Tasks; **no Comfy cancel** (project rule, `tests/no-comfy-cancel`) |
| 29 | Phone portrait + landscape layouts | partial | present | 390×844 sheet, 844×390 side panel (`@media (max-height:520px) and (min-width:760px)`) |
| 30 | Edit tools on the timeline (cut, text, delete) | present | present | timeline bar; disabled ones say "Select a clip on the timeline first." |

**Counts — before: 12 present · 10 partial · 8 missing. After: 27 present · 1 partial · 2 missing.**

## Also in this batch (not Director features, from the brief)

- Holding page redrawn: neutral canvas, Uttu portrait first (official reference), 48 px buttons, both universes, 4 sizes (`*-holding.jpg`).
- Gate/route: `storyboardMount()` — closed → holding; `?storyboard=sw` → StoryWeave; once open `/storyboard` is StoryWeave and `?storyboard=legacy` the old board (`src/app/storyboard/closed.ts`, `tests/storyboard-closed.test.ts`).
- Short clips: `CLIP_MIN_PX = 56` (12 px above the 44 px floor), e2e asserts ≥ 48.
- Cinema and Anime: same architecture, copy and states; only models and the Anime paper/accent differ (`sbs-shot-cinema-anime.jpg`).
- Fixes found on the way: primary buttons were transparent (`.sw-app .sw-primary` specificity), playhead class collided with placeholders (`.sw-ph` → `.sw-playhead`), Anime panel was see-through on phones, shot sheet opened scrolled down, panel label overflowed at 390 px.

## CI fixes after this batch

- **Studio entry thumbnails.** Change voice (`son-clone`) and Video on a sound (`vid-h3-audio`) joined the
  studio entry grid in this batch with a placeholder icon instead of a picture, which broke the design
  check « every card has its thumbnail » (`e2e/design-obsidian.spec.ts`). Both now have their own thumbnail,
  composed by `scripts/brand/make_vignettes.py` from stills already in `scripts/brand/vignettes-sources`
  (0 credit): a recording turning into a chosen voice, and one picture plus one voice track feeding a take.
- **Export check without system ffmpeg.** `e2e/storyweave-export.spec.ts` no longer writes to a Cursor-only
  path or calls `ffprobe`/`ffmpeg`. Tracks, codecs, size, duration and start times are read with mediabunny
  in Node; the picture (burnt-in caption pixels at 0.4 s) and the sound level (RMS dBFS > −40) are decoded by
  the same browser. The MP4 is kept with the test results (or in `SW_CAPTURES`).
  StoryWeave captures default to `test-results/storyweave-captures` the same way.

## Deferred, and why

1. **Transcription (`son-transcrire`)** — no open-weight speech-to-text template validated yet, and a text output has no place on the board yet. Visible, marked Soon, with its reason.
2. **Waveforms** — needs decoding each recorded cue in the browser; mocked cues have no audio, so it can't be checked honestly in this batch.
3. **Public share link / "Published"** — JD's call (privacy, hosting).
4. **True Comfy cancel** — project rule: never cancel a Comfy job; we stop waiting only.
5. **Tool operations inside the agent envelope** — tools go through local intent + confirm card instead, so a paid call can never come from model output without the visitor's press.
6. Outside StoryWeave: at 390 px the studio TopBar logo overlaps the mock credits pill on the holding page (shared header).

## Captures

All in `docs/storyweave/captures/`: `{390x844,844x390,1024x600,1280x800}-{cinema,anime}-{board,holding}.jpg`,
`1280x800-{cinema,anime}-{shot,viewer}.jpg`, `1280x800-tool-card.jpg`, and side-by-sides `sbs-*.jpg`.
In the board captures the two shot pictures are the studio's own public example stills
(`public/exemples/apres-decor-*.webp`) placed as frames by the test — nothing was generated.
