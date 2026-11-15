import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "tripo-p2-multiview",
  template: "api_tripo_p2_multiview_to_model",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["TripoPSeriesMultiviewToModelNode", "TripoTextureNodeV2", "TripoRigNode", "TripoConversionNode", "TripoRetargetNode"],
  model: "Tripo P2",
  output: "mesh",
  title: {
    en: "Multiview to 3D",
    fr: "Multivues vers la 3D",
    de: "Mehrere Ansichten zu 3D",
    es: "Varias vistas a 3D",
  },
  line: {
    en: "Up to four views become a quad mesh of at most 50 thousand faces.",
    fr: "Jusqu'à quatre vues deviennent un maillage quad d'au plus 50 000 faces.",
    de: "Bis zu vier Ansichten werden zu einem Quad-Mesh mit höchstens 50 000 Flächen.",
    es: "Hasta cuatro vistas pasan a una malla quad de como máximo 50 000 caras.",
  },
  inputs: [
    {
      kind: "file",
      key: "views",
      media: "image",
      required: true,
      max: 4,
      label: { en: "Views", fr: "Vues", de: "Ansichten", es: "Vistas" },
    },
  ],
  price: { source: "estimate_credits", unit: "run", credits: 232 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
