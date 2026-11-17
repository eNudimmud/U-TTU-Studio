import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/contact-sheet.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 47,
  "id": "contact-sheet",
  "template": "template_3x3_contact_sheet",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiNanoBanana2V2"
  ],
  "model": "Nano Banana 2",
  "output": "image",
  "title": {
    "en": "Contact sheet",
    "fr": "Planche contact",
    "de": "Kontaktbogen",
    "es": "Hoja de contactos"
  },
  "line": {
    "en": "A 3×3 sheet of variants. The chosen frame can be made again at a higher quality.",
    "fr": "Une planche 3×3 de variantes. La case choisie peut être refaite en plus haute qualité.",
    "de": "Ein 3×3-Bogen mit Varianten. Das gewählte Bild kann in höherer Qualität neu entstehen.",
    "es": "Una hoja 3×3 de variantes. La viñeta elegida puede rehacerse con más calidad."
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
    "credits": 26
  },
  "slots": [
    {
      "key": "picture",
      "node": "86",
      "input": "image"
    }
  ]
});
