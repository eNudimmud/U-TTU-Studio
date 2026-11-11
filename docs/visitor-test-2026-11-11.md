# U*TTU Studio: visitor test + thumbnails, 11 Nov 2026 (night run)

Prod: https://www.uttu-studio.app, main @ 53d8440 (PR #311). Every paid call went through the prod relay `/api/router/...` using the pasted-key path (`X-API-Key`). The harness imports the studio's own `runRouterJob` / `runQuickImage` / `filesForRoute` / `applyLook` / `creditQuote` from main, so bodies, quotes and look prefixes are the ones the browser sends. Nothing was pushed to the repo.

Conversion checked: 1 credit = 1/2.11 cent (211 credits = 1 USD). A01 billed 0.7386 ¢ = 1.56 credits, and the estimate said 1.56.

## Budget
- Start balance 03:41 Zurich time (UTC+1): 4479.30 ¢ ≈ 9451 credits.
- Part A (visitor test, including 3 fix probes): **925.39 credits** (target ≤ 1500).
- Part B (thumbnails): **165.84 credits**.
- End balance 04:40 Zurich time (UTC+1): 3962.11 ¢. **Total spent 1091.27 credits** (517.19 ¢ ≈ $5.17), well under the 2500 cap.
- Hard cap 2500 credits: the harness refuses any call where spent + 1.3 × high quote would exceed the cap.

