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
  "rank": 15,
  "id": "hunyuan-smart-topology",
  "template": "api_hunyuan3d_smart_topology",
  "group": "gaming",
  "partnerNodes": [
    "TencentSmartTopologyNode"
  ],
  "model": "Hunyuan3D topology",
  "output": "mesh",
  "title": {
    "en": "Smart topology",
    "fr": "Topologie intelligente",
    "de": "Smarte Topologie",
    "es": "Topología inteligente"
  },
  "line": {
    "en": "A lighter mesh from a dense one. The official file is missing a snapshot, so Run stays closed.",
    "fr": "Un mesh plus léger à partir d'un mesh dense. Il manque un instantané au fichier officiel, donc Lancer reste fermé.",
    "de": "Ein leichteres Mesh aus einem dichten. Der offiziellen Datei fehlt ein Schnappschuss, deshalb bleibt Starten geschlossen.",
    "es": "Un modelo más ligero a partir de uno denso. Al archivo oficial le falta una captura, así que Lanzar sigue cerrado."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "mesh",
      "media": "mesh",
      "required": true,
      "label": {
        "en": "Mesh",
        "fr": "Maillage",
        "de": "Netz",
        "es": "Malla"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 211
  },
  "slots": [
    {
      "key": "mesh",
      "node": "1",
      "input": "model_file"
    }
  ]
});
