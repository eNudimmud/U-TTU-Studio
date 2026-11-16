import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/product-swap.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 22,
  "id": "product-swap",
  "template": "templates-subject_product_swap.app",
  "group": "cinema",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Swap the product",
    "fr": "Remplacer le produit",
    "de": "Das Produkt tauschen",
    "es": "Cambiar el producto"
  },
  "line": {
    "en": "The product in the first picture is replaced by the second.",
    "fr": "Le produit de la première image est remplacé par le second.",
    "de": "Das Produkt im ersten Bild wird durch das zweite ersetzt.",
    "es": "El producto de la primera imagen se sustituye por el de la segunda."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "subject",
      "media": "image",
      "required": true,
      "label": {
        "en": "Subject",
        "fr": "Sujet",
        "de": "Motiv",
        "es": "Sujeto"
      }
    },
    {
      "kind": "file",
      "key": "product",
      "media": "image",
      "required": true,
      "label": {
        "en": "Product",
        "fr": "Produit",
        "de": "Produkt",
        "es": "Producto"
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
      "key": "images",
      "required": true,
      "label": {
        "en": "Images",
        "fr": "Images",
        "de": "Bilder",
        "es": "Imágenes"
      },
      "min": 1,
      "max": 8,
      "defaultValue": 1,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "image",
    "credits": 34
  },
  "slots": [
    {
      "key": "subject",
      "node": "10",
      "input": "image"
    },
    {
      "key": "product",
      "node": "11",
      "input": "image"
    },
    {
      "key": "change",
      "node": "17",
      "input": "prompt"
    }
  ]
});
