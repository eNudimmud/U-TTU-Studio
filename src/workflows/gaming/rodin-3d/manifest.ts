import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 12,
  "id": "rodin-3d",
  "template": "api_rodin3d_gen2_5_image_to_3d",
  "group": "gaming",
  "partnerNodes": [
    "Rodin3D_Gen25_Image"
  ],
  "model": "Rodin Gen-2.5",
  "output": "mesh",
  "title": {
    "en": "Picture to mesh",
    "fr": "Image vers un mesh",
    "de": "Bild zum Mesh",
    "es": "Imagen a modelo"
  },
  "line": {
    "en": "One picture becomes a mesh.",
    "fr": "Une image devient un mesh.",
    "de": "Ein Bild wird ein Mesh.",
    "es": "Una imagen se vuelve un modelo."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "picture",
      "media": "image",
      "required": true,
      "label": {
        "en": "Picture",
        "fr": "Image",
        "de": "Bild",
        "es": "Imagen"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 158
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    }
  ]
});
