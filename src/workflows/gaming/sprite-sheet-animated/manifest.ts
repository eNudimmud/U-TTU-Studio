import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [
    "BiRefNetRMBG"
  ],
  "customNodes": [
    "comfyui-kjnodes",
    "comfyui-rmbg",
    "comfyui-videohelpersuite",
    "comfyui_essentials",
    "was-ns"
  ],
  "rank": 4,
  "id": "sprite-sheet-animated",
  "template": "template_purz_nb2_single_image_sprite_sheet",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "mixed",
  "partnerNodes": [
    "GeminiNanoBanana2"
  ],
  "model": "Nano Banana 2",
  "output": "image",
  "title": {
    "en": "Animated sprite sheet",
    "fr": "Planche de sprites animée",
    "de": "Animiertes Sprite-Blatt",
    "es": "Hoja de sprites animada"
  },
  "line": {
    "en": "One picture becomes a cut-out sheet of animation frames.",
    "fr": "Une image devient une planche détourée de plusieurs images d'animation.",
    "de": "Aus einem Bild wird ein freigestelltes Blatt mit Animationsbildern.",
    "es": "Una imagen se convierte en una hoja recortada de fotogramas de animación."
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
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "image",
    "credits": 26
  },
  "slots": [
    {
      "key": "picture",
      "node": "14",
      "input": "image"
    }
  ]
});
