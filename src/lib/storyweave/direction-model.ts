// The same text job as Uttu's intention workflow: Qwen3-VL, CLIPLoader → TextGenerate → PreviewAny.
// The system prompt and the schema are the artistic reading, not the storyboard command schema.
// Tests simulate /api/prompt. This module does not reserve credits and does not render a picture.

import { ATTEMPT_TIMEOUT_MS } from "../agent/uttu-comfy.ts";
import { jobStage } from "../render/client.ts";
import { readIntentText, type IntentClient } from "../cinema/intent-job.ts";
import { INTENT_GRAPH_TEMPLATE, INTENT_OUTPUT_NODE, type IntentGraph } from "../cinema/intent-workflow.ts";
import { assertSubmittable } from "../cinema/workflow-policy.ts";

export function directionGraph(input: { system: string; user: string; seed: number }, openWeightsMode?: boolean): IntentGraph {
  const graph: IntentGraph = structuredClone(INTENT_GRAPH_TEMPLATE);
  graph["2"]!.inputs.system_prompt = input.system.slice(0, 8000);
  graph["2"]!.inputs.prompt = input.user.slice(0, 6000);
  graph["2"]!.inputs["sampling_mode.seed"] = input.seed;
  assertSubmittable(graph, { openWeightsMode });
  return graph;
}

export interface DirectionCloudResult {
  text: string | null;
  jobId: string | null;
  /** The wait ended and the provider had not finished. The job may still be billed. */
  abandoned: boolean;
}

/**
 * Cloud fallback for a subscribed account. Waits the conversation timeout, not 8 × 350 ms.
 * An abandoned job id is returned so the caller can keep a trace.
 */
export async function completeDirectionJob(
  client: IntentClient,
  input: { system: string; user: string; seed: number; jobId: string; timeoutMs?: number },
  openWeightsMode?: boolean,
): Promise<DirectionCloudResult> {
  const graph = directionGraph(input, openWeightsMode);
  const promptId = await client.submit(graph, input.jobId);
  const deadline = Date.now() + (input.timeoutMs ?? ATTEMPT_TIMEOUT_MS);
  try {
    while (Date.now() < deadline) {
      const stage = jobStage(await client.status(promptId));
      if (stage === "failed" || stage === "cancelled") return { text: null, jobId: promptId, abandoned: false };
      if (stage === "done") {
        const job = await client.job(promptId);
        const text = await readIntentText(job.outputs, INTENT_OUTPUT_NODE);
        return { text: text?.text ?? null, jobId: promptId, abandoned: false };
      }
      const left = deadline - Date.now();
      if (left <= 0) break;
      await new Promise(resolve => setTimeout(resolve, Math.min(350, left)));
    }
  } catch {
    return { text: null, jobId: promptId, abandoned: true };
  }
  return { text: null, jobId: promptId, abandoned: true };
}
