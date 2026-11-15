import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "patina-material",
  template: "api_patina_material_t2m",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["PatinaMaterialNode"],
  model: "Patina",
  output: "image",
  title: {
    en: "Tileable PBR material",
    fr: "Matériau PBR sans couture",
    de: "Kachelbare PBR-Textur",
    es: "Material PBR sin costura",
  },
  line: {
    en: "A description becomes color, normal, roughness, metal and height maps that repeat without a seam.",
    fr: "Une description devient les cartes couleur, normale, rugosité, métal et hauteur.",
    de: "Eine Beschreibung wird zu Farbe, Normale, Rauheit, Metall und Höhe ohne Naht.",
    es: "Una descripción pasa a mapas de color, normal, rugosidad, metal y altura.",
  },
  inputs: [
    {
      kind: "textarea",
      key: "prompt",
      required: true,
      label: { en: "Description", fr: "Description", de: "Beschreibung", es: "Descripción" },
    },
  ],
  price: { source: "estimate_credits", unit: "run", credits: 24 },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
