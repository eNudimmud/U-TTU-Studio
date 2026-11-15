import type { WorkflowManifest } from "../../../lib/gaming/types.ts";

export const manifest = {
  schema: 1,
  id: "patina-material-image",
  template: "api_patina_material_i2m",
  group: "gaming",
  placement: { surface: "quick" },
  billing: "partner",
  localCpu: [],
  customNodes: [],
  partnerNodes: ["PatinaMaterialNode"],
  model: "Patina",
  output: "image",
  title: {
    en: "PBR from a photo",
    fr: "PBR depuis une photo",
    de: "PBR aus einem Foto",
    es: "PBR desde una foto",
  },
  line: {
    en: "A surface photo becomes tileable color, normal, roughness, metal and height maps.",
    fr: "Une photo de surface devient les cartes couleur, normale, rugosité, métal et hauteur.",
    de: "Ein Oberflächenfoto wird zu kachelbaren Karten für Farbe, Normale, Rauheit, Metall und Höhe.",
    es: "Una foto de superficie pasa a mapas de color, normal, rugosidad, metal y altura.",
  },
  inputs: [
    {
      kind: "file",
      key: "surface",
      media: "image",
      required: true,
      label: { en: "Surface", fr: "Surface", de: "Oberfläche", es: "Superficie" },
    },
  ],
  price: { source: "unavailable" },
  thumbnail: "/workflows/placeholder.svg",
  thumbnailPlaceholder: true,
} satisfies WorkflowManifest;
