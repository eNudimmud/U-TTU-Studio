import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/contact-references.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 48,
  "id": "contact-step-1",
  "template": "template_contact_sheet-step_1.app",
  "group": "story",
  "partnerNodes": [
    "GeminiImage2Node"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Contact sheet, pro",
    "fr": "Planche contact, pro",
    "de": "Kontaktbogen, Pro",
    "es": "Hoja de contactos, pro"
  },
  "line": {
    "en": "A sharper sheet from a person, a place and an object.",
    "fr": "Une planche plus nette à partir d'une personne, d'un lieu et d'un objet.",
    "de": "Ein schärferer Bogen aus Person, Ort und Gegenstand.",
    "es": "Una hoja más nítida a partir de una persona, un lugar y un objeto."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "person",
      "media": "image",
      "required": true,
      "label": {
        "en": "Person",
        "fr": "Personne",
        "de": "Person",
        "es": "Persona"
      }
    },
    {
      "kind": "file",
      "key": "place",
      "media": "image",
      "required": true,
      "label": {
        "en": "Place",
        "fr": "Lieu",
        "de": "Ort",
        "es": "Lugar"
      }
    },
    {
      "kind": "file",
      "key": "prop",
      "media": "image",
      "required": true,
      "label": {
        "en": "Object",
        "fr": "Objet",
        "de": "Gegenstand",
        "es": "Objeto"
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
    "credits": 61
  },
  "slots": [
    {
      "key": "person",
      "node": "1",
      "input": "image"
    },
    {
      "key": "place",
      "node": "2",
      "input": "image"
    },
    {
      "key": "prop",
      "node": "5",
      "input": "image"
    },
    {
      "key": "change",
      "node": "3",
      "input": "prompt"
    }
  ]
});
