# StoryWeave tool map

StoryWeave does not keep a second catalogue. `studioToolBindings` reads `OUTILS` and `outilEtat` with the studio filter (`openWeightsOnly: true`). A paid run goes through `studio.runOutil`, the same consent, balance, ceiling, receipt and media store as the rest of the studio. This module does not fetch or submit.

Uttu proposes one open-weight tool for a sound or alignment job. The visitor confirms that action. Hidden partner tools stay in the list and are not selected on their own. A missing reference or consent blocks the button and says what is missing. Nothing here is a new provider.

Recovery is the studio receipt. StoryWeave shows `studio.run.message` when the phase is error and does not mark a cue recorded unless `outcome.ok`. An in-flight render still cannot be cancelled from this screen. Stop only drops an unsent turn.

## What Uttu proposes

| Role | Open tool | Still missing | Hidden partners for that role |
| --- | --- | --- | --- |
| voice | son-voix-ouverte | text, audio, consent | son-voix |
| dialogue | son-voix-ouverte | text, audio, consent | son-dialogue |
| music | son-musique-ouverte | — | son-musique, son-musique-video |
| effect | son-bruitage-ouvert | — | son-bruitage, son-bruitage-video |
| process | son-separer | audio | — |
| align | vid-parler | text, image, audio | vid-levres, vid-doubler |

Music and effect in the table already have a written line, so nothing else is missing. The other rows have no attachment yet. Voice and dialogue both propose `son-voix-ouverte`. There is no open-weight text-only dialogue tool. The text-only partner tools (`son-voix`, `son-dialogue`) stay hidden. The open voice tool needs a reference recording and consent. Music proposes `son-musique-ouverte` from text. Effects propose `son-bruitage-ouvert` from text. Processing proposes `son-separer`, which needs audio. Alignment proposes `vid-parler`, which needs an image, audio and text. `vid-levres` and `vid-doubler` are hidden partner alignment tools. `son-clone`, `son-transcrire` and `vid-h3-audio` are not wired yet.

## Every catalogue row

97 tools, one row each, in catalogue order. Credits are the catalogue figure. A per-length tool has no single quote until the studio prices that length. Ceiling is what blocks a low balance.

