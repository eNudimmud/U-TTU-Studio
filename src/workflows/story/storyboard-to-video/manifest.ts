import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";
import { seedanceShotInputs, seedanceShotSlots } from "../../../lib/workflow-import/seedance-shot.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 73,
  "id": "storyboard-to-video",
  "template": "template_seedance2_storyboard_to_video",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "ByteDance2ReferenceNodeV2",
    "GeminiNodeV3",
    "OpenAIGPTImageNodeV2"
  ],
  "model": "Seedance 2.0",
  "output": "video",
  "title": {
    "en": "Board to shot",
    "fr": "Planche vers le plan",
    "de": "Tafel zum Film",
    "es": "Tablero al plano"
  },
  "line": {
    "en": "A written scene becomes an eight-frame board, then a shot that follows it.",
    "fr": "Une scène écrite devient une planche de huit cases, puis un plan qui la suit.",
    "de": "Aus einer geschriebenen Szene wird eine Tafel mit acht Bildern, dann eine Einstellung, die ihr folgt.",
    "es": "Una escena escrita se convierte en un tablero de ocho viñetas y luego en un plano que lo sigue."
  },
  "inputs": [
    ...seedanceShotInputs(10),
    {
      "kind": "textarea",
      "key": "scene",
      "required": true,
      "label": {
        "en": "The scene",
        "fr": "La scène",
        "de": "Die Szene",
        "es": "La escena"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 701,
    "formula": "seedance",
    "llmExtra": true
  },
  "slots": [
    ...seedanceShotSlots("23"),
    {
      "key": "scene",
      "node": "24",
      "input": "model.prompt"
    },
    {
      "key": "scene",
      "node": "356",
      "input": "model.prompt"
    }
  ]
});
