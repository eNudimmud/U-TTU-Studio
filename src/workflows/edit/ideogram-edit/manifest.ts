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
  "rank": 19,
  "id": "ideogram-edit",
  "template": "api_ideogram_v4_5_precise_image_edit",
  "group": "edit",
  "partnerNodes": [
    "IdeogramPreciseEditApi"
  ],
  "model": "Ideogram 4.5 precise",
  "output": "image",
  "title": {
    "en": "Precise edit",
    "fr": "Retouche précise",
    "de": "Genaue Bearbeitung",
    "es": "Retoque preciso"
  },
  "line": {
    "en": "A tight change on the picture, inside the marked regions.",
    "fr": "Un changement serré sur l'image, dans les zones marquées.",
    "de": "Eine enge Änderung am Bild, in den markierten Bereichen.",
    "es": "Un cambio ajustado en la imagen, dentro de las zonas marcadas."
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
    "credits": 18
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "change",
      "node": "3",
      "input": "high_level_description"
    }
  ]
});
