// MiniMax H3 reference-to-video graph. Separate from take-graph.ts so the studio
// shell can read take settings without downloading the template.

import { H3_R2V_BASE } from "./h3-base.ts";
import {
  TAKE_ASPECTS, TAKE_FPS, TAKE_MEGAPIXELS, TAKE_OUTPUT_PREFIX, TAKE_PICTURES_MAX, TAKE_STEPS,
  type ApiGraph, type TakeGraphInput,
} from "./take-graph.ts";

/** The official template, as exported (h3-base.ts). Only text, pictures, length, frame, turbo switch and seed change. */
export function takeGraph(input: TakeGraphInput): ApiGraph {
  const pictures = input.pictures.filter(name => typeof name === "string" && name.trim()).slice(0, TAKE_PICTURES_MAX);
  if (pictures.length === 0) throw new Error("Au moins une photo des références.");
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("Le plan est vide.");
  const seed = Number.isSafeInteger(input.seed) && input.seed >= 0 ? input.seed : 0;
  const graph: ApiGraph = structuredClone(H3_R2V_BASE);
  graph["138"].inputs.value = prompt;
  graph["132"].inputs.value = input.seconds;
  graph["146"].inputs.value = input.quality === "rapide";
  graph["143"].inputs.value = TAKE_STEPS.fine;
  graph["144"].inputs.value = TAKE_STEPS.rapide;
  graph["115"].inputs.aspect_ratio = TAKE_ASPECTS[input.aspect];
  graph["115"].inputs.megapixels = TAKE_MEGAPIXELS;
  graph["129"].inputs.noise_seed = seed;
  graph["130"].inputs.fps = TAKE_FPS;
  graph["92"].inputs.filename_prefix = TAKE_OUTPUT_PREFIX;
  graph["92"].inputs.format = "mp4";
  graph["92"].inputs["format.codec"] = "h264";
  pictures.forEach((name, index) => {
    const id = `picture_${index + 1}`;
    graph[id] = { class_type: "LoadImage", inputs: { image: name }, _meta: { title: `Picture ${index + 1}` } };
    graph["136"].inputs[`ref_images.ref_image_${index}`] = [id, 0];
  });
  return graph;
}
