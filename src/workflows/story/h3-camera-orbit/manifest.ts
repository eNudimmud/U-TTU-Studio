import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "rank": 22,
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
    "en": "The camera orbits a still picture. Music can follow.",
    "fr": "La caméra tourne autour d'une image fixe. Une musique peut suivre.",
    "de": "Die Kamera kreist um ein Standbild. Musik kann folgen.",
    "es": "La cámara orbita una imagen fija. Puede seguir una música."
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
      "key": "music",
      "required": false,
      "label": {
        "en": "Music, if you want it",
        "fr": "Musique, si tu en veux",
        "de": "Musik, wenn du sie willst",
        "es": "Música, si la quieres"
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
