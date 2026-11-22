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
    }
  ]
});
