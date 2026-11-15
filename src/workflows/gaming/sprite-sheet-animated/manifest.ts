import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "sprite-sheet-animated",
  template: "template_purz_nb2_single_image_sprite_sheet",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "mixed",
  localCpu: ["BiRefNet"],
  customNodes: ["comfyui-kjnodes", "comfyui-rmbg", "comfyui-videohelpersuite", "comfyui_essentials", "was-ns"],
  partnerNodes: ["GeminiNanoBanana2"],
  model: "Nano Banana 2",
  output: "image",
  title: {
    en: "Animated sprite sheet",
    fr: "Planche animée",
    de: "Animiertes Sprite-Blatt",
    es: "Hoja animada",
  },
  line: {
    en: "One picture becomes a sheet of frames on a clear ground.",
    fr: "Une image devient une planche d'images, fond retiré.",
    de: "Ein Bild wird zu einem Blatt aus Einzelbildern, Hintergrund entfernt.",
    es: "Una imagen pasa a una hoja de fotogramas, fondo retirado.",
  },
  inputs: [
    {
      kind: "file",
      key: "character",
      media: "image",
      required: true,
      label: { en: "Character", fr: "Personnage", de: "Figur", es: "Personaje" },
    },
  ],
  price: { source: "estimate_credits", unit: "image", credits: 26 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
