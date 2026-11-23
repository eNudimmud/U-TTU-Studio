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
    },
    {
      "kind": "select",
      "key": "quality",
      "required": true,
      "defaultValue": "medium",
      "label": {
        "en": "Quality",
        "fr": "Qualité",
        "de": "Qualität",
        "es": "Calidad"
      },
      "options": [
        {
          "value": "very_low",
          "credits": 2.41,
          "label": {
            "en": "Fast",
            "fr": "Rapide",
            "de": "Schnell",
            "es": "Rápida"
          }
        },
        {
          "value": "low",
          "credits": 9.05,
          "high": 18.1,
          "label": {
            "en": "Light",
            "fr": "Légère",
            "de": "Leicht",
            "es": "Ligera"
          }
        },
        {
          "value": "medium",
          "credits": 18.1,
          "high": 60.35,
          "label": {
            "en": "Standard",
            "fr": "Standard",
            "de": "Standard",
            "es": "Estándar"
          }
        },
        {
          "value": "high",
          "credits": 66.38,
          "high": 181.04,
          "label": {
            "en": "Fine",
            "fr": "Fine",
            "de": "Fein",
            "es": "Fina"
          }
        }
      ]
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 18.1,
    "high": 60.35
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
    },
    {
      "key": "quality",
      "node": "20",
      "input": "model.quality"
    }
  ]
});
