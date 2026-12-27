import { models, type ModelId } from "./index.ts";

// Read-only preparation hints. Never use a documentation link as an execution route.
type Workflow = { name: string; inputs: string; source: string };
export const workflows: Record<ModelId, Workflow[]> = {
  flux31: [
    { name: "Retouche ciblée", inputs: "Photo + consigne + zone peinte. Le masque limite la modification.",
      source: "https://docs.bfl.ai/flux_3_1/flux31_image_edit" },
    { name: "Effacement dédié", inputs: "Photo et masque. Outil BFL distinct, à connecter.",
      source: "https://docs.bfl.ai/flux_tools/flux_erase" },
    { name: "Étendre le cadre", inputs: "Photo, dimensions et position dans le nouveau cadre. À connecter.",
      source: "https://docs.bfl.ai/flux_tools/flux_outpainting" },
  ],
  banana: [
    { name: "Détourer un objet", inputs: "Image et description du sujet à isoler. Prévoir une sortie avec transparence.", source: models.banana.source },
    { name: "Séparer en calques", inputs: "Image et éléments à séparer. Garder les calques à la même échelle.", source: models.banana.source },
  ],
  seedance: [
    { name: "Modifier un plan", inputs: "Vidéo de départ et consigne. Précise ce qui doit rester identique.",
      source: "https://docs.byteplus.com/fr/docs/modelark/seedance-2-6" },
  ],
  happywan: [
    { name: "Prolonger une vidéo", inputs: "Plan source et suite de l’action. Indique où prolonger le plan.", source: models.happywan.source },
  ],
  h3: [
    { name: "Relier deux images", inputs: "Première et dernière images avec une description du mouvement. Les références audio ou vidéo utilisent un autre mode.", source: models.h3.source },
  ],
  seedream: [
    { name: "Séparer en calques", inputs: "Image et consigne de découpe. Distingue personnage, accessoires et fond. Limite le nombre de sorties.",
      source: "https://docs.byteplus.com/en/docs/ModelArk/image-generation-api" },
  ],
  animagine: [
    { name: "Illustrer en local", inputs: "Sujet, pose, décor et style. Prévoir les poids du modèle et un moteur local compatible.", source: models.animagine.source },
  ],
  kling3: [
    { name: "Transférer un mouvement", inputs: "Une image du personnage et une vidéo du geste, avec des cadrages comparables. Accès Motion Control 3.0 à vérifier séparément.",
      source: "https://kling.ai/document-api/api/video/motion-control" },
  ],
  kling4: [
    { name: "Modifier une vidéo", inputs: "Une vidéo de base et une consigne. Distingue la vidéo à modifier des références à suivre.",
      source: "https://kling.ai/document-api/api/usage-guide/kling-4-0" },
  ],
  kling45: [
    { name: "Passer du brouillon au final", inputs: "Conserver l’identifiant du brouillon 480p. Vérifier durée et cadrage avant la seconde commande en 1080p.", source: models.kling45.source },
  ],
  pixverse: [
    { name: "Enchaîner plusieurs plans", inputs: "Un seul texte décrivant chaque plan dans l’ordre, avec le sujet, le mouvement et les raccords.", source: models.pixverse.source },
  ],
  meshy: [
    { name: "Assembler plusieurs vues", inputs: "Images du même objet sous différents angles, avec des proportions cohérentes.", source: "https://docs.meshy.ai/en/api/multi-image-to-3d" },
    { name: "Refaire le maillage", inputs: "Modèle 3D compatible ou identifiant d’une tâche terminée. Choisis la topologie cible.", source: "https://docs.meshy.ai/en/api/remesh" },
    { name: "Changer la texture", inputs: "Modèle existant et description ou image de matière.", source: "https://docs.meshy.ai/en/api/retexture" },
  ],
  tripo: [
    { name: "Construire puis texturer", inputs: "Définis le volume à partir d’un texte ou d’images. Décris ensuite la matière et la finition.", source: "https://developers.tripo3d.ai/en" },
  ],
  hunyuan: [
    { name: "Reconstruire un objet", inputs: "Choisis un texte ou une image. En multivue, fournis d’abord la face puis identifie chaque angle.", source: models.hunyuan.source },
  ],
  trellis: [
    { name: "Créer un volume en local", inputs: "Image du sujet isolé, poids du modèle et environnement GPU compatible.", source: models.trellis.source },
  ],
};
