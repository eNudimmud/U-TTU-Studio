import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/exemples/vignettes/game-art.webp",
  "thumbnailPlaceholder": false,
  "localCpu": [],
  "customNodes": [],
  "rank": 1,
  "id": "game-art-sprite",
  "template": "templates_3d_match_game_art_style.app",
  "group": "gaming",
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "partnerNodes": [
    "GeminiImage2Node",
    "RecraftRemoveBackgroundNode"
  ],
  "model": "Nano Banana Pro",
  "output": "image",
  "title": {
    "en": "Sprite in the game's style",
    "fr": "Sprite dans le style du jeu",
    "de": "Sprite im Stil des Spiels",
    "es": "Sprite al estilo del juego"
  },
  "line": {
    "en": "An outline and a style reference become a 2D sprite with the background removed.",
    "fr": "Un contour et une référence de style deviennent un sprite 2D, fond retiré.",
    "de": "Aus einer Kontur und einer Stilreferenz wird ein 2D-Sprite ohne Hintergrund.",
    "es": "Un contorno y una referencia de estilo se convierten en un sprite 2D sin fondo."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "outline",
      "media": "image",
      "required": true,
      "label": {
        "en": "Outline",
        "fr": "Contour",
        "de": "Kontur",
        "es": "Contorno"
      }
    },
    {
      "kind": "file",
      "key": "style",
      "media": "image",
      "required": true,
      "label": {
        "en": "Style reference",
        "fr": "Référence de style",
        "de": "Stilreferenz",
        "es": "Referencia de estilo"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 37
  },
  "slots": [
    {
      "key": "outline",
      "node": "2",
      "input": "image"
    },
    {
      "key": "style",
      "node": "1",
      "input": "image"
    }
  ]
});
