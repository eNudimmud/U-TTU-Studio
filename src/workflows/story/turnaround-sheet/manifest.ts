import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/turnaround.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 49,
  "id": "turnaround-sheet",
  "template": "api_google_nano_banana_create_turnaround_sheet",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana",
  "output": "image",
  "title": {
    "en": "Turnaround sheet",
    "fr": "Planche de tour",
    "de": "Rundum-Ansicht",
    "es": "Hoja de giro"
  },
  "line": {
    "en": "Front, side and back of one character, from a single picture.",
    "fr": "Face, profil et dos d'un personnage, depuis une seule image.",
    "de": "Vorne, Seite und hinten einer Figur, aus einem Bild.",
    "es": "Frente, perfil y espalda de un personaje, desde una sola imagen."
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "image",
    "credits": 61
  },
  "slots": [
    {
      "key": "picture",
      "node": "3",
      "input": "image"
    }
  ]
});
