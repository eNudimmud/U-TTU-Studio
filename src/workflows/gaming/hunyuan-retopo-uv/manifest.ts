import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 16,
  "id": "hunyuan-retopo-uv",
  "template": "api_hunyuan3d_retopo_uv",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "TencentModelTo3DUVNode",
    "TencentSmartTopologyNode"
  ],
  "model": "Hunyuan3D UVs",
  "output": "mesh",
  "title": {
    "en": "Retopo and UVs",
    "fr": "Retopo et UV",
    "de": "Retopo und UVs",
    "es": "Retopo y UVs"
  },
  "line": {
    "en": "A dense mesh becomes a lighter model with unfolded UVs.",
    "fr": "Un mesh dense devient un modèle plus léger, avec des UV dépliées.",
    "de": "Aus einem dichten Mesh wird ein leichteres Modell mit entfalteten UVs.",
    "es": "Un modelo denso se convierte en uno más ligero, con UVs desplegadas."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "mesh",
      "media": "mesh",
      "required": true,
      "label": {
        "en": "Dense mesh",
        "fr": "Mesh dense",
        "de": "Dichtes Mesh",
        "es": "Modelo denso"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 253
  },
  "slots": [
    {
      "key": "mesh",
      "node": "265",
      "input": "model_file"
    }
  ]
});
