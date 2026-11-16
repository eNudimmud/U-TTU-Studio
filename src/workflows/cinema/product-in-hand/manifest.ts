import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/product-in-hand.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 23,
  "id": "product-in-hand",
  "template": "templates-subject_holding_product.app",
  "group": "cinema",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Holding the product",
    "fr": "Le produit en main",
    "de": "Das Produkt in der Hand",
    "es": "Con el producto en la mano"
  },
  "line": {
    "en": "The person holds the product from the second picture.",
    "fr": "La personne tient le produit de la seconde image.",
    "de": "Die Person hält das Produkt aus dem zweiten Bild.",
    "es": "La persona sostiene el producto de la segunda imagen."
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
