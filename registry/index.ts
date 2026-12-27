import type { ReferenceInputs } from "./media.ts";
export type { VideoTake, Keyframe, TakeReference, ReferenceInputs } from "./media.ts";

// The three JSON files in this directory are frozen research, never runtime input.
export type Option = { value: string; label: string; usdMills?: number };
export type Control = { key: string; label: string; options: readonly Option[] };
export type Profile = {
  id: string;
  name: string;
  provider: string;
  medium: "Image" | "Vidéo" | "3D";
  access: "API" | "API + MCP" | "Local";
  source: string;
  detail: string;
  optional?: boolean;
  // Only cards with a working adapter can offer a request. This is not a live validation.
  adapter?: {
    edit?: boolean;
    path: string;
    pricing: string;
    controls: readonly Control[];
    referenceInputs?: ReferenceInputs;
  };
};

export const flux = {
  id: "flux31", name: "FLUX 3.1", provider: "Black Forest Labs", medium: "Image",
  access: "API + MCP", source: "https://docs.bfl.ai/flux_3_1/flux31_image_overview",
  detail: "Création et retouche · PNG jusqu’à 1 MP. API directe en essai.",
  adapter: {
    edit: true, path: "/v1/flux-3.1-image",
    pricing: "https://bfl.ai/blog/flux-3-1",
    controls: [
      { key: "mode", label: "Mode", options: [
        { value: "fast", label: "Fast", usdMills: 15 },
        { value: "quality", label: "Quality", usdMills: 30 },
      ] },
      { key: "aspect_ratio", label: "Format", options: ["16:9", "3:2", "1:1", "4:3", "9:16"].map(value => ({ value, label: value })) },
    ],
  },
} as const satisfies Profile;

export const models = {
  flux31: flux,
  banana: {
    id: "banana", name: "Nano Banana 3", provider: "Google", medium: "Image", access: "API",
    source: "https://ai.google.dev/gemini-api/docs/image-generation", detail: "Gemini API · génération et édition.",
  },
  seedance: {
    id: "seedance", name: "Seedance 2.6", provider: "ByteDance", medium: "Vidéo", access: "API",
    source: "https://docs.byteplus.com/zh-TW/docs/modelark/video-generation-tutorial", detail: "Flash pour le brouillon, Standard pour le rendu final.",
  },
  happywan: {
    id: "happywan", name: "HappyWan", provider: "Alibaba", medium: "Vidéo", access: "API",
    source: "https://www.alibabacloud.com/help/en/model-studio/happywan-guide", detail: "Choisir la région du compte avant tout essai.",
  },
  h3: {
    id: "h3", name: "MiniMax H3 Max", provider: "MiniMax", medium: "Vidéo", access: "API",
    source: "https://platform.minimax.io/docs/api-reference/video-generation-v2-create", detail: "Turbo pour le brouillon, H3 Max pour le rendu final.",
  },
  seedream: {
    id: "seedream", name: "Seedream 5.5", provider: "ByteDance", medium: "Image", access: "API",
    source: "https://docs.byteplus.com/en/docs/ModelArk/seedream-5-5", detail: "Génération et décomposition en calques à évaluer séparément.",
  },
  animagine: {
    id: "animagine", name: "Animagine 4", provider: "Cagliostro Lab", medium: "Image", access: "Local",
    source: "https://huggingface.co/cagliostrolab/animagine-xl-4.0", detail: "Animagine XL 4.0 · poids ouverts, exécution sur ta machine.",
  },
  kling3: {
    id: "kling3", name: "Kling 3.0 Omni", provider: "Kuaishou", medium: "Vidéo", access: "API",
    source: "https://kling.ai/document-api/api/video/3-0-omni/video-omni", detail: "API Omni documentée · accès à tester.",
  },
  kling4: {
    id: "kling4", name: "Kling 4.0", provider: "Kuaishou", medium: "Vidéo", access: "API",
    source: "https://kling.ai/document-api/api/video/4-0", detail: "API Omni documentée · accès à tester.",
  },
  kling45: {
    id: "kling45", name: "Kling 4.5 Preview", provider: "Kuaishou", medium: "Vidéo", access: "API",
    source: "https://kling.ai/document-api/api/video/4-5-preview/draft-to-video", detail: "API bêta · brouillon 480p puis final 1080p avec draft_id. Accès à tester.",
  },
  pixverse: {
    id: "pixverse", name: "PixVerse V7", provider: "PixVerse", medium: "Vidéo", access: "API",
    source: "https://docs.platform.pixverse.ai/text-to-video-generation-13016634e0", detail: "Décrire les plans successifs dans le prompt.",
  },
  meshy: {
    id: "meshy", name: "Meshy 7.5", provider: "Meshy", medium: "3D", access: "API",
    source: "https://docs.meshy.ai/en/api/text-to-3d", detail: "Distinguer le maillage et sa texture.",
  },
  tripo: {
    id: "tripo", name: "Tripo 3.5", provider: "Tripo", medium: "3D", access: "API",
    source: "https://platform.tripo3d.ai/docs/generation", detail: "Génération de modèles 3D dans le cloud.",
  },
  hunyuan: {
    id: "hunyuan", name: "Hunyuan3D 3.6", provider: "Tencent", medium: "3D", access: "API", optional: true,
    source: "https://www-sg.tencentcloud.com/document/product/1300/86390", detail: "Option · partir du texte ou d’une image.",
  },
  trellis: {
    id: "trellis", name: "TRELLIS.2", provider: "Microsoft", medium: "3D", access: "Local",
    source: "https://github.com/microsoft/TRELLIS.2", detail: "Poids ouverts · géométrie et matériaux sur ta machine.",
  },
} as const satisfies Record<string, Profile>;

export type ModelId = keyof typeof models;
