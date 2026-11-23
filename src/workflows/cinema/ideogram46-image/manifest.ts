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
  "rank": 81,
  "id": "ideogram46-image",
  "template": "api_ideogram_v4_6_t2i",
  "group": "cinema",
  "partnerNodes": [
    "IdeogramTextToImageApi"
  ],
  "model": "Ideogram 4.6",
  "output": "image",
  "title": {
    "en": "Readable lettering",
    "fr": "Texte lisible",
    "de": "Lesbare Schrift",
    "es": "Texto legible"
  },
  "line": {
    "en": "A picture with clean, readable text, such as a poster or a cover.",
    "fr": "Une image avec un texte net et lisible, comme une affiche ou une couverture.",
    "de": "Ein Bild mit klarer, lesbarer Schrift, etwa ein Plakat oder ein Cover.",
    "es": "Una imagen con un texto nítido y legible, como un cartel o una portada."
  },
  "inputs": [
    {
      "kind": "textarea",
      "key": "prompt",
      "required": true,
      "label": {
        "en": "What to show",
        "fr": "Ce qu'on voit",
        "de": "Was zu sehen ist",
        "es": "Qué se ve"
      }
    }
,
    {
      "kind": "select",
      "key": "format",
      "required": true,
      "label": {
        "en": "Format",
        "fr": "Format",
        "de": "Format",
        "es": "Formato"
      },
      "options": [
        {
          "value": "(2K) 2048x2048 (1:1)",
          "label": {
            "en": "Square 1:1",
            "fr": "Carré 1:1",
            "de": "Quadrat 1:1",
            "es": "Cuadrado 1:1"
          }
        },
        {
          "value": "(2K) 1792x2240 (4:5)",
          "label": {
            "en": "Portrait 4:5",
            "fr": "Portrait 4:5",
            "de": "Hochformat 4:5",
            "es": "Vertical 4:5"
          }
        },
        {
          "value": "(2K) 1728x2304 (3:4)",
          "label": {
            "en": "Portrait 3:4",
            "fr": "Portrait 3:4",
            "de": "Hochformat 3:4",
            "es": "Vertical 3:4"
          }
        },
        {
          "value": "(2K) 1664x2496 (2:3)",
          "label": {
            "en": "Poster 2:3",
            "fr": "Affiche 2:3",
            "de": "Plakat 2:3",
            "es": "Póster 2:3"
          }
        },
        {
          "value": "(2K) 1440x2560 (9:16)",
          "label": {
            "en": "Story 9:16",
            "fr": "Story 9:16",
            "de": "Story 9:16",
            "es": "Story 9:16"
          }
        },
        {
          "value": "(2K) 2560x1440 (16:9)",
          "label": {
            "en": "Wide 16:9",
            "fr": "Paysage 16:9",
            "de": "Querformat 16:9",
            "es": "Horizontal 16:9"
          }
        },
        {
          "value": "(2K) 2496x1664 (3:2)",
          "label": {
            "en": "Landscape 3:2",
            "fr": "Paysage 3:2",
            "de": "Querformat 3:2",
            "es": "Horizontal 3:2"
          }
        },
        {
          "value": "(2K) 2304x1728 (4:3)",
          "label": {
            "en": "Landscape 4:3",
            "fr": "Paysage 4:3",
            "de": "Querformat 4:3",
            "es": "Horizontal 4:3"
          }
        }
      ]
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 18
  },
  "slots": [
    {
      "key": "prompt",
      "node": "1",
      "input": "model.prompt"
    },
    {
      "key": "format",
      "node": "1",
      "input": "model.size"
    }
  ]
});
