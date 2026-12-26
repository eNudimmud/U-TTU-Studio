import { readFileSync } from "node:fs";
import { z } from "zod";

export const schemaVersion = 1;
export const revision = "2026-12-26.2";
export const status = z.enum([
  "DISCOVERED", "DOCUMENTED", "API_VERIFIED", "TESTED", "PRODUCTION_READY",
  "DEGRADED", "DEPRECATED", "UNAVAILABLE",
]);
export const capability = z.enum([
  "t2i", "i2i", "image-edit", "t2v", "i2v", "r2v", "v2v", "video-edit", "extend",
  "first-last", "multi-reference", "character", "object", "motion", "camera",
  "multi-shot", "native-audio", "lip-sync", "alpha", "layers", "mask", "inpaint",
  "outpaint", "storyboard", "draft", "high-res", "seed", "art-direction", "avatar",
  "motion-3d", "text-3d", "image-3d", "texture", "vector", "world", "structure",
  "segmentation", "tracking", "pose", "depth", "restore", "upscale", "tts",
  "audio-gen", "audio-edit", "interpolation", "lora", "embedding", "fine-tuning",
]);
export const modality = z.enum([
  "text", "image", "video", "audio", "mask", "depth", "pose", "motion", "mesh", "vector", "weights",
]);
export const method = z.enum([
  "api", "sdk", "mcp", "weights", "aggregator", "comfy", "product", "benchmark", "paper", "technique",
]);
export const specialties = z.enum([
  "animation", "lipsync", "control", "restoration", "3d", "segmentation", "audio",
  "interpolation", "personalization",
]);

const str = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const url = z.url({ protocol: /^https$/ }).refine(value => {
  const u = new URL(value);
  return !u.username && !u.password;
});
const unknownText = str.nullable().default(null);
const unknownList = z.array(str).min(1).nullable().default(null);
const date = z.iso.date();
const proof = z.strictObject({
  kind: z.enum(["contract", "generation", "regression", "approval", "rollback"]),
  result: z.enum(["pass", "fail"]), date, evidence: str, version: str,
});

// One profile describes one route or mode. Absent fields are unknown, never implied defaults.
export const profile = z.strictObject({
  id, priority: z.enum(["P0", "P1", "specialists"]), provider: str, name: str, version: str.nullable(),
  apiId: str.nullable(), published: date.nullable().default(null), checked: date,
  status, maturity: z.enum(["stable", "preview", "experimental", "deprecated"]).nullable().default(null),
  inputs: z.array(modality), outputs: z.array(modality), capabilities: z.array(capability),
  specialties: z.array(specialties).default([]), method, sources: z.array(url).min(1),
  changelog: url.nullable().default(null), notes: unknownText, parameters: unknownList,
  exclusiveInputs: z.array(z.tuple([modality, modality])).default([]),
  constraints: unknownList, incompatibilities: unknownList, maxReferences: z.int().positive().nullable().default(null),
  resolutions: unknownList, durations: unknownText, formats: unknownList,
  pricing: unknownText, refunds: unknownText, observedLatencyMs: z.int().nonnegative().nullable().default(null),
  concurrency: z.int().positive().nullable().default(null), license: unknownText,
  commercialRights: z.enum(["permitted", "restricted", "prohibited"]).nullable().default(null),
  privacy: unknownText, geography: unknownText, weights: unknownText, hardware: unknownText,
  tests: z.array(proof).default([]), lastSuccess: date.nullable().default(null),
  alternatives: z.array(id).nullable().default(null),
}).superRefine((p, ctx) => {
  const reject = (message: string) => ctx.addIssue({ code: "custom", message: p.id + " · " + message });
  if (p.published && p.published > p.checked) reject("date de publication postérieure au relevé");
  if (p.priority === "specialists" && !p.specialties.length) reject("spécialité manquante");
  for (const values of [p.capabilities, p.inputs, p.outputs, p.sources, p.parameters ?? [], p.alternatives ?? []]) {
    if (new Set(values).size !== values.length) reject("valeur dupliquée");
  }
  const current = p.tests.filter(t => t.version === p.version);
  if (p.tests.some(t => t.date > p.checked)) reject("preuve postérieure au relevé");
  const successes = current.filter(t => t.result === "pass" && t.kind === "generation").map(t => t.date).sort();
  if ((successes.at(-1) ?? null) !== p.lastSuccess) reject("date de succès sans génération correspondante");
  if (p.status === "DEPRECATED" && p.maturity !== "deprecated") reject("retrait incohérent");
  if (!["API_VERIFIED", "TESTED", "PRODUCTION_READY"].includes(p.status)) return;
  if (["paper", "product", "benchmark", "technique"].includes(p.method) || p.maturity === "deprecated") {
    reject("aucune voie exécutable");
  }
  if (!p.version || !p.inputs.length || !p.outputs.length || !p.capabilities.length) reject("contrat incomplet");
  if (p.method === "weights" ? !p.weights : !p.apiId) reject("identifiant de la voie manquant");
  const passed = (kind: z.infer<typeof proof>["kind"]) => current.filter(t => t.kind === kind)
    .sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.result === "pass";
  if (!passed("contract")) reject("preuve du contrat manquante");
  if (p.status === "API_VERIFIED" && p.method === "weights") reject("les poids ne sont pas une API");
  if (p.status !== "API_VERIFIED" && !passed("generation")) reject("génération réelle non prouvée");
  if (p.status === "PRODUCTION_READY") {
    if (!passed("regression") || !passed("approval") || !passed("rollback")) reject("validation incomplète");
    if (!p.privacy || !p.commercialRights || !p.geography || !p.license || !p.pricing || !p.maturity) {
      reject("conditions de mise en service incomplètes");
    }
  }
});

export type Profile = z.infer<typeof profile>;
export type Capability = z.infer<typeof capability>;

export function parseRegistry(raw: unknown): Profile[] {
  const entries = z.array(profile).min(1).parse(raw);
  const ids = new Set(entries.map(p => p.id));
  if (ids.size !== entries.length) throw new Error("Identifiant dupliqué");
  for (const p of entries) {
    for (const alt of p.alternatives ?? []) {
      if (alt === p.id || !ids.has(alt)) throw new Error("Alternative invalide pour " + p.id);
    }
  }
  return entries;
}

const files = ["p0", "p1", "specialists"];
export const registry = parseRegistry(files.flatMap(file => {
  const rows: unknown = JSON.parse(readFileSync(new URL("./" + file + ".json", import.meta.url), "utf8"));
  if (!Array.isArray(rows) || rows.some(r => r.priority?.toLowerCase() !== file)) {
    throw new Error("Partition incorrecte dans " + file);
  }
  return rows;
}));
export const specialists = registry.filter(p => p.specialties.length);
