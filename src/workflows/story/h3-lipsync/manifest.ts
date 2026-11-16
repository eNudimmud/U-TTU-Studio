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
  "rank": 52,
  "id": "h3-lipsync",
  "template": "api_minimax_h3_max_lipsync",
  "group": "story",
  "consent": true,
  "partnerNodes": [
    "MinimaxHailuo03MaxLipSyncNode"
  ],
  "model": "MiniMax H3 Max",
  "output": "video",
  "title": {
    "en": "Match the mouth",
    "fr": "Accorder la bouche",
    "de": "Den Mund anpassen",
    "es": "Ajustar la boca"
  },
  "line": {
    "en": "The mouth follows the voice recording.",
    "fr": "La bouche suit l'enregistrement de la voix.",
    "de": "Der Mund folgt der Stimmaufnahme.",
    "es": "La boca sigue la grabación de la voz."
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
      "key": "voice",
      "media": "audio",
      "required": true,
      "label": {
        "en": "Voice",
        "fr": "Voix",
        "de": "Stimme",
        "es": "Voz"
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
      "min": 1,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 29,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    },
    {
      "key": "voice",
      "node": "2",
      "input": "audio"
    }
  ]
});
