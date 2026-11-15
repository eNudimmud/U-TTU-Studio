import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "game-art-sprite",
  template: "templates_3d_match_game_art_style.app",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["GeminiImage2Node", "RecraftRemoveBackgroundNode"],
  model: "Nano Banana Pro",
  output: "image",
  title: {
    en: "Match the game art",
    fr: "Dans le style du jeu",
    de: "Im Stil des Spiels",
    es: "Al estilo del juego",
  },
  line: {
    en: "A silhouette and a style reference become a sprite on a clear ground.",
    fr: "Un contour et une référence de style deviennent un sprite, fond retiré.",
    de: "Eine Silhouette und eine Stilvorlage werden zu einem Sprite auf klarem Grund.",
    es: "Una silueta y una referencia de estilo pasan a un sprite sobre fondo limpio.",
  },
  inputs: [
    {
      kind: "file",
      key: "silhouette",
      media: "image",
      required: true,
      label: { en: "Silhouette", fr: "Silhouette", de: "Silhouette", es: "Silueta" },
    },
    {
      kind: "file",
      key: "style",
      media: "image",
      required: true,
      label: { en: "Style reference", fr: "Référence de style", de: "Stilvorlage", es: "Referencia de estilo" },
    },
  ],
  price: { source: "estimate_credits", unit: "run", credits: 37 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
