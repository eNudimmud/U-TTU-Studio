// Native creation graphs: Klein, LTX text-to-video, H3, Qwen, Flux and Nano Banana.
import { KLEIN_BASE_CFG, kleinNodes } from '../render/klein-graph.ts';
import { H3_R2V_BASE } from '../render/h3-base.ts';
import { TAKE_ASPECTS, type ApiGraph } from '../render/take-graph.ts';
import { generiqueGraph } from '../outils/generique.ts';
import { OUTIL_BASES } from '../outils/base.ts';
import { CREATION_REFERENCES_MAX } from './named-references.ts';
import {
  FLUX2_REFERENCE_MEGAPIXELS, NANO_RESOLUTION, NANO_SYSTEM_PROMPT, REFERENCE_HEADER,
  bubbleImageEngine, bubbleNegative, bubbleReferenceMegapixels, bubbleSize, bubbleStyle, bubbleStyleNote, validBubbleSettings,
  type BubbleImageEngine, type BubbleMode, type BubbleSettings, type BubbleStyle,
} from './bubble-plan.ts';

export {
  BUBBLE_DEFAULTS, BUBBLE_REFERENCE_MEGAPIXELS, FLUX2_PRICE_CONFIRMED, FLUX2_REFERENCE_MEGAPIXELS, NANO_QUOTE, NANO_RESOLUTION, NANO_SHEET_RULE, NANO_SYSTEM_PROMPT, OPEN_BUBBLE_ENGINES, POSE_RULE,
  bubbleEngineChoices, bubbleGeste, bubbleImageEngine, bubbleNegative, bubblePictureCount, bubblePriceUnconfirmed, bubblePrompt, bubbleQuote, bubbleReferenceMegapixels, bubbleReferenceSlots, bubbleResolutionLabel, bubbleSize, bubbleStyle, bubbleStyleNote, chipReference, imageNumbers, imageOrdinals, validBubbleSettings,
} from './bubble-plan.ts';
export type { BubbleImageEngine, BubbleMode, BubbleReference, BubbleSettings, BubbleSlot, BubbleStyle } from './bubble-plan.ts';

/** Nano Banana 2.1 composition: one LoadImage per photo on its own `model.images.image_N`, in send order. */
export function nanoBubbleNodes(input: { settings: BubbleSettings; images: readonly string[]; prompt: string; seed: number }): ApiGraph {
  const graph: ApiGraph = {};
  const slots: Record<string, [string, number]> = {};
  input.images.forEach((image, i) => {
    const id = `reference_${i + 1}`;
    graph[id] = { class_type: 'LoadImage', inputs: { image } };
    slots[`model.images.image_${i + 1}`] = [id, 0];
  });
  graph.nano = {
    class_type: 'GeminiNanoBanana2V2',
    inputs: {
      prompt: input.prompt,
      model: 'Gemini Nano Banana 2.1',
      'model.aspect_ratio': input.settings.format,
      'model.resolution': NANO_RESOLUTION[input.settings.resolution],
      'model.thinking_level': 'MEDIUM',
      ...slots,
      seed: Number.isSafeInteger(input.seed) && input.seed >= 0 ? input.seed : 0,
      response_modalities: 'IMAGE',
      system_prompt: NANO_SYSTEM_PROMPT,
      temperature: 1,
      top_p: 0.95,
    },
    _meta: { title: 'Nano Banana 2.1' },
  };
  graph.save = { class_type: 'SaveImage', inputs: { images: ['nano', 0], filename_prefix: 'uttu/creation-image' } };
  return graph;
}
/**
 * JD 31.10.2026: three Klein runs (seeds 1406790374, 96585588, 2049149149; greedy then sampled caption) drew the
 * same staging, same placement and stance, although the init latent is empty and no earlier result is loaded.
 * The only constants are the references and the request, so the model falls into its own default staging.
 * Each run therefore gets one generic staging, picked by its seed, that the request always overrides.
 */
