import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/camera-move.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 67,
  "id": "h3-camera-orbit",
  "template": "api_minimax_h3_max_camera_control",
  "group": "story",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "MinimaxHailuo03MaxCameraControlNode"
  ],
  "model": "MiniMax H3",
  "output": "video",
  "title": {
    "en": "Orbit the camera",
    "fr": "Orbite de caméra",
    "de": "Kamera im Orbit",
    "es": "Órbita de cámara"
  },
  "line": {
    "en": "The camera orbits a still picture.",
    "fr": "La caméra tourne autour d'une image fixe.",
    "de": "Die Kamera kreist um ein Standbild.",
    "es": "La cámara orbita una imagen fija."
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
    "unit": "run",
    "credits": 121
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    }
  ]
});
