import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/talking-from-line.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 51,
  "id": "heygen-talking-photo",
  "template": "api_heygen_talking_photo",
  "group": "story",
  "partnerNodes": [
    "HeyGenTalkingPhotoNode"
  ],
  "model": "HeyGen",
  "output": "video",
  "title": {
    "en": "Talking picture",
    "fr": "Image qui parle",
    "de": "Sprechendes Bild",
    "es": "Imagen que habla"
  },
  "line": {
    "en": "The picture speaks the line. This is the lighter talking path.",
    "fr": "L'image dit la réplique. C'est le chemin parlant le plus léger.",
    "de": "Das Bild spricht den Satz. Das ist der leichtere Sprechweg.",
    "es": "La imagen dice la frase. Es la vía hablada más ligera."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "picture",
      "media": "image",
      "required": true,
      "label": {
        "en": "Picture",
        "fr": "Image",
        "de": "Bild",
        "es": "Imagen"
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
      "key": "seconds",
      "required": true,
      "label": {
        "en": "Length in seconds",
        "fr": "Durée en secondes",
        "de": "Länge in Sekunden",
        "es": "Duración en segundos"
      },
      "min": 1,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 15,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "14",
      "input": "image"
    },
    {
      "key": "line",
      "node": "13",
      "input": "speech.text"
    }
  ]
});
