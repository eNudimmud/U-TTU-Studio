import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [
    "comfyui-kjnodes",
    "comfyui_essentials"
  ],
  "rank": 17,
  "id": "iso-miniatures",
  "template": "templates-2x2_grid-iso_miniatures",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Isometric miniatures",
    "fr": "Figurines isométriques",
    "de": "Isometrische Miniaturen",
    "es": "Miniaturas isométricas"
  },
  "line": {
    "en": "A person becomes four isometric miniatures.",
    "fr": "Une personne devient quatre figurines isométriques.",
    "de": "Aus einer Person werden vier isometrische Miniaturen.",
    "es": "Una persona se convierte en cuatro miniaturas isométricas."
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
    "unit": "image",
    "credits": 61
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    }
  ]
});
