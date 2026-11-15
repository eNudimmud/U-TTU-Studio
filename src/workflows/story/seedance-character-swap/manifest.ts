import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 70,
  "id": "seedance-character-swap",
  "template": "template_seedance2_0_viral_videos_character_swap",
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
  "warning": "seedance-faces",
  "title": {
    "en": "Replay with your character",
    "fr": "Rejouer avec ton personnage",
    "de": "Mit deiner Figur neu spielen",
    "es": "Volver a rodar con tu personaje"
  },
  "line": {
    "en": "An existing clip is described, prepared and replayed with your character.",
    "fr": "Un plan existant est décrit, préparé et rejoué avec ton personnage.",
    "de": "Ein vorhandener Clip wird beschrieben, vorbereitet und mit deiner Figur neu gespielt.",
    "es": "Un clip existente se describe, se prepara y se vuelve a rodar con tu personaje."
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
      "key": "note",
      "required": false,
      "label": {
        "en": "What to keep",
        "fr": "Ce qu'il faut garder",
        "de": "Was bleiben soll",
        "es": "Qué hay que conservar"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 327,
    "high": 371,
    "llmExtra": true
  },
  "slots": [
    {
      "key": "clip",
      "node": "18",
      "input": "file"
    },
    {
      "key": "picture",
      "node": "29",
      "input": "image"
    },
    {
      "key": "note",
      "node": "26",
      "input": "prompt"
    }
  ]
});
