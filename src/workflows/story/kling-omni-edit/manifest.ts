import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/edit-with-still.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 60,
  "id": "kling-omni-edit",
  "template": "api_kling_o3_video_edit",
  "group": "story",
  "partnerNodes": [
    "KlingOmniProEditVideoNode"
  ],
  "model": "Kling Omni",
  "output": "video",
  "title": {
    "en": "Edit with a still",
    "fr": "Retoucher avec une image",
    "de": "Mit einem Standbild bearbeiten",
    "es": "Editar con una imagen"
  },
  "line": {
    "en": "The clip changes toward the still you add.",
    "fr": "Le plan change vers l'image que tu ajoutes.",
    "de": "Der Clip ändert sich in Richtung des Standbilds.",
    "es": "El clip cambia hacia la imagen que añades."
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
      "node": "25",
      "input": "file"
    },
    {
      "key": "picture",
      "node": "17",
      "input": "image"
    },
    {
      "key": "change",
      "node": "23",
      "input": "prompt"
    }
  ]
});
