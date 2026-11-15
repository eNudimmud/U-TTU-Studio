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
  "rank": 30,
  "id": "topaz-starlight",
  "template": "api_topaz_starlight_precise25",
  "group": "finish",
  "partnerNodes": [
    "TopazVideoEnhanceV2"
  ],
  "model": "Topaz Starlight Precise 2.5",
  "output": "video",
  "title": {
    "en": "Sharpen the clip",
    "fr": "Rendre le plan plus net",
    "de": "Den Clip schärfen",
    "es": "Afilar el clip"
  },
  "line": {
    "en": "Each source frame is enhanced. Five seconds at 24 fps is 120 frames.",
    "fr": "Chaque image source est améliorée. Cinq secondes à 24 ips font 120 images.",
    "de": "Jedes Quellbild wird verbessert. Fünf Sekunden bei 24 fps sind 120 Bilder.",
    "es": "Cada fotograma de origen se mejora. Cinco segundos a 24 fps son 120 fotogramas."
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
    "credits": 0.7,
    "per": 1,
    "exampleQuantity": 120
  },
  "slots": [
    {
      "key": "clip",
      "node": "3",
      "input": "file"
    }
  ]
});
