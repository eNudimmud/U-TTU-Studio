# Graphes Comfy (format API) du pipeline G*BOY, extraits pour RagDollz

Tous ces graphes étaient construits en Python, directement dans les scripts. Je les ai extraits tels quels. Les `{{...}}` sont des placeholders à remplir par le studio.
Envoi : `POST /prompt` avec `{"prompt": <graphe>, "client_id": "...", "extra_data": {"api_key_comfy_org": <clé du visiteur>}}`.
- Les images et les GLB doivent d'abord être uploadés avec `POST /upload/image` (multipart). Pour un GLB, utiliser `subfolder=3d`.
- Ne jamais écrire la clé dans un fichier ni dans un log. Les fichiers ci-dessous ne contiennent qu'un placeholder.

| Fichier | Nœud payant (class_type exact) | Source | Mesuré sur G*BOY |
|---|---|---|---|
| 01_tripo_multiview_to_model.json | `TripoMultiviewToModelNode` (+ `LoadImage` ×4, `SaveGLB`) | gen3d.py | 126,6 cr, 177 s |
| 02_rodin_gen25_image.json | `Rodin3D_Gen25_Image` | gen3d.py | 316,5 cr, 265 s |
| 03_tripo_import_smart_segment.json | `TripoImportModelNode` (gratuit) + `TripoSmartSegmentNode` (+ `Load3DAdvanced`, `PreviewAny`) | phase2_v2.py | 116,05 cr, 126 à 166 s |
| 04_tripo_mesh_complete.json | `TripoMeshCompleteNode` | phase2_v2.py | 105,5 cr, 137 s |
| 05_nano_banana_pro_view.json | `GeminiImage2Node` (« Nano Banana Pro ») + `ImageBatch` | texgen/scripts/s3_gen.py | ≈37,9 cr par image 2K, 44 à 64 s |
| 07_nano_banana_pro_piece_sheet_full.json | `GeminiImage2Node` + `ImageBatch` ×8 : **graphe complet de la voie A** (planche par vue ou par pièce, 9 images, prompt complet) | texgen/scripts/s3_gen.py + views.py | 492,32 cr pour 13 planches (37,58 à 38,06 chacune) |
| 06_tripo_image_to_model_single_view.json | `TripoImageToModelNodeV2` | prompt_tripo_v31_front.json | ≈63 cr, ≈110 s |

Le workflow d'origine non relancé `gboy_hq/wf_tripo31_mv.json` est le même que le 01, avec les noms d'images Comfy Cloud du 10.11.
Chaque JSON a un champ `_note` avec le détail. Il est à retirer avant l'envoi.
