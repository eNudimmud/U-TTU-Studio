import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/material-extract.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 7,
  "id": "patina-extract",
  "template": "api_patina_material_extract",
  "group": "gaming",
  "partnerNodes": [
    "PatinaMaterialExtractNode"
  ],
  "model": "Patina",
  "output": "image",
  "title": {
    "en": "Extract a material",
    "fr": "Extraire une matière",
    "de": "Ein Material herauslösen",
    "es": "Extraer un material"
  },
  "line": {
    "en": "The named surface is lifted off the picture.",
    "fr": "La surface nommée est extraite de l'image.",
    "de": "Die genannte Oberfläche wird aus dem Bild gelöst.",
    "es": "La superficie nombrada se extrae de la imagen."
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
        "en": "Surface",
        "fr": "Surface",
        "de": "Oberfläche",
        "es": "Superficie"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 51
  },
  "slots": [
    {
      "key": "picture",
      "node": "30",
      "input": "image"
    },
    {
      "key": "change",
      "node": "31",
      "input": "prompt"
    }
  ]
});
