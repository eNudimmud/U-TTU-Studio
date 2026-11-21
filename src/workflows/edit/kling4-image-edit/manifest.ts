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
  "rank": 79,
  "id": "kling4-image-edit",
  "template": "api_kling4_image_edit",
  "group": "edit",
  "partnerNodes": [
    "Kling4ImageNode"
  ],
  "model": "Kling 4.0 Image",
  "output": "image",
  "title": {
    "en": "Edit a picture",
    "fr": "Retoucher une image",
    "de": "Ein Bild bearbeiten",
    "es": "Retocar una imagen"
  },
  "line": {
    "en": "The same person, a new look: hair, makeup, clothes. Up to 8K.",
    "fr": "La même personne, un autre style : coiffure, maquillage, vêtements. Jusqu'en 8K.",
    "de": "Dieselbe Person, ein neuer Look: Haare, Make-up, Kleidung. Bis 8K.",
    "es": "La misma persona, otro estilo: peinado, maquillaje, ropa. Hasta 8K."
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
    "credits": 20
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    },
    {
      "key": "change",
      "node": "2",
      "input": "prompt"
    }
  ]
});
