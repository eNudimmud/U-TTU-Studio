import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/voice-from-recording.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 35,
  "id": "heygen-voice",
  "template": "api_heygen_voice_1",
  "group": "sound",
  "consent": true,
  "partnerNodes": [
    "HeyGenVoiceCloneNode",
    "HeyGenVoiceTextToSpeechNode"
  ],
  "model": "HeyGen Voice 1",
  "output": "audio",
  "title": {
    "en": "A voice from a recording",
    "fr": "Une voix depuis un enregistrement",
    "de": "Eine Stimme aus einer Aufnahme",
    "es": "Una voz desde una grabación"
  },
  "line": {
    "en": "A short recording becomes a voice, then it reads the line.",
    "fr": "Un court enregistrement devient une voix, puis elle lit la réplique.",
    "de": "Eine kurze Aufnahme wird eine Stimme und liest dann den Satz.",
    "es": "Una grabación corta se vuelve una voz y luego lee la frase."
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 2
  },
  "slots": [
    {
      "key": "voice",
      "node": "2",
      "input": "audio"
    },
    {
      "key": "line",
      "node": "6",
      "input": "model.text"
    }
  ]
});
