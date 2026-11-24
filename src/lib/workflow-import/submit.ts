// The only submit path for an imported workflow. It borrows the session RenderClient:
// the visitor key stays in that client, and 402 PAYMENT_REQUIRED is already a subscription.

import { graphVerdict } from "../cinema/workflow-policy.ts";
import { spendAllowed } from "../creation/quotes.ts";
import { OPEN_WEIGHTS_MODE } from "../open-weights.ts";
import { RenderError } from "../render/client.ts";
import { creditRoute } from "../router/catalog.ts";
import type { ApiGraph } from "../render/take-graph.ts";
import { GRAPH_GAPS } from "./gaps.gen.ts";
import { workflowQuote } from "./quote.ts";
import { chosenFile, fileRequired } from "./choice.ts";
import { blockReason, type ImportCode } from "./registry.ts";
import { randomSeed } from "../seed.ts";
import type { WorkflowManifest } from "./schema.ts";

export type ExecutionPlan =
  | { path: "router"; tool: string }
  | { path: "headless" }
  | { path: "gpu-queue" }
  | { path: "refused"; code: ImportCode };

/** Which existing runner a manifest uses. A refusal here is before any POST. */
export function executionPlan(
  manifest: WorkflowManifest,
  options: { gpuQueue?: boolean; runtimeNodes?: readonly string[] } = {},
): ExecutionPlan {
  const blocked = blockReason(manifest, { gpuQueue: options.gpuQueue === true, runtimeNodes: options.runtimeNodes });
  if (blocked) return { path: "refused", code: blocked };
  if (manifest.billing === "gpu") return { path: "gpu-queue" };
  if (manifest.routerTool && creditRoute(manifest.routerTool)) return { path: "router", tool: manifest.routerTool };
  return { path: "headless" };
}

export interface ImportClient {
  submit(graph: ApiGraph, clientId: string): Promise<string>;
}

export type SubmitResult =
  | { ok: false; code: ImportCode }
  | { ok: true; jobId: string; ceiling: number | null };

export interface SubmitImportedInput {
  manifest: WorkflowManifest;
  values?: Record<string, unknown>;
  files?: Record<string, string | string[]>;
  confirmed: boolean;
  consent?: boolean;
  graph: ApiGraph | null;
  client: ImportClient;
  clientId?: string;
  gpuQueue?: boolean;
  runtimeNodes?: readonly string[];
  openWeightsMode?: boolean;
}

function filenames(value: string | string[] | undefined): string[] {
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  return [];
}

function inputMissing(manifest: WorkflowManifest, values: Record<string, unknown>, files: Record<string, string | string[]>): boolean {
  for (const input of manifest.inputs) {
    if (input.kind === "file") {
      if (!fileRequired(manifest, input.key, values)) continue;
      const names = filenames(files[input.key]);
      const slots = (manifest.slots ?? []).filter(slot => slot.key === input.key).length;
      if (slots === 0 || names.length !== slots) return true;
      if (input.max && names.length > input.max) return true;
      continue;
    }
    if (input.kind === "toggle" || !("required" in input) || !input.required) continue;
    if (input.kind === "text" || input.kind === "textarea") {
      if (typeof values[input.key] !== "string" || !String(values[input.key]).trim()) return true;
      continue;
    }
    if (input.kind === "select") {
      if (!input.options.some(option => option.value === values[input.key])) return true;
      continue;
    }
    if (input.kind !== "number") continue;
    const amount = values[input.key];
    if (typeof amount !== "number" || amount < input.min || amount > input.max) return true;
  }
  return false;
}

function audioAttached(manifest: WorkflowManifest, files: Record<string, string | string[]>): boolean {
  return manifest.inputs.some(input => input.kind === "file" && input.media === "audio" && filenames(files[input.key]).length > 0);
}

/**
 * Nodes whose seed is a setting, not a dice roll (ComfyUI shows no « control after generate » for it):
 * their template value is kept. Checked against comfy-nodes.json by tests/workflow-seeds.test.ts.
 */
export const KEPT_SEED_NODES: ReadonlySet<string> = new Set(["HeyGenVoiceCloneNode", "ElevenLabsSpeechToSpeech"]);

/**
 * A run is a new draw, as in ComfyUI (« randomize » after each run): every literal seed of the template
 * gets a fresh value, so running again gives a new result instead of the same one paid twice.
 * Nodes that shared one seed in the template still share one after.
 */
export function freshSeeds(graph: ApiGraph, random: () => number = randomSeed): ApiGraph {
  const drawn = new Map<number, number>();
  for (const node of Object.values(graph)) {
    if (!node?.inputs || KEPT_SEED_NODES.has(node.class_type)) continue;
    for (const [key, value] of Object.entries(node.inputs)) {
      if (!/seed$/i.test(key) || typeof value !== "number" || !Number.isFinite(value)) continue;
      if (!drawn.has(value)) drawn.set(value, random());
      node.inputs[key] = drawn.get(value)!;
    }
  }
  return graph;
}

