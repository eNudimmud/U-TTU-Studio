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
  "rank": 40,
  "id": "seed-audio-text",
  "template": "api_bytedance_seed_audio1_0_t2a",
  "group": "sound",
  "partnerNodes": [
    "ByteDanceSeedAudio"
  ],
  "model": "Seed Audio 1.0",
  "output": "audio",
  "title": {
    "en": "Sound from a sentence",
    "fr": "Son depuis une phrase",
    "de": "Ton aus einem Satz",
    "es": "Sonido desde una frase"
  },
  "line": {
    "en": "The sentence becomes a sound. No picture is required.",
    "fr": "La phrase devient un son. Aucune image n'est requise.",
    "de": "Der Satz wird ein Ton. Kein Bild nötig.",
    "es": "La frase se vuelve un sonido. No hace falta una imagen."
  },
  "inputs": [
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
      "key": "line",
      "node": "3",
      "input": "text_prompt"
    }
  ]
});
