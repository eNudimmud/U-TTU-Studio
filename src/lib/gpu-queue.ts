// Cloud GPU queue (https://cloud.comfy.org/api/prompt). It needs a Comfy Cloud plan:
// credits alone return 402 subscription_required. Off unless the build sets
// NEXT_PUBLIC_GPU_QUEUE=on, so those tools can come back on a GPU backend.

/** True only when this build explicitly turns the Cloud GPU queue back on. */
export function gpuQueueEnabled(value: string | undefined = process.env.NEXT_PUBLIC_GPU_QUEUE): boolean {
  return (value ?? "").trim().toLowerCase() === "on";
}
