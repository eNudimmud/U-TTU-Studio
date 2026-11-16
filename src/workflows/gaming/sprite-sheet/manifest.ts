import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [
    "comfyui-kjnodes",
    "comfyui_essentials",
    "comfyui_layerstyle"
  ],
  "rank": 3,
  "id": "sprite-sheet",
  "template": "templates-sprite_sheet",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Sprite animations",
    "fr": "Animations de sprite",
    "de": "Sprite-Animationen",
    "es": "Animaciones de sprite"
  },
  "line": {
    "en": "One sprite becomes separate idle, attack, walk and jump frames.",
    "fr": "Un sprite devient des images séparées : attente, attaque, marche et saut.",
    "de": "Aus einem Sprite werden getrennte Bilder für Warten, Angriff, Gehen und Springen.",
    "es": "Un sprite se convierte en imágenes separadas de espera, ataque, caminar y salto."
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
    "credits": 34,
    "exampleQuantity": 4
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    }
  ]
});
