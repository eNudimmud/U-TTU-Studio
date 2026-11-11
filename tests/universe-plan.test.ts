import test from "node:test";
import assert from "node:assert/strict";
import { lookAnime } from "../src/lib/look/model.ts";
import { KREA_CLIP, KREA_UNET, kreaStillGraph } from "../src/lib/look/krea-graph.ts";
import { specialisedImageGraph, specialisedStill, standardPlan, takeSpecialised } from "../src/lib/look/universe-plan.ts";
import { gpuQueueEnabled } from "../src/lib/gpu-queue.ts";
import { UNIVERSE_SUBSCRIPTION_MESSAGE } from "../src/lib/render/subscription-required.ts";
import { phrase } from "../src/lib/i18n/phrase.ts";

test("anime and cinema stills stay on the specialised GPU graphs, with the queue flag off", () => {
  assert.equal(gpuQueueEnabled(undefined), false);
  const anime = specialisedStill({ look: lookAnime(), stage: "cast", refs: 0, fallbackTemplate: "image_flux3_klein_t2i" });
  assert.equal(anime.template, "image_krea2_turbo_t2i_int8");
  assert.ok(anime.loras.includes("krea2_style_reference"));
  const retro = specialisedStill({ look: lookAnime("retro"), stage: "decor", refs: 0, fallbackTemplate: "image_flux3_klein_t2i" });
  assert.ok(retro.loras.includes("krea2_retroanime"));
  const sheet = specialisedStill({ look: lookAnime(), stage: "cast", refs: 1, fallbackTemplate: "image_flux3_klein_image_edit" });
  assert.equal(sheet.template, "image_qwen_image_2_1_image_edit");
  const cinema = specialisedStill({ look: null, stage: "cast", refs: 0, fallbackTemplate: "image_qwen_image_2_1_t2i" });
  assert.equal(cinema.template, "image_qwen_image_2_1_t2i");
  assert.deepEqual(cinema.loras, []);
});

test("a Krea still names the official weights and the style LoRA", () => {
  const graph = kreaStillGraph({ prompt: "a quiet street", seed: 3, loras: ["krea2_style_reference"] });
  assert.equal(graph.unet.inputs.unet_name, KREA_UNET);
  assert.equal(graph.clip.inputs.clip_name, KREA_CLIP);
  assert.equal(graph["lora-0"].inputs.lora_name, "krea2_style_reference.safetensors");
  assert.equal(graph.positive.inputs.text, "a quiet street");
  assert.equal(String(graph.positive.inputs.text).includes("Photorealistic"), false);
  const sent = specialisedImageGraph({ look: lookAnime(), prompt: "a quiet street", images: [], seed: 3 });
  assert.equal(sent?.unet.inputs.unet_name, KREA_UNET);
  assert.equal(specialisedImageGraph({ look: null, prompt: "a quiet street", images: [], seed: 3 }), null);
});

test("anime acting uses AniSora and a travelling line stays on LTX", () => {
  assert.equal(takeSpecialised(lookAnime(), "she turns her head"), "anisora");
  assert.equal(takeSpecialised(lookAnime(), "a crane rises over the street"), "ltx");
  assert.equal(takeSpecialised(null, "a crane rises over the street"), "cinema");
});

test("the standard model is the Router path, labelled, and only after the specialised one", () => {
  const image = standardPlan("image", lookAnime(), "a quiet street");
  assert.equal(image.label, "standard");
  assert.equal(image.model, "openai/gpt-image-2");
  assert.match(image.prompt, /cel shading/);
  const cinema = standardPlan("image", null, "a quiet street");
  assert.match(cinema.prompt, /Photorealistic cinematic film still/);
  assert.match(UNIVERSE_SUBSCRIPTION_MESSAGE, /modèle standard/);
  assert.equal(UNIVERSE_SUBSCRIPTION_MESSAGE.includes("acheter"), false);
  const english = phrase(key => key === "runtimeSafe.universeSubscription" ? "The ANIME and CINEMA sections use specialised models." : key, UNIVERSE_SUBSCRIPTION_MESSAGE);
  assert.match(english, /specialised models/);
});
