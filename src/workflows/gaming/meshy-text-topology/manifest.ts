import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/text-to-mesh.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 9,
  "id": "meshy-text-topology",
  "template": "api_meshy_t2_5_smart_topology_t2m",
  "group": "gaming",
  "partnerNodes": [
    "MeshyTextToModelSmartTopologyNode"
  ],
  "model": "Meshy",
  "output": "mesh",
  "title": {
    "en": "Text to mesh",
    "fr": "Texte vers un mesh",
    "de": "Text zum Mesh",
    "es": "Texto a modelo"
  },
  "line": {
    "en": "A sentence becomes a mesh with a lighter topology. No picture is required.",
    "fr": "Une phrase devient un mesh à la topologie plus légère. Aucune image n'est requise.",
    "de": "Ein Satz wird ein Mesh mit leichterer Topologie. Kein Bild nötig.",
    "es": "Una frase se vuelve un modelo de topología más ligera. No hace falta una imagen."
  },
  "inputs": [
    {
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What to build",
        "fr": "Quoi construire",
        "de": "Was entstehen soll",
        "es": "Qué construir"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 60
  },
  "slots": [
    {
      "key": "change",
      "node": "1",
      "input": "prompt"
    }
  ]
});