export const BUBBLE_STAGINGS = [
  'a wide shot, the characters small on the left third of the frame, the setting filling the rest',
  'a medium shot from a low angle, the characters on the right side of the frame',
  'a view from behind one character\'s shoulder, looking past them at the others',
  'a high angle looking down, the characters apart from each other across the frame',
  'a medium shot, the characters face to face, seen in profile',
  'a diagonal composition, one character close in the foreground, the others further back',
  'a wide side view, the characters caught in mid-motion, moving across the frame',
  'an eye-level shot, the characters side by side, each doing something different',
] as const;
export function bubbleStaging(seed: number): string {
  const i = Number.isSafeInteger(seed) && seed >= 0 ? seed % BUBBLE_STAGINGS.length : 0;
  return `Staging for this picture, unless the request says otherwise: ${BUBBLE_STAGINGS[i]}. Pose every character for this staging and the action.`;
}
/** Qwen Image 2.1 reads each reference at about `side`×`side`: the same area per picture as Klein. */
export function qwenReferenceSide(count: number): number {
  return Math.max(512, Math.round(Math.sqrt(bubbleReferenceMegapixels(count)) * 1024 / 32) * 32);
}
/**
 * Qwen Image 2.1 edit, open weights, from the official template: one LoadImage per photo on its own
 * `images.image_N` of TextEncodeQwenImage21 (seen by the Qwen3-VL encoder one by one, no batch, no crop),
 * in send order (cast, objects, style, place). The prompt enhancer is removed: the visitor's action
 * reaches the encoder verbatim. The canvas is always the chosen frame, never reference 1's.
 */
export function qwenBubbleNodes(input: { settings: BubbleSettings; images: readonly string[]; prompt: string; seed: number; style?: BubbleStyle }): ApiGraph {
  const base = structuredClone(OUTIL_BASES.image_qwen_image_2_1_image_edit);
  const size = bubbleSize(input.settings, 'image');
  const graph: ApiGraph = {};
  for (const [id, node] of Object.entries(base)) {
    if (['470', '475', '461', '459:477', '459:479', '459:480', '459:484', '459:485', '459:500'].includes(id)) continue;
    graph[id] = node;
  }
  const encode = graph['459:474'].inputs;
  for (const key of Object.keys(encode)) if (key.startsWith('images.')) delete encode[key];
  input.images.forEach((image, i) => {
    const id = `reference_${i + 1}`;
    graph[id] = { class_type: 'LoadImage', inputs: { image } };
    encode[`images.image_${i + 1}`] = [id, 0];
  });
  encode.prompt = input.prompt;
  encode.resolution = qwenReferenceSide(input.images.length);
  const style = input.style !== undefined ? input.style : bubbleStyle(input.prompt.split('\n\nReference images:')[0]);
  encode.negative_prompt = bubbleNegative(style);
  graph['459:456'].inputs = { ...graph['459:456'].inputs, width: size.width, height: size.height, batch_size: 1 };
  graph['459:468'].inputs.switch = true;
  graph['459:458'].inputs.seed = Number.isSafeInteger(input.seed) && input.seed >= 0 ? input.seed : 0;
  graph.save = { class_type: 'SaveImage', inputs: { images: ['459:457', 0], filename_prefix: 'uttu/creation-image' } };
  return graph;
}
/**
 * FLUX.2 dev multi-reference, open weights, built from the official `image_flux2` template (its subgraph
 * flattened, Turbo LoRA off as shipped: 20 steps, euler, guidance 4). The template reads one reference;
 * here each photo gets the template's own chain, LoadImage → ImageScaleToTotalPixels (1 MP, lanczos) →
 * VAEEncode → ReferenceLatent, chained one after the other on the conditioning, in send order (cast,
 * objects, style, place). Canvas: the chosen frame on EmptyFlux2LatentImage, never a reference's size.
 * Same prompt as Klein (ordinals, POSE_RULE) plus the seed's staging and the style note; no upsampler.
 */
