import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/color-line-art.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 24,
  "id": "color-line-art",
  "template": "templates-color_illustration",
  "group": "cinema",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Colour the line art",
    "fr": "Coloriser le trait",
    "de": "Die Linien kolorieren",
    "es": "Colorear el trazo"
  },
  "line": {
    "en": "A black and white illustration takes on colour. The drawing stays.",
    "fr": "Une illustration noir et blanc prend des couleurs. Le trait reste.",
    "de": "Eine schwarzweiße Illustration bekommt Farbe. Die Zeichnung bleibt.",
    "es": "Una ilustración en blanco y negro toma color. El trazo se queda."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "lineart",
      "media": "image",
      "required": true,
      "label": {
        "en": "Line art",
        "fr": "Trait",
        "de": "Linien",
        "es": "Trazo"
      }
    },
    {
      "kind": "number",
      "key": "images",
      "required": true,
      "label": {
        "en": "Images",
        "fr": "Images",
        "de": "Bilder",
        "es": "Imágenes"
      },
      "min": 1,
      "max": 8,
      "defaultValue": 1,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "image",
    "credits": 34
  },
  "slots": [
    {
      "key": "lineart",
      "node": "10",
      "input": "image"
    }
  ]
});
