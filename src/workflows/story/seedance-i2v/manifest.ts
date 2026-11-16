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
  "rank": 65,
  "id": "seedance-i2v",
  "template": "api_seedance2_5_i2v_1080p",
  "group": "story",
  "warning": "seedance-faces",
  "partnerNodes": [
    "ByteDance2ReferenceNodeV2"
  ],
  "model": "Seedance 2.5 1080p",
  "output": "video",
  "title": {
    "en": "Picture to shot, 1080p",
    "fr": "Image vers un plan, 1080p",
    "de": "Bild zur Einstellung, 1080p",
    "es": "Imagen a plano, 1080p"
  },
  "line": {
    "en": "One picture becomes a 1080p shot. This is the higher Seedance path.",
    "fr": "Une image devient un plan en 1080p. C'est le chemin Seedance le plus élevé.",
    "de": "Ein Bild wird eine Einstellung in 1080p. Das ist der höhere Seedance-Weg.",
    "es": "Una imagen se vuelve un plano a 1080p. Es la vía Seedance más alta."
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
    "credits": 865
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "change",
      "node": "9",
      "input": "model.prompt"
    }
  ]
});
