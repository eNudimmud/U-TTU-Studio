import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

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
  "rank": 25,
  "id": "exploded-view",
  "template": "template_eric_exploded_view",
  "group": "cinema",
  "partnerNodes": [
    "GeminiNanoBanana2V2",
    "ByteDance2FirstLastFrameNode"
  ],
  "model": "Seedance 2.0 + Nano Banana 2",
  "output": "video",
  "title": {
    "en": "Exploded view",
    "fr": "Vue éclatée",
    "de": "Explosionsdarstellung",
    "es": "Vista explosionada"
  },
  "line": {
    "en": "The object comes apart, then goes back together. Two stills are included in the estimate.",
    "fr": "L'objet se démonte, puis se remonte. Deux images fixes sont incluses dans l'estimation.",
    "de": "Das Objekt fällt auseinander und setzt sich wieder zusammen. Zwei Standbilder stecken in der Schätzung.",
    "es": "El objeto se separa y vuelve a unirse. La estimación incluye dos imágenes fijas."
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
      "key": "subject",
      "required": true,
      "label": {
        "en": "Subject",
        "fr": "Sujet",
        "de": "Motiv",
        "es": "Sujeto"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 417
  },
  "slots": [
    {
      "key": "picture",
      "node": "29",
      "input": "image"
    },
    {
      "key": "subject",
      "node": "397",
      "input": "prompt"
    }
  ]
});
