// A still on the visitor's own Comfy account, through the same client as a take.
// The graph is the template's nodes. Nothing here opens a network by itself.

import { measuredCost } from "../credits.ts";
import { imageOutput, jobStage, RenderError, type JobDetail, type OutputRef, type RenderClient } from "../render/client.ts";
import { CADRE_NANO_TEMPLATE } from "./decor-cadre.ts";
import { DECOR_3D_TEMPLATE, decor3dGraph } from "../render/decor-3d.ts";
import { instantxCadreGraph, INSTANTX_CADRE_TEMPLATE } from "../render/instantx-cadre.ts";
import { KLEIN_BASE_CFG, KLEIN_REFS_MAX, kleinNodes, type KleinAspect } from "../render/klein-graph.ts";
import { imageVide } from "../render/blank.ts";
import { noeudSortie } from "../render/sortie.ts";
import { QWEN_EDIT, QWEN_TEXT, qwenImageGraph } from "../render/qwen-image.ts";
import { kreaStillGraph } from "../look/krea-graph.ts";
import type { ApiGraph } from "../render/take-graph.ts";
import type { CreationQuote } from "./quotes.ts";
import { CAST_PHOTO_QUOTE, CAST_SHEET_QUOTE, CAST_TEXT_QUOTE, DECOR_PHOTO_QUOTE, DECOR_TEXT_QUOTE } from "./quotes.ts";

/** `cadre-decor`: the kept 3D view as structure, the place photos as style (decor-3d.ts). */
export type StillKind = "texte-cast" | "texte-decor" | "photo-decor" | "photo-cast" | "planche" | "cadre-decor";

/** Which graph family builds the still. Read from the gesture's template. */
export type StillEngine = "klein" | "flux3" | "nano" | "instantx" | "decor3d";

export function stillEngine(template: string | undefined): StillEngine {
  if (!template || template.startsWith("image_flux3_klein")) return "klein";
  if (template === DECOR_3D_TEMPLATE) return "decor3d";
  if (template === INSTANTX_CADRE_TEMPLATE || template.includes("instantx_controlnet")) return "instantx";
  if (template.startsWith("api_bfl_flux3")) return "flux3";
  if (template.startsWith("api_nano_banana") || template === "templates-character_sheet" || template === CADRE_NANO_TEMPLATE) return "nano";
  return "klein";
}

export type CadreStillLayout = "structure-style" | "depth-style" | "depth-control" | "frame-first" | "photo-lines";

export interface StillRunInput {
  kind: StillKind;
  /** The gesture template. FLUX 3 Klein when absent. */
  template?: string;
  prompt: string;
  pictures: readonly { blob: Blob; name: string }[];
  seed: number;
  clientId: string;
  balanceBefore: number;
  /** Cadre-decor only: structure-style (FLUX depth + Redux) is the live path; depth-control is InstantX. */
  cadreLayout?: CadreStillLayout;
  /** Krea 2 style LoRAs. Empty on a cinema still. */
  loras?: readonly string[];
}

export interface StillRunResult {
  jobId: string;
  image: Blob;
  filename: string;
  balanceBefore: number;
  balanceAfter: number | null;
  costCredits: number | null;
}

