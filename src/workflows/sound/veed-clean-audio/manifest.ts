import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/clean-voice.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 36,
  "id": "veed-clean-audio",
  "template": "api_veed_clean_audio",
  "group": "sound",
  "consent": true,
  "partnerNodes": [
    "VeedCleanAudioNode"
  ],
  "model": "VEED",
  "output": "audio",
  "title": {
    "en": "Clean the voice",
    "fr": "Nettoyer la voix",
    "de": "Die Stimme säubern",
    "es": "Limpiar la voz"
  },
  "line": {
    "en": "Noise drops out of the recording.",
    "fr": "Le bruit sort de l'enregistrement.",
    "de": "Rauschen fällt aus der Aufnahme.",
    "es": "El ruido sale de la grabación."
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
    "credits": 4
  },
  "slots": [
    {
      "key": "voice",
      "node": "13",
      "input": "audio"
    }
  ]
});
