import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/clean-clip-sound.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 37,
  "id": "veed-clean-video",
  "template": "api_veed_clean_audio_video",
  "group": "sound",
  "partnerNodes": [
    "VeedCleanVideoAudioNode"
  ],
  "model": "VEED",
  "output": "video",
  "title": {
    "en": "Clean the clip's sound",
    "fr": "Nettoyer le son du plan",
    "de": "Den Ton des Clips säubern",
    "es": "Limpiar el sonido del clip"
  },
  "line": {
    "en": "The picture stays. The noise in the sound drops.",
    "fr": "L'image reste. Le bruit du son tombe.",
    "de": "Das Bild bleibt. Das Rauschen im Ton fällt weg.",
    "es": "La imagen se queda. Cae el ruido del sonido."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "clip",
      "media": "video",
      "required": true,
      "label": {
        "en": "Clip",
        "fr": "Plan",
        "de": "Clip",
        "es": "Clip"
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
      "key": "clip",
      "node": "2",
      "input": "file"
    }
  ]
});
