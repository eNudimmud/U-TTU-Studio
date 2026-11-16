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
  "rank": 29,
  "id": "topaz-astra",
  "template": "api_topaz_astra2",
  "group": "finish",
  "partnerNodes": [
    "TopazVideoEnhanceV2"
  ],
  "model": "Topaz Astra 2",
  "output": "video",
  "title": {
    "en": "Sharpen the clip, fast",
    "fr": "Rendre le plan plus net, vite",
    "de": "Den Clip schärfen, schnell",
    "es": "Afilar el clip, rápido"
  },
  "line": {
    "en": "A faster enhance. The estimate follows the number of source frames.",
    "fr": "Une amélioration plus rapide. L'estimation suit le nombre d'images source.",
    "de": "Eine schnellere Verbesserung. Die Schätzung folgt der Zahl der Quellbilder.",
    "es": "Una mejora más rápida. La estimación sigue el número de fotogramas de origen."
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
      "kind": "number",
      "key": "frames",
      "required": true,
      "label": {
        "en": "Source frames",
        "fr": "Images source",
        "de": "Quellbilder",
        "es": "Fotogramas de origen"
      },
      "min": 1,
      "max": 720,
      "defaultValue": 120,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "frames",
    "credits": 0.43,
    "per": 1,
    "exampleQuantity": 120
  },
  "slots": [
    {
      "key": "clip",
      "node": "1",
      "input": "file"
    }
  ]
});
