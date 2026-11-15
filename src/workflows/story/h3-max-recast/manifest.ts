import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 1,
  "id": "h3-max-recast",
  "template": "api_minimax_h3_max_recast",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "MinimaxHailuo03MaxRecastNode"
  ],
  "model": "MiniMax H3",
  "output": "video",
  "title": {
    "en": "Replace the cast",
    "fr": "Remplacer la distribution",
    "de": "Die Besetzung ersetzen",
    "es": "Sustituir el reparto"
  },
  "line": {
    "en": "Up to four pictures take the place of the people in a finished clip. Motion, framing, cuts and sound stay.",
    "fr": "Jusqu'à quatre images prennent la place des personnes d'un plan fini. Le mouvement, le cadre, les coupes et le son restent.",
    "de": "Bis zu vier Bilder nehmen den Platz der Personen in einem fertigen Clip ein. Bewegung, Bildausschnitt, Schnitte und Ton bleiben.",
    "es": "Hasta cuatro imágenes ocupan el lugar de las personas en un clip terminado. El movimiento, el encuadre, los cortes y el sonido se quedan."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "clip",
      "media": "video",
      "required": true,
      "label": {
        "en": "Clip",
        "fr": "Plan",
        "de": "Clip",
        "es": "Clip"
      }
    },
    {
      "kind": "file",
      "key": "pictures",
      "media": "image",
      "required": true,
      "label": {
        "en": "Reference pictures",
        "fr": "Images de référence",
        "de": "Referenzbilder",
        "es": "Imágenes de referencia"
      },
      "max": 4
    },
    {
      "kind": "number",
      "key": "seconds",
      "required": true,
      "label": {
        "en": "Length in seconds",
        "fr": "Durée en secondes",
        "de": "Länge in Sekunden",
        "es": "Duración en segundos"
      },
      "min": 5,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 91,
    "exampleQuantity": 5
  }
});
