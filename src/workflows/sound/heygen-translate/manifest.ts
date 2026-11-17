import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/translate-clip.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 38,
  "id": "heygen-translate",
  "template": "api_heygen_video_translate",
  "group": "sound",
  "partnerNodes": [
    "HeyGenVideoTranslateNode"
  ],
  "model": "HeyGen",
  "output": "video",
  "title": {
    "en": "Translate the clip",
    "fr": "Traduire le plan",
    "de": "Den Clip übersetzen",
    "es": "Traducir el clip"
  },
  "line": {
    "en": "The speech in the clip is spoken in another language.",
    "fr": "La parole du plan est dite dans une autre langue.",
    "de": "Die Sprache im Clip wird in einer anderen Sprache gesprochen.",
    "es": "El habla del clip se dice en otro idioma."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "clip",
      "media": "video",
      "required": true,
      "label": {
        "en": "Clip",
        "fr": "Plan",
        "de": "Clip",
        "es": "Clip"
      }
    },
    {
      "kind": "textarea",
      "key": "language",
      "required": true,
      "label": {
        "en": "Language",
        "fr": "Langue",
        "de": "Sprache",
        "es": "Idioma"
      }
    },
    {
      "kind": "number",
      "key": "seconds",
      "required": true,
      "label": {
        "en": "Length in seconds",
        "fr": "Durée en secondes",
        "de": "Länge in Sekunden",
        "es": "Duración en segundos"
      },
      "min": 1,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 4,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "5",
      "input": "file"
    },
    {
      "key": "language",
      "node": "4",
      "input": "output_language"
    }
  ]
});
