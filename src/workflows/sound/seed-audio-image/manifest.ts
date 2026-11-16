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
  "rank": 41,
  "id": "seed-audio-image",
  "template": "api_bytedance_seed_audio1_0_ti2a",
  "group": "sound",
  "partnerNodes": [
    "ByteDanceSeedAudio"
  ],
  "model": "Seed Audio 1.0",
  "output": "audio",
  "title": {
    "en": "Sound from a picture",
    "fr": "Son depuis une image",
    "de": "Ton aus einem Bild",
    "es": "Sonido desde una imagen"
  },
  "line": {
    "en": "The picture and the sentence become a sound.",
    "fr": "L'image et la phrase deviennent un son.",
    "de": "Bild und Satz werden ein Ton.",
    "es": "La imagen y la frase se vuelven un sonido."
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
      "kind": "textarea",
      "key": "line",
      "required": true,
      "label": {
        "en": "Line",
        "fr": "Réplique",
        "de": "Satz",
        "es": "Frase"
      }
    },
    {
      "kind": "number",
      "key": "minutes",
      "required": true,
      "label": {
        "en": "Length in minutes",
        "fr": "Durée en minutes",
        "de": "Länge in Minuten",
        "es": "Duración en minutos"
      },
      "min": 1,
      "max": 10,
      "defaultValue": 1,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "minute",
    "credits": 45
  },
  "slots": [
    {
      "key": "picture",
      "node": "6",
      "input": "image"
    },
    {
      "key": "line",
      "node": "3",
      "input": "text_prompt"
    }
  ]
});
