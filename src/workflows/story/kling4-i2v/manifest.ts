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
  "rank": 64,
  "id": "kling4-i2v",
  "template": "api_kling4_i2v",
  "group": "story",
  "partnerNodes": [
    "Kling4ImageToVideoNode"
  ],
  "model": "Kling 4.0",
  "output": "video",
  "title": {
    "en": "Picture to shot",
    "fr": "Image vers un plan",
    "de": "Bild zur Einstellung",
    "es": "Imagen a plano"
  },
  "line": {
    "en": "One picture becomes a shot. This is the lighter path.",
    "fr": "Une image devient un plan. C'est le chemin le plus léger.",
    "de": "Ein Bild wird eine Einstellung. Das ist der leichtere Weg.",
    "es": "Una imagen se vuelve un plano. Es la vía más ligera."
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
        "en": "What happens",
        "fr": "Ce qui se passe",
        "de": "Was geschieht",
        "es": "Qué ocurre"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 237
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    },
    {
      "key": "change",
      "node": "2",
      "input": "model.prompt"
    }
  ]
});
