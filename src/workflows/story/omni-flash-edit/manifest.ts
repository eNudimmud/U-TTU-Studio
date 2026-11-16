import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/edit-clip.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 59,
  "id": "omni-flash-edit",
  "template": "api_google_gemini_omni_flash_1_2_edit",
  "group": "story",
  "partnerNodes": [
    "GeminiVideoOmniV2"
  ],
  "model": "Gemini Omni Flash 1.2",
  "output": "video",
  "title": {
    "en": "Change the clip",
    "fr": "Changer le plan",
    "de": "Den Clip ändern",
    "es": "Cambiar el clip"
  },
  "line": {
    "en": "Say what changes and what stays in the moving picture. This is the lighter edit.",
    "fr": "Dire ce qui change et ce qui reste dans l'image en mouvement. C'est la retouche la plus légère.",
    "de": "Sagen, was sich ändert und was im bewegten Bild bleibt. Das ist die leichtere Bearbeitung.",
    "es": "Decir qué cambia y qué se queda en la imagen en movimiento. Es la edición más ligera."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "clip",
      "media": "video",
      "required": true,
      "label": {
        "en": "Clip",
        "fr": "Plan",
        "de": "Clip",
        "es": "Clip"
      }
    },
    {
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What changes",
        "fr": "Ce qui change",
        "de": "Was sich ändert",
        "es": "Qué cambia"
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
      "min": 1,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 21,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "24",
      "input": "file"
    },
    {
      "key": "change",
      "node": "3",
      "input": "model.prompt"
    }
  ]
});
