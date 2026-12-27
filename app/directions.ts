import { shortlist, type Scenario } from "../registry/selection.ts";

export const spaces = {
  cinema: { label: "Cinéma", tools: ["image", "retouch", "crop", "video"] },
  anime: { label: "Anime", tools: ["image", "palette", "crop", "video"] },
  "3d": { label: "3D", tools: ["mesh", "views", "crop"] },
} as const;

export type Tool = (typeof spaces)[Scenario]["tools"][number];
export type LocalTool = "crop" | "palette" | "views";
export type Creation = Exclude<Tool, LocalTool>;
export const labels = { image: "Image", retouch: "Retouche", crop: "Recadrer", video: "Vidéo",
  palette: "Palette", mesh: "Objet 3D", views: "Vues" };
export function local(tool: Tool): tool is LocalTool {
  return tool === "crop" || tool === "palette" || tool === "views";
}

export function choicesFor(space: Scenario, tool: Tool) {
  if (!spaces[space].tools.some(t => t === tool) || local(tool)) return [];
  return shortlist(space).filter(card => {
    if (tool === "retouch") return card.adapter?.edit;
    return card.medium === (tool === "video" ? "Vidéo" : tool === "mesh" ? "3D" : "Image");
  });
}

// A style is a deliberate change to the editable text. No hidden prompt or media.
export function styleGroups(space: Scenario, tool: Creation): Record<string, string[]> {
  const groups: Record<string, string[]> = space === "cinema" ? {
    Cadrage: ["Plan large", "Plan rapproché", "Gros plan", "Vue aérienne"],
    Optique: ["Grand angle", "Focale naturelle", "Téléobjectif", "Arrière-plan flou"],
    Lumière: ["Lumière douce", "Soleil rasant", "Clair-obscur", "Néons"],
  } : space === "anime" ? {
    Trait: ["Encre noire", "Crayon fin", "Contours épais", "Aquarelle"],
    Palette: ["Tons pastel", "Couleurs vives", "Noir et blanc", "Tons terre"],
    Expression: ["Sourire discret", "Regard déterminé", "Étonnement", "Soulagement"],
  } : {
    Forme: ["Volumes arrondis", "Angles vifs", "Surface facettée"],
    Matière: ["Bois patiné", "Pierre brute", "Terre cuite", "Métal"],
    Finition: ["Mate", "Polie", "Brossée", "Usée"],
    Vues: ["Vue de face", "Vue de trois quarts", "Vue de profil"],
  };
  if (tool === "video") groups.Mouvement = ["Plan fixe", "Travelling avant", "Panoramique", "Caméra à l’épaule"];
  return groups;
}