## Part A: per tool (prod, credits-only visitor)
| # | Card / tab | Model | Works | Quoted | Billed | Latency | Notes |
|---|---|---|---|---|---|---|---|
| A01 | Quick image (CAST/DÉCOR) img-klein | gpt-image-2 low | ✅ | 1.5 | 1.56 | 14 s | good. Always 1024² square: the aspect setting is ignored |
| A02 | Quick image › Luma img-luma | luma photon-flash-1 | ⚠️ fallback | 1.19 | 1.56 | 19 s | Luma still answers provider_error, so GPT runs every time. The quote is too low |
| A03 | Image Qwen img-qwen | qwen-image-3.0 | ✅ | 9.05 | 9.05 | 89 s | stray hand/arm in the foreground (artifact). 2752×1536, 6.9 MB |
| A04 | Image Flux 3 img-flux3 | flux-3-image | ✅ | 14.48 | 14.48 | 26 s | good |
| A05 | Image Ideogram (DÉCOR) | ideogram-4-5 | ❌ | 9.05 | 0 | 4 s | provider `invalid_input`. Without `size` it works (probe A05b: 9.05 credits, 2496×1664). magic_prompt rewrote the prompt into an "iPhone snapshot" |
| A06 | GPT Image img-gpt | gpt-image-2 | ✅ | 1.26 | 1.26 | 16 s | good. Same model as Quick image (duplicate card) |
| A07 | Photo image Seedream 5.5 | seedream-5-5 | ✅ | 6.03 | 6.03 | 26 s | good, but always 2352×1008 (≈21:9). A "full-length portrait" comes out tiny in a panorama. No aspect sent |
| A08 | Seedream + Transparent background | seedream-5-5 | ✅ | 6.03 | 6.03 | 37 s | clean RGBA 1248×1888, alpha 0–255 |
| A09 | Nano Banana img-nano | gemini-nano-banana-2.1 | ❌ (billed!) | 12 | 12.95 | 24 s | relay returns **JSON**, not the image (`candidates[].content.parts[].inlineData.data`). The studio would save JSON as .png. The image is fine once extracted |
| A10 | Modify ret-modifier, 3.2 MB source | seedream-5-5 | ✅ | 8.44 | 8.45 | 45 s | good edit (red→yellow jacket) |
| A11 | Modify ret-modifier | seedream-5-5 | ✅ | 8.44 | 8.45 | 35 s | very good (coat → navy peacoat, rest identical) |
| A12 | Expand ret-elargir | bria expand | ✅ | 6.03 | 6.03 | 25 s | good 1:1 → 16:9 |
| A13 | Cut out ret-detourer | bria RMBG | ✅ | 3.8 | 3.8 | 8 s | clean RGBA |
| A14 | Finish image ret-finaliser | wavespeed seedvr2 | ✅ | 2.11 | 2.11 | 25 s | 1024 → 2048, sharp |
| A15 | Change the season dec-saison ("hiver") | bria reseason | ✅ | 12.07 | 12.07 | 25 s | convincing winter |
| A16 | Video from text vid-texte | pruna p-video-2 | ✅ | 22.65 | 22.63 | 26 s | 1280×704, 5.04 s, with audio. Heavy motion blur (draft) |
| A17 | Video from text › Veo 3.1 lite | veo-3.1-lite | ❌ (billed!) | 25.32 | 25.32 | 46 s | relay returns **JSON** (`response.videos[0].bytesBase64Encoded`). Once extracted: good, 1280×720, **4 s** (the card implies 5 s) |
| A18 | Image to video vid-wan | wan2.7-i2v | ❌ | 105.5 | 0 | 13 s | `invalid_input`: build sends `input.img_url` with raw base64. Probe A18b with `input.media=[{type:"first_frame",url:"data:image/png;base64,…"}]` works (105.5 credits, 960×960 5 s, good) |
| A19 | › Kling v3 | kling-v3 | ✅ | 101.3 | 88.62 | 121 s | good, 960×960 (follows source; aspect ignored) |
| A20 | › MiniMax H3 max | minimax-h3 | ✅ | 135.8 | 135.78 | 120 s | good, 768×768 |
| A21 | › Seedance 2.5 | seedance-2-5 | ❌ | 349 | 0 | 1 s | 400: "`ratio` is not supported for first-frame … Omit `ratio` or send `adaptive`". Without ratio, a realistic face is refused (`content_policy_violation`, 0 billed). With a landscape (A21c): works, 353.64 credits, 1030×900, but almost static |
| A22 | Restyle a shot vid-restyle | bfl video-edit-v1 | ❌ for studio clips | 45.25 | 0 | 0.1 s | **413 FUNCTION_PAYLOAD_TOO_LARGE** (Vercel 4.5 MB) with the studio's own 5.2 MB clip. Compressed 1.35 MB clip (A22b): works, 45.26, good snowy restyle |
| A23 | Finish video vid-finaliser | wavespeed flashvsr | ❌ for studio clips / ⚠️ | 12.66 | 0 | 0.1 s | same 413. Small clip (A23b): runs, 12.66, but `target_resolution: "720p"` on a 720p clip → 1294×712, **no upscale for the money** |
| A24 | Voice son-voix (MONTAGE) | heygen starfish | ✅ | **0.3** | 1.66 | 8 s | 8.2 s mp3, good level. Quote 5.5× too low (minimum charge) |
| A25 | Dialogue son-dialogue | eleven_v4 | ✅ | 3.21 | 3.21 | 3 s | 9.3 s mp3 |
| A26 | Music son-musique | pika-music | ❌ | 2.27 | 0 | 0.5 s | 403 `not_enabled` ("Comfy Router does not run this model yet"). The studio shows "Le compte de rendu refuse la connexion. Reconnecte-toi." |
| A27 | Sound effect son-bruitage | eleven_sfx_v2 | ✅ | 2.46 | 2.46 | 3 s | 5.04 s stereo |
| A28 | Creation bar, Anime, standard model image | gpt-image-2 + anime sentence | ✅ | 1.5 | 1.59 | 15 s | real anime look |
| A29 | Creation bar, Cinema/default, standard image | gpt-image-2 + cinema prefix | ✅ | 1.5 | 1.54 | 22 s | photoreal |
| A30 | Creation bar, Anime, standard video | p-video-2 + anime sentence | ⚠️ | 22.65 | 22.63 | 26 s | output is **photoreal**: p-video ignores the anime sentence |
| GPU | Creation bar any universe, GPU workflow | Comfy Cloud /api/prompt | ❌ | – | 0 | 0.4 s | 402 `{"error":{"type":"PAYMENT_REQUIRED"}}`. See bug 1 |

Videos were checked with ffprobe and frames, images by eye (sheets: sheet1–5.jpg).

