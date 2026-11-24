import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";
import { seedanceShotInputs, seedanceShotSlots } from "../../../lib/workflow-import/seedance-shot.ts";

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
  "rank": 74,
  "id": "seedance-prompt-video",
  "template": "template_seedance_2_0_plus_llm_prompt_helper",
  "group": "story",
  "warning": "seedance-faces",
  "partnerNodes": [
    "GeminiNode",
    "ByteDance2ReferenceNode"
  ],
  "model": "Seedance 2.0",
  "output": "video",
  "title": {
    "en": "Two pictures to a shot",
    "fr": "Deux images vers un plan",
    "de": "Zwei Bilder zur Einstellung",
    "es": "Dos imágenes a un plano"
  },
  "line": {
    "en": "Two pictures and a sentence become a shot. The language step is named beside the estimate.",
    "fr": "Deux images et une phrase deviennent un plan. L'étape de langue est nommée à côté de l'estimation.",
    "de": "Zwei Bilder und ein Satz werden eine Einstellung. Der Sprachschritt steht neben der Schätzung.",
    "es": "Dos imágenes y una frase se vuelven un plano. El paso de lenguaje se nombra junto a la estimación."
  },
  "inputs": [
    ...seedanceShotInputs(15),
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
      "kind": "file",
      "key": "second",
      "media": "image",
      "required": true,
      "label": {
        "en": "Second picture",
        "fr": "Deuxième image",
        "de": "Zweites Bild",
        "es": "Segunda imagen"
      }
    },
    {
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What happens",
        "fr": "Ce qui se passe",
        "de": "Was geschieht",
        "es": "Qué ocurre"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 1049,
    "formula": "seedance",
    "llmExtra": true
  },
  "slots": [
    ...seedanceShotSlots("368"),
    {
      "key": "picture",
      "node": "352",
      "input": "image"
    },
    {
      "key": "second",
      "node": "356",
      "input": "image"
    },
    {
      "key": "change",
      "node": "360",
      "input": "prompt"
    }
  ]
});
