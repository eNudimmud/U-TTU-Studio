import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "sprite-sheet",
  template: "templates-sprite_sheet",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: ["comfyui-kjnodes", "comfyui_essentials", "comfyui_layerstyle"],
  partnerNodes: ["GeminiImage2Node"],
  model: "Nano Banana Pro",
  output: "image",
  title: {
    en: "Sprite sheet",
    fr: "Planche de sprites",
    de: "Sprite-Bogen",
    es: "Hoja de sprites",
  },
  line: {
    en: "One character becomes separate idle, attack, walk and jump pictures.",
    fr: "Un personnage devient des images séparées : repos, attaque, marche et saut.",
    de: "Eine Figur wird zu getrennten Bildern: Ruhe, Angriff, Gehen und Springen.",
    es: "Un personaje pasa a imágenes separadas: reposo, ataque, marcha y salto.",
  },
  inputs: [
    {
      kind: "file",
      key: "character",
      media: "image",
      required: true,
      label: { en: "Character", fr: "Personnage", de: "Figur", es: "Personaje" },
    },
    {
      kind: "file",
      key: "layout",
      media: "image",
      required: false,
      label: { en: "Layout", fr: "Grille", de: "Raster", es: "Retícula" },
    },
  ],
  price: { source: "estimate_credits", unit: "image", credits: 34, exampleQuantity: 4 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
