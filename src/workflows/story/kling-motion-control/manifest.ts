import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/motion-transfer.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 68,
  "id": "kling-motion-control",
  "template": "api_kling_motion_control3",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "KlingMotionControl"
  ],
  "model": "Kling 3.0",
  "output": "video",
  "title": {
    "en": "Perform the motion",
    "fr": "Jouer le mouvement",
    "de": "Die Bewegung spielen",
    "es": "Interpretar el movimiento"
  },
  "line": {
    "en": "Your character repeats the action of a motion clip, with a closer face.",
    "fr": "Ton personnage refait l'action d'un clip de mouvement, avec un visage plus fidèle.",
    "de": "Deine Figur wiederholt die Aktion eines Bewegungsclips, mit einem näheren Gesicht.",
    "es": "Tu personaje repite la acción de un clip de movimiento, con un rostro más fiel."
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
      "kind": "file",
      "key": "motion",
      "media": "video",
      "required": true,
      "label": {
        "en": "Motion clip",
        "fr": "Clip de mouvement",
        "de": "Bewegungsclip",
        "es": "Clip de movimiento"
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
      "min": 5,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 35,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "motion",
      "node": "3",
      "input": "file"
    }
  ]
});
