import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "hdr-skybox",
  template: "templates_text_prompt_to_360hdr.app",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "gpu",
  localCpu: [],
  customNodes: ["comfyui_essentials", "seedvr2_videoupscaler"],
  partnerNodes: [],
  model: "Qwen-Image",
  output: "image",
  title: {
    en: "HDR skybox",
    fr: "Ciel HDR",
    de: "HDR-Himmel",
    es: "Cielo HDR",
  },
  line: {
    en: "A description becomes an equirectangular sky for look development.",
    fr: "Une description devient un ciel équirectangulaire pour la lumière d'un niveau.",
    de: "Eine Beschreibung wird zu einem äquirektangularen Himmel für die Beleuchtung.",
    es: "Una descripción pasa a un cielo equirectangular para la luz de un nivel.",
  },
  inputs: [
    {
      kind: "textarea",
      key: "prompt",
      required: true,
      label: { en: "Description", fr: "Description", de: "Beschreibung", es: "Descripción" },
    },
  ],
  price: { source: "unavailable" },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
