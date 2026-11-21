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
  "rank": 80,
  "id": "ideogram46-precise-edit",
  "template": "api_ideogram_v4_6_precise_image_edit",
  "group": "edit",
  "partnerNodes": [
    "IdeogramPreciseEditApi"
  ],
  "model": "Ideogram 4.6 precise",
  "output": "image",
  "title": {
    "en": "Precise edit",
    "fr": "Retouche précise",
    "de": "Genaue Bearbeitung",
    "es": "Retoque preciso"
  },
  "line": {
    "en": "Only what you name changes; the rest of the picture stays as it was.",
    "fr": "Seul ce que tu nommes change ; le reste de l'image reste tel quel.",
    "de": "Nur was du nennst, ändert sich; der Rest des Bildes bleibt, wie er war.",
    "es": "Solo cambia lo que nombras; el resto de la imagen queda igual."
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
    "credits": 18,
    "high": 60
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
