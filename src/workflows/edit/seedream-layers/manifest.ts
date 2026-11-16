import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/separate-layers.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 17,
  "id": "seedream-layers",
  "template": "api_bytedance_seedream_5_0_layer_separation",
  "group": "edit",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "ByteDanceSeedreamLayerSeparationNodeV2"
  ],
  "model": "Seedream 5.0 Pro",
  "output": "image",
  "title": {
    "en": "Split into layers",
    "fr": "Découper en calques",
    "de": "In Ebenen trennen",
    "es": "Separar en capas"
  },
  "line": {
    "en": "One instruction splits a picture into editable layers: subject, product, background, text.",
    "fr": "Une consigne découpe une image en calques éditables : sujet, produit, fond, texte.",
    "de": "Eine Anweisung zerlegt ein Bild in bearbeitbare Ebenen: Motiv, Produkt, Hintergrund, Text.",
    "es": "Una instrucción separa una imagen en capas editables: sujeto, producto, fondo, texto."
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
      "key": "instruction",
      "required": true,
      "label": {
        "en": "What to separate",
        "fr": "Ce qu'il faut séparer",
        "de": "Was getrennt werden soll",
        "es": "Qué hay que separar"
      }
    },
    {
      "kind": "number",
      "key": "layers",
      "required": true,
      "label": {
        "en": "Layers",
        "fr": "Calques",
        "de": "Ebenen",
        "es": "Capas"
      },
      "min": 1,
      "max": 8,
      "defaultValue": 1,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "layer",
    "credits": 5
  },
  "slots": [
    {
      "key": "picture",
      "node": "15",
      "input": "image"
    },
    {
      "key": "instruction",
      "node": "32",
      "input": "model.prompt"
    }
  ]
});