## Bugs (exact repro)
1. **CRITICAL: the creation bar never offers "Continue with the standard model".** Comfy Cloud answers the key path with `402 {"error":{"message":"Subscription or credits required to queue workflows","type":"PAYMENT_REQUIRED"}}`. `isSubscriptionRequiredType` only knows `subscription_required` / `api.subscription_required`, so `client.submit` throws `RenderError("failed", "Comfy a refusé la requête (HTTP 402, type : payment_required). Ce n'est pas un solde insuffisant confirmé.")`. In `runOutil` the catch checks `error.code === "subscription"`, so there is no offerStandard. Repro: `createRenderClient({auth:{kind:"key",key}, relay:"https://www.uttu-studio.app"}).submit(specialisedImageGraph({look:lookAnime(),…}))` → code=failed. Fix: add `payment_required` to SUBSCRIPTION_REQUIRED_TYPES, in both the client and `comfy-proxy` classify402. The Bearer path was not tested (no JWT).
2. **The creation bar always goes to the GPU first, even in the default universe**: `universe = Boolean(creation) || input.universe` (studio-session.tsx ~1537), with barre-fil passing `universe: Boolean(job.route.creation)`. Every bar generation for a credits-only visitor hits the 402 first, and after fix 1 it would show the ANIME/CINEMA message even when no universe was chosen. Only gate the GPU on `animeLook` / a chosen Cinema universe.
3. **Request body cap 4.5 MB (Vercel)**: the relay answers `413 FUNCTION_PAYLOAD_TOO_LARGE` for any base64 body over ~4.5 MB, while `VIDEO_MAX=12 MB` and `IMAGE_MAX=8 MB`. Restyle and Finish video fail on the studio's own 5 s vid-texte clip (5.2 MB), and images over ~3.3 MB raw (Qwen output 6.9 MB, phone photos) will fail too. The UI shows the generic "Le routeur a refusé ce rendu". Fix: pass an https URL (private Blob/envoi-direct) or compress client-side, set the caps to about 3.2 MB raw, and map 413 to FILE_TOO_LARGE.
4. **Nano Banana and Veo return JSON instead of the media** (billed 12.95 and 25.32): `firstMedia` misses `inlineData.data` (Gemini) and `bytesBase64Encoded` (Veo). Add both keys, with the mime taken from the sibling `mimeType`.
5. **Wan 2.7 i2v**: use `input.media:[{type:"first_frame",url:"data:image/png;base64,…"}]` instead of `img_url` (verified, A18b).
6. **Seedance i2v**: drop `ratio` when there is a first frame (verified). Expect `content_policy_violation` on realistic faces.
7. **Ideogram 4.5**: `size: "1536x1024"` / `"1024x1536"` → invalid_input. Omitting size works (verified). Consider `magic_prompt: "off"`.
8. **pika-music is `not_enabled` on Router**: hide the card (or fall back to the open model). 403 `not_enabled` is shown as "Reconnecte-toi", which is wrong: map `not_enabled` to its own message.
9. **`content_policy_violation` is shown as INVALID_INPUT** ("Rien n'a été envoyé"): it deserves its own line ("the model refused this picture").
10. **Finish video** sends `target_resolution: "720p"`: no upscale on 720p sources. Use 1080p (re-quote: about 2× per second?) or pick from the source height.
11. **Estimates**: Router submit bodies now carry `estimate.min_amount_cents` / `max_amount_cents` (no `credits`, no `amount`), so `estimateCredits` returns null for seedream, qwen, flux, ideogram, veo, wan, h3, seedance, restyle and pika. Read `max_amount_cents × 2.11`.
12. **Quotes off**: son-voix shows 0.3 for a 133-char text but bills 1.66 (minimum). Quick image says 1.19 (Luma) but bills 1.56 (Luma always fails). Veo says 5 s, gives 4 s. Kling quote 101.3 vs 88.62 billed (over-quote, harmless).
13. **Aspect ignored**: img-klein (always 1024²), Seedream (always ≈21:9 at 1.5K; no `size`/aspect sent), Veo (no aspectRatio parameter), Kling/Wan/H3 (follow the source).
14. **Nano Banana is visible to credits-only visitors**: `gesteVisible` with `creditsOnly` returns `creditsGeste()` and ignores `nanoBanana:false`. Also img-gpt duplicates Quick image (same gpt-image-2).
15. **Anime via the standard video model is photoreal** (p-video ignores the sentence). Anime standard images are fine.
16. **Creation-bar fallback with references**: `standardTool` falls back to img-klein, which ignores the input images, so the visitor's refs are silently dropped. Use Seedream edit (ret-modifier route) when images are present.
17. The Qwen 3.0 output had a stray foreground hand (quality note, not code).