/** Copy the graph and write the visitor's files and text into the declared slots. */
export function patchGraph(
  graph: ApiGraph,
  manifest: WorkflowManifest,
  values: Record<string, unknown>,
  files: Record<string, string | string[]>,
  random: () => number = randomSeed,
): ApiGraph | null {
  const slots = manifest.slots ?? [];
  if (slots.length === 0) return null;
  // Fresh seeds first: a seed the visitor typed into a declared slot still wins below.
  const next = freshSeeds(structuredClone(graph), random);
  const byKey = new Map<string, typeof slots>();
  for (const slot of slots) {
    const list = byKey.get(slot.key) ?? [];
    list.push(slot);
    byKey.set(slot.key, list);
  }
  for (const input of manifest.inputs) {
    const group = byKey.get(input.key) ?? [];
    // A required file with nowhere to put it cannot run. A number used only for the
    // quote (seconds, frames, layers) has no node input and is left as the template set it.
    if (group.length === 0) {
      if (input.kind === "file" && "required" in input && input.required) return null;
      continue;
    }
    if (input.kind === "file") {
      if (!fileRequired(manifest, input.key, values)) continue;
      const names = filenames(files[input.key]);
      if (names.length !== group.length) return null;
      for (const [index, slot] of group.entries()) {
        const node = next[slot.node];
        if (!node?.inputs) return null;
        node.inputs[slot.input] = names[index];
      }
      continue;
    }
    const value = values[input.key];
    const required = input.kind !== "toggle" && "required" in input && input.required;
    // An empty optional note keeps the template's own prompt.
    if (value === undefined || value === "") {
      if (required) return null;
      continue;
    }
    for (const slot of group) {
      const node = next[slot.node];
      if (!node?.inputs) return null;
      const current = node.inputs[slot.input];
      // A chip's value is a string. A numeric graph input (Seedance duration) stays a number.
      const numeric = typeof current === "number" && (typeof value === "string" || typeof value === "number") ? Number(value) : Number.NaN;
      node.inputs[slot.input] = Number.isFinite(numeric) ? numeric : value;
    }
  }
  shapeAleph(next, chosenFile(manifest, values));
  return next;
}

/** Aleph accepts keyframes or a reference image, and rejects a request that carries both. */
function shapeAleph(graph: ApiGraph, choice: string | null) {
  const videoId = Object.keys(graph).find(id => graph[id]?.class_type === "RunwayAleph2VideoToVideoNode");
  if (!videoId || (choice !== "picture" && choice !== "keyframe")) return;
  const promptId = Object.keys(graph).find(id => graph[id]?.class_type === "RunwayAleph2PromptImageNode");
  const keyId = Object.keys(graph).find(id => graph[id]?.class_type === "RunwayAleph2KeyframeNode");
  const video = graph[videoId];
  if (choice === "keyframe") {
    if (keyId) video.inputs.keyframes = [keyId, 0];
    delete video.inputs.prompt_images;
    dropChain(graph, promptId);
    return;
  }
  if (promptId) video.inputs.prompt_images = [promptId, 0];
  delete video.inputs.keyframes;
  dropChain(graph, keyId);
}

function dropChain(graph: ApiGraph, id: string | undefined) {
  if (!id || !graph[id]) return;
  const feeders = Object.values(graph[id].inputs).flatMap(value => Array.isArray(value) && typeof value[0] === "string" ? [value[0]] : []);
  delete graph[id];
  for (const feeder of feeders) {
    const used = Object.values(graph).some(node => Object.values(node.inputs).some(value => Array.isArray(value) && value[0] === feeder));
    if (!used && graph[feeder]?.class_type === "LoadImage") delete graph[feeder];
  }
}

/**
 * Confirm, then submit through the given client. A refusal returns before `submit`.
 * Subscription (402 PAYMENT_REQUIRED) is the client's own error, not a second attempt.
 */
export async function submitImported(input: SubmitImportedInput): Promise<SubmitResult> {
  const values = input.values ?? {};
  const files = input.files ?? {};
  const blocked = blockReason(input.manifest, { gpuQueue: input.gpuQueue === true, runtimeNodes: input.runtimeNodes });
  if (blocked) return { ok: false, code: blocked };
  if (inputMissing(input.manifest, values, files)) return { ok: false, code: "missing" };
  if (input.manifest.consent && audioAttached(input.manifest, files) && input.consent !== true) return { ok: false, code: "consent" };

  const quote = input.manifest.billing === "gpu" ? null : workflowQuote(input.manifest, values);
  if (input.manifest.billing !== "gpu") {
    if (!quote) return { ok: false, code: "no-quote" };
    if (!spendAllowed(quote.high, input.confirmed)) return { ok: false, code: "confirm" };
  } else if (input.confirmed !== true) {
    return { ok: false, code: "confirm" };
  }

  // A Router tool is runRouterJob's job. This function never posts a second body for it.
  if (executionPlan(input.manifest, { gpuQueue: input.gpuQueue, runtimeNodes: input.runtimeNodes }).path === "router") {
    return { ok: false, code: "unwired" };
  }

  if ((GRAPH_GAPS[input.manifest.id] ?? []).length > 0) return { ok: false, code: "unwired" };

  const graph = input.graph ? patchGraph(input.graph, input.manifest, values, files) : null;
  if (!graph) return { ok: false, code: "unwired" };

  if (input.manifest.billing !== "gpu") {
    const verdict = graphVerdict(graph, input.openWeightsMode ?? OPEN_WEIGHTS_MODE);
    if (!verdict.allowed) return { ok: false, code: "open-weights" };
  }

  try {
    const jobId = await input.client.submit(graph, input.clientId ?? "workflow-import");
    return { ok: true, jobId, ceiling: quote?.high ?? null };
  } catch (error) {
    // The 402 is about the Cloud queue, not about a GPU model: a partner graph gets its own line.
    if (error instanceof RenderError && error.code === "subscription") return { ok: false, code: input.manifest.billing === "gpu" ? "subscription" : "cloud-queue" };
    throw error;
  }
}
