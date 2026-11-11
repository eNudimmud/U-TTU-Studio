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
  /** Seedream 5.5 RGBA output. Requires png, refused with jpeg. */
  transparent?: boolean;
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

/** Published Router list: Sync 3 is $0.19019/s → 40.1301 credits/s. A 5 s clip is 200.65; 278 was a longer clip at this same rate. */
export const SYNC3_PER_SECOND = 40.1301;
/** Luma Ray 3.2 video reframe, 720p: $0.12/s → 25.32 credits/s. https://docs.comfy.org/development/comfy-router/pricing */
export const REFRAME_PER_SECOND = 25.32;
const FRAME = new Set(["16:9", "9:16", "1:1", "4:3", "21:9"]);

function frameOf(input: RouterFiles): string {
  return input.ratio && FRAME.has(input.ratio) ? input.ratio : ratio(input.aspect);
}

const ROUTES: readonly CreditRoute[] = [
  {
    tool: "img-klein", geste: "outil-img-klein", model: "openai/gpt-image-2", delivery: "sync",
    credits: 1.5, high: 1.5,
    // Live balance drop on quality low, 1024²: about 0.72 cents, ≈ 1.5 credits. Not the pricing-page 0.57.
    build: ({ prompt }) => ({ prompt, quality: "low", size: "1024x1024" }),
  },
  {
    tool: "img-luma", geste: "outil-img-luma", model: "luma/photon-flash-1", delivery: "queue",
    credits: 1.19, high: 1.19,
    // Submit estimate block, 11 Nov 2026: amount 0.00563 USD, credits 1.19. The page's 0.57 was not credits.
    build: ({ prompt, aspect }) => ({ prompt, aspect_ratio: ratio(aspect) }),
  },
  {
    tool: "img-qwen", geste: "outil-img-qwen", model: "qwen/qwen-image-3.0", delivery: "queue",
    credits: 9.05, high: 12.07,
    build: ({ prompt }) => ({ input: { messages: [{ role: "user", content: [{ text: prompt }] }] } }),
  },
  {
    tool: "img-flux3", geste: "outil-img-flux3", model: "bfl/flux-3-image", delivery: "queue",
    credits: 14.48, high: 21.12,
    build: ({ prompt, aspect }) => ({ prompt, aspect_ratio: ratio(aspect), resolution: "1k", grounding: false }),
  },
  {
    tool: "img-ideogram", geste: "outil-img-ideogram", model: "ideogram/ideogram-4-5", delivery: "queue",
    credits: 9.05, high: 18.1,
    build: ({ prompt, aspect }) => ({ prompt, quality: "low", size: aspect === "vertical" ? "1024x1536" : "1536x1024" }),
  },
  {
    tool: "img-gpt", geste: "outil-img-gpt", model: "openai/gpt-image-2", delivery: "queue",
    credits: 1.26, high: 2.11,
    build: ({ prompt, aspect }) => ({ prompt, quality: "low", size: aspect === "vertical" ? "1024x1536" : "1536x1024" }),
  },
  {
    tool: "img-seedream", geste: "outil-img-seedream", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    credits: 6.03, high: 10.56,
    // Published list: about 6.03 credits at 1.5K, 10.56 at 2K. A submit estimate.credits replaces this.
    build: ({ prompt, transparent }) => ({
      prompt,
      size: "1.5K",
      response_format: "b64_json",
      output_format: "png",
      watermark: false,
      background: transparent ? "transparent" : "opaque",
    }),
  },
  {
    tool: "img-nano", geste: "outil-img-nano", model: "vertexai/gemini-nano-banana-2.1", delivery: "queue",
    credits: 12, high: 18,
    build: ({ prompt, aspect }) => ({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio(aspect) } },
    }),
  },
  {
    tool: "ret-modifier", geste: "suite-modifier", model: "byteplus/seedream-5-5-261028", delivery: "queue",
    credits: 8.44, high: 12.97,
    // 1.5K (6.03) plus one input image (2.41). Seedream 5.5 edits while keeping the rest of the frame.
    build: ({ prompt, image }) => ({
      prompt,
      image: `data:image/png;base64,${image ?? ""}`,
      size: "1.5K",
      response_format: "b64_json",
      output_format: "png",
      watermark: false,
    }),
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
    build: ({ prompt, aspect }) => ({ input: { prompt, aspect_ratio: ratio(aspect), draft: true, duration: 5, resolution: "720p" } }),
  },
  {
    tool: "vid-veo", geste: "outil-vid-veo", model: "veo/veo-3.1-lite-generate-001", delivery: "queue",
    credits: 25.32, high: 42.2,
    build: ({ prompt }) => ({ instances: [{ prompt }], parameters: { durationSeconds: 4, generateAudio: false, sampleCount: 1 } }),
  },
  {
    tool: "dec-saison", geste: "outil-dec-saison", model: "bria/image-edit-reseason", delivery: "queue",
    credits: 12.07, high: 12.07,
    build: ({ prompt, image }) => ({ image, season: seasonOf(prompt) }),
  },
  {
    tool: "vid-restyle", geste: "outil-vid-restyle", model: "bfl/video-edit-v1", delivery: "queue",
    credits: 45.25, high: 67.88,
    build: ({ prompt, video }) => ({ prompt, video }),
  },
  {
    tool: "vid-kling", geste: "outil-vid-kling", model: "kling/kling-v3", delivery: "queue",
    credits: 101.3, high: 133.15,
    build: ({ prompt, image, aspect }) => ({
      prompt, aspect_ratio: ratio(aspect), duration: "5", mode: "std", sound: "off",
      ...(image ? { image } : {}),
    }),
  },
  {
    tool: "vid-seedance", geste: "outil-vid-seedance", model: "byteplus/dreamina-seedance-2-5-260628", delivery: "queue",
    credits: 349, high: 524,
    build: ({ prompt, image, aspect }) => ({
      content: [
        { type: "text", text: prompt },
        ...(image ? [{ type: "image_url", role: "first_frame", image_url: { url: `data:image/png;base64,${image}` } }] : []),
      ],
      duration: 5, resolution: "720p", ratio: ratio(aspect), generate_audio: false,
    }),
  },
  {
    tool: "vid-wan", geste: "outil-vid-wan", model: "wan/wan2.7-i2v", delivery: "queue",
    credits: 105.5, high: 158.25,
    build: ({ prompt, image, aspect }) => ({
      input: { prompt, ...(image ? { img_url: image } : {}) },
      parameters: { duration: 5, resolution: "720P", ratio: ratio(aspect), watermark: false },
    }),
  },
  {
    tool: "vid-h3max", geste: "outil-vid-h3max", model: "minimax/minimax-h3", delivery: "queue",
    credits: 135.8, high: 196.12,
    build: ({ prompt, image, aspect }) => ({
      content: [
        { type: "text", text: prompt },
        ...(image ? [{ type: "image_url", role: "first_frame", image_url: { url: `data:image/png;base64,${image}` } }] : []),
      ],
      duration: 5, resolution: "768P", ratio: ratio(aspect),
    }),
  },
  {
    tool: "vid-finaliser", geste: "suite-finaliser-video", model: "wavespeed/flashvsr", delivery: "queue",
    credits: 12.66, high: 19,
    build: ({ video, seconds }) => ({ video: `data:video/mp4;base64,${video ?? ""}`, duration: Math.max(1, Math.round(seconds ?? 5)), target_resolution: "720p" }),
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
    tool: "vid-levres", geste: "outil-vid-levres", model: "synclabs/sync-3", delivery: "queue",
    credits: round2(SYNC3_PER_SECOND * 5), high: round2(SYNC3_PER_SECOND * 5),
    // Schema requires input[].url. sync_mode bounce is the node default. Price is per output second.
    build: ({ videoUrl, audioUrl }) => ({
      input: [
        { type: "video", url: videoUrl ?? "" },
        { type: "audio", url: audioUrl ?? "" },
      ],
      options: { sync_mode: "bounce" },
    }),
  },
  {
    tool: "son-voix", geste: "mont-voix", model: "heygen/starfish", delivery: "queue",
    credits: 2.26, high: 4,
    // voice_id is the one in the published Router example for this model.
    build: ({ prompt }) => ({ text: prompt.slice(0, 5000), voice_id: "d2f4f24783d04e22ab49ee8fdc3715e0" }),
  },
  {
    tool: "son-dialogue", geste: "outil-son-dialogue", model: "elevenlabs/eleven_v4", delivery: "sync",
    credits: 24.14, high: 36,
    build: ({ prompt }) => ({ inputs: [{ text: prompt, voice_id: "21m00Tcm4TlvDq8ikWAM" }] }),
  },
  {
    tool: "son-musique", geste: "mont-musique", model: "pika/pika-music", delivery: "queue",
    credits: 2.27, high: 4.53,
    build: ({ prompt }) => ({ prompt, duration: 30, mode: "text_to_music" }),
  },
  {
    tool: "son-bruitage", geste: "mont-effet", model: "elevenlabs/eleven_sfx_v2", delivery: "sync",
    credits: 2.46, high: 4,
    build: ({ prompt }) => ({ text: prompt, duration_seconds: 5 }),
  },
];

