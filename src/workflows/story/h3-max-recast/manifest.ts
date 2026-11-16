import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 71,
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
    "en": "One picture takes the place of a person in a finished clip. Motion, framing, cuts and sound stay.",
    "fr": "Une image prend la place d'une personne dans un plan fini. Le mouvement, le cadre, les coupes et le son restent.",
    "de": "Ein Bild nimmt den Platz einer Person in einem fertigen Clip ein. Bewegung, Bildausschnitt, Schnitte und Ton bleiben.",
    "es": "Una imagen ocupa el lugar de una persona en un clip terminado. El movimiento, el encuadre, los cortes y el sonido se quedan."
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
        "en": "Reference picture",
        "fr": "Image de référence",
        "de": "Referenzbild",
        "es": "Imagen de referencia"
      }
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
  },
  "slots": [
    {
      "key": "clip",
      "node": "1",
      "input": "file"
    },
    {
      "key": "pictures",
      "node": "2",
      "input": "image"
    }
  ]
});
