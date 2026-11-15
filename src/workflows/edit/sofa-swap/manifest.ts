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
  "rank": 21,
  "id": "sofa-swap",
  "template": "api_bfl_flux2_max_sofa_swap",
  "group": "edit",
  "partnerNodes": [
    "Flux2ImageNode"
  ],
  "model": "Flux 2 Max",
  "output": "image",
  "title": {
    "en": "Replace the sofa",
    "fr": "Remplacer le canapé",
    "de": "Das Sofa ersetzen",
    "es": "Sustituir el sofá"
  },
  "line": {
    "en": "The sofa in the room is replaced, then the person sits on it. No credit estimate is declared, so Run stays closed.",
    "fr": "Le canapé de la pièce est remplacé, puis la personne s'y assied. Aucune estimation n'est déclarée, donc Lancer reste fermé.",
    "de": "Das Sofa im Raum wird ersetzt, dann sitzt die Person darauf. Es ist keine Schätzung angegeben, deshalb bleibt Starten geschlossen.",
    "es": "El sofá de la habitación se sustituye y la persona se sienta. No hay estimación declarada, así que Lanzar sigue cerrado."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "room",
      "media": "image",
      "required": true,
      "label": {
        "en": "Room",
        "fr": "Pièce",
        "de": "Raum",
        "es": "Habitación"
      }
    },
    {
      "kind": "file",
      "key": "sofa",
      "media": "image",
      "required": true,
      "label": {
        "en": "Replacement sofa",
        "fr": "Canapé de remplacement",
        "de": "Ersatzsofa",
        "es": "Sofá de recambio"
      }
    },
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
      "kind": "textarea",
      "key": "change",
      "required": true,
      "label": {
        "en": "What changes",
        "fr": "Ce qui change",
        "de": "Was sich ändert",
        "es": "Qué cambia"
      }
    }
  ],
  "price": {
    "source": "unavailable"
  },
  "slots": [
    {
      "key": "room",
      "node": "2",
      "input": "image"
    },
    {
      "key": "sofa",
      "node": "3",
      "input": "image"
    },
    {
      "key": "person",
      "node": "10",
      "input": "image"
    },
    {
      "key": "change",
      "node": "18",
      "input": "prompt"
    }
  ]
});
