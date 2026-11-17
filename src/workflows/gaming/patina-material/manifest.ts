import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/material-text.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 5,
  "id": "patina-material",
  "template": "api_patina_material_t2m",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "PatinaMaterialNode"
  ],
  "model": "Patina",
  "output": "image",
  "title": {
    "en": "Seamless PBR material",
    "fr": "Matériau PBR sans couture",
    "de": "Nahtloses PBR-Material",
    "es": "Material PBR sin costura"
  },
  "line": {
    "en": "A description becomes a tileable material: colour, normal, roughness, metal and height.",
    "fr": "Une description devient un matériau qui se répète : couleur, normal, rugosité, métal et hauteur.",
    "de": "Aus einer Beschreibung wird ein kachelbares Material: Farbe, Normale, Rauheit, Metall und Höhe.",
    "es": "Una descripción se convierte en un material que se repite: color, normal, rugosidad, metal y altura."
  },
  "inputs": [
    {
      "kind": "textarea",
      "key": "material",
      "required": true,
      "label": {
        "en": "The surface",
        "fr": "La surface",
        "de": "Die Oberfläche",
        "es": "La superficie"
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
      "key": "material",
      "node": "28",
      "input": "prompt"
    }
  ]
});
