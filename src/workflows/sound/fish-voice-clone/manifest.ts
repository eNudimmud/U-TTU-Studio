import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/voice-from-recording.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 32,
  "id": "fish-voice-clone",
  "template": "api_fishaudio_voice_clone_tts",
  "group": "sound",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "consent": true,
  "partnerNodes": [
    "FishAudioInstantVoiceClone",
    "FishAudioTextToSpeech",
    "FishAudioVoiceSelector"
  ],
  "model": "Fish Audio",
  "output": "audio",
  "title": {
    "en": "Clone a voice",
    "fr": "Cloner une voix",
    "de": "Eine Stimme klonen",
    "es": "Clonar una voz"
  },
  "line": {
    "en": "A short recording becomes the voice that speaks your line.",
    "fr": "Un court enregistrement devient la voix qui dit ta réplique.",
    "de": "Aus einer kurzen Aufnahme wird die Stimme, die deine Zeile spricht.",
    "es": "Una grabación corta se convierte en la voz que dice tu frase."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "sample",
      "media": "audio",
      "required": true,
      "label": {
        "en": "Voice sample",
        "fr": "Échantillon de voix",
        "de": "Stimmprobe",
        "es": "Muestra de voz"
      }
    },
    {
      "kind": "textarea",
      "key": "line",
      "required": true,
      "label": {
        "en": "The line",
        "fr": "La réplique",
        "de": "Die Zeile",
        "es": "La frase"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 1
  },
  "slots": [
    {
      "key": "sample",
      "node": "11",
      "input": "audio"
    },
    {
      "key": "line",
      "node": "1",
      "input": "text"
    }
  ]
});
