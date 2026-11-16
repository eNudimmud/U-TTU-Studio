import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 13,
  "id": "drama3-directed",
  "template": "api_fishaudio_drama3_directed",
  "group": "sound",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "FishAudioInstantVoiceClone",
    "FishAudioTextToSpeech",
    "FishAudioVoiceSelector"
  ],
  "model": "Fish Audio",
  "output": "audio",
  "title": {
    "en": "Directed voice",
    "fr": "Voix dirigée",
    "de": "Geführte Stimme",
    "es": "Voz dirigida"
  },
  "line": {
    "en": "Direct the performance in the line: a whisper, a shout, a change of intent mid-sentence.",
    "fr": "Diriger le jeu dans la réplique : un chuchotement, un cri, un changement d'intention en pleine phrase.",
    "de": "Das Spiel in der Zeile führen: ein Flüstern, ein Ruf, ein Wechsel der Absicht mitten im Satz.",
    "es": "Dirigir la interpretación en la frase: un susurro, un grito, un cambio de intención a mitad de frase."
  },
  "inputs": [
    {
      "kind": "textarea",
      "key": "line",
      "required": true,
      "label": {
        "en": "The line, with directions",
        "fr": "La réplique, avec les indications",
        "de": "Die Zeile, mit Anweisungen",
        "es": "La frase, con las indicaciones"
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
