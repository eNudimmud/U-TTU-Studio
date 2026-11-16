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
  "rank": 18,
  "id": "flux3-regions",
  "template": "api_bfl_flux3_image_bboxes",
  "group": "edit",
  "partnerNodes": [
    "Flux3ImageNode"
  ],
  "model": "Flux 3 regions",
  "output": "image",
  "title": {
    "en": "Edit marked regions",
    "fr": "Retoucher des zones",
    "de": "Markierte Bereiche ändern",
    "es": "Retocar zonas marcadas"
  },
  "line": {
    "en": "Say what changes inside the regions already marked on the template.",
    "fr": "Dire ce qui change dans les zones déjà marquées sur le modèle.",
    "de": "Sagen, was sich in den schon markierten Bereichen ändert.",
    "es": "Decir qué cambia dentro de las zonas ya marcadas en la plantilla."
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
    "credits": 14
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "change",
      "node": "1",
      "input": "prompt"
    }
  ]
});
