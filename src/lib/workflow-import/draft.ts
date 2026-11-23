// Atelier d'import, B3: a manifest draft for a template JD ticked, from its converted graph.
// The draft passes `defineWorkflow`, so the index and the tests take it as is; everything a
// person must still read is listed in `review` and written at the top of the file.

import type { NodeCatalog } from "./ui-to-api.ts";
import { defineWorkflow, type Control, type Copy, type PurposeGroup, type WorkflowManifest, type WorkflowOutput } from "./schema.ts";
import type { TemplateRecord } from "./upstream.ts";

export type ApiGraph = Record<string, { class_type: string; inputs: Record<string, unknown> }>;

const same = (text: string): Copy => ({ en: text, fr: text, de: text, es: text });

/** Load nodes the studio already fills from a control, with the key and words existing manifests use. */
const LOADERS: Record<string, { key: string; media: "image" | "video" | "audio" | "mesh"; input: string; label: Copy }> = {
  LoadImage: { key: "picture", media: "image", input: "image", label: { en: "Picture", fr: "Image", de: "Bild", es: "Imagen" } },
  LoadVideo: { key: "clip", media: "video", input: "file", label: { en: "Clip", fr: "Plan", de: "Clip", es: "Clip" } },
  LoadAudio: { key: "sound", media: "audio", input: "audio", label: { en: "Sound", fr: "Son", de: "Ton", es: "Sonido" } },
  Load3D: { key: "model", media: "mesh", input: "model_file", label: { en: "3D model", fr: "Modèle 3D", de: "3D-Modell", es: "Modelo 3D" } },
};
/** Text widgets read as « the prompt » on a partner node, or on CLIPTextEncode for an open-weights graph. */
const PROMPT_INPUTS = ["prompt", "text_prompt", "text", "high_level_description"];
/** The prompt widget of a node, also inside a dynamic combo (`model.prompt`). */
function promptInput(inputs: Record<string, unknown>): string | undefined {
  for (const name of PROMPT_INPUTS) {
    const key = Object.keys(inputs).find(item => (item === name || item.endsWith(`.${name}`)) && typeof inputs[item] === "string");
    if (key) return key;
  }
  return undefined;
}
/** « Ce qui change » when the card starts from a file, « Ce qu'on voit » when it starts from words only (existing wording). */
const CHANGE_LABEL: Copy = { en: "What changes", fr: "Ce qui change", de: "Was sich ändert", es: "Qué cambia" };
const SHOW_LABEL: Copy = { en: "What to show", fr: "Ce qu'on voit", de: "Was zu sehen ist", es: "Qué se ve" };

const OUTPUT_OF: [RegExp, WorkflowOutput][] = [
  [/^(Save|Preview)(GLB|3D)/, "mesh"],
  [/^(Save|Preview)Audio/, "audio"],
  [/^(Save|Preview)(Video|WEBM|Animated)/, "video"],
  [/^(Save|Preview)Image/, "image"],
];

const byNumericId = (a: string, b: string) => Number(a) - Number(b) || a.localeCompare(b);

export interface DraftInput {
  template: TemplateRecord;
  graph: ApiGraph;
  catalog: NodeCatalog;
  group: PurposeGroup;
  id: string;
  /** Next free rank: ranks run 1..n over every manifest. */
  rank: number;
  /** Free catalogue estimate (`estimate_credits`) when one was read; never a measurement. */
  estimate?: number | null;
}

export interface Draft {
  manifest: WorkflowManifest;
  review: string[];
}