/** Quick image after Luma answers provider_error: the default GPT Image call. */
export function quickImageFallback(): CreditRoute | null {
  return creditRoute("img-klein");
}

const BY_TOOL = new Map(ROUTES.map(route => [route.tool, route]));
const BY_GESTE = new Map(ROUTES.map(route => [route.geste, route]));

export function creditRoute(id: string): CreditRoute | null {
  return BY_TOOL.get(id) ?? BY_GESTE.get(id) ?? null;
}

/** The LTX outpaint graph stays portrait, and Sync’s partner node billed a flat figure. Both run on Router even when the GPU queue is on. */
const ROUTER_EVEN_ON_GPU = new Set(["vid-recadrer", "vid-levres", "prise-elargir", "outil-vid-levres"]);

export function routeForRun(id: string, gpu: boolean): CreditRoute | null {
  const route = creditRoute(id);
  if (!route) return null;
  if (!gpu || ROUTER_EVEN_ON_GPU.has(id) || ROUTER_EVEN_ON_GPU.has(route.tool) || ROUTER_EVEN_ON_GPU.has(route.geste)) return route;
  return null;
}

export function creditModels(): readonly string[] {
  return [...new Set(ROUTES.map(route => route.model))];
}

export function creditsGeste(gesteId: string): boolean {
  return BY_GESTE.has(gesteId);
}

