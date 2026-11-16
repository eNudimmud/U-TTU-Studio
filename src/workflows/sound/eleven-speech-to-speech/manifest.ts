import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 26,
  "id": "eleven-speech-to-speech",
  "template": "api_elevenlabs_speech_to_speech",
  "group": "sound",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "consent": true,
  "partnerNodes": [
    "ElevenLabsInstantVoiceClone",
    "ElevenLabsSpeechToSpeech",
    "ElevenLabsVoiceSelector"
  ],
  "model": "ElevenLabs",
  "output": "audio",
  "title": {
    "en": "Change the voice",
    "fr": "Changer la voix",
    "de": "Die Stimme wechseln",
    "es": "Cambiar la voz"
  },
  "line": {
    "en": "The performance stays. The voice becomes the one in the reference.",
    "fr": "Le jeu reste. La voix devient celle de la référence.",
    "de": "Das Spiel bleibt. Die Stimme wird die der Referenz.",
    "es": "La interpretación se queda. La voz pasa a ser la de la referencia."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "recording",
      "media": "audio",
      "required": true,
      "label": {
        "en": "Recording",
        "fr": "Enregistrement",
        "de": "Aufnahme",
        "es": "Grabación"
      }
    },
    {
      "kind": "text",
      "key": "target",
      "required": true,
      "label": {
        "en": "Voice to take",
        "fr": "Voix à prendre",
        "de": "Stimme, die übernommen wird",
        "es": "Voz que se toma"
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
      "max": 30,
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
      "key": "recording",
      "node": "221",
      "input": "audio"
    },
    {
      "key": "target",
      "node": "219",
      "input": "voice"
    }
  ]
});
