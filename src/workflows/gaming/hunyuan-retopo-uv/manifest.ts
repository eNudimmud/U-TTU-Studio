import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "hunyuan-retopo-uv",
  template: "api_hunyuan3d_retopo_uv",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["TencentSmartTopologyNode", "TencentModelTo3DUVNode"],
  model: "Hunyuan3D",
  output: "mesh",
  title: {
    en: "Retopology and UVs",
    fr: "Retopologie et UV",
    de: "Retopologie und UVs",
    es: "Retopología y UVs",
  },
  line: {
    en: "A dense mesh becomes a lighter model with unfolded UVs.",
    fr: "Un maillage dense devient un modèle plus léger, UV dépliées.",
    de: "Ein dichtes Mesh wird zu einem leichteren Modell mit entfalteten UVs.",
    es: "Una malla densa pasa a un modelo más ligero con UVs desplegadas.",
  },
  inputs: [
    {
      kind: "file",
      key: "mesh",
      media: "mesh",
      required: true,
      label: { en: "Mesh", fr: "Maillage", de: "Mesh", es: "Malla" },
    },
  ],
  price: { source: "estimate_credits", unit: "run", credits: 253 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
