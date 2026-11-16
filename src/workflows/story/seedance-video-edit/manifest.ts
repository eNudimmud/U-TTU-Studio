import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 63,
  "id": "seedance-video-edit",
  "template": "api_seedance2_5_video_editing",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "ByteDance2ReferenceNodeV2"
  ],
  "model": "Seedance 2.5",
  "output": "video",
  "title": {
    "en": "Change the shot",
    "fr": "Changer le plan",
    "de": "Die Einstellung ändern",
    "es": "Cambiar el plano"
  },
  "line": {
    "en": "Remove an object, change the background or restyle the shot. The estimate spans the declared duration and resolution range.",
    "fr": "Retirer un objet, changer le fond ou restyler le plan. L'estimation couvre la plage de durée et de résolution déclarée.",
    "de": "Ein Objekt entfernen, den Hintergrund wechseln oder die Einstellung umstylen. Die Schätzung deckt die angegebene Spanne von Dauer und Auflösung.",
    "es": "Quitar un objeto, cambiar el fondo o reestilizar el plano. La estimación cubre el rango declarado de duración y resolución."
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
        "en": "The change",
        "fr": "Le changement",
        "de": "Die Änderung",
        "es": "El cambio"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 169,
    "high": 2504
  },
  "slots": [
    {
      "key": "clip",
      "node": "35",
      "input": "file"
    },
    {
      "key": "change",
      "node": "39",
      "input": "model.prompt"
    }
  ]
});
