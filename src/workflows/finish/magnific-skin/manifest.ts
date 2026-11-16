import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/skin.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 27,
  "id": "magnific-skin",
  "template": "api_magnific_skin_enhancer",
  "group": "finish",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "MagnificImageSkinEnhancerNode"
  ],
  "model": "Magnific",
  "output": "image",
  "title": {
    "en": "Sharpen a portrait",
    "fr": "Affiner un portrait",
    "de": "Ein Porträt schärfen",
    "es": "Afinar un retrato"
  },
  "line": {
    "en": "Skin, pores and detail come forward. The person stays the same.",
    "fr": "La peau, les pores et le détail avancent. La personne reste la même.",
    "de": "Haut, Poren und Detail treten hervor. Die Person bleibt dieselbe.",
    "es": "La piel, los poros y el detalle avanzan. La persona sigue siendo la misma."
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
    "credits": 61
  },
  "slots": [
    {
      "key": "picture",
      "node": "4",
      "input": "image"
    }
  ]
});
