import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/music.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 39,
  "id": "sonilo-song",
  "template": "api_sonilo_music1_5",
  "group": "sound",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "SoniloMusic15"
  ],
  "model": "Sonilo",
  "output": "audio",
  "title": {
    "en": "Song from lyrics",
    "fr": "Chanson depuis les paroles",
    "de": "Lied aus dem Text",
    "es": "Canción desde la letra"
  },
  "line": {
    "en": "Lyrics become a sung song.",
    "fr": "Des paroles deviennent une chanson chantée.",
    "de": "Aus einem Text wird ein gesungenes Lied.",
    "es": "Una letra se convierte en una canción cantada."
  },
  "inputs": [
    {
      "kind": "textarea",
      "key": "lyrics",
      "required": true,
      "label": {
        "en": "Lyrics",
        "fr": "Paroles",
        "de": "Liedtext",
        "es": "Letra"
      }
    },
    {
      "kind": "number",
      "key": "seconds",
      "required": true,
      "label": {
        "en": "Length in seconds",
        "fr": "Durée en secondes",
        "de": "Länge in Sekunden",
        "es": "Duración en segundos"
      },
      "min": 10,
      "max": 120,
      "defaultValue": 30,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 1,
    "exampleQuantity": 30
  },
  "slots": [
    {
      "key": "lyrics",
      "node": "2",
      "input": "prompt"
    }
  ]
});