| Id | Family | Audio role | State | Template | Needs | Basis | Credits | Ceiling | Per length | Invoke |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| img-klein | creer | — | pret | image_flux3_klein_t2i | text | measured | 3 | 6 | — | runOutil |
| img-luma | creer | — | masque (openWeights) | api_openai_gpt_image_2_t2i | text | estimated | 1.19 | 1.19 | — | runOutil |
| img-qwen | creer | — | pret | image_qwen_image_2_1_t2i | text | measured | 3 | 5 | — | runOutil |
| img-flux3 | creer | — | masque (openWeights) | api_bfl_flux3_t2i | text | measured | 14 | 22 | — | runOutil |
| img-ideogram | creer | — | masque (openWeights) | api_ideogram_v4_5_t2i | text | measured | 18 | 28 | — | runOutil |
| img-gpt | creer | — | masque (openWeights) | api_openai_gpt_image_2_t2i | text | measured | 1 | 2 | — | runOutil |
| img-seedream | creer | — | masque (openWeights) | api_bytedance_seedream_5_0_pro_t2i | text | measured | 10 | 15 | — | runOutil |
| img-nano | creer | — | masque (nano) | api_nano_banana_2_1_t2i | text | estimated | 12 | 18 | — | runOutil |
| img-refs | creer | — | pret | image_qwen_image_2_1_image_edit | text, image, image2 | measured | 2 | 4 | — | runOutil |
| img-360 | creer | — | pret | template_qwen_Image_2512_360_lora | text | measured | 20 | 30 | — | runOutil |
| img-croquis | creer | — | pret | image_qwen_Image_2512_controlnet | text, image | measured | 17 | 26 | — | runOutil |
| vid-ltx-image | creer | — | pret | video_ltx2_5_i2v | text, image, image2 | measured | 18 | 27 | — | runOutil |
| vid-texte | creer | — | pret | video_ltx2_5_t2v | text | measured | 5 | 8 | — | runOutil |
| vid-veo | creer | — | masque (openWeights) | api_bfl_flux3_t2i | text | estimated | 25.32 | 42.2 | — | runOutil |
| dec-saison | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 12.07 | 12.07 | — | runOutil |
| vid-restyle | video | — | masque (openWeights) | api_grok_video_extend | text, video | estimated | 45.25 | 67.88 | yes | runOutil |
| vid-raccord | creer | — | pret | video_ltx2_5_flf2v | text, image, image2 | measured | 7 | 11 | — | runOutil |
| vid-h3-refs | creer | — | pret | video_minimax_h3_r2v | text, image, image2 | measured | 4 | 6 | — | runOutil |
| vid-multi | creer | — | pret | video_minimax_h3_multiframe_reference | text, image, image2 | measured | 14 | 21 | — | runOutil |
| vid-transition-style | creer | — | pret | template_ltx2_3_style_transition | text, image, image2 | measured | 7 | 11 | — | runOutil |
| vid-h3-audio | creer | align | bientot (h3Audio) | video_minimax_h3_r2v | text, image, audio | none | — | — | — | runOutil |
| vid-kling | creer | — | masque (openWeights) | api_kling_v3_video | text, image | estimated | 177 | 266 | — | runOutil |
| vid-seedance | creer | — | masque (openWeights) | api_seedance2_5_r2v | text, image | estimated | 352 | 528 | — | runOutil |
| vid-wan | creer | — | pret | video_wan2_2_14B_i2v | text, image | measured | 8 | 13 | — | runOutil |
| vid-fasth3 | creer | — | pret | video_fasth3_ominiref_r2v | text, image, image2 | measured | 8 | 12 | — | runOutil |
| vid-pika | creer | — | pret | video_pika_h3_flex_ref2va | text, image, image2 | measured | 8 | 12 | — | runOutil |
| vid-vidu | creer | — | masque (openWeights) | api_vidu_q4_preview_r2v | text, image, image2 | measured | 100 | 151 | — | runOutil |
| vid-h3max | creer | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 181 | 272 | — | runOutil |
| 3d-ouvert | 3d | — | pret | 3d_pixal3d_trellis2_image_to_model | image | measured | 17 | 25 | — | runOutil |
| 3d-tripo | 3d | — | masque (openWeights) | api_tripo_p2_image_to_model | image | estimated | 232 | 348 | — | runOutil |
| 3d-hunyuan | 3d | — | masque (openWeights) | api_hunyuan3d_image_to_model | image | estimated | 190 | 285 | — | runOutil |
| 3d-meshy | 3d | — | masque (openWeights) | api_meshy7_1_image_to_model | image | estimated | 362 | 543 | — | runOutil |
| 3d-uv | 3d | — | bientot (entree3d) | api_hunyuan3d_model2uv | — | none | — | — | — | runOutil |
| 3d-parties | 3d | — | bientot (entree3d) | api_hunyuan3d_part | — | none | — | — | — | runOutil |
| 3d-monde | 3d | — | bientot (splat) | 3d_triposplat_image_to_gaussian_splat | image | none | — | — | — | runOutil |
| son-voix-ouverte | son | voice | pret | audio-chatterbox_tts_multilingual | text, audio, consent | measured | 3 | 5 | — | runOutil |
| son-voix | son | voice | masque (openWeights) | api_elevenlabs_v4_text_to_speech | text | estimated | 24.1 | 36.2 | — | runOutil |
| son-dialogue | son | dialogue | masque (openWeights) | api_elevenlabs_v4_text_to_dialogue | text | measured | 4 | 6 | — | runOutil |
| son-foule | son | effect | masque (openWeights) | api_elevenlabs_v4_text_to_dialogue | — | estimated | 10 | 15 | — | runOutil |
| son-musique-ouverte | son | music | pret | audio_ace_step1_5_xl_turbo | text | measured | 3 | 6 | — | runOutil |
| son-musique | son | music | masque (openWeights) | api_sonilo_t2m | text | estimated | 16 | 24 | — | runOutil |
| son-bruitage-ouvert | son | effect | pret | audio_stable_audio_3_medium | text | measured | 2 | 3 | — | runOutil |
| son-bruitage | son | effect | masque (openWeights) | api_elevenlabs_text_to_sound_effects | text | estimated | 2.5 | 3.7 | — | runOutil |
| son-clone | son | process | bientot (clone) | audio-chatterbox_vc | audio | none | — | — | — | runOutil |
| son-transcrire | son | process | bientot (texte) | api_elevenLabs_speech_to_text | audio | none | — | — | — | runOutil |
| son-musique-video | son | music | masque (openWeights) | api_sonilo_v2m | video | estimated | 10 | 15 | yes | runOutil |
| son-bruitage-video | son | effect | masque (openWeights) | api_mirelo_video_to_sfx | video | measured | 15 | 18 | yes | runOutil |
| son-separer | son | process | pret | audio_melbandroformer_audio_separation | audio | measured | 1 | 1 | — | runOutil |
| txt-decrire | creer | — | bientot (texte) | llm_qwen3vl_text_gen | image | none | — | — | — | runOutil |
| ret-modifier | retoucher | — | pret | image_flux3_klein_image_edit | text, image | measured | 5 | 8 | — | runOutil |
| ret-finaliser | retoucher | — | pret | utility_seedvr2_3b_int8_upscale_image | image | measured | 2 | 3 | — | runOutil |
| ret-elargir | retoucher | — | pret | templates_doc_workbox_klein_9b_image_extend | image | measured | 5 | 8 | — | runOutil |
| ret-detourer | retoucher | — | pret | utility_birefnet_remove_background | image | measured | 1 | 1 | — | runOutil |
| ret-gommer | retoucher | — | bientot (masque) | image_flux.1_fill_dev_OneReward | text, image | none | — | — | — | runOutil |
| ret-vectoriser | retoucher | — | bientot (svg) | api_quiver_arrow2_image_to_svg | image | none | — | — | — | runOutil |
| ret-eclairer-ouvert | retoucher | — | pret | image_qwen_image_edit_2509_relight | text, image | measured | 4 | 6 | — | runOutil |
| ret-lumiere-image | retoucher | — | pret | templates-portrait_light_migration | image, image2 | measured | 3 | 6 | — | runOutil |
| ret-eclairer | retoucher | — | masque (openWeights) | template_character_portrait_relighting | text, image | estimated | 18 | 27 | — | runOutil |
| ret-angles-perso | retoucher | — | pret | templates-1_click_multiple_character_angles-v1.0 | image | measured | 11 | 17 | — | runOutil |
| ret-angles-decor | retoucher | — | pret | templates-1_click_multiple_scene_angles-v1.0 | image | measured | 9 | 14 | — | runOutil |
| ret-camera | retoucher | — | pret | template_qwen_multiangle.app | image | measured | 3 | 5 | — | runOutil |
| vid-animer | video | — | pret | video_minimax_h3_i2v | text, image | estimated | 4 | 8 | — | runOutil |
| vid-prolonger | video | — | pret | video_minimax_h3_i2v_continuation | video | measured | 6 | 10 | — | runOutil |
| vid-parler | video | align | pret | video_ltx2_3_ia2v | text, image, audio | measured | 8 | 13 | — | runOutil |
| vid-finaliser | video | — | pret | utility_seedvr2_3b_int8_upscale_video | video | measured | 42 | 63 | yes | runOutil |
| vid-prolonger-grok | video | — | masque (openWeights) | api_grok_video_extend | text, video | estimated | 136 | 204 | — | runOutil |
| vid-recadrer | video | — | pret | template_ltx2_3_lora_video_outpainting | video | estimated | 28 | 45 | yes | runOutil |
| vid-detourer | video | — | masque (openWeights) | api_bria_remove_video_background | video | measured | 63 | 95 | yes | runOutil |
| vid-levres | video | align | masque (openWeights) | api_sync_so_lip_sync_video | video, audio | estimated | 14.77 | 14.77 | no | runOutil |
| vid-levres-sync | video | align | masque (openWeights) | api_sync_so_lip_sync_video | video, audio | measured | 200.65 | 200.65 | yes | runOutil |
| vid-doubler | video | align | masque (openWeights) | api_veed_dubbing | video | estimated | 165 | 248 | — | runOutil |
| vid-effacer | video | — | pret | template_ltx2_3_obscura_remova_lora_remove_object_from_video | text, video | measured | 25 | 38 | — | runOutil |
| vid-fluidifier | video | — | pret | utility_video_frame_interpolation | video | measured | 2 | 4 | yes | runOutil |
| vid-mouvement | video | — | pret | video_wan_animate2 | image, video | measured | 17 | 25 | — | runOutil |
| vid-genjutsu | video | — | masque (openWeights) | api_higgsfield_genjutsu_motion_transfer | image, image2, video | estimated | 480 | 720 | — | runOutil |
| ret-relight | retoucher | — | masque (openWeights) | api_hunyuan3d_image_to_model | image | estimated | 12.07 | 12.07 | — | runOutil |
| ret-effacer-texte | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 12.07 | 12.07 | — | runOutil |
| ret-remplir | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 9.05 | 9.05 | — | runOutil |
| dec-fond | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | image, image2 | estimated | 12.07 | 12.07 | — | runOutil |
| dec-structure | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 10.55 | 10.55 | — | runOutil |
| vid-continuer | video | — | masque (openWeights) | api_grok_video_extend | video | estimated | 44.31 | 44.31 | — | runOutil |
| vid-avatar | video | — | masque (openWeights) | api_kling_v3_video | text, image, audio | estimated | 23.63 | 23.63 | — | runOutil |
| ret-effacer-masque | retoucher | — | masque (openWeights) | api_hunyuan3d_image_to_model | image | estimated | 6.03 | 6.03 | — | runOutil |
| ret-ajouter | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 12.07 | 12.07 | — | runOutil |
| ret-remplacer-objet | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 12.07 | 12.07 | — | runOutil |
| ret-recolorier | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 10.55 | 10.55 | — | runOutil |
| ret-restaurer | retoucher | — | masque (openWeights) | api_hunyuan3d_image_to_model | image | estimated | 12.07 | 12.07 | — | runOutil |
| color-seedream | retoucher | — | masque (openWeights) | api_bytedance_seedream_5_0_pro_t2i | image | estimated | 8.44 | 12.97 | — | runOutil |
| sheet-seedream | retoucher | — | masque (openWeights) | api_bytedance_seedream_5_0_pro_t2i | image | estimated | 8.44 | 12.97 | — | runOutil |
| thumb-seedream | retoucher | — | masque (openWeights) | api_bytedance_seedream_5_0_pro_t2i | image | estimated | 8.44 | 12.97 | — | runOutil |
| prod-seedream | retoucher | — | masque (openWeights) | api_bytedance_seedream_5_0_pro_t2i | image, image2 | estimated | 10.85 | 16.67 | — | runOutil |
| cast-essayage | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | image, image2 | estimated | 12.07 | 12.07 | — | runOutil |
| dec-croquis | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 10.55 | 10.55 | — | runOutil |
| dec-style | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | text, image | estimated | 10.55 | 10.55 | — | runOutil |
| dec-transfert | retoucher | — | masque (openWeights) | api_minimax_h3_max_r2v | image, image2 | estimated | 16.88 | 16.88 | — | runOutil |
| mont-titre | retoucher | — | masque (openWeights) | api_ideogram_v4_5_t2i | text | estimated | 24.14 | 24.14 | — | runOutil |
| vid-effacer-video | video | — | masque (openWeights) | api_bria_remove_video_background | video | estimated | 13.58 | 13.58 | yes | runOutil |
| vid-fond-video | video | — | masque (openWeights) | api_bria_remove_video_background | video | estimated | 10.55 | 10.55 | yes | runOutil |
| vid-vert | video | — | masque (openWeights) | api_bria_remove_video_background | video | estimated | 10.55 | 10.55 | yes | runOutil |
| vid-fond-remplacer | video | — | masque (openWeights) | api_bria_remove_video_background | video, image | estimated | 10.55 | 10.55 | yes | runOutil |
| vid-omni | video | — | masque (openWeights) | api_kling_v3_video | text, image, image2 | estimated | 53.17 | 53.17 | — | runOutil |
| 3d-point | 3d | — | masque (openWeights) | api_hunyuan3d_image_to_model | image | estimated | 8.44 | 8.44 | — | runOutil |
