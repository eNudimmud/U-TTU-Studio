import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/views-to-mesh.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 11,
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
    "en": "A front view and a back view become a quad mesh.",
    "fr": "Une vue de face et une vue de dos deviennent un mesh quad.",
    "de": "Eine Vorderansicht und eine Rückansicht werden ein Quad-Mesh.",
    "es": "Una vista frontal y una vista trasera se convierten en un modelo quad."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "views",
      "media": "image",
      "required": true,
      "label": {
        "en": "Front, then back",
        "fr": "Face, puis dos",
        "de": "Vorne, dann hinten",
        "es": "Frente, luego espalda"
      },
      "max": 2
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 232
  },
  "slots": [
    {
      "key": "views",
      "node": "16",
      "input": "image"
    },
    {
      "key": "views",
      "node": "19",
      "input": "image"
    }
  ]
});
