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
  "rank": 66,
  "id": "seedance-extend",
  "template": "api_seedance2_5_video_extend",
  "group": "story",
  "warning": "seedance-faces",
  "partnerNodes": [
    "ByteDance2ReferenceNodeV2"
  ],
  "model": "Seedance 2.5 extend",
  "output": "video",
  "title": {
    "en": "Extend the shot",
    "fr": "Prolonger le plan",
    "de": "Die Einstellung verlängern",
    "es": "Alargar el plano"
  },
  "line": {
    "en": "The clip continues. The range scales with the extension length.",
    "fr": "Le plan continue. La fourchette suit la durée de la prolongation.",
    "de": "Der Clip läuft weiter. Die Spanne folgt der Länge der Verlängerung.",
    "es": "El clip continúa. El rango sigue la duración de la extensión."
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
        "en": "What happens",
        "fr": "Ce qui se passe",
        "de": "Was geschieht",
        "es": "Qué ocurre"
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
    "credits": 42,
    "high": 292.4,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "35",
      "input": "file"
    },
    {
      "key": "change",
      "node": "38",
      "input": "model.prompt"
    }
  ]
});
