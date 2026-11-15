import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 61,
  "id": "kling4-video-edit",
  "template": "api_kling4_video_edit",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "Kling4EditVideoNode"
  ],
  "model": "Kling 4.0",
  "output": "video",
  "title": {
    "en": "Edit the shot",
    "fr": "Modifier le plan",
    "de": "Die Einstellung ändern",
    "es": "Editar el plano"
  },
  "line": {
    "en": "Say what changes and what stays: the person, the costume, the framing.",
    "fr": "Dire ce qui change et ce qui reste : la personne, le costume, le cadre.",
    "de": "Sagen, was sich ändert und was bleibt: Person, Kostüm, Bildausschnitt.",
    "es": "Decir qué cambia y qué se queda: la persona, el vestuario, el encuadre."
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
      "min": 5,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 57,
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
