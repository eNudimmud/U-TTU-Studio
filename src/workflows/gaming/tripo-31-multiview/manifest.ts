import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/multiview-mesh.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 10,
  "id": "tripo-31-multiview",
  "template": "api_tripo3_1_multiview_to_model",
  "group": "gaming",
  "partnerNodes": [
    "TripoMultiviewToModelNode"
  ],
  "model": "Tripo 3.1",
  "output": "mesh",
  "title": {
    "en": "Multiview to mesh",
    "fr": "Plusieurs vues vers un mesh",
    "de": "Mehrere Ansichten zum Mesh",
    "es": "Varias vistas a un modelo"
  },
  "line": {
    "en": "Front, side and back become a mesh. This is the lighter Tripo.",
    "fr": "Face, profil et dos deviennent un mesh. C'est le Tripo le plus léger.",
    "de": "Vorne, Seite und hinten werden ein Mesh. Das ist das leichtere Tripo.",
    "es": "Frente, perfil y espalda se vuelven un modelo. Es el Tripo más ligero."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "front",
      "media": "image",
      "required": true,
      "label": {
        "en": "Front",
        "fr": "Face",
        "de": "Vorne",
        "es": "Frente"
      }
    },
    {
      "kind": "file",
      "key": "side",
      "media": "image",
      "required": true,
      "label": {
        "en": "Side",
        "fr": "Profil",
        "de": "Seite",
        "es": "Perfil"
      }
    },
    {
      "kind": "file",
      "key": "back",
      "media": "image",
      "required": true,
      "label": {
        "en": "Back",
        "fr": "Dos",
        "de": "Hinten",
        "es": "Espalda"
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
      "key": "front",
      "node": "44",
      "input": "image"
    },
    {
      "key": "side",
      "node": "45",
      "input": "image"
    },
    {
      "key": "back",
      "node": "46",
      "input": "image"
    }
  ]
});
