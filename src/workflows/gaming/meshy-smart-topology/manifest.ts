import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 10,
  "id": "meshy-smart-topology",
  "template": "api_meshy_t2_5_smart_topology_i2m",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "MeshyImageToModelSmartTopologyNode"
  ],
  "model": "Meshy",
  "output": "mesh",
  "title": {
    "en": "Mesh at a face budget",
    "fr": "Mesh au budget de faces",
    "de": "Mesh mit Flächenbudget",
    "es": "Modelo con presupuesto de caras"
  },
  "line": {
    "en": "A picture becomes a game-ready mesh built to the face budget you set.",
    "fr": "Une image devient un mesh prêt pour le jeu, construit au budget de faces choisi.",
    "de": "Aus einem Bild wird ein spielbereites Mesh, gebaut für das gewählte Flächenbudget.",
    "es": "Una imagen se convierte en un modelo listo para el juego, construido al presupuesto de caras elegido."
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
      "kind": "number",
      "key": "faces",
      "required": true,
      "label": {
        "en": "Face budget",
        "fr": "Budget de faces",
        "de": "Flächenbudget",
        "es": "Presupuesto de caras"
      },
      "min": 1000,
      "max": 50000,
      "defaultValue": 10000,
      "step": 1000
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 181
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "faces",
      "node": "3",
      "input": "target_polycount"
    }
  ]
});
