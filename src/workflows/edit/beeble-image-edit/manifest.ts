import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/edit-with-reference.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 20,
  "id": "beeble-image-edit",
  "template": "api_beeble_switchx_image_edit",
  "group": "edit",
  "partnerNodes": [
    "BeebleSwitchXImageEdit"
  ],
  "model": "Beeble SwitchX",
  "output": "image",
  "title": {
    "en": "Edit with a reference",
    "fr": "Retoucher avec une référence",
    "de": "Mit einer Referenz bearbeiten",
    "es": "Retocar con una referencia"
  },
  "line": {
    "en": "The picture takes on the place in the second image.",
    "fr": "L'image prend le lieu de la seconde.",
    "de": "Das Bild übernimmt den Ort des zweiten Bildes.",
    "es": "La imagen toma el lugar de la segunda."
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
      "key": "reference",
      "media": "image",
      "required": true,
      "label": {
        "en": "Reference",
        "fr": "Référence",
        "de": "Referenz",
        "es": "Referencia"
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 30
  },
  "slots": [
    {
      "key": "picture",
      "node": "10",
      "input": "image"
    },
    {
      "key": "reference",
      "node": "17",
      "input": "image"
    },
    {
      "key": "change",
      "node": "7",
      "input": "prompt"
    }
  ]
});
