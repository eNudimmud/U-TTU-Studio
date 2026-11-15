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
  "rank": 34,
  "id": "drama3-dialogue",
  "template": "api_fishaudio_drama3_dialogue",
  "group": "sound",
  "partnerNodes": [
    "FishAudioTextToSpeech",
    "FishAudioVoiceSelector"
  ],
  "model": "Fish Audio Drama 3",
  "output": "audio",
  "title": {
    "en": "A dialogue",
    "fr": "Un dialogue",
    "de": "Ein Dialog",
    "es": "Un diálogo"
  },
  "line": {
    "en": "Two voices read the lines you write.",
    "fr": "Deux voix lisent les répliques que tu écris.",
    "de": "Zwei Stimmen lesen die Sätze, die du schreibst.",
    "es": "Dos voces leen las frases que escribes."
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 2
  },
  "slots": [
    {
      "key": "line",
      "node": "1",
      "input": "text"
    }
  ]
});
