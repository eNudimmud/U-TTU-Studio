import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 58,
  "id": "beeble-switchx",
  "template": "api_beeble_switchx_video_edit",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "BeebleSwitchXVideoEdit"
  ],
  "model": "SwitchX",
  "output": "video",
  "title": {
    "en": "New set and light",
    "fr": "Nouveau décor et lumière",
    "de": "Neues Set und Licht",
    "es": "Nuevo decorado y luz"
  },
  "line": {
    "en": "The place and the light change. The person stays.",
    "fr": "Le lieu et la lumière changent. La personne reste.",
    "de": "Ort und Licht wechseln. Die Person bleibt.",
    "es": "El lugar y la luz cambian. La persona se queda."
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
      "key": "frames",
      "required": true,
      "label": {
        "en": "Frames",
        "fr": "Images",
        "de": "Bilder",
        "es": "Fotogramas"
      },
      "min": 30,
      "max": 300,
      "defaultValue": 30,
      "step": 30
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "frames",
    "credits": 30,
    "per": 30
  },
  "slots": [
    {
      "key": "clip",
      "node": "21",
      "input": "file"
    }
  ]
});
