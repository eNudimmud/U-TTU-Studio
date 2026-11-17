import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/creative-upscale.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 28,
  "id": "magnific-upscale",
  "template": "api_magnific_image_upscale_creative",
  "group": "finish",
  "partnerNodes": [
    "MagnificImageUpscalerCreativeNode"
  ],
  "model": "Magnific Creative",
  "output": "image",
  "title": {
    "en": "Upscale, creative",
    "fr": "Agrandir, créatif",
    "de": "Vergrößern, kreativ",
    "es": "Ampliar, creativo"
  },
  "line": {
    "en": "A larger picture. The estimate is the top of the declared range.",
    "fr": "Une image plus grande. L'estimation est le haut de la fourchette déclarée.",
    "de": "Ein größeres Bild. Die Schätzung ist die Obergrenze der angegebenen Spanne.",
    "es": "Una imagen más grande. La estimación es el tope del rango declarado."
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
    },
    {
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What changes",
        "fr": "Ce qui change",
        "de": "Was sich ändert",
        "es": "Qué cambia"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 178
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "change",
      "node": "1",
      "input": "prompt"
    }
  ]
});
