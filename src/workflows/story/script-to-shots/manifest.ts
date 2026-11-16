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
  "rank": 72,
  "id": "script-to-shots",
  "template": "template_sirolim_image_script_video",
  "group": "story",
  "partnerNodes": [
    "GeminiNanoBanana2",
    "GeminiNode",
    "KlingOmniProImageToVideoNode",
    "OpenAIChatNode",
    "OpenAIChatConfig"
  ],
  "model": "Kling 3.0 + Nano Banana 2",
  "output": "video",
  "title": {
    "en": "Picture to three shots",
    "fr": "Image vers trois plans",
    "de": "Bild zu drei Einstellungen",
    "es": "Imagen a tres planos"
  },
  "line": {
    "en": "A picture becomes a short film of three shots. The still and the language step are in the estimate.",
    "fr": "Une image devient un court film de trois plans. L'image fixe et l'étape de langue sont dans l'estimation.",
    "de": "Ein Bild wird ein Kurzfilm aus drei Einstellungen. Standbild und Sprachschritt stecken in der Schätzung.",
    "es": "Una imagen se vuelve un corto de tres planos. La imagen fija y el paso de lenguaje están en la estimación."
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
    "credits": 39,
    "plus": 284,
    "llmExtra": true
  },
  "slots": [
    {
      "key": "picture",
      "node": "16",
      "input": "image"
    }
  ]
});
