import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/sheet-to-shots.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 75,
  "id": "kling-contact-shots",
  "template": "template_contact_sheet-step_3.app",
  "group": "story",
  "partnerNodes": [
    "GeminiNode",
    "KlingFirstLastFrameNode"
  ],
  "model": "Kling 3.0",
  "output": "video",
  "title": {
    "en": "Seven shots from a sheet",
    "fr": "Sept plans depuis une planche",
    "de": "Sieben Einstellungen aus einem Bogen",
    "es": "Siete planos desde una hoja"
  },
  "line": {
    "en": "Seven frames become seven shots. This is the high Kling path. The language step is named beside the estimate.",
    "fr": "Sept images deviennent sept plans. C'est le chemin Kling le plus élevé. L'étape de langue est nommée à côté de l'estimation.",
    "de": "Sieben Bilder werden sieben Einstellungen. Das ist der hohe Kling-Weg. Der Sprachschritt steht neben der Schätzung.",
    "es": "Siete imágenes se vuelven siete planos. Es la vía Kling más alta. El paso de lenguaje se nombra junto a la estimación."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "frames",
      "media": "image",
      "required": true,
      "label": {
        "en": "Seven frames, in order",
        "fr": "Sept images, dans l'ordre",
        "de": "Sieben Bilder, der Reihe nach",
        "es": "Siete imágenes, en orden"
      },
      "max": 7
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 827,
    "llmExtra": true
  },
  "slots": [
    {
      "key": "frames",
      "node": "224",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "226",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "227",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "228",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "232",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "233",
      "input": "image"
    },
    {
      "key": "frames",
      "node": "234",
      "input": "image"
    }
  ]
});
