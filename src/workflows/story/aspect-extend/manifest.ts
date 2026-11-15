import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [
    "comfyui_essentials",
    "comfyui_layerstyle",
    "masquerade-nodes-comfyui"
  ],
  "rank": 57,
  "id": "aspect-extend",
  "template": "template_horizontal_vertical_extension",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "KlingOmniProEditVideoNode"
  ],
  "model": "Kling O3",
  "output": "video",
  "title": {
    "en": "Extend the frame",
    "fr": "Étendre le cadre",
    "de": "Den Rahmen erweitern",
    "es": "Extender el encuadre"
  },
  "line": {
    "en": "A vertical clip becomes horizontal, or the other way, by rebuilding the edges.",
    "fr": "Un plan vertical devient horizontal, ou l'inverse, en reconstruisant les bords.",
    "de": "Aus einem Hochformat wird Querformat, oder umgekehrt, indem die Ränder neu entstehen.",
    "es": "Un clip vertical pasa a horizontal, o al revés, reconstruyendo los bordes."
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
      "kind": "select",
      "key": "frame",
      "required": true,
      "label": {
        "en": "Target frame",
        "fr": "Cadre visé",
        "de": "Zielrahmen",
        "es": "Encuadre buscado"
      },
      "options": [
        {
          "value": "horizontal",
          "label": {
            "en": "Horizontal",
            "fr": "Horizontal",
            "de": "Querformat",
            "es": "Horizontal"
          }
        },
        {
          "value": "vertical",
          "label": {
            "en": "Vertical",
            "fr": "Vertical",
            "de": "Hochformat",
            "es": "Vertical"
          }
        }
      ]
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
      "key": "clip",
      "node": "247",
      "input": "file"
    }
  ]
});
