import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/outfit.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 45,
  "id": "outfit-combine",
  "template": "template_eric_seedance_5_subject_and_outfit_combine",
  "group": "story",
  "partnerNodes": [
    "ByteDanceSeedreamNodeV2"
  ],
  "model": "Seedream 5.0 Lite",
  "output": "image",
  "title": {
    "en": "Person and outfit",
    "fr": "Personne et tenue",
    "de": "Person und Kleidung",
    "es": "Persona y ropa"
  },
  "line": {
    "en": "The person and the outfit become one picture. Two generations are in the estimate.",
    "fr": "La personne et la tenue deviennent une image. Deux générations sont dans l'estimation.",
    "de": "Person und Kleidung werden ein Bild. Zwei Erzeugungen stecken in der Schätzung.",
    "es": "La persona y la ropa pasan a ser una imagen. La estimación incluye dos generaciones."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "far",
      "media": "image",
      "required": true,
      "label": {
        "en": "Person, far",
        "fr": "Personne, de loin",
        "de": "Person, weit",
        "es": "Persona, de lejos"
      }
    },
    {
      "kind": "file",
      "key": "close",
      "media": "image",
      "required": true,
      "label": {
        "en": "Person, close",
        "fr": "Personne, de près",
        "de": "Person, nah",
        "es": "Persona, de cerca"
      }
    },
    {
      "kind": "file",
      "key": "outfit",
      "media": "image",
      "required": true,
      "label": {
        "en": "Outfit",
        "fr": "Tenue",
        "de": "Kleidung",
        "es": "Ropa"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 14
  },
  "slots": [
    {
      "key": "far",
      "node": "16",
      "input": "image"
    },
    {
      "key": "close",
      "node": "226",
      "input": "image"
    },
    {
      "key": "outfit",
      "node": "26",
      "input": "image"
    }
  ]
});
