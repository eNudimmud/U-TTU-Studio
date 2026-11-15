import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 8,
  "id": "tripo-p2-multiview",
  "template": "api_tripo_p2_multiview_to_model",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "TripoConversionNode",
    "TripoPSeriesMultiviewToModelNode",
    "TripoRetargetNode",
    "TripoRigNode",
    "TripoTextureNodeV2"
  ],
  "model": "Tripo P2",
  "output": "mesh",
  "title": {
    "en": "Views to a game mesh",
    "fr": "Vues vers un mesh de jeu",
    "de": "Ansichten zum Spielmodell",
    "es": "Vistas a un modelo de juego"
  },
  "line": {
    "en": "Up to four views become a quad mesh of at most 50 thousand faces.",
    "fr": "Jusqu'à quatre vues deviennent un mesh quad d'au plus 50 000 faces.",
    "de": "Aus bis zu vier Ansichten wird ein Quad-Mesh mit höchstens 50 000 Flächen.",
    "es": "Hasta cuatro vistas se convierten en un modelo quad de como máximo 50 000 caras."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "views",
      "media": "image",
      "required": true,
      "label": {
        "en": "Views",
        "fr": "Vues",
        "de": "Ansichten",
        "es": "Vistas"
      },
      "max": 4
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 232
  }
});
