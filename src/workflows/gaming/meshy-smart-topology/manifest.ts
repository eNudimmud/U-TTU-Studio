import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "meshy-smart-topology",
  template: "api_meshy_t2_5_smart_topology_i2m",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["MeshyImageToModelSmartTopologyNode"],
  model: "Meshy T2.5",
  output: "mesh",
  title: {
    en: "Game-ready mesh",
    fr: "Maillage prêt pour le jeu",
    de: "Spielbereites Mesh",
    es: "Malla lista para el juego",
  },
  line: {
    en: "One picture becomes a mesh built to a chosen triangle budget.",
    fr: "Une image devient un maillage au budget de triangles choisi.",
    de: "Ein Bild wird zu einem Mesh mit gewähltem Dreiecksbudget.",
    es: "Una imagen pasa a una malla con el presupuesto de triángulos elegido.",
  },
  inputs: [
    {
      kind: "file",
      key: "image",
      media: "image",
      required: true,
      label: { en: "Picture", fr: "Image", de: "Bild", es: "Imagen" },
    },
    {
      kind: "number",
      key: "triangles",
      required: false,
      min: 1000,
      max: 50000,
      step: 1000,
      defaultValue: 10000,
      label: { en: "Triangle budget", fr: "Budget de triangles", de: "Dreiecksbudget", es: "Presupuesto de triángulos" },
    },
  ],
  price: { source: "estimate_credits", unit: "run", credits: 181 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
