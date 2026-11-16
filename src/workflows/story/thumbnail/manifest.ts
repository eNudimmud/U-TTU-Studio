import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/thumbnail.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 46,
  "id": "thumbnail",
  "template": "template_eric_thumbnail_generator",
  "group": "story",
  "partnerNodes": [
    "GeminiNanoBanana2"
  ],
  "model": "Nano Banana 2",
  "output": "image",
  "title": {
    "en": "Thumbnail",
    "fr": "Vignette",
    "de": "Vorschaubild",
    "es": "Miniatura"
  },
  "line": {
    "en": "A wide still from the picture and a short line.",
    "fr": "Une image large à partir de la photo et d'une courte phrase.",
    "de": "Ein breites Standbild aus dem Foto und einem kurzen Satz.",
    "es": "Una imagen ancha a partir de la foto y una frase corta."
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
        "en": "Line",
        "fr": "Réplique",
        "de": "Satz",
        "es": "Frase"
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
    "credits": 26
  },
  "slots": [
    {
      "key": "picture",
      "node": "16",
      "input": "image"
    },
    {
      "key": "change",
      "node": "23",
      "input": "prompt"
    }
  ]
});
