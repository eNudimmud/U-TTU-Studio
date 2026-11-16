import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 76,
  "id": "scail2-replacement",
  "template": "video_wan21_scail2_character_replacement",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "gpu",
  "partnerNodes": [],
  "model": "SCAIL-2",
  "output": "video",
  "title": {
    "en": "Replace a character (GPU)",
    "fr": "Remplacer un personnage (GPU)",
    "de": "Eine Figur ersetzen (GPU)",
    "es": "Sustituir un personaje (GPU)"
  },
  "line": {
    "en": "An open-weight character replacement. It needs a Comfy GPU subscription. Recast is the credits path for the same job.",
    "fr": "Un remplacement de personnage en poids ouverts. Il demande un abonnement GPU Comfy. Recast est le chemin en crédits pour le même travail.",
    "de": "Ein Figurentausch mit offenen Gewichten. Er braucht ein Comfy-GPU-Abo. Recast ist der Credit-Weg für dieselbe Arbeit.",
    "es": "Un reemplazo de personaje con pesos abiertos. Necesita una suscripción GPU de Comfy. Recast es el camino en créditos para el mismo trabajo."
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
      "kind": "file",
      "key": "motion",
      "media": "video",
      "required": true,
      "label": {
        "en": "Motion clip",
        "fr": "Clip de mouvement",
        "de": "Bewegungsclip",
        "es": "Clip de movimiento"
      }
    }
  ],
  "price": {
    "source": "unavailable"
  },
  "slots": [
    {
      "key": "picture",
      "node": "30",
      "input": "image"
    },
    {
      "key": "motion",
      "node": "155",
      "input": "file"
    }
  ]
});