export function draftManifest(input: DraftInput): Draft {
  const { template, graph } = input;
  const catalog = input.catalog.nodes;
  const ids = Object.keys(graph).sort(byNumericId);
  const classes = ids.map(id => graph[id].class_type);
  const review: string[] = [];

  const partnerNodes = [...new Set(classes.filter(type => catalog[type]?.pack === "api" && !type.startsWith("Save") && !type.startsWith("Preview")))].sort();
  const unknown = [...new Set(classes.filter(type => !catalog[type]))].sort();
  if (unknown.length) review.push(`nœuds absents de comfy-nodes.json : ${unknown.join(", ")} (le lancement restera bloqué tant qu'ils manquent)`);
  const billing = partnerNodes.length ? "partner" : "gpu";
  if (billing === "gpu") review.push("aucun nœud partenaire : graphe à poids ouverts (GPU Cloud), vérifier le chemin et la licence");

  const outputs = [...new Set(classes.flatMap(type => OUTPUT_OF.filter(([pattern]) => pattern.test(type)).map(([, output]) => output)))];
  const output = outputs.find(item => item !== "image") ?? outputs[0];
  if (!output) throw new Error(`${template.name}: no Save or Preview node, the output is unknown`);
  if (outputs.length > 1) review.push(`plusieurs sorties (${outputs.join(", ")}) : « ${output} » retenue`);

  const inputs: Control[] = [];
  const slots: { key: string; node: string; input: string }[] = [];
  const counts = new Map<string, number>();
  for (const id of ids) {
    const loader = LOADERS[graph[id].class_type];
    if (!loader) continue;
    const n = (counts.get(loader.key) ?? 0) + 1;
    counts.set(loader.key, n);
    const key = n === 1 ? loader.key : `${loader.key}${n}`;
    const label = n === 1 ? loader.label : (Object.fromEntries(Object.entries(loader.label).map(([locale, text]) => [locale, `${text} ${n}`])) as Copy);
    inputs.push({ kind: "file", key, media: loader.media, required: true, label });
    slots.push({ key, node: id, input: loader.input });
  }
  // The prompt: a text widget on a partner node first, else on any other node (prompt builders, CLIPTextEncode).
  const hasPrompt = (id: string) => !/^(Save|Preview)/.test(graph[id].class_type) && promptInput(graph[id].inputs) !== undefined;
  const promptNode = ids.find(id => hasPrompt(id) && partnerNodes.includes(graph[id].class_type)) ?? ids.find(hasPrompt);
  if (promptNode) {
    const name = promptInput(graph[promptNode].inputs)!;
    inputs.push({ kind: "textarea", key: "change", required: true, label: inputs.length ? CHANGE_LABEL : SHOW_LABEL });
    slots.push({ key: "change", node: promptNode, input: name });
    if (graph[promptNode].class_type === "CLIPTextEncode") review.push(`texte relié au premier CLIPTextEncode (nœud ${promptNode}) : vérifier que c'est le positif`);
  }
  if (!inputs.length) throw new Error(`${template.name}: no load node and no prompt, nothing for the card to ask`);

  review.push("titre et phrase repris du titre anglais du template dans les 4 langues : à traduire et relire");
  if (input.estimate == null) review.push("prix : « unavailable » tant qu'aucune estimation gratuite n'est lue");
  else review.push(`prix : ≈ ${input.estimate} crédits estimés (estimation catalogue, pas une mesure)`);
  if (template.requiresCustomNodes.length) review.push(`nœuds custom requis (${template.requiresCustomNodes.join(", ")}) : à vérifier sur Comfy Cloud`);
  review.push("vignette : placeholder tant qu'aucun run n'est validé");
  review.push("rattacher à une carte de jobs.ts (option d'une carte existante ou nouvelle carte), puis le compte du groupe dans tests/workflow-import.test.ts");
  review.push("classer l'id dans RUNNABLE ou CLOSED de tests/workflow-graphs.test.ts");

  const manifest = defineWorkflow({
    schema: 1,
    thumbnail: "/workflows/placeholder.svg",
    thumbnailPlaceholder: true,
    localCpu: [],
    customNodes: template.requiresCustomNodes,
    placement: { surface: "quick" },
    billing,
    rank: input.rank,
    id: input.id,
    template: template.name,
    group: input.group,
    partnerNodes,
    model: template.models.length ? template.models.join(", ") : template.title,
    output,
    title: same(template.title),
    line: same(template.title),
    inputs,
    price: input.estimate == null ? { source: "unavailable" } : { source: "estimate_credits", unit: "run", credits: input.estimate },
    slots,
  });
  return { manifest, review };
}

/** The `manifest.ts` text, in the shape every imported workflow has, with the review list on top. */
export function manifestSource(draft: Draft): string {
  const notes = draft.review.map(line => `//   - ${line}`).join("\n");
  return `// Brouillon généré par l'atelier d'import (B3) : à relire avant toute PR.\n${notes}\nimport { defineWorkflow } from "../../../lib/workflow-import/schema.ts";\n\nexport const manifest = defineWorkflow(${JSON.stringify(draft.manifest, null, 2)});\n`;
}
