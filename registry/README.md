# Sélection V1 · 26 décembre 2026

[Les fiches](index.ts) décrivent le panneau commun. [Le sélecteur](selection.ts) partage les modèles entre espaces. `node registry/cli.ts 3d` affiche la matrice hors ligne. Remplacer `3d` par `cinema` ou `anime` pour les autres scénarios.

| Espace | Image | Vidéo | 3D |
| --- | --- | --- | --- |
| CINÉMA | FLUX 3.1 Fast / Quality via API et option MCP BFL, Nano Banana 3 via Gemini API | Seedance 2.6 Flash → Standard, HappyWan, MiniMax H3 Max Turbo → H3 Max | |
| ANIME | Seedream 5.5, Animagine 4 local | Kling 3.0 Omni, 4.0 et 4.5 Preview, PixVerse V7, Seedance 2.6 et MiniMax H3 Max partagés | |
| 3D | | | Meshy 7.5, Tripo 3.5, Hunyuan3D 3.6 en option, TRELLIS.2 local |

Seul FLUX 3.1 Image a été retenu pour le premier essai direct. [Paramètres](https://docs.bfl.ai/flux_3_1/flux31_image_overview) · [Tarifs](https://bfl.ai/blog/flux-3-1) · [MCP BFL](https://docs.bfl.ai/api_integration/mcp_integration). Un essai réel reste à autoriser. Les autres fiches sont informatives.

## Vérification prioritaire Kling

L’éditeur documente les requêtes POST [3.0 Omni](https://kling.ai/document-api/api/video/3-0-omni/video-omni) `/omni-video/kling-3.0-omni` et [4.0](https://kling.ai/document-api/api/video/4-0) `/omni-video/kling-4.0`. Pour [4.5 Preview](https://kling.ai/document-api/api/video/4-5-preview/image-to-video), l’API bêta permet un brouillon 480p. Conserver `data[].outputs[].id` puis transmettre `draft_id` au [rendu 1080p](https://kling.ai/document-api/api/video/4-5-preview/draft-to-video) après confirmation distincte. Les droits du compte et l’exécution restent à vérifier.

## Fonds de recherche figé

Les 62 profils [P0](p0.json), 52 [P1](p1.json) et 36 [spécialisés](specialists.json) sont exclus de la sélection, de la veille et des obligations de maintenance. [Matrice et outils d’origine](https://github.com/eNudimmud/U-TTU-Studio/tree/6bfa8c074181f58bb7b5323bae5e109a021f6540/registry) · [Veille hors V1 et laboratoire](../docs/sovereign/UPDATE_STRATEGY.md).
