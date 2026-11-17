import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/material-pbr.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 8,
  "id": "patina-pbr",
  "template": "api_patina_pbr_maps",
  "group": "gaming",
  "partnerNodes": [
    "PatinaPBRMapsNode"
  ],
  "model": "Patina",
  "output": "image",
  "title": {
    "en": "PBR maps",
    "fr": "Cartes PBR",
    "de": "PBR-Karten",
    "es": "Mapas PBR"
  },
  "line": {
    "en": "Maps from the picture. The estimate is the top of the declared range.",
    "fr": "Des cartes à partir de l'image. L'estimation est le haut de la fourchette.",
    "de": "Karten aus dem Bild. Die Schätzung ist die Obergrenze.",
    "es": "Mapas a partir de la imagen. La estimación es el tope del rango."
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 63
  },
  "slots": [
    {
      "key": "picture",
      "node": "30",
      "input": "image"
    }
  ]
});