/** Quote for the text and length the visitor has typed. Falls back to the route's typical figure. */
export function creditQuote(toolId: string, options: { prompt?: string; seconds?: number } = {}): { credits: number; high: number } | null {
  const route = BY_TOOL.get(toolId) ?? BY_GESTE.get(toolId);
  if (!route) return null;
  const chars = (options.prompt ?? "").trim().length;
  if (!chars && (route.model === "heygen/starfish" || route.model === "elevenlabs/eleven_v4" || route.model === "elevenlabs/eleven_sfx_v2")) {
    return { credits: route.credits, high: route.high };
  }
  if (route.model === "heygen/starfish") {
    const credits = Math.max(0.01, round2(2.26 * chars / 1000));
    return { credits, high: round2(credits * 1.5) };
  }
  if (route.model === "elevenlabs/eleven_v4") {
    const credits = Math.max(0.01, round2(24.14 * chars / 1000));
    return { credits, high: round2(credits * 1.5) };
  }
  if (route.model === "elevenlabs/eleven_sfx_v2") {
    const seconds = options.seconds && options.seconds > 0 ? options.seconds : 5;
    const credits = round2(29.54 * seconds / 60);
    return { credits, high: round2(credits * 1.5) };
  }
  if (route.model === "wavespeed/flashvsr" || route.model === "bfl/video-edit-v1") {
    const perSecond = route.model === "wavespeed/flashvsr" ? 2.532 : 9.05;
    const seconds = options.seconds && options.seconds > 0 ? options.seconds : 5;
    const credits = round2(perSecond * seconds);
    return { credits, high: round2(credits * 1.5) };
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
