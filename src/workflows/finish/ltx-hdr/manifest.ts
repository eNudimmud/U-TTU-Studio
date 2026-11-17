import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/hdr.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 31,
  "id": "ltx-hdr",
  "template": "api_ltx_video_sdr2hdr",
  "group": "finish",
  "partnerNodes": [
    "LtxApiVideoSdrToHdr"
  ],
  "model": "LTX SDR to HDR",
  "output": "video",
  "title": {
    "en": "HDR",
    "fr": "HDR",
    "de": "HDR",
    "es": "HDR"
  },
  "line": {
    "en": "The clip gains a wider range of light. The estimate uses the top of the declared range.",
    "fr": "Le plan gagne une plus large plage de lumière. L'estimation prend le haut de la fourchette.",
    "de": "Der Clip gewinnt einen weiteren Lichtumfang. Die Schätzung nimmt die Obergrenze.",
    "es": "El clip gana un rango de luz más amplio. La estimación usa el tope del rango."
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
      "kind": "number",
      "key": "seconds",
      "required": true,
      "label": {
        "en": "Length in seconds",
        "fr": "Durée en secondes",
        "de": "Länge in Sekunden",
        "es": "Duración en segundos"
      },
      "min": 1,
      "max": 30,
      "defaultValue": 5,
      "step": 1
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "second",
    "credits": 483,
    "exampleQuantity": 5
  },
  "slots": [
    {
      "key": "clip",
      "node": "3",
      "input": "file"
    }
  ]
});
