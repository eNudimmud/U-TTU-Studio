// Comfy Router jobs for the studio. Every model id and body field below is taken from
// the published contract: POST https://api.comfy.org/v2/models/{provider}/{model}
// and the queued twin …/requests. Docs:
// https://docs.comfy.org/development/comfy-router/quickstart
// https://docs.comfy.org/development/comfy-router/api
// https://docs.comfy.org/development/comfy-router/reference
// https://docs.comfy.org/development/comfy-router/pricing
// Schemas: https://docs.comfy.org/router-schemas/{provider}/{model}.json
// A live GET https://api.comfy.org/v2/models/{id}/openapi.json answers 401 without a
// credential. The studio relay forwards the visitor's Bearer token or API key for that read.
//
// Router does not run a ComfyUI workflow graph. The Cloud workflow client is a
// different API and needs a plan. Prices are the published Router list where it
// gives a number (211 credits = 1 USD). A usage-based model keeps an estimate.

import {
  AVATAR_MIN_CREDITS, BRIA_EDIT_CREDITS, FILL_CREDITS, STRUCTURE_CREDITS,
  avatarBody, avatarQuote, eraseBody, extendBody, extendQuote, fillBody, relightBody, replaceBackgroundBody, structureBody,
} from "./new-tools.ts";
import { BLOCKOUT_MODEL, blockoutBody } from "./blockout.ts";
import { seedanceBlockoutQuote } from "./price-models.ts";
import {
  BRIA_OBJECT_CREDITS, DESCRIBE_CREDITS, DESCRIBE_HIGH, DESCRIBE_MODEL, ERASE_MASK_CREDITS, OMNI_CREDITS,
  SPA3D_CREDITS, STABILITY_CONTROL_CREDITS, STYLE_TRANSFER_CREDITS, VECTOR_CREDITS, VIDEO_BG_PER_SECOND, VIDEO_ERASE_PER_SECOND,
  addObjectBody, describeStillBody, eraseMaskBody, isPerSecondVideo, omniBody, recolorBody, replaceObjectBody, restoreBody,
  sketchBody, spa3dBody, styleBody, styleTransferBody, tryOnBody, vectorTitleBody, veoInstance, videoEraseBody,
  videoGreenBody, videoRemoveBgBody, videoReplaceBgBody, videoSecondsQuote,
} from "./nov15.ts";
import type { CostRecord } from "../credits.ts";
import { VOICE_PER_THOUSAND } from "../montage/quotes.ts";
import { devisFoule } from "../son/foule.ts";
import { corpsDialogue, corpsVoix, texteDialogue, texteVoix } from "../son/voix.ts";
import { honestQuote } from "./estimate.ts";

export type RouterDelivery = "queue" | "sync";

export interface RouterFiles {
  prompt: string;
  aspect: "horizontal" | "vertical";
  /** Raw base64, no data: prefix. */
  image?: string;
  video?: string;
  /** data: URI, when the schema asks for a URL. */
  videoUrl?: string;
  audioUrl?: string;
  /** Chosen frame, "16:9" | "9:16" | "1:1" | "4:3". Absent: the horizontal/vertical pair. */
  ratio?: string;
  seconds?: number;
  /** https URL, when the bytes already live in storage. Skips the inline body. */
  imageUrl?: string;
  /** Image mime, used when a data URI is built from raw base64. */
  mime?: string;
  /** Source video height, so Finish video asks for a step above it. */
  sourceHeight?: number;
  /** Seedream 5.5 RGBA output. Requires png, refused with jpeg. */
  transparent?: boolean;
  /** Bria relight. Absent values fall back to sunrise / side. */
  lightType?: string;
  lightDirection?: string;
  /** Bria gen-fill mask, raw base64 PNG, white = fill. */
  mask?: string;
  /** Replace-background reference, raw base64. Sent instead of the prompt. */
  refImage?: string;
  /** Stability structure hold. Default 0.85. Sketch uses 0.7. */
  controlStrength?: number;
  /** Luma generation id for a forward extend. */
  generationId?: string;
  /** Kling avatar audio, raw base64. */
  sound?: string;
  /** Eleven v4 voice id. Unknown ids fall back to the slot default. */
  voiceId?: string;
  /** Speaker key → catalogue voice id. Empty keeps Roger then Laura. */
  voices?: Readonly<Record<string, string>>;
  /** Per-call seed so two takes of the same line are not the same request. */
  seed?: number;
  /** Crowd: how many distinct voices shout. Absent uses 4. */
  crowdVoices?: number;
  /** Second still, raw base64 (garment, or unused when an https URL is required). */
  image2?: string;
  /** Mime of `image2`, for a data URI. */
  image2Mime?: string;
  /** https URL of a second still: style source, or the other reference. */
  image2Url?: string;
  /** Veo last frame, raw base64. */
  lastImage?: string;
  lastMime?: string;
  /** Recolor: the object to find. `prompt` is the new colour. */
  selectPrompt?: string;
  /** In-this-style fidelity, 0–1. */
  fidelity?: number;
  /** Style-transfer change strength, 0.1–1. */
  changeStrength?: number;
  /** Video background colour, green shade, or Transparent. */
  background?: string;
  /** Mask video, https URL. */
  maskUrl?: string;
  /** Blockout look references, https URLs, at most four. */
  lookUrls?: string[];
  /** Reference-video length in seconds. Seedance bills this apart from the output length. */
  referenceSeconds?: number;
  /** 480p, 720p, 1080p, or 4k. Absent: the route's own default. */
  resolution?: string;
}

