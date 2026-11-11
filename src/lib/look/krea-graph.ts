// Krea 2 Turbo, the anime key visual. Official weights from the Comfy template
// image_krea2_turbo_int8 (INT8 ConvRot, Qwen3-VL 4B, Qwen Image VAE) plus the
// style LoRA. 8 steps, cfg 1, euler, simple — the published template settings.
// A reference sheet with photos uses Qwen edit instead; this graph is the
// text still, so the style lives in the LoRA, not in a prompt sentence.

import type { ApiGraph } from "../render/take-graph.ts";

export const KREA_UNET = "krea2_turbo_int8_convrot.safetensors";
export const KREA_CLIP = "qwen3vl_4b_fp8_scaled.safetensors";
export const KREA_VAE = "qwen_image_vae.safetensors";

function loraFile(name: string): string {
  return name.endsWith(".safetensors") ? name : `${name}.safetensors`;
}

export function kreaStillGraph(input: { prompt: string; seed: number; loras: readonly string[] }): ApiGraph {
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("Le texte est vide.");
  const n = (class_type: string, inputs: Record<string, unknown>, title: string) => ({ class_type, inputs, _meta: { title } });
  const graph: ApiGraph = {
    unet: n("UNETLoader", { unet_name: KREA_UNET, weight_dtype: "default" }, "Krea 2 Turbo"),
    clip: n("CLIPLoader", { clip_name: KREA_CLIP, type: "krea2", device: "default" }, "Krea text"),
    vae: n("VAELoader", { vae_name: KREA_VAE }, "Krea VAE"),
    positive: n("CLIPTextEncode", { clip: ["clip", 0], text: prompt }, "Prompt"),
    negative: n("CLIPTextEncode", { clip: ["clip", 0], text: "low quality, blurry, watermark, text" }, "Negative"),
    latent: n("EmptyLatentImage", { width: 1216, height: 832, batch_size: 1 }, "Frame"),
  };
  let model: [string, number] = ["unet", 0];
  const loras = input.loras.length ? input.loras : ["krea2_style_reference"];
  loras.forEach((name, index) => {
    const id = `lora-${index}`;
    graph[id] = n("LoraLoaderModelOnly", { model, lora_name: loraFile(name), strength_model: 1 }, index === 0 ? "Style LoRA" : "Retro LoRA");
    model = [id, 0];
  });
  graph.sample = n("KSampler", {
    model, positive: ["positive", 0], negative: ["negative", 0], latent_image: ["latent", 0],
    seed: input.seed, steps: 8, cfg: 1, sampler_name: "euler", scheduler: "simple", denoise: 1,
  }, "Krea sample");
  graph.decode = n("VAEDecode", { samples: ["sample", 0], vae: ["vae", 0] }, "Decode");
  graph.save = n("SaveImage", { images: ["decode", 0], filename_prefix: "uttu-krea" }, "Save image");
  return graph;
}
