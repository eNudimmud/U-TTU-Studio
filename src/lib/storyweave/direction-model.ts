// The same text job as Uttu's intention workflow: Qwen3-VL, CLIPLoader → TextGenerate → PreviewAny.
// The system prompt and the schema are the artistic reading, not the storyboard command schema.
// Tests simulate /api/prompt. This module does not reserve credits and does not render a picture.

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

/** One text read. Null when the job does not return the schema's carrier. No ledger, no second POST. */
export async function completeDirectionJob(client: IntentClient, input: { system: string; user: string; seed: number; jobId: string }, openWeightsMode?: boolean): Promise<string | null> {
  const graph = directionGraph(input, openWeightsMode);
  const promptId = await client.submit(graph, input.jobId);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const stage = jobStage(await client.status(promptId));
    if (stage === "failed" || stage === "cancelled") return null;
    if (stage === "done") {
      const job = await client.job(promptId);
      const text = await readIntentText(job.outputs, INTENT_OUTPUT_NODE);
      return text?.text ?? null;
    }
    await new Promise(resolve => setTimeout(resolve, 350));
  }
  return null;
}