export interface CreditRoute {
  /** Tool id in the catalogue. */
  tool: string;
  /** Gesture id in the registry. The credits-only list shows a gesture only when it is here. */
  geste: string;
  model: string;
  delivery: RouterDelivery;
  /** Typical quote shown before the run. */
  credits: number;
  high: number;
  build(input: RouterFiles): Record<string, unknown>;
}

const ratio = (aspect: RouterFiles["aspect"]) => (aspect === "vertical" ? "9:16" : "16:9");
const round2 = (value: number) => Math.round(value * 100) / 100;

/** The product goes into the scene: Seedream 5.5 edit with both pictures (the schema takes up to 10). */
export const PRODUCT_INSTRUCTION = "Place the product from the second image into the first image, in place of the product shown there or where it fits naturally. Keep the framing, the light, the background and everything else of the first image. The product keeps its exact shape, colours, label and proportions.";

export function productBody(input: RouterFiles): Record<string, unknown> {
  const scene = imageData(input);
  const product = input.image2 ? `data:${input.image2Mime ?? "image/jpeg"};base64,${input.image2}` : "";
  const wish = input.prompt.replace(/\s+/g, " ").trim().slice(0, 400);
  return {
    prompt: wish ? `${PRODUCT_INSTRUCTION} ${wish}` : PRODUCT_INSTRUCTION,
    image: [scene ?? "", product],
    size: "1.5K",
    response_format: "b64_json",
    output_format: "png",
    watermark: false,
  };
}

/**
 * Credits-only options for image cards that only had a Cloud workflow: Seedream 5.5 edit on one
 * picture, led by a fixed instruction that describes the result. The visitor's words come after it.
 */
export const SEEDREAM_JOBS = {
  "color-seedream": "Colour this drawing into a finished illustration. Keep every line, shape and the composition exactly; fill the areas with clean, full colour and soft shading.",
  "sheet-seedream": "A character sheet of the person in the image, on a plain light background: the same face, hair, body and clothes, shown full body from the front, three-quarter, profile and back, side by side, evenly lit.",
  "thumb-seedream": "A wide video thumbnail made from this image: the main subject large and sharp, strong contrast, rich colour, a clean uncluttered background.",
} as const;
export type SeedreamJob = keyof typeof SEEDREAM_JOBS;

