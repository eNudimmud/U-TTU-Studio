// Atelier d'import, B5: the licence line and the Router twin of a candidate.
// Licences come only from the table the studio already checked (cinema/workflow-policy.ts,
// OPEN_MODEL_LICENCES with its sources); anything else says « à lire », never a guess.

import { inspectGraph, modelLicence } from "../cinema/workflow-policy.ts";
import type { TemplateRecord } from "./upstream.ts";

export const PARTNER_LICENCE = "nœud partenaire : conditions du fournisseur (usage commercial à lire chez lui)";
export const ROUTER_LICENCE = "Router (conditions Comfy et du fournisseur)";

/**
 * The licence line for a template: from its graph when converted (model files against the checked
 * table, partner nodes from `comfy-nodes.json` classes of the `api` pack), else from the index.
 * `null` when nothing says.
 */
export function templateLicence(record: Pick<TemplateRecord, "openSource">, graph?: unknown, apiClasses: ReadonlySet<string> = new Set()): string | null {
  if (graph !== undefined) {
    const seen = inspectGraph(graph);
    if (seen.restrictedModels.length) return `restreinte : ${seen.restrictedModels.join(", ")} (refusée en mode concours)`;
    const known = [...new Set(seen.models.flatMap(file => modelLicence(file)?.license ?? []))];
    const partner = seen.partnerNodes.length > 0 || seen.nodeTypes.some(type => apiClasses.has(type) && !/^(?:Save|Load|Preview)/.test(type));
    const parts = [
      ...(known.length ? [`poids ouverts : ${known.join(" ; ")}`] : []),
      ...(seen.unknownLicences.length ? [`à lire : ${seen.unknownLicences.join(", ")}`] : []),
      ...(partner ? [PARTNER_LICENCE] : []),
    ];
    if (parts.length) return parts.join(" — ");
  }
  if (record.openSource === false) return PARTNER_LICENCE;
  if (record.openSource === true) return "poids ouverts : licence à lire";
  return null;
}

/** Words of a template name that say nothing about which model it is. */
const GENERIC = new Set(["api", "t2i", "i2v", "t2v", "r2v", "i2m", "t2m", "image", "edit", "video", "to", "text", "and", "the"]);
const EXPAND: Record<string, string[]> = { t2v: ["text", "video"], i2v: ["image", "video"], r2v: ["reference", "video"], t2i: ["text", "image"], i2m: ["image", "mesh"], t2m: ["text", "mesh"] };
const tokens = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(token => token.match(/^v?(\d+)$/)?.[1] ?? token);

/**
 * Router models that are probably the same model as a partner template (`api_<provider>_…`):
 * same provider, every specific word of the template in the id. Closest first; to check by hand.
 */
export function routerTwins(template: string, routerIds: readonly string[]): string[] {
  const words = tokens(template);
  if (words[0] !== "api" || words.length < 3) return [];
  const provider = words[1];
  // Short forms in template names, spelled out as Router ids spell them.
  const rest = words.slice(2).flatMap(word => EXPAND[word] ?? [word]);
  const specific = rest.filter(word => !GENERIC.has(word));
  if (!specific.length) return [];
  return routerIds.flatMap(id => {
    const [owner, model = ""] = id.split("/");
    if (owner.toLowerCase() !== provider) return [];
    const have = new Set(tokens(model));
    if (!specific.every(word => have.has(word))) return [];
    const hits = rest.filter(word => have.has(word)).length;
    return [{ id, score: hits * 10 - (have.size - hits) }];
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).map(item => item.id);
}
