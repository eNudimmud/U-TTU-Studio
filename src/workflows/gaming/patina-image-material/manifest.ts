import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/material-picture.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 6,
  "id": "patina-image-material",
  "template": "api_patina_material_i2m",
  "group": "gaming",
  "partnerNodes": [
    "PatinaMaterialNode"
  ],
  "model": "Patina",
  "output": "image",
  "title": {
    "en": "Material from a picture",
    "fr": "Matière depuis une image",
    "de": "Material aus einem Bild",
    "es": "Material desde una imagen"
  },
  "line": {
    "en": "The surface in the picture becomes a tileable material.",
    "fr": "La surface de l'image devient une matière répétable.",
    "de": "Die Oberfläche im Bild wird ein kachelbares Material.",
    "es": "La superficie de la imagen se vuelve un material repetible."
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
    "credits": 24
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
