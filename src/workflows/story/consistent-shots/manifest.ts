import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [
    "comfyui-kjnodes",
    "comfyui_essentials"
  ],
  "rank": 50,
  "id": "consistent-shots",
  "template": "templates-multiple_consistent_shots-nb_pro",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node",
    "GeminiNode"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Consistent shots",
    "fr": "Plans cohérents",
    "de": "Stimmige Einstellungen",
    "es": "Planos coherentes"
  },
  "line": {
    "en": "One picture becomes several shots of the same person, each with its own angle.",
    "fr": "Une image devient plusieurs plans de la même personne, chacun avec son angle.",
    "de": "Aus einem Bild werden mehrere Einstellungen derselben Person, jede mit ihrem Winkel.",
    "es": "Una imagen se convierte en varios planos de la misma persona, cada uno con su ángulo."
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
    "exampleQuantity": 6,
    "llmExtra": true
  },
  "slots": [
    {
      "key": "picture",
      "node": "6",
      "input": "image"
    }
  ]
});
