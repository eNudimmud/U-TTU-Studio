import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/relight-reference.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 26,
  "id": "magnific-relight",
  "template": "api_magnific_image_relight",
  "group": "finish",
  "partnerNodes": [
    "MagnificImageRelightNode"
  ],
  "model": "Magnific Relight",
  "output": "image",
  "title": {
    "en": "Relight",
    "fr": "Rééclairer",
    "de": "Neu beleuchten",
    "es": "Reiluminar"
  },
  "line": {
    "en": "The light on the picture follows the reference and the sentence.",
    "fr": "La lumière de l'image suit la référence et la phrase.",
    "de": "Das Licht im Bild folgt der Referenz und dem Satz.",
    "es": "La luz de la imagen sigue la referencia y la frase."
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
      "key": "light",
      "media": "image",
      "required": true,
      "label": {
        "en": "Light reference",
        "fr": "Référence de lumière",
        "de": "Lichtreferenz",
        "es": "Referencia de luz"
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
    "credits": 23
  },
  "slots": [
    {
      "key": "picture",
      "node": "11",
      "input": "image"
    },
    {
      "key": "light",
      "node": "13",
      "input": "image"
    },
    {
      "key": "change",
      "node": "15",
      "input": "prompt"
    }
  ]
});
