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
  "rank": 55,
  "id": "h3-reframe",
  "template": "api_minimax_h3_max_reframe",
  "group": "story",
  "partnerNodes": [
    "MinimaxHailuo03MaxReframeVideoNode"
  ],
  "model": "MiniMax H3 Max",
  "output": "video",
  "title": {
    "en": "Widen the frame",
    "fr": "Élargir le cadre",
    "de": "Den Rahmen erweitern",
    "es": "Ampliar el encuadre"
  },
  "line": {
    "en": "The clip continues into the space around the subject.",
    "fr": "Le plan continue dans l'espace autour du sujet.",
    "de": "Der Clip setzt sich in den Raum um das Motiv fort.",
    "es": "El clip continúa en el espacio alrededor del sujeto."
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
    "credits": 27,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "1",
      "input": "file"
    },
    {
      "key": "change",
      "node": "2",
      "input": "model.prompt"
    }
  ]
});
