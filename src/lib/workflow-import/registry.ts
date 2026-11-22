// Lists over an already parsed catalogue. No network, no second tool table.

import type { BillingType, PurposeGroup, StoryTab, WorkflowManifest } from "./schema.ts";

export type ImportCode =
  | "confirm"
  | "no-quote"
  | "missing"
  | "consent"
  | "unwired"
  | "custom-nodes"
  | "subscription"
  | "cloud-queue"
  | "open-weights";

function byRank(list: readonly WorkflowManifest[]): WorkflowManifest[] {
  return [...list].sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
}

/** Partner and mixed quick tools. A GPU workflow is never in this list. */
export function creditsWorkflows(list: readonly WorkflowManifest[]): WorkflowManifest[] {
  return byRank(list.filter(item => item.billing !== "gpu" && item.placement.surface === "quick"));
}

/** GPU-subscription workflows only. */
export function subscriptionWorkflows(list: readonly WorkflowManifest[]): WorkflowManifest[] {
  return byRank(list.filter(item => item.billing === "gpu"));
}

/** StoryWeave hook. One tab, catalogue order. GPU rows stay, credits price does not. */
export function actionsForTab(tab: StoryTab, list: readonly WorkflowManifest[]): WorkflowManifest[] {
  return byRank(list.filter(item => item.placement.surface === "storyweave" && item.placement.tab === tab));
}

export function workflowsInGroup(group: PurposeGroup, list: readonly WorkflowManifest[]): WorkflowManifest[] {
  return byRank(list.filter(item => item.group === group && item.billing !== "gpu" && item.placement.surface === "quick"));
}

export function workflowById(id: string, list: readonly WorkflowManifest[]): WorkflowManifest | null {
  return list.find(item => item.id === id) ?? null;
}

/** Why the run button stays off. Null means a confirm dialog may open. */
export function blockReason(
  manifest: WorkflowManifest,
  options: { gpuQueue: boolean; runtimeNodes?: readonly string[] } = { gpuQueue: false },
): ImportCode | null {
  if (manifest.billing === "gpu" && !options.gpuQueue) return "subscription";
  const have = new Set(options.runtimeNodes ?? []);
  if (manifest.customNodes.some(node => !have.has(node))) return "custom-nodes";
  if (!manifest.slots || manifest.slots.length === 0) return "unwired";
  if (manifest.billing !== "gpu" && manifest.price.source === "unavailable") return "no-quote";
  return null;
}

export function isCreditsBilling(billing: BillingType): boolean {
  return billing === "partner" || billing === "mixed";
}
