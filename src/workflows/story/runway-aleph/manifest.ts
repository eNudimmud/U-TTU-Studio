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
  "rank": 62,
  "id": "runway-aleph",
  "template": "api_runway_aleph2_video_edit",
  "group": "story",
  "partnerNodes": [
    "RunwayAleph2VideoToVideoNode",
    "RunwayAleph2PromptImageNode",
    "RunwayAleph2KeyframeNode"
  ],
  "model": "Runway Aleph 2",
  "output": "video",
  "title": {
    "en": "Restage the clip",
    "fr": "Replacer le plan",
    "de": "Den Clip neu inszenieren",
    "es": "Reescenificar el clip"
  },
  "line": {
    "en": "The clip keeps its motion and takes a new place.",
    "fr": "Le plan garde son mouvement et prend un nouveau lieu.",
    "de": "Der Clip behält seine Bewegung und bekommt einen neuen Ort.",
    "es": "El clip conserva el movimiento y toma un lugar nuevo."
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
      "key": "keyframe",
      "media": "image",
      "required": true,
      "label": {
        "en": "Keyframe",
        "fr": "Image clé",
        "de": "Schlüsselbild",
        "es": "Fotograma clave"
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
    "credits": 84,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "4",
      "input": "file"
    },
    {
      "key": "picture",
      "node": "3",
      "input": "image"
    },
    {
      "key": "keyframe",
      "node": "6",
      "input": "image"
    },
    {
      "key": "change",
      "node": "1",
      "input": "prompt"
    }
  ]
});
