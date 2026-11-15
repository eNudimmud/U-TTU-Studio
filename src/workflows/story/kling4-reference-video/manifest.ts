import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 24,
  "id": "kling4-reference-video",
  "template": "api_kling4_r2v",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "Kling4ReferenceToVideoNode"
  ],
  "model": "Kling 4.0",
  "output": "video",
  "title": {
    "en": "Character and place",
    "fr": "Personnage et lieu",
    "de": "Figur und Ort",
    "es": "Personaje y lugar"
  },
  "line": {
    "en": "A character and a place, two references, become three shots in a row.",
    "fr": "Un personnage et un lieu, deux références, deviennent trois plans enchaînés.",
    "de": "Eine Figur und ein Ort, zwei Referenzen, werden drei Einstellungen hintereinander.",
    "es": "Un personaje y un lugar, dos referencias, se convierten en tres planos seguidos."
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
    "credits": 237
  },
  "slots": [
    {
      "key": "character",
      "node": "5",
      "input": "image"
    },
    {
      "key": "place",
      "node": "2",
      "input": "image"
    }
  ]
});
