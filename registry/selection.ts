import { z } from "zod";
import { capability, method, modality, registry, revision, type Capability, type Profile } from "./index.ts";

const scenarios = {
  cinema: ["first-last", "camera", "r2v", "extend", "multi-shot"],
  anime: ["character", "motion", "pose", "layers", "image-edit"],
  clip: ["native-audio", "motion", "lip-sync", "multi-shot"],
  advertising: ["object", "alpha", "mask", "layers", "vector"],
  gaming: ["image-3d", "texture", "motion-3d", "world"],
  cgi: ["texture", "depth", "structure", "camera", "image-3d"],
  character: ["character", "multi-reference", "avatar", "pose"],
} satisfies Record<string, Capability[]>;

const currency = z.string().regex(/^[A-Z]{3}$/);
const amount = z.int().nonnegative();
export const intent = z.strictObject({
  project: z.enum(["cinema", "anime", "clip", "advertising", "gaming", "cgi", "character"]),
  operation: capability, inputs: z.array(modality).default([]), output: modality,
  controls: z.array(capability).default([]), references: z.int().nonnegative().default(0),
  art: z.array(capability).default([]), continuity: z.boolean().default(false),
  quality: z.enum(["draft", "final", "neutral"]).default("neutral"),
  provider: z.string().min(1).optional(), id: z.string().min(1).optional(), method: method.optional(),
  localOnly: z.boolean().default(false), commercial: z.boolean().default(false),
  maxLatencyMs: z.int().positive().optional(),
  budget: z.strictObject({ currency, maxMinor: amount }).optional(),
});

// An estimate in a model card is not a quote for a specific request.
const quote = z.strictObject({
  id: z.string().min(1), provider: z.string().min(1), method, version: z.string().min(1),
  destination: z.string().min(1), apiId: z.string().min(1), registry: z.literal(revision),
  requestId: z.string().min(1), currency, totalMinor: amount, expires: z.iso.datetime(),
});
export type Quote = z.infer<typeof quote>;

export function inspectIntent(raw: unknown, profiles: Profile[] = registry, quotes: Quote[] = [], now = Date.now()) {
  const choice = intent.parse(raw);
  const required = new Set([choice.operation, ...choice.controls]);
  const wanted = new Set<Capability>([...scenarios[choice.project], ...choice.art]);
  if (choice.continuity) { wanted.add("character"); wanted.add("object"); wanted.add("seed"); }
  if (choice.quality !== "neutral") wanted.add(choice.quality === "draft" ? "draft" : "high-res");
  const priceList = z.array(quote).parse(quotes);
  const order = ["api", "sdk", "mcp", "weights", "aggregator", "comfy"];
  const reviewed = profiles.filter(p =>
    (!choice.id || p.id === choice.id) && (!choice.provider || p.provider === choice.provider)
    && (!choice.method || p.method === choice.method)
  ).map(p => {
    const reasons: string[] = [];
    if (!order.includes(p.method) || !["DOCUMENTED", "API_VERIFIED", "TESTED", "PRODUCTION_READY"].includes(p.status)
      || p.maturity === "deprecated") reasons.push("accès non qualifiable");
    if (choice.localOnly && p.method !== "weights") reasons.push("calcul externe");
    if (choice.commercial && p.commercialRights !== "permitted") reasons.push("droits commerciaux non établis");
    if (!p.outputs.includes(choice.output)) reasons.push("sortie non documentée");
    if (!choice.inputs.every(i => p.inputs.includes(i))) reasons.push("entrée non documentée");
    if (p.exclusiveInputs.some(pair => pair.every(i => choice.inputs.includes(i)))) {
      reasons.push("entrées incompatibles");
    }
    for (const c of required) if (!p.capabilities.includes(c)) reasons.push("capacité non établie · " + c);
    if (choice.references > 0 && (p.maxReferences === null || choice.references > p.maxReferences)) {
      reasons.push("limite de références dépassée ou inconnue");
    }
    if (choice.maxLatencyMs !== undefined &&
      (p.observedLatencyMs === null || p.observedLatencyMs > choice.maxLatencyMs)) reasons.push("délai non établi");
    const matches = priceList.filter(q => q.id === p.id && q.provider === p.provider && q.version === p.version
      && q.method === p.method && q.apiId === (p.apiId ?? p.weights) && Date.parse(q.expires) > now);
    const priced = matches.length === 1 ? matches[0] : null;
    if (choice.budget && (!priced || priced.currency !== choice.budget.currency ||
      priced.totalMinor > choice.budget.maxMinor)) reasons.push("plafond non garanti");
    const affinity = [...wanted].filter(c => p.capabilities.includes(c));
    return { id: p.id, provider: p.provider, method: p.method, status: p.status, affinity,
      reasons, destinationToCheck: p.notes, quote: priced, observedLatencyMs: p.observedLatencyMs,
      matchedArt: affinity.filter(c => choice.art.includes(c)).length };
  });
  const candidates = reviewed.filter(p => !p.reasons.length).sort((a, b) =>
    b.matchedArt - a.matchedArt || b.affinity.length - a.affinity.length ||
    (choice.budget && a.quote && b.quote ? a.quote.totalMinor - b.quote.totalMinor : 0) ||
    (choice.maxLatencyMs ? (a.observedLatencyMs ?? Infinity) - (b.observedLatencyMs ?? Infinity) : 0) ||
    order.indexOf(a.method) - order.indexOf(b.method) || a.id.localeCompare(b.id));
  return { candidates, excluded: reviewed.filter(p => p.reasons.length), selected: null };
}

// Pure comparison for the future confirmation screen. No endpoint or execution capability.
export function unchangedApproval(p: Profile, approved: unknown, current: unknown, now = Date.now()) {
  const a = quote.safeParse(approved);
  const b = quote.safeParse(current);
  if (!a.success || !b.success || p.status !== "PRODUCTION_READY") return false;
  const q = a.data;
  return q.id === p.id && q.method === p.method && q.provider === p.provider &&
    q.version === p.version && q.apiId === (p.apiId ?? p.weights) && Date.parse(q.expires) > now &&
    (Object.keys(q) as (keyof Quote)[]).every(k => q[k] === b.data[k]);
}

// Describe only controls backed by the profile. No synthetic default or inferred parameter name.
export function describeControls(p: Profile) {
  return {
    id: p.id, reviewed: p.checked, method: p.method, editable: false,
    sources: p.sources, parameters: p.parameters, exclusiveInputs: p.exclusiveInputs, limits: { references: p.maxReferences,
      duration: p.durations, sizes: p.resolutions, formats: p.formats },
    panels: [
      ["Références", ["r2v", "multi-reference", "object", "character"]],
      ["Première et dernière image", ["first-last"]], ["Caméra", ["camera"]],
      ["Montage", ["extend", "video-edit", "multi-shot", "storyboard"]],
      ["Son", ["native-audio", "lip-sync", "tts"]], ["Animation", ["motion", "pose", "avatar"]],
      ["Calques et détourage", ["layers", "alpha", "mask", "segmentation", "inpaint", "outpaint"]],
      ["Géométrie et matière", ["image-3d", "text-3d", "texture", "depth"]],
      ["Rendu", ["draft", "high-res", "seed"]],
    ].flatMap(([label, values]) => {
      const controls = p.capabilities.filter(c => values.includes(c));
      return controls.length ? [{ label, controls }] : [];
    }),
  };
}