## Part B: thumbnails (/workspace/thumbnails_2026-11-11)
Each one was generated with the tool it illustrates, through the prod relay. They are composed with the repo's own `scripts/brand/make_vignettes.py` helpers (`compose_new.py`): 640×400 + 1280×800 webp, plus 3 s silent webm/mp4 loops for animated cards. Final files are in `out/`, generation sources in `sources/`, raw outputs and per-call billing in `raw/results.jsonl`, and the mapping, prompts and credits in `manifest.json`. No Uttu appears, and every prompt was checked against smart-prompting.

| Card | Why | Files (out/) | Credits |
|---|---|---|---|
| img-klein | model changed (→ GPT Image 2) | img-klein.webp/@2x | 1.54 |
| img-qwen | model changed (→ qwen-image-3.0) | img-qwen.webp/@2x | 9.05 |
| img-seedream | model changed (→ Seedream 5.5) | img-seedream.webp/@2x | 6.03 |
| img-seedream-fond | new Transparent background option (figure on a checkerboard) | img-seedream-fond.webp/@2x | 6.03 |
| ret-modifier | → Seedream 5.5 edit (red bike + cat, wipe) | ret-modifier.webp/@2x/.webm/.mp4 | 6.03 + 8.45 |
| ret-elargir | → Bria expand (lighthouse 1:1 → 16:9) | ret-elargir.* | 1.54 + 6.03 |
| ret-detourer | → Bria RMBG (real alpha) | ret-detourer.* | 6.03 + 3.80 |
| dec-saison | new card (summer → winter village) | dec-saison.* | 6.03 + 12.07 |
| vid-texte | → p-video-2 (balloon over lavender) | vid-texte.* | 22.63 |
| vid-veo | new card (Veo 3.1 lite, waves on black sand) | vid-veo.* | 25.32 |
| vid-restyle | new card (original vs watercolor restyle wipe) | vid-restyle.* | 45.26 |

Code changes for the coding agent (`src/lib/outils/vignettes.ts`):
- add dec-saison, vid-veo and vid-restyle to VIGNETTES and ANIMEES, and drop them from MEME_VIGNETTE;
- copy out/* to public/exemples/vignettes and sources/* to scripts/brand/vignettes-sources.

Skipped, with reasons:
- **son-voix, son-musique, son-bruitage**: these credits-only cards have **no thumbnail today** (`vignette()` returns null). A sound tool can't make an image, so the right fix is MEME_VIGNETTE son-voix→son-voix-ouverte, son-musique→son-musique-ouverte, son-bruitage→son-bruitage-ouvert (0 credits). son-musique should be hidden anyway (pika not_enabled).
- **vid-wan / vid-kling / seedance / h3max**: the card is broken on prod (bugs 5 and 6). The existing vid-wan loop still describes the tool correctly. A regeneration would cost about 105 credits once the fix ships.
- **vid-finaliser**: FlashVSR at 720p gives no visible upscale (bug 10), so a before/after would show nothing. Redo after the fix.
- **img-luma**: shares img-klein. **img-flux3, img-gpt, img-ideogram, img-nano, son-dialogue, ret-finaliser**: same model family as before, so the existing thumbnails stay valid.
- Quality note: the Qwen still includes a first-person hand holding the mug (Qwen 3.0 tends to add hands, see A03 too). It reads fine, but it can be redone for 9 credits.
