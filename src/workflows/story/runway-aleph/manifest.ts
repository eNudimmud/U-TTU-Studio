import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/restage-clip.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 62,
  "id": "runway-aleph",
  "template": "api_runway_aleph2_video_edit",
  "group": "story",
  "partnerNodes": [
    "RunwayAleph2VideoToVideoNode",
    "RunwayAleph2PromptImageNode",
    "RunwayAleph2KeyframeNode"
  ],
  "model": "Runway Aleph 2",
  "output": "video",
  "title": {
    "en": "Restage the clip",
    "fr": "Replacer le plan",
    "de": "Den Clip neu inszenieren",
    "es": "Reescenificar el clip"
  },
  "line": {
    "en": "The shot keeps its motion. Choose a reference image or a keyframe, not both.",
    "fr": "Le plan garde son mouvement. Choisis une image de référence ou une image clé, pas les deux.",
    "de": "Die Einstellung behält ihre Bewegung. Wähle ein Referenzbild oder ein Schlüsselbild, nicht beide.",
    "es": "El plano conserva el movimiento. Elige una imagen de referencia o un fotograma clave, no los dos."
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
      "kind": "select",
      "key": "guide",
      "required": true,
      "label": {
        "en": "Guide the shot with",
        "fr": "Guider le plan avec",
        "de": "Die Einstellung führen mit",
        "es": "Guiar el plano con"
      },
      "options": [
        {
          "value": "picture",
          "label": {
            "en": "Reference image",
            "fr": "Image de référence",
            "de": "Referenzbild",
            "es": "Imagen de referencia"
          }
        },
        {
          "value": "keyframe",
          "label": {
            "en": "Keyframe",
            "fr": "Image clé",
            "de": "Schlüsselbild",
            "es": "Fotograma clave"
          }
        }
      ]
    },
    {
      "kind": "file",
      "key": "picture",
      "media": "image",
      "required": false,
      "label": {
        "en": "Reference image",
        "fr": "Image de référence",
        "de": "Referenzbild",
        "es": "Imagen de referencia"
      }
    },
    {
      "kind": "file",
      "key": "keyframe",
      "media": "image",
      "required": false,
      "label": {
        "en": "Keyframe",
        "fr": "Image clé",
        "de": "Schlüsselbild",
        "es": "Fotograma clave"
      }
    },
    {
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What changes",
        "fr": "Ce qui change",
        "de": "Was sich ändert",
        "es": "Qué cambia"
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
    "credits": 84,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "4",
      "input": "file"
    },
    {
      "key": "picture",
      "node": "3",
      "input": "image"
    },
    {
      "key": "keyframe",
      "node": "6",
      "input": "image"
    },
    {
      "key": "change",
      "node": "1",
      "input": "prompt"
    }
  ]
});