export interface StillRunOptions {
  /** Browser decoder by default; injectable for offline tests. True rejects the output. */
  invalidImage?: (image: Blob) => Promise<boolean>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  pollMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const SYSTEM = "You are an expert image-generation engine. You must ALWAYS produce an image. Interpret the text as visual directions. No letters in the image.";

const sleepDefault = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function quoteForKind(kind: StillKind): CreationQuote {
  if (kind === "planche") return CAST_SHEET_QUOTE;
  if (kind === "photo-decor" || kind === "cadre-decor") return DECOR_PHOTO_QUOTE;
  if (kind === "texte-decor") return DECOR_TEXT_QUOTE;
  return CAST_TEXT_QUOTE;
}

function seedOf(seed: number): number {
  return Number.isSafeInteger(seed) && seed >= 0 ? seed : 0;
}

function save(id: string, from: string, prefix: string): ApiGraph[string] {
  return {
    class_type: "SaveImageAdvanced",
    inputs: {
      images: [from, 0],
      filename_prefix: prefix,
      format: "png",
      "format.bit_depth": "8-bit",
      "format.input_color_space": "sRGB",
    },
    _meta: { title: id === "save" ? "Enregistrer" : "Enregistrer la planche" },
  };
}

const SUFFIX: Record<StillKind, string> = {
  "texte-cast": "One fictional person, character sheet: front face, three-quarter, profile, full body. Neutral background. No text.",
  "texte-decor": "Cinema still, 16:9, empty of people. No text.",
  "photo-cast": "The same fictional person as the reference images. Keep the face. No text.",
  "photo-decor": "Cinema still, 16:9, the same place as the reference image, empty of people. No text.",
  planche: "",
  // The whole instruction is in the visitor prompt (cadrePrompt): nothing to add.
  "cadre-decor": "",
};

function aspectOf(kind: StillKind): KleinAspect {
  return kind === "texte-decor" || kind === "photo-decor" || kind === "cadre-decor" ? "16:9" : "3:4";
}

function needsPhoto(kind: StillKind, images: readonly string[]): void {
  if (kind === "cadre-decor") {
    // The frame alone is enough: the place goes in the prompt, photos are optional.
    if (!images[0]) throw new Error("Le décor part d’un cadre 3D gardé.");
    return;
  }
  if (kind === "texte-cast" || kind === "texte-decor" || images[0]) return;
  throw new Error(kind === "photo-decor" ? "Le décor part d’une photo." : kind === "planche" ? "La planche part d’une photo." : "Le personnage part d’une photo.");
}

function loads(graph: ApiGraph, images: readonly string[], max: number): [string, number][] {
  return images.slice(0, max).map((image, index) => {
    const id = index === 0 ? "load" : `load${index + 1}`;
    graph[id] = { class_type: "LoadImage", inputs: { image }, _meta: { title: `Photo ${index + 1}` } };
    return [id, 0];
  });
}

/** FLUX 3 Image Klein (open weights). Edits take up to four references. */
function kleinStill(input: { kind: StillKind; prompt: string; images: readonly string[]; seed: number; cadreLayout?: CadreStillLayout }): ApiGraph {
  const kind = input.kind === "planche" ? "photo-cast" : input.kind;
  needsPhoto(input.kind, input.images);
  const graph: ApiGraph = {};
  const refs = kind === "texte-cast" || kind === "texte-decor" ? [] : loads(graph, input.images, KLEIN_REFS_MAX);
  if (kind === "cadre-decor") {
    if (input.cadreLayout === "photo-lines") {
      graph.load._meta = { title: "Photo du lieu (style)" };
      if (refs[1]) graph[refs[1][0]]._meta = { title: "Cadre 3D (lignes / structure)" };
      refs.slice(2).forEach(([id], index) => { graph[id]._meta = { title: `Photo du lieu ${index + 2}` }; });
    } else {
      graph.load._meta = { title: "Cadre 3D (base fixe)" };
      refs.slice(1).forEach(([id], index) => { graph[id]._meta = { title: `Photo du lieu ${index + 1}` }; });
    }
  }
  const sheet = input.kind === "planche" ? "Turnaround of this fictional person: front, three-quarter, profile, back, full body, side by side. Plain background. No text." : SUFFIX[kind];
  // Place edits (décor photo, change the time) need the base model's guidance: at cfg 1 the
  // 27.10 « Changer l'heure » runs melted into colour mush (ca924213, fa472751); at cfg 3.5 the
  // same job keeps the street (42214421). Face edits stay at cfg 1: at cfg 3.5 the same CAST job
  // dropped the hood, braids and costume of the reference (a284d608 against f704495a).
  const cfg = kind === "photo-decor" ? KLEIN_BASE_CFG : undefined;
  Object.assign(graph, kleinNodes({ prefix: "klein_", prompt: sheet ? `${input.prompt}\n\n${sheet}` : input.prompt, seed: input.seed, aspect: aspectOf(kind), images: refs, cfg }));
  graph.save = save(input.kind === "planche" ? "planche" : "save", "klein_decode", input.kind === "planche" ? "uttu-planche" : "uttu-still");
  return graph;
}

/** Nano Banana 2.1 on the kept colour view. Photos follow, in the same order. No provider field. */
function nanoCadre(input: { prompt: string; images: readonly string[]; seed: number }): ApiGraph {
  const graph: ApiGraph = {};
  const images: Record<string, [string, number]> = {};
  input.images.slice(0, 4).forEach((name, index) => {
    const id = index === 0 ? "load" : `load${index + 1}`;
    graph[id] = { class_type: "LoadImage", inputs: { image: name }, _meta: { title: index === 0 ? "Vue 3D" : `Photo du lieu ${index}` } };
    images[`model.images.image_${index + 1}`] = [id, 0];
  });
  graph.still = {
    class_type: "GeminiNanoBanana2V2",
    inputs: {
      prompt: input.prompt,
      model: "Gemini Nano Banana 2.1",
      "model.aspect_ratio": "16:9",
      "model.resolution": "1K",
      "model.thinking_level": "MEDIUM",
      ...images,
      seed: input.seed,
      response_modalities: "IMAGE",
      system_prompt: SYSTEM,
      temperature: 1,
      top_p: 0.95,
    },
    _meta: { title: "Nano Banana 2.1" },
  };
  // Same final node id as the former depth graph, so a finished job is read from that output.
  graph.r0_save = save("save", "still", "uttu-still");
  return graph;
}

/** FLUX 3 Image (partner node). Up to ten references; the studio sends five. */
function flux3Still(input: { kind: StillKind; prompt: string; images: readonly string[]; seed: number }): ApiGraph {
  needsPhoto(input.kind, input.images);
  const graph: ApiGraph = {};
  const refs = loads(graph, input.images, 5);
  const images: Record<string, [string, number]> = {};
  refs.forEach((link, index) => { images[`images.image_${index + 1}`] = link; });
  const node = (prompt: string, seed: number, aspect: string) => ({
    class_type: "Flux3ImageNode",
    inputs: { prompt, aspect_ratio: aspect, resolution: "1K", grounding: false, safety_tolerance: 2, seed, ...images },
  });
  if (input.kind === "planche") {
    graph.close = { ...node(`${input.prompt}\n\nClose-up turnaround of this fictional person from image 1: front, three-quarter, profile. Plain background. No text.`, input.seed, "9:16"), _meta: { title: "Visage" } };
    graph.body = { ...node(`${input.prompt}\n\nFull-body turnaround of this fictional person from image 1: front, three-quarter, profile, back. Plain background. No text.`, input.seed + 1, "16:9"), _meta: { title: "Corps" } };
    graph.stitch = {
      class_type: "ImageStitch",
      inputs: { image1: ["close", 0], image2: ["body", 0], direction: "right", match_image_size: true, spacing_width: 0, spacing_color: "white" },
      _meta: { title: "Planche" },
    };
    graph.save = save("planche", "stitch", "uttu-planche");
    return graph;
  }
  graph.still = { ...node(`${input.prompt}\n\n${SUFFIX[input.kind]}`, input.seed, aspectOf(input.kind)), _meta: { title: "FLUX 3 Image" } };
  graph.save = save("save", "still", "uttu-still");
  return graph;
}

/** The API graph for one template. `images` are already uploaded input names. */
export function stillGraph(input: { kind: StillKind; prompt: string; images: readonly string[]; seed: number; template?: string; cadreLayout?: CadreStillLayout; loras?: readonly string[] }): ApiGraph {
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("Le texte est vide.");
  const seed = seedOf(input.seed);
  if (input.template?.startsWith("image_krea2")) return kreaStillGraph({ prompt, seed, loras: input.loras ?? ["krea2_style_reference"] });
  if (input.template === QWEN_EDIT || input.template === QWEN_TEXT) {
    return qwenImageGraph({ prompt, images: input.images, seed, edit: input.template === QWEN_EDIT });
  }
  const engine = stillEngine(input.template);
  if (input.kind === "cadre-decor") {
    needsPhoto("cadre-decor", input.images);
    // Former path, kept for « depth-control » receipts: InstantX on the frame alone.
    if (engine === "instantx" || input.cadreLayout === "depth-control") return instantxCadreGraph({ image: input.images[0]!, prompt, seed });
    if (engine === "nano") return nanoCadre({ prompt, images: input.images, seed });
    if (engine !== "decor3d" && input.template && engine !== "klein") {
      throw new Error("Le décor depuis un cadre passe par la structure 3D (FLUX depth).");
    }
    // The 3D view drives the geometry (depth); the photos only go to the style input (Redux).
    // depth-style: images[0] is the engine's exact depth, so Lotus is not loaded at all.
    if (input.cadreLayout === "depth-style") return decor3dGraph([{ depth: input.images[0]!, photos: input.images.slice(1), prompt, seed }]);
    return decor3dGraph([{ view: input.images[0]!, photos: input.images.slice(1), prompt, seed }]);
  }
  if (engine === "klein") return kleinStill({ ...input, prompt, seed });
  if (engine === "flux3") return flux3Still({ ...input, prompt, seed });
  if (input.kind === "planche") {
    const image = input.images[0];
    if (!image) throw new Error("La planche part d’une photo.");
    return {
      load: { class_type: "LoadImage", inputs: { image }, _meta: { title: "Photo" } },
      close: {
        class_type: "GeminiImage2Node",
        inputs: {
          prompt: `${prompt}\n\nClose-up turnaround of this fictional person: front, three-quarter, profile. Plain background. No text.`,
          model: "gemini-3-pro-image-preview",
          seed,
          aspect_ratio: "9:16",
          resolution: "2K",
          response_modalities: "IMAGE",
          images: ["load", 0],
          system_prompt: SYSTEM,
        },
        _meta: { title: "Visage" },
      },
      body: {
        class_type: "GeminiImage2Node",
        inputs: {
          prompt: `${prompt}\n\nFull-body turnaround of this fictional person: front, three-quarter, profile, back. Plain background. No text.`,
          model: "gemini-3-pro-image-preview",
          seed: seed + 1,
          aspect_ratio: "16:9",
          resolution: "2K",
          response_modalities: "IMAGE",
          images: ["load", 0],
          system_prompt: SYSTEM,
        },
        _meta: { title: "Corps" },
      },
      stitch: {
        class_type: "ImageStitch",
        inputs: { image1: ["close", 0], image2: ["body", 0], direction: "right", match_image_size: true, spacing_width: 0, spacing_color: "white" },
        _meta: { title: "Planche" },
      },
      save: save("planche", "stitch", "uttu-planche"),
    };
  }
  if (input.kind === "photo-cast" || input.kind === "photo-decor") {
    const image = input.images[0];
    if (!image) throw new Error(input.kind === "photo-cast" ? "Le personnage part d’une photo." : "Le décor part d’une photo.");
    const place = input.kind === "photo-decor";
    const graph: ApiGraph = {
      load: { class_type: "LoadImage", inputs: { image }, _meta: { title: place ? "Photo du lieu" : "Photo" } },
    };
    const images: Record<string, [string, number]> = { "model.images.image_1": ["load", 0] };
    input.images.slice(1, 3).forEach((name, index) => {
      const id = `load${index + 2}`;
      graph[id] = { class_type: "LoadImage", inputs: { image: name }, _meta: { title: `Photo ${index + 2}` } };
      images[`model.images.image_${index + 2}`] = [id, 0];
    });
    graph.still = {
      class_type: "GeminiNanoBanana2V2",
      inputs: {
        prompt: place
          ? `${prompt}\n\nCinema still, 16:9, the same place, empty of people. No text.`
          : `${prompt}\n\nThe same fictional person as the photos. Keep the face. No text.`,
        model: "Gemini Nano Banana 2.1",
        "model.aspect_ratio": place ? "16:9" : "3:4",
        "model.resolution": "1K",
        "model.thinking_level": "MEDIUM",
        ...images,
        seed,
        response_modalities: "IMAGE",
        system_prompt: SYSTEM,
        temperature: 1,
        top_p: 0.95,
      },
      _meta: { title: place ? "Décor" : "Personnage" },
    };
    graph.save = save("save", "still", "uttu-still");
    return graph;
  }
  const place = input.kind === "texte-decor";
  return {
    still: {
      class_type: "GeminiNanoBanana2V2",
      inputs: {
        prompt: place
          ? `${prompt}\n\nCinema still, 16:9, empty of people. No text.`
          : `${prompt}\n\nOne fictional person, character sheet: front face, three-quarter, profile, full body. Neutral background. No text.`,
        model: "Gemini Nano Banana 2.1",
        "model.aspect_ratio": place ? "16:9" : "3:4",
        "model.resolution": "1K",
        "model.thinking_level": "MEDIUM",
        seed,
        response_modalities: "IMAGE",
        system_prompt: SYSTEM,
        temperature: 1,
        top_p: 0.95,
      },
      _meta: { title: place ? "Décor" : "Personnage" },
    },
    save: save("save", "still", "uttu-still"),
  };
}

/** Only the declared final save output. */
export function stillOutput(outputs: JobDetail["outputs"], outputNode?: string): OutputRef | null {
  // Old CAST receipts used one node named save. Never fall back to the first
  // preview or a loaded reference when the final node is absent.
  const ref = imageOutput(outputs, outputNode ?? "save");
  return ref?.type === "output" ? ref : null;
}

/** Uploads, queues, waits, and reads the cost from two balances. */
export async function runStill(client: RenderClient, input: StillRunInput, options: StillRunOptions = {}): Promise<StillRunResult> {
  const sleep = options.sleep ?? sleepDefault;
  const now = options.now ?? Date.now;
  const pollMs = options.pollMs ?? 3000;
  const timeoutMs = options.timeoutMs ?? 4 * 60 * 1000;
  const names: string[] = [];
  for (const picture of input.pictures) {
    if (options.signal?.aborted) throw new RenderError("cancelled", "Rendu annulé avant l’envoi.");
    names.push(await client.upload(picture.blob, picture.name));
  }
  if (options.signal?.aborted) throw new RenderError("cancelled", "Rendu annulé avant l’envoi.");
  const graph = stillGraph({ kind: input.kind, prompt: input.prompt, images: names, seed: input.seed, template: input.template, cadreLayout: input.cadreLayout, loras: input.loras });
  const outputNode = noeudSortie(graph, input.template);
  if (!outputNode) throw new RenderError("invalid", "Le graphe ne désigne pas un fichier final unique.");
  const jobId = await client.submit(graph, input.clientId);
  const started = now();
  for (;;) {
    if (options.signal?.aborted) {
      // Never cancel a Comfy job: stop waiting here only. The job keeps running in the cloud.
      throw new RenderError("cancelled", "Suivi arrêté sur cet appareil. Le rendu continue chez Comfy ; son résultat se récupère plus tard depuis la médiathèque.");
    }
    if (now() - started > timeoutMs) throw new RenderError("timeout", "Le rendu dépasse la durée permise.");
    const status = await client.status(jobId);
    const stage = jobStage(status);
    if (stage === "done") break;
    if (stage === "failed") throw new RenderError("failed", "Le rendu a échoué dans le cloud.");
    if (stage === "cancelled") throw new RenderError("cancelled", "Le rendu a été annulé dans le cloud.");
    await sleep(pollMs);
  }
  const detail = await client.job(jobId);
  const ref = stillOutput(detail.outputs, outputNode);
  if (!ref) throw new RenderError("failed", "Le rendu est fini, mais aucune image n’est sortie.");
  const image = await client.file(ref);
  if (await (options.invalidImage ?? imageVide)(image)) throw new RenderError("empty", "Le rendu est vide, illisible ou corrompu. Il n’a pas été ajouté au projet.");
  const balanceAfter = await client.balance().catch(() => null);
  const charged = balanceAfter !== null && balanceAfter !== input.balanceBefore ? balanceAfter : null;
  return {
    jobId,
    image,
    filename: ref.filename,
    balanceBefore: input.balanceBefore,
    balanceAfter: charged,
    costCredits: measuredCost(input.balanceBefore, charged),
  };
}
