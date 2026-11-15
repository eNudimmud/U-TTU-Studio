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
  "rank": 56,
  "id": "ltx-reframe",
  "template": "api_ltx_video_reframe",
  "group": "story",
  "partnerNodes": [
    "LtxApiVideoReframe"
  ],
  "model": "LTX",
  "output": "video",
  "title": {
    "en": "Reframe the clip",
    "fr": "Recadrer le plan",
    "de": "Den Clip neu rahmen",
    "es": "Reencuadrar el clip"
  },
  "line": {
    "en": "The same clip in another frame.",
    "fr": "Le même plan dans un autre cadre.",
    "de": "Derselbe Clip in einem anderen Rahmen.",
    "es": "El mismo clip en otro encuadre."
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
    "credits": 30,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "3",
      "input": "file"
    }
  ]
});
