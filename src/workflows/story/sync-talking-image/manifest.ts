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
  "rank": 53,
  "id": "sync-talking-image",
  "template": "api_sync_so_talking_image",
  "group": "story",
  "consent": true,
  "partnerNodes": [
    "SyncTalkingImageNode"
  ],
  "model": "Sync 3",
  "output": "video",
  "title": {
    "en": "Speak the line",
    "fr": "Dire la réplique",
    "de": "Den Satz sprechen",
    "es": "Decir la frase"
  },
  "line": {
    "en": "The picture speaks with the uploaded voice.",
    "fr": "L'image parle avec la voix envoyée.",
    "de": "Das Bild spricht mit der hochgeladenen Stimme.",
    "es": "La imagen habla con la voz subida."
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
      "key": "voice",
      "media": "audio",
      "required": true,
      "label": {
        "en": "Voice",
        "fr": "Voix",
        "de": "Stimme",
        "es": "Voz"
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
    "credits": 40,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "15",
      "input": "image"
    },
    {
      "key": "voice",
      "node": "11",
      "input": "audio"
    },
    {
      "key": "change",
      "node": "14",
      "input": "prompt"
    }
  ]
});