export function seedreamJobBody(job: SeedreamJob, input: RouterFiles): Record<string, unknown> {
  const wish = input.prompt.replace(/\s+/g, " ").replace(/"/g, "'").trim().slice(0, job === "thumb-seedream" ? 60 : 400);
  // The thumbnail's words are its title, written on the picture; elsewhere they refine the result.
  const extra = !wish ? "" : job === "thumb-seedream" ? ` The title "${wish}" in large, bold, readable letters.` : ` ${wish}`;
  return {
    prompt: `${SEEDREAM_JOBS[job]}${extra}`,
    image: imageData(input) ?? "",
    size: "1.5K",
    response_format: "b64_json",
    output_format: "png",
    watermark: false,
  };
}

/** Published Router list: Sync 3 is $0.19019/s → 40.1301 credits/s. A 5 s clip is 200.65; 278 was a longer clip at this same rate. */
export const SYNC3_PER_SECOND = 40.1301;
/** Kling lip-sync, published list: about 14.77 credits for one run, not per second. */
export const KLING_LIPSYNC_CREDITS = 14.77;
/** Seedream 5.5 edit: 1.5K still (6.03) plus 2.41 credits for each input image. One image is 8.44. */
export const SEEDREAM_STILL = 6.03;
export const SEEDREAM_PER_IMAGE = 2.41;
/** Luma Ray 3.2 video reframe, 720p: $0.12/s → 25.32 credits/s. https://docs.comfy.org/development/comfy-router/pricing */
export const REFRAME_PER_SECOND = 25.32;
const FRAME = new Set(["16:9", "9:16", "1:1", "4:3", "21:9"]);

function frameOf(input: RouterFiles): string {
  return input.ratio && FRAME.has(input.ratio) ? input.ratio : ratio(input.aspect);
}

/** GPT Image sizes the model accepts. Horizontal is 16:9, not a square. */
export function gptImageSize(input: RouterFiles): string {
  const frame = frameOf(input);
  if (frame === "9:16" || frame === "3:4") return "1024x1536";
  if (frame === "1:1") return "1024x1024";
  return "1536x1024";
}

/** Seedream 5.5 pixel size inside the 1.5K–2K band. `1.5K` alone comes out ~21:9. */
export function seedreamSize(input: RouterFiles): string {
  const frame = frameOf(input);
  if (frame === "9:16") return "1152x2048";
  if (frame === "3:4") return "1536x2048";
  if (frame === "1:1") return "1536x1536";
  if (frame === "4:3") return "2048x1536";
  if (frame === "21:9") return "2048x864";
  return "2048x1152";
}

/** Data URI or https URL for a first frame. Raw base64 is not a URL. */
export function imageData(input: RouterFiles): string | undefined {
  if (input.imageUrl && (input.imageUrl.startsWith("https://") || input.imageUrl.startsWith("data:"))) return input.imageUrl;
  if (!input.image) return undefined;
  const mime = input.mime?.startsWith("image/") ? input.mime : "image/png";
  return `data:${mime};base64,${input.image}`;
}

/** Next FlashVSR tier above the source. Unknown or 720p and below asks for 1080p. */
export function finishVideoTarget(sourceHeight?: number): "1080p" | "2k" | "4k" {
  if (sourceHeight && sourceHeight > 1080) return "4k";
  if (sourceHeight && sourceHeight > 720) return "2k";
  return "1080p";
}

const ACCEPTS_IMAGE = new Set(["ret-modifier", "ret-elargir", "ret-detourer", "ret-finaliser", "dec-saison", "vid-kling", "vid-seedance", "vid-wan", "vid-h3max"]);

/** Standard-model id. Keeps reference pictures when that model accepts them. */
export function standardFallbackTool(toolId: string, sortie: string, images: number): string {
  const own = creditRoute(toolId);
  if (own && (images === 0 || ACCEPTS_IMAGE.has(toolId))) return toolId;
  if (images > 0 && sortie === "image") return "ret-modifier";
  if (images > 0 && sortie === "video") return "vid-wan";
  return sortie === "video" ? "vid-texte" : "img-klein";
}

/** Veo 3.1 lite accepts 4, 6 or 8 seconds. The measured quote is the 4 s call. */
export const VEO_SECONDS = 4;

const ROUTES: readonly CreditRoute[] = [
  {
    tool: "img-klein", geste: "outil-img-klein", model: "openai/gpt-image-2", delivery: "sync",
    credits: 1.5, high: 1.5,
    // Live balance drop on quality low, 1024²: about 0.72 cents, ≈ 1.5 credits. Not the pricing-page 0.57.
    build: (input) => ({ prompt: input.prompt, quality: "low", size: gptImageSize(input) }),
  },
  {
    tool: "img-qwen", geste: "outil-img-qwen", model: "qwen/qwen-image-3.0", delivery: "queue",
    credits: 9.05, high: 12.07,
    build: ({ prompt }) => ({ input: { messages: [{ role: "user", content: [{ text: prompt }] }] } }),
  },
  {
    tool: "img-flux3", geste: "outil-img-flux3", model: "bfl/flux-3-image", delivery: "queue",
    credits: 14.48, high: 21.12,
    build: (input) => ({ prompt: input.prompt, aspect_ratio: frameOf(input), resolution: "1k", grounding: false }),
  },
  {
    tool: "img-ideogram", geste: "outil-img-ideogram", model: "ideogram/ideogram-4-5", delivery: "queue",
    credits: 9.05, high: 18.1,
    // `size` of 1536x1024 is invalid_input. Omitting it works. magic_prompt off keeps the visitor's sentence.
    build: ({ prompt }) => ({ prompt, quality: "low", magic_prompt: "off" }),
  },
  {
    tool: "img-seedream", geste: "outil-img-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    credits: 6.03, high: 10.56,
    // Published list: about 6.03 credits at 1.5K, 10.56 at 2K. A submit estimate.credits replaces this.
    // Pixel size carries the frame. The bare "1.5K" preset comes out about 21:9.
    build: (input) => ({
      prompt: input.prompt,
      size: seedreamSize(input),
      response_format: "b64_json",
      output_format: "png",
      watermark: false,
      background: input.transparent ? "transparent" : "opaque",
    }),
  },
  {
    tool: "img-nano", geste: "outil-img-nano", model: "vertexai/gemini-nano-banana-2.1", delivery: "queue",
    credits: 13, high: 18,
    build: ({ prompt, aspect }) => ({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio(aspect) } },
    }),
  },
  {
    tool: "ret-modifier", geste: "suite-modifier", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    credits: 8.44, high: 12.97,
    // 1.5K (6.03) plus one input image (2.41). Seedream 5.5 edits while keeping the rest of the frame.
    build: (input) => ({
      prompt: input.prompt,
      image: imageData(input) ?? "",
      size: "1.5K",
      response_format: "b64_json",
      output_format: "png",
      watermark: false,
    }),
  },
  {
    tool: "prod-seedream", geste: "outil-prod-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    // 1.5K (6.03) plus two input images (2 × 2.41): seedreamEditCredits(2). The scene first, the product second.
    credits: 10.85, high: 16.67,
    build: productBody,
  },
  {
    tool: "color-seedream", geste: "outil-color-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    // 1.5K (6.03) plus one input image (2.41), as « Modifier une image ».
    credits: 8.44, high: 12.97,
    build: (input) => seedreamJobBody("color-seedream", input),
  },
  {
    tool: "sheet-seedream", geste: "outil-sheet-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    // 1.5K (6.03) plus one input image (2.41), as « Modifier une image ».
    credits: 8.44, high: 12.97,
    build: (input) => seedreamJobBody("sheet-seedream", input),
  },
  {
    tool: "thumb-seedream", geste: "outil-thumb-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    // 1.5K (6.03) plus one input image (2.41), as « Modifier une image ».
    credits: 8.44, high: 12.97,
    build: (input) => seedreamJobBody("thumb-seedream", input),
  },
  {
    tool: "ret-elargir", geste: "suite-elargir", model: "bria/image-edit-expand", delivery: "queue",
    credits: 6.03, high: 10.55,
    build: ({ prompt, image, aspect }) => ({ image, aspect_ratio: ratio(aspect), ...(prompt.trim() ? { prompt } : {}) }),
  },
  {
    tool: "ret-detourer", geste: "suite-detourer", model: "bria/image-edit-remove-background", delivery: "queue",
    credits: 3.8, high: 3.8,
    build: ({ image }) => ({ image }),
  },
  {
    tool: "ret-finaliser", geste: "suite-finaliser-image", model: "wavespeed/seedvr2", delivery: "queue",
    credits: 2.11, high: 2.11,
    // The schema types `image` as a URL. A data URI is the URL form that keeps the picture on this request.
    build: ({ image }) => ({ image: `data:image/png;base64,${image ?? ""}`, target_resolution: "2k", output_format: "png" }),
  },
  {
    tool: "vid-texte", geste: "outil-vid-texte", model: "pruna/p-video-2", delivery: "queue",
    credits: 22.65, high: 37.7,
    build: (input) => ({ input: { prompt: input.prompt, aspect_ratio: frameOf(input), draft: true, duration: 5, resolution: "720p" } }),
  },
  {
    tool: "vid-veo", geste: "outil-vid-veo", model: "veo/veo-3.1-lite-generate-001", delivery: "queue",
    credits: 25.32, high: 42.2,
    // Veo 3.1 lite accepts 4, 6 or 8 seconds. 4 s is the length this quote was billed at.
    // 4 s, 720p, no audio. A last frame is a sibling of the first frame when the visitor adds one.
    build: (input) => veoInstance(input, frameOf(input)),
  },
  {
    tool: "dec-saison", geste: "outil-dec-saison", model: "bria/image-edit-reseason", delivery: "queue",
    credits: 12.07, high: 12.07,
    build: ({ prompt, image }) => ({ image, season: seasonOf(prompt) }),
  },
  {
    tool: "vid-restyle", geste: "outil-vid-restyle", model: "bfl/video-edit-v1", delivery: "queue",
    credits: 45.25, high: 67.88,
    build: ({ prompt, video, videoUrl }) => ({ prompt, video: videoUrl?.startsWith("https://") ? videoUrl : video }),
  },
  {
    tool: "vid-kling", geste: "outil-vid-kling", model: "kling/kling-v3", delivery: "queue",
    credits: 101.3, high: 133.15,
    build: (input) => ({
      prompt: input.prompt, aspect_ratio: frameOf(input), duration: "5", mode: "std", sound: "off",
      ...(input.image ? { image: input.image } : {}),
    }),
  },
  {
    tool: "vid-seedance", geste: "outil-vid-seedance", model: "byteplus/dreamina-seedance-2-5-260628", delivery: "queue",
    credits: 349, high: 524,
    // A first frame refuses a concrete ratio. Omit it; the clip follows the picture.
    build: (input) => {
      const frame = imageData(input);
      return {
        content: [
          { type: "text", text: input.prompt },
          ...(frame ? [{ type: "image_url", role: "first_frame", image_url: { url: frame } }] : []),
        ],
        duration: 5, resolution: "720p", generate_audio: false,
        ...(frame ? {} : { ratio: frameOf(input) }),
      };
    },
  },
  {
    tool: "vid-wan", geste: "outil-vid-wan", model: "wan/wan2.7-i2v", delivery: "queue",
    credits: 105.5, high: 158.25,
    // wan2.7 takes the first frame in media, as a data URI or https URL, not img_url.
    build: (input) => {
      const frame = imageData(input);
      return {
        input: { prompt: input.prompt, ...(frame ? { media: [{ type: "first_frame", url: frame }] } : {}) },
        parameters: { duration: 5, resolution: "720P", ratio: frameOf(input), watermark: false },
      };
    },
  },
  {
    tool: "vid-h3max", geste: "outil-vid-h3max", model: "minimax/minimax-h3", delivery: "queue",
    credits: 135.8, high: 196.12,
    // ratio is required for text-to-video. A first frame follows the picture, so the ratio is not sent.
    build: (input) => {
      const frame = imageData(input);
      return {
        content: [
          { type: "text", text: input.prompt },
          ...(frame ? [{ type: "image_url", role: "first_frame", image_url: { url: frame } }] : []),
        ],
        duration: 5, resolution: "768P",
        ...(frame ? {} : { ratio: frameOf(input) }),
      };
    },
  },
  {
    tool: "vid-finaliser", geste: "suite-finaliser-video", model: "wavespeed/flashvsr", delivery: "queue",
    credits: 25.32, high: 37.98,
    // 720p on a 720p source does not upscale. 1080p is the step above a studio clip.
    // The 720p second was measured at 2.532; each higher tier is quoted at another 2× until a bill replaces it.
    build: (input) => ({
      video: input.videoUrl?.startsWith("https://") ? input.videoUrl : `data:video/mp4;base64,${input.video ?? ""}`,
      duration: Math.max(1, Math.round(input.seconds ?? 5)),
      target_resolution: finishVideoTarget(input.sourceHeight),
    }),
  },
  {
    tool: "vid-recadrer", geste: "prise-elargir", model: "luma_2/ray-3.2", delivery: "queue",
    credits: round2(REFRAME_PER_SECOND * 5), high: round2(REFRAME_PER_SECOND * 5),
    // Schema: type video_reframe, aspect_ratio, source.data + media_type. The LTX outpaint graph kept a portrait.
    build: ({ prompt, video, videoUrl, aspect, ratio: asked }) => ({
      prompt: prompt.trim() || "Continue the scene beyond the original frame: same place, light, colours and style, steady camera.",
      type: "video_reframe",
      model: "ray-3.2",
      aspect_ratio: frameOf({ prompt, aspect, ratio: asked }),
      source: { data: video ?? "", media_type: videoUrl?.slice(5, videoUrl.indexOf(";")) || "video/mp4" },
      video: { resolution: "720p" },
    }),
  },
  {
    tool: "vid-levres", geste: "outil-vid-levres", model: "kling/videos-lip-sync", delivery: "queue",
    credits: KLING_LIPSYNC_CREDITS, high: KLING_LIPSYNC_CREDITS,
    // audio2video: video_url plus audio_url. One run, not a per-second rate.
    build: ({ videoUrl, audioUrl }) => ({
      input: {
        mode: "audio2video",
        video_url: videoUrl ?? "",
        audio_url: audioUrl ?? "",
        audio_type: "url",
      },
    }),
  },
  {
    tool: "vid-levres-sync", geste: "outil-vid-levres-sync", model: "synclabs/sync-3", delivery: "queue",
    credits: round2(SYNC3_PER_SECOND * 5), high: round2(SYNC3_PER_SECOND * 5),
    // Quality option. Schema requires input[].url. Price is per output second.
    build: ({ videoUrl, audioUrl }) => ({
      input: [
        { type: "video", url: videoUrl ?? "" },
        { type: "audio", url: audioUrl ?? "" },
      ],
      options: { sync_mode: "bounce" },
    }),
  },
  {
    tool: "son-voix", geste: "mont-voix", model: "elevenlabs/eleven_v4", delivery: "sync",
    credits: VOICE_PER_THOUSAND, high: round2(VOICE_PER_THOUSAND * 1.5),
    // One Text-to-Dialogue turn. The GPU graph stays ElevenLabsTextToSpeech on eleven_v4.
    build: ({ prompt, voiceId, seed }) => corpsVoix(prompt, { voiceId, seed }),
  },
  {
    tool: "son-dialogue", geste: "outil-son-dialogue", model: "elevenlabs/eleven_v4", delivery: "sync",
    credits: VOICE_PER_THOUSAND, high: round2(VOICE_PER_THOUSAND * 1.5),
    build: ({ prompt, voices, seed }) => corpsDialogue(prompt, { voices, seed }),
  },
  {
    // The voice layers use eleven_v4 and the beds use eleven_sfx_v2. This route
    // only prices the sum and keeps the card on the credits list. The studio
    // sends one call per layer; it never posts this build.
    tool: "son-foule", geste: "outil-son-foule", model: "elevenlabs/eleven_v4", delivery: "sync",
    credits: 9.54, high: 14.31,
    build: ({ prompt, seconds, crowdVoices }) => {
      const priced = devisFoule({ shout: prompt, voices: crowdVoices, seconds });
      return { layers: priced.voices.length + 3, duration_seconds: priced.seconds };
    },
  },
  {
    tool: "son-bruitage", geste: "mont-effet", model: "elevenlabs/eleven_sfx_v2", delivery: "sync",
    credits: 2.46, high: 4,
    build: ({ prompt, seconds }) => ({ text: prompt, duration_seconds: seconds === 10 ? 10 : 5 }),
  },
  {
    tool: "ret-relight", geste: "outil-ret-relight", model: "bria/image-edit-relight", delivery: "queue",
    credits: BRIA_EDIT_CREDITS, high: BRIA_EDIT_CREDITS,
    build: relightBody,
  },
  {
    tool: "ret-effacer-texte", geste: "outil-ret-effacer-texte", model: "bria/image-edit-erase-by-text", delivery: "queue",
    credits: BRIA_EDIT_CREDITS, high: BRIA_EDIT_CREDITS,
    build: eraseBody,
  },
  {
    tool: "dec-fond", geste: "outil-dec-fond", model: "bria/image-edit-replace-background", delivery: "queue",
    credits: BRIA_EDIT_CREDITS, high: BRIA_EDIT_CREDITS,
    build: replaceBackgroundBody,
  },
  {
    tool: "ret-remplir", geste: "outil-ret-remplir", model: "bria/image-edit-gen-fill", delivery: "queue",
    credits: FILL_CREDITS, high: FILL_CREDITS,
    build: fillBody,
  },
  {
    tool: "dec-structure", geste: "outil-dec-structure", model: "stability/control-structure", delivery: "queue",
    credits: STRUCTURE_CREDITS, high: STRUCTURE_CREDITS,
    build: structureBody,
  },
  {
    tool: "vid-continuer", geste: "outil-vid-continuer", model: "luma_2/ray-3.2", delivery: "queue",
    credits: extendQuote(false).credits, high: extendQuote(false).credits,
    build: extendBody,
  },
  {
    tool: "vid-avatar", geste: "outil-vid-avatar", model: "kling/videos-avatar-image2video", delivery: "queue",
    credits: AVATAR_MIN_CREDITS, high: AVATAR_MIN_CREDITS,
    build: avatarBody,
  },
  {
    tool: "ret-effacer-masque", geste: "outil-ret-effacer-masque", model: "bria/image-edit-erase", delivery: "queue",
    credits: ERASE_MASK_CREDITS, high: ERASE_MASK_CREDITS,
    build: eraseMaskBody,
  },
  {
    tool: "ret-ajouter", geste: "outil-ret-ajouter", model: "bria/image-edit-add-object-by-text", delivery: "queue",
    credits: BRIA_OBJECT_CREDITS, high: BRIA_OBJECT_CREDITS,
    build: addObjectBody,
  },
  {
    tool: "ret-remplacer-objet", geste: "outil-ret-remplacer-objet", model: "bria/image-edit-replace-object-by-text", delivery: "queue",
    credits: BRIA_OBJECT_CREDITS, high: BRIA_OBJECT_CREDITS,
    build: replaceObjectBody,
  },
  {
    tool: "ret-recolorier", geste: "outil-ret-recolorier", model: "stability/edit-search-and-recolor", delivery: "queue",
    credits: STABILITY_CONTROL_CREDITS, high: STABILITY_CONTROL_CREDITS,
    build: recolorBody,
  },
  {
    tool: "ret-restaurer", geste: "outil-ret-restaurer", model: "bria/image-edit-restore", delivery: "queue",
    credits: BRIA_OBJECT_CREDITS, high: BRIA_OBJECT_CREDITS,
    build: restoreBody,
  },
  {
    tool: "cast-essayage", geste: "outil-cast-essayage", model: "bria/image-edit-product-virtual-tryon", delivery: "queue",
    credits: BRIA_OBJECT_CREDITS, high: BRIA_OBJECT_CREDITS,
    build: tryOnBody,
  },
  {
    tool: "dec-croquis", geste: "outil-dec-croquis", model: "stability/control-sketch", delivery: "queue",
    credits: STABILITY_CONTROL_CREDITS, high: STABILITY_CONTROL_CREDITS,
    build: sketchBody,
  },
  {
    tool: "dec-style", geste: "outil-dec-style", model: "stability/control-style", delivery: "queue",
    credits: STABILITY_CONTROL_CREDITS, high: STABILITY_CONTROL_CREDITS,
    build: styleBody,
  },
  {
    tool: "dec-transfert", geste: "outil-dec-transfert", model: "stability/control-style-transfer", delivery: "queue",
    credits: STYLE_TRANSFER_CREDITS, high: STYLE_TRANSFER_CREDITS,
    build: styleTransferBody,
  },
  {
    tool: "mont-titre", geste: "outil-mont-titre", model: "recraft/recraftv4_1_vector", delivery: "queue",
    credits: VECTOR_CREDITS, high: VECTOR_CREDITS,
    build: vectorTitleBody,
  },
  {
    tool: "vid-omni", geste: "outil-vid-omni", model: "kling/kling-v3-omni", delivery: "queue",
    credits: OMNI_CREDITS, high: OMNI_CREDITS,
    build: omniBody,
  },
  {
    tool: "vid-effacer-video", geste: "outil-vid-effacer-video", model: "bria/video-edit-erase", delivery: "queue",
    credits: VIDEO_ERASE_PER_SECOND, high: VIDEO_ERASE_PER_SECOND,
    build: videoEraseBody,
  },
  {
    tool: "vid-fond-video", geste: "outil-vid-fond-video", model: "bria/video-edit-remove-background", delivery: "queue",
    credits: VIDEO_BG_PER_SECOND, high: VIDEO_BG_PER_SECOND,
    build: videoRemoveBgBody,
  },
  {
    tool: "vid-vert", geste: "outil-vid-vert", model: "bria/video-edit-green-screen", delivery: "queue",
    credits: VIDEO_BG_PER_SECOND, high: VIDEO_BG_PER_SECOND,
    build: videoGreenBody,
  },
  {
    tool: "vid-fond-remplacer", geste: "outil-vid-fond-remplacer", model: "bria/video-edit-replace-background", delivery: "queue",
    credits: VIDEO_BG_PER_SECOND, high: VIDEO_BG_PER_SECOND,
    build: videoReplaceBgBody,
  },
  {
    tool: "3d-point", geste: "outil-3d-point", model: "stability/stable-point-aware-3d", delivery: "queue",
    credits: SPA3D_CREDITS, high: SPA3D_CREDITS,
    build: spa3dBody,
  },
  {
    // Visitor card on Make a video. Same Seedance model as vid-seedance. The shown price is seedanceBlockoutQuote.
    tool: "vid-blockout", geste: "vid-blockout", model: BLOCKOUT_MODEL, delivery: "queue",
    credits: seedanceBlockoutQuote({ outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" })!.shown,
    high: seedanceBlockoutQuote({ outputSeconds: 5, referenceSeconds: 5, resolution: "720p", ratio: "16:9" })!.ceiling,
    build: blockoutBody,
  },
  {
    // Not a visitor card. Uttu describes a still with this model. The relay allow-list reads creditModels().
    tool: "uttu-decrire", geste: "uttu-decrire", model: DESCRIBE_MODEL, delivery: "sync",
    credits: DESCRIBE_CREDITS, high: DESCRIBE_HIGH,
    build: (input) => describeStillBody(input.image ?? "", input.mime),
  },
];

/** Quick image: synchronous GPT Image 2. Luma photon-flash-1 is not on this path. */
export function quickImageFallback(): CreditRoute | null {
  return creditRoute("img-klein");
}

const BY_TOOL = new Map(ROUTES.map(route => [route.tool, route]));
const BY_GESTE = new Map(ROUTES.map(route => [route.geste, route]));

export function creditRoute(id: string): CreditRoute | null {
  return BY_TOOL.get(id) ?? BY_GESTE.get(id) ?? null;
}

/** The LTX outpaint graph stays portrait. Lip sync (Kling, and Sync 3 as the quality option) runs on Router even when the GPU queue is on. */
const ROUTER_EVEN_ON_GPU = new Set(["prod-seedream", "outil-prod-seedream", "color-seedream", "outil-color-seedream", "sheet-seedream", "outil-sheet-seedream", "thumb-seedream", "outil-thumb-seedream", "vid-recadrer", "vid-levres", "vid-levres-sync", "prise-elargir", "outil-vid-levres", "outil-vid-levres-sync"]);

export function routeForRun(id: string, gpu: boolean): CreditRoute | null {
  const route = creditRoute(id);
  if (!route) return null;
  if (!gpu || ROUTER_EVEN_ON_GPU.has(id) || ROUTER_EVEN_ON_GPU.has(route.tool) || ROUTER_EVEN_ON_GPU.has(route.geste)) return route;
  return null;
}

/** Every credits-only route, for the import workshop (B10) to find tools of the same media. */
export function creditRoutes(): readonly CreditRoute[] {
  return ROUTES;
}

export function creditModels(): readonly string[] {
  return [...new Set(ROUTES.map(route => route.model))];
}

export function creditsGeste(gesteId: string): boolean {
  return BY_GESTE.has(gesteId);
}

/** Quote for the text and length the visitor has typed. Falls back to the route's typical figure. */
/** Seedream 5.5 edit: 6.03 for the still, plus 2.41 for every input image. One image stays 8.44. */
export function seedreamEditCredits(images = 1): { credits: number; high: number } {
  const count = Math.max(1, Math.round(images));
  const credits = round2(SEEDREAM_STILL + SEEDREAM_PER_IMAGE * count);
  return { credits, high: round2(credits * 12.97 / 8.44) };
}

export function creditQuote(toolId: string, options: { prompt?: string; seconds?: number; sourceHeight?: number; images?: number; luma?: boolean; referenceSeconds?: number; resolution?: string; ratio?: string; invoices?: readonly CostRecord[]; crowdVoices?: number } = {}): { credits: number; high: number } | null {
  const route = BY_TOOL.get(toolId) ?? BY_GESTE.get(toolId);
  if (!route) return null;
  if (route.tool === "son-foule") {
    const priced = devisFoule({ shout: options.prompt ?? "", voices: options.crowdVoices, seconds: options.seconds });
    return { credits: priced.total, high: priced.high };
  }
  // A blockout always sends a guide. Until that guide is measured, quote a guide of the output length
  // (the with-video rate). No output length: nothing to show. Sending still requires the real guide.
  if (route.tool === "vid-blockout") {
    if (!(options.seconds && options.seconds > 0)) return null;
    const referenceSeconds = options.referenceSeconds && options.referenceSeconds > 0 ? options.referenceSeconds : options.seconds;
    const priced = honestQuote(null, {
      model: route.model,
      outputSeconds: options.seconds,
      referenceSeconds,
      resolution: options.resolution ?? "720p",
      ratio: options.ratio ?? "16:9",
      imageCount: options.images ?? 0,
    }, options.invoices ?? []);
    if (!priced || priced.stale) return null;
    return { credits: priced.displayed, high: priced.ceiling };
  }
  if (route.tool === "vid-continuer") return extendQuote(options.luma === true);
  if (route.tool === "vid-avatar") return avatarQuote(options.seconds);
  const chars = (options.prompt ?? "").trim().length;
  if (route.tool === "ret-modifier") return seedreamEditCredits(options.images ?? 1);
  if (route.tool === "prod-seedream") return seedreamEditCredits(2);
  if (route.tool in SEEDREAM_JOBS) return seedreamEditCredits(1);
  if (route.model === "elevenlabs/eleven_v4") {
    // 24.14 credits per 1 000 characters of the text actually sent (tags included).
    const spoken = route.tool === "son-dialogue" ? texteDialogue(options.prompt ?? "") : texteVoix(options.prompt ?? "");
    if (!spoken) {
      // No line yet: voice-over shows the per-1 000 rate. Dialogue keeps its measured card.
      if (route.tool !== "son-voix") return null;
      return { credits: VOICE_PER_THOUSAND, high: round2(VOICE_PER_THOUSAND * 1.5) };
    }
    const credits = Math.max(0.01, round2(VOICE_PER_THOUSAND * spoken.length / 1000));
    return { credits, high: round2(credits * 1.5) };
  }
  if (!chars && route.model === "elevenlabs/eleven_sfx_v2") {
    return { credits: route.credits, high: route.high };
  }
  if (route.model === "elevenlabs/eleven_sfx_v2") {
    const seconds = options.seconds && options.seconds > 0 ? options.seconds : 5;
    const credits = round2(29.54 * seconds / 60);
    return { credits, high: round2(credits * 1.5) };
  }
  if (route.model === "wavespeed/flashvsr" || route.model === "bfl/video-edit-v1") {
    const seconds = options.seconds && options.seconds > 0 ? options.seconds : 5;
    if (route.model === "bfl/video-edit-v1") {
      const guide = options.referenceSeconds && options.referenceSeconds > 0 ? options.referenceSeconds : seconds;
      // The source clip is what BFL bills. A guide that is not the output length uses that length.
      if (guide !== seconds) {
        const priced = honestQuote(null, { model: route.model, outputSeconds: seconds, referenceSeconds: guide }, options.invoices ?? []);
        if (!priced || priced.stale) return null;
        return { credits: priced.displayed, high: priced.ceiling };
      }
      const credits = round2(9.05 * seconds);
      return { credits, high: round2(credits * 1.5) };
    }
    const step = finishVideoTarget(options.sourceHeight);
    const factor = step === "4k" ? 8 : step === "2k" ? 4 : 2;
    const credits = round2(2.532 * factor * seconds);
    return { credits, high: round2(credits * 1.5) };
  }
  if (isPerSecondVideo(route.tool)) return videoSecondsQuote(route.tool, options.seconds);
  // Seedance reference video: the guide is not the output, and 1080p / 4k are not a 720p area scale.
  if (route.model.includes("seedance") && options.referenceSeconds && options.referenceSeconds > 0 && options.seconds && options.seconds > 0) {
    const priced = honestQuote(null, {
      model: route.model,
      outputSeconds: options.seconds,
      referenceSeconds: options.referenceSeconds,
      resolution: options.resolution ?? "720p",
      ratio: options.ratio ?? "16:9",
      imageCount: options.images ?? 0,
    }, options.invoices ?? []);
    if (!priced || priced.stale) return null;
    return { credits: priced.displayed, high: priced.ceiling };
  }
  if (route.model === "synclabs/sync-3" || route.model === "luma_2/ray-3.2") {
    // No duration yet: the card waits, so a 5 s guess cannot be confirmed against a longer bill.
    if (!(options.seconds && options.seconds > 0)) return null;
    const perSecond = route.model === "synclabs/sync-3" ? SYNC3_PER_SECOND : REFRAME_PER_SECOND;
    const credits = round2(perSecond * options.seconds);
    return { credits, high: credits };
  }
  return { credits: route.credits, high: route.high };
}

function seasonOf(prompt: string): "spring" | "summer" | "autumn" | "winter" {
  const text = prompt.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  if (/printemps|spring|fruhling|primavera/.test(text)) return "spring";
  if (/\bete\b|summer|sommer|verano/.test(text)) return "summer";
  if (/automne|autumn|fall|herbst|otono/.test(text)) return "autumn";
  return "winter";
}
