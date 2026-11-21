import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 78,
  "id": "wan3-reference-video",
  "template": "api_wan3_0_r2v",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "Wan3ReferenceToVideoApi"
  ],
  "model": "Wan 3.0",
  "output": "video",
  "title": {
    "en": "Character and place",
    "fr": "Personnage et lieu",
    "de": "Figur und Ort",
    "es": "Personaje y lugar"
  },
  "line": {
    "en": "A character and a place, two references, become one 5-second shot with sound.",
    "fr": "Un personnage et un lieu, deux références, deviennent un plan de 5 secondes avec le son.",
    "de": "Eine Figur und ein Ort, zwei Referenzen, werden eine 5-Sekunden-Einstellung mit Ton.",
    "es": "Un personaje y un lugar, dos referencias, se convierten en un plano de 5 segundos con sonido."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "character",
      "media": "image",
      "required": true,
      "label": {
        "en": "Character",
        "fr": "Personnage",
        "de": "Figur",
        "es": "Personaje"
      }
    },
    {
      "kind": "file",
      "key": "place",
      "media": "image",
      "required": true,
      "label": {
        "en": "Place",
        "fr": "Lieu",
        "de": "Ort",
        "es": "Lugar"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 150
  },
  "slots": [
    {
      "key": "character",
      "node": "6",
      "input": "image"
    },
    {
      "key": "place",
      "node": "18",
      "input": "image"
    }
  ]
});
