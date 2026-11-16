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
  "rank": 42,
  "id": "seed-audio-clip",
  "template": "api_bytedance_seed_audio1_0_ta2a",
  "group": "sound",
  "consent": true,
  "partnerNodes": [
    "ByteDanceSeedAudio"
  ],
  "model": "Seed Audio 1.0",
  "output": "audio",
  "title": {
    "en": "Sound from a clip",
    "fr": "Son depuis un extrait",
    "de": "Ton aus einem Clip",
    "es": "Sonido desde un clip"
  },
  "line": {
    "en": "The uploaded sound is reshaped by the sentence.",
    "fr": "Le son envoyé est repris par la phrase.",
    "de": "Der hochgeladene Ton wird vom Satz neu geformt.",
    "es": "El sonido subido se rehace con la frase."
  },
  "inputs": [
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
      "key": "voice",
      "node": "8",
      "input": "audio"
    },
    {
      "key": "line",
      "node": "3",
      "input": "text_prompt"
    }
  ]
});
