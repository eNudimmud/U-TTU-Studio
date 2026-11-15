import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "iso-miniatures",
  template: "templates-2x2_grid-iso_miniatures",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: ["comfyui-kjnodes", "comfyui_essentials"],
  partnerNodes: ["GeminiImage2Node"],
  model: "Nano Banana Pro",
  output: "image",
  title: {
    en: "Isometric miniatures",
    fr: "Figurines isométriques",
    de: "Isometrische Figuren",
    es: "Miniaturas isométricas",
  },
  line: {
    en: "One character becomes four isometric game pieces.",
    fr: "Un personnage devient quatre pièces de jeu isométriques.",
    de: "Eine Figur wird zu vier isometrischen Spielfiguren.",
    es: "Un personaje pasa a cuatro piezas de juego isométricas.",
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
      kind: "textarea",
      key: "outfit",
      required: false,
      label: { en: "Outfit", fr: "Tenue", de: "Kleidung", es: "Ropa" },
    },
  ],
  price: { source: "estimate_credits", unit: "image", credits: 61 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
