import { manifest as gameArtSprite } from "../../workflows/gaming/game-art-sprite/manifest.ts";
import { manifest as hdrSkybox } from "../../workflows/gaming/hdr-skybox/manifest.ts";
import { manifest as hunyuanRetopoUv } from "../../workflows/gaming/hunyuan-retopo-uv/manifest.ts";
import { manifest as isoMiniatures } from "../../workflows/gaming/iso-miniatures/manifest.ts";
import { manifest as meshySmartTopology } from "../../workflows/gaming/meshy-smart-topology/manifest.ts";
import { manifest as patinaMaterial } from "../../workflows/gaming/patina-material/manifest.ts";
import { manifest as patinaMaterialImage } from "../../workflows/gaming/patina-material-image/manifest.ts";
import { manifest as spriteSheet } from "../../workflows/gaming/sprite-sheet/manifest.ts";
import { manifest as spriteSheetAnimated } from "../../workflows/gaming/sprite-sheet-animated/manifest.ts";
import { manifest as tripoP2Multiview } from "../../workflows/gaming/tripo-p2-multiview/manifest.ts";
import type { Billing, WorkflowManifest } from "./types.ts";

const ALL = [
  spriteSheet,
  spriteSheetAnimated,
  gameArtSprite,
  isoMiniatures,
  tripoP2Multiview,
  meshySmartTopology,
  hunyuanRetopoUv,
  patinaMaterial,
  patinaMaterialImage,
  hdrSkybox,
] satisfies readonly WorkflowManifest[];

const RANK: Record<Billing, number> = { partner: 0, mixed: 1, gpu: 2 };

/** Credits-payable tools first. A GPU tool stays last and is marked on the card. */
export const GAMING_WORKFLOWS: readonly WorkflowManifest[] = [...ALL].sort(
  (a, b) => RANK[a.billing] - RANK[b.billing] || a.id.localeCompare(b.id),
);

export const GAMING_GROUPS = [
  { id: "sprites", tools: ["sprite-sheet", "sprite-sheet-animated", "game-art-sprite"] },
  { id: "iso", tools: ["iso-miniatures"] },
  { id: "multiview", tools: ["tripo-p2-multiview"] },
  { id: "mesh", tools: ["meshy-smart-topology", "hunyuan-retopo-uv"] },
  { id: "pbr", tools: ["patina-material", "patina-material-image"] },
  { id: "turnaround", tools: [] as string[] },
  { id: "sky", tools: ["hdr-skybox"] },
] as const;

const BY_ID = new Map(GAMING_WORKFLOWS.map(tool => [tool.id, tool]));

export function gamingTool(id: string): WorkflowManifest | undefined {
  return BY_ID.get(id);
}

export function toolsInGroup(ids: readonly string[]): WorkflowManifest[] {
  return ids.flatMap(id => {
    const tool = BY_ID.get(id);
    return tool ? [tool] : [];
  });
}

/** Published G*BOY ragdoll. RagDollz itself is not built on this page. */
export const RAGDOLLZ_HREF = "https://enudimmud.github.io/G-BOY-RagDoll/";