export function flux2BubbleNodes(input: { settings: BubbleSettings; images: readonly string[]; prompt: string; seed: number; style?: BubbleStyle }): ApiGraph {
  const size = bubbleSize(input.settings, 'image');
  const style = input.style !== undefined ? input.style : bubbleStyle(input.prompt.split(REFERENCE_HEADER)[0]);
  const note = bubbleStyleNote(style);
  const text = [input.prompt, bubbleStaging(input.seed), note].filter(Boolean).join('\n');
  const graph: ApiGraph = {
    unet: { class_type: 'UNETLoader', inputs: { unet_name: 'flux2_dev_fp8mixed.safetensors', weight_dtype: 'default' } },
    clip: { class_type: 'CLIPLoader', inputs: { clip_name: 'mistral_3_small_flux2_bf16.safetensors', type: 'flux2', device: 'default' } },
    vae: { class_type: 'VAELoader', inputs: { vae_name: 'full_encoder_small_decoder.safetensors' } },
    prompt: { class_type: 'CLIPTextEncode', inputs: { clip: ['clip', 0], text } },
    guidance: { class_type: 'FluxGuidance', inputs: { conditioning: ['prompt', 0], guidance: 4 } },
  };
  let conditioning: [string, number] = ['guidance', 0];
  input.images.forEach((image, i) => {
    const n = i + 1;
    graph[`reference_${n}`] = { class_type: 'LoadImage', inputs: { image } };
    graph[`scale_${n}`] = { class_type: 'ImageScaleToTotalPixels', inputs: { image: [`reference_${n}`, 0], upscale_method: 'lanczos', megapixels: FLUX2_REFERENCE_MEGAPIXELS, resolution_steps: 1 } };
    graph[`encode_${n}`] = { class_type: 'VAEEncode', inputs: { pixels: [`scale_${n}`, 0], vae: ['vae', 0] } };
    graph[`ref_${n}`] = { class_type: 'ReferenceLatent', inputs: { conditioning, latent: [`encode_${n}`, 0] } };
    conditioning = [`ref_${n}`, 0];
  });
  Object.assign(graph, {
    canvas: { class_type: 'EmptyFlux2LatentImage', inputs: { width: size.width, height: size.height, batch_size: 1 } },
    sigmas: { class_type: 'Flux2Scheduler', inputs: { steps: 20, width: size.width, height: size.height } },
    guider: { class_type: 'BasicGuider', inputs: { model: ['unet', 0], conditioning } },
    sampler: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } },
    noise: { class_type: 'RandomNoise', inputs: { noise_seed: Number.isSafeInteger(input.seed) && input.seed >= 0 ? input.seed : 0 } },
    sample: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['noise', 0], guider: ['guider', 0], sampler: ['sampler', 0], sigmas: ['sigmas', 0], latent_image: ['canvas', 0] } },
    decode: { class_type: 'VAEDecode', inputs: { samples: ['sample', 0], vae: ['vae', 0] } },
    save: { class_type: 'SaveImage', inputs: { images: ['decode', 0], filename_prefix: 'uttu/creation-image' } },
  });
  return graph;
}
export function bubbleGraph(input: { mode: BubbleMode; settings: BubbleSettings; images: readonly string[]; audio?: string; prompt: string; seed: number; style?: BubbleStyle; engine?: BubbleImageEngine | null }): ApiGraph {
  const { settings: s, images, mode } = input;
  if (!validBubbleSettings(s) || images.length > CREATION_REFERENCES_MAX || !input.prompt.trim() || mode === 'image' && input.audio) throw new Error('bubble.invalid');
  if (mode === 'image' && images.length && input.engine === 'nano') return nanoBubbleNodes({ settings: s, images, prompt: input.prompt, seed: input.seed });
  if (mode === 'image' && images.length && input.engine === 'flux2') return flux2BubbleNodes({ settings: s, images, prompt: input.prompt, seed: input.seed, style: input.style });
  if (mode === 'image' && images.length && input.engine === 'qwen') return qwenBubbleNodes({ settings: s, images, prompt: input.prompt, seed: input.seed, style: input.style });
  const size = bubbleSize(s, mode);
  const aspect = s.format === '1:1' ? 'carre' : s.format === '9:16' ? 'vertical' : 'horizontal';
  if (mode === 'image') {
    const graph: ApiGraph = {};
    const links: [string, number][] = images.map((image, i) => {
      const id = `reference_${i + 1}`; graph[id] = { class_type: 'LoadImage', inputs: { image } }; return [id, 0];
    });
    Object.assign(graph, kleinNodes({ prefix: 'image_', prompt: images.length ? `${input.prompt}\n${bubbleStaging(input.seed)}` : input.prompt, seed: input.seed, aspect: s.format, images: links, megapixels: size.megapixels, referenceMegapixels: bubbleReferenceMegapixels(images.length), upsample: images.length > 0, referenceLimit: 7, cfg: KLEIN_BASE_CFG }));
    // ReferenceMultiLatent's default output canvas follows reference 1. Use the same official
    // EmptyFlux2LatentImage as t2i so the selected frame also applies to reference edits.
    graph.canvas = { class_type: 'EmptyFlux2LatentImage', inputs: { width: size.width, height: size.height, batch_size: 1 } };
    graph[images.length ? 'image_7' : 'image_18:7'].inputs.latent_image = ['canvas', 0];
    if (images.length) {
      // The upsampler rewrites the request; the style it asked for is said again after it.
      const style = input.style !== undefined ? input.style : bubbleStyle(input.prompt.split(REFERENCE_HEADER)[0]);
      const note = bubbleStyleNote(style);
      if (note) {
        graph.style_note = { class_type: 'StringConcatenate', inputs: { string_a: ['image_51', 0], string_b: note, delimiter: '\n\n' } };
        graph.image_4.inputs.text = ['style_note', 0];
      }
      const negative = bubbleNegative(style);
      if (negative) graph.image_58.inputs.text = negative;
    }
    graph.save = { class_type: 'SaveImage', inputs: { images: ['image_decode',0], filename_prefix: 'uttu/creation-image' } };
    return graph;
  }
  if (images.length || input.audio) {
    const graph = structuredClone(H3_R2V_BASE);
    graph['138'].inputs.value = input.prompt;
    graph['132'].inputs.value = s.duration;
    graph['146'].inputs.value = true;
    graph['129'].inputs.noise_seed = input.seed;
    graph['115'].inputs.aspect_ratio = TAKE_ASPECTS[aspect];
    graph['115'].inputs.megapixels = size.megapixels;
    graph['92'].inputs.filename_prefix = 'uttu/creation-video';
    images.forEach((image, i) => { const id = `reference_${i + 1}`; graph[id] = { class_type: 'LoadImage', inputs: { image } }; graph['136'].inputs[`ref_images.ref_image_${i}`] = [id,0]; });
    if (input.audio) { graph.reference_audio = { class_type: 'LoadAudio', inputs: { audio: input.audio } }; graph['136'].inputs['ref_audios.ref_audio_0'] = ['reference_audio',0]; }
    if (!s.sound) delete graph['130'].inputs.audio;
    return graph;
  }
  const graph = generiqueGraph({ template: 'video_ltx2_5_t2v', files: {}, prompt: input.prompt, seed: input.seed, prefix: 'uttu/creation-video', aspect: aspect === 'carre' ? 'horizontal' : aspect });
  graph['409'].inputs.aspect_ratio = TAKE_ASPECTS[aspect];
  graph['409'].inputs.megapixels = size.megapixels;
  graph['405:362'].inputs.value = s.duration;
  if (!s.sound) for (const node of Object.values(graph)) if (node.class_type === 'CreateVideo') delete node.inputs.audio;
  return graph;
}
