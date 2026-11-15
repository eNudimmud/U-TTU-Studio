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
  "rank": 44,
  "id": "eleven-isolate",
  "template": "api_elevenlabs_voice_isolation",
  "group": "sound",
  "consent": true,
  "partnerNodes": [
    "ElevenLabsAudioIsolation"
  ],
  "model": "ElevenLabs",
  "output": "audio",
  "title": {
    "en": "Isolate the voice",
    "fr": "Isoler la voix",
    "de": "Die Stimme isolieren",
    "es": "Aislar la voz"
  },
  "line": {
    "en": "The voice is kept and the rest of the sound falls away.",
    "fr": "La voix est gardée et le reste du son s'en va.",
    "de": "Die Stimme bleibt, der übrige Ton fällt weg.",
    "es": "Se queda la voz y el resto del sonido se va."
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
    "credits": 51
  },
  "slots": [
    {
      "key": "voice",
      "node": "131",
      "input": "audio"
    }
  ]
});
