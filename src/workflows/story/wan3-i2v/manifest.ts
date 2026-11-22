import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 77,
  "id": "wan3-i2v",
  "template": "api_wan3_0_i2v",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "Wan3ImageToVideoApi"
  ],
  "model": "Wan 3.0",
  "output": "video",
  "title": {
    "en": "Picture to shot",
    "fr": "Image vers un plan",
    "de": "Bild zur Einstellung",
    "es": "Imagen a plano"
  },
  "line": {
    "en": "Your picture is the first frame of a 5-second shot, with sound.",
    "fr": "Ton image est la première image d'un plan de 5 secondes, avec le son.",
    "de": "Dein Bild ist das erste Bild einer 5-Sekunden-Einstellung, mit Ton.",
    "es": "Tu imagen es el primer fotograma de un plano de 5 segundos, con sonido."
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
    "credits": 150
  },
  "slots": [
    {
      "key": "picture",
      "node": "6",
      "input": "image"
    },
    {
      "key": "change",
      "node": "5",
      "input": "model.prompt"
    }
  ]
});
