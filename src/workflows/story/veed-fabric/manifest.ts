import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 54,
  "id": "veed-fabric",
  "template": "api_veed_fabric_1_0",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "consent": true,
  "partnerNodes": [
    "VeedFabricNode"
  ],
  "model": "VEED Fabric 1.0",
  "output": "video",
  "title": {
    "en": "Talking picture",
    "fr": "Image parlante",
    "de": "Sprechendes Bild",
    "es": "Imagen que habla"
  },
  "line": {
    "en": "A picture and a voice track become a talking shot, mouth in time with the voice.",
    "fr": "Une image et une piste voix deviennent un plan parlant, la bouche au rythme de la voix.",
    "de": "Aus einem Bild und einer Stimme wird eine sprechende Einstellung, der Mund im Takt der Stimme.",
    "es": "Una imagen y una pista de voz se convierten en un plano que habla, la boca al ritmo de la voz."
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
      "max": 60,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 45,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "2",
      "input": "image"
    },
    {
      "key": "voice",
      "node": "5",
      "input": "audio"
    }
  ]
});
