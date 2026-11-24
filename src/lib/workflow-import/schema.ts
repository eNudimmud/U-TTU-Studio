// One imported Comfy workflow. The fields are the contract in
// docs/architecture/workflow-import.md. Parsing rejects a file that drifts from it.

import type { Locale } from "../i18n/config.ts";

export const WORKFLOW_SCHEMA = 1;
export const PURPOSE_GROUPS = ["edit", "video", "sound", "3d", "finish", "gaming", "cinema", "story"] as const;
export const STORY_TABS = ["characters", "locations", "props", "scenes", "audio"] as const;
export const BILLING_TYPES = ["partner", "mixed", "gpu"] as const;
export const OUTPUTS = ["image", "video", "audio", "mesh"] as const;
export const LOCALES = ["en", "fr", "de", "es"] as const;

export type PurposeGroup = (typeof PURPOSE_GROUPS)[number];
export type StoryTab = (typeof STORY_TABS)[number];
export type BillingType = (typeof BILLING_TYPES)[number];
export type WorkflowOutput = (typeof OUTPUTS)[number];
export type Copy = Record<Locale, string>;

export type Control =
  | { kind: "text" | "textarea"; key: string; required: boolean; label: Copy }
  | { kind: "file"; key: string; media: "image" | "video" | "audio" | "mesh"; required: boolean; label: Copy; max?: number }
  | { kind: "select"; key: string; required: boolean; label: Copy; options: { value: string; label: Copy; credits?: number; high?: number }[]; defaultValue?: string; chips?: boolean }
  | { kind: "number"; key: string; required: boolean; label: Copy; min: number; max: number; step?: number; defaultValue: number }
  | { kind: "toggle"; key: string; label: Copy };

export type Price =
  | { source: "unavailable" }
  | {
      source: "estimate_credits";
      unit: "run" | "second" | "image" | "layer" | "minute" | "frames";
      credits: number;
      high?: number;
      per?: number;
      exampleQuantity?: number;
      plus?: number;
      llmExtra?: boolean;
      /** Live Seedance quote from duration and resolution. The static credits stay the default shown figure. */
      formula?: "seedance";
    };

export type Placement =
  | { surface: "storyweave"; tab: StoryTab }
  | { surface: "quick" };

export interface WorkflowManifest {
  schema: 1;
  rank: number;
  id: string;
  template: string;
  group: PurposeGroup;
  placement: Placement;
  billing: BillingType;
  localCpu: string[];
  customNodes: string[];
  partnerNodes: string[];
  model: string;
  output: WorkflowOutput;
  title: Copy;
  line: Copy;
  inputs: Control[];
  price: Price;
  thumbnail: string;
  thumbnailPlaceholder: boolean;
  consent?: boolean;
  warning?: "seedance-faces";
  routerTool?: string;
  slots?: { key: string; node: string; input: string }[];
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEY = /^[a-z][a-z0-9]*$/;

function fail(message: string): never {
  throw new Error(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function copyOf(value: unknown, where: string): Copy {
  if (!isRecord(value)) fail(`${where} needs en, fr, de and es`);
  const out = {} as Copy;
  for (const locale of LOCALES) {
    const text = value[locale];
    if (typeof text !== "string" || !text.trim()) fail(`${where}.${locale} is empty`);
    out[locale] = text.trim();
  }
  return out;
}

function strings(value: unknown, where: string): string[] {
  if (!Array.isArray(value)) fail(`${where} must be a list`);
  return value.map((item, index) => {
    if (typeof item !== "string" || !item.trim()) fail(`${where}[${index}] is empty`);
    return item.trim();
  });
}

function optionsHaveCredits(options: unknown): boolean {
  return Array.isArray(options) && options.some(option => isRecord(option) && option.credits !== undefined);
}

/** The choice a select opens on: its declared default, otherwise the first option (the cheapest, when the list is sorted that way). */
export function selectDefault(input: Extract<Control, { kind: "select" }>): string {
  if (input.defaultValue && input.options.some(option => option.value === input.defaultValue)) return input.defaultValue;
  return input.options[0]?.value ?? "";
}

function numberOf(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(`${where} is not a number`);
  return value;
}

function controlOf(value: unknown, index: number): Control {
  if (!isRecord(value) || typeof value.kind !== "string") fail(`inputs[${index}] is not a control`);
  const key = value.key;
  if (typeof key !== "string" || !KEY.test(key)) fail(`inputs[${index}].key is not a simple name`);
  const label = copyOf(value.label, `inputs[${index}].label`);
  if (value.kind === "text" || value.kind === "textarea") {
    return { kind: value.kind, key, required: value.required === true, label };
  }
  if (value.kind === "toggle") return { kind: "toggle", key, label };
  if (value.kind === "file") {
    const media = value.media;
    if (media !== "image" && media !== "video" && media !== "audio" && media !== "mesh") fail(`inputs[${index}].media`);
    const max = value.max === undefined ? undefined : numberOf(value.max, `inputs[${index}].max`);
    if (max !== undefined && (!Number.isInteger(max) || max < 1)) fail(`inputs[${index}].max`);
    return { kind: "file", key, media, required: value.required === true, label, ...(max ? { max } : {}) };
  }
  if (value.kind === "select") {
    if (!Array.isArray(value.options) || value.options.length === 0) fail(`inputs[${index}].options`);
    const options = value.options.map((option, optionIndex) => {
      const where = `inputs[${index}].options[${optionIndex}]`;
      if (!isRecord(option) || typeof option.value !== "string" || !option.value.trim()) fail(where);
      const credits = option.credits === undefined ? undefined : numberOf(option.credits, `${where}.credits`);
      if (credits !== undefined && credits <= 0) fail(`${where}.credits`);
      const high = option.high === undefined ? undefined : numberOf(option.high, `${where}.high`);
      if (high !== undefined && (credits === undefined || high < credits)) fail(`${where}.high`);
      if (optionsHaveCredits(value.options) && credits === undefined) fail(`${where}.credits`);
      return {
        value: option.value.trim(),
        label: copyOf(option.label, `${where}.label`),
        ...(credits !== undefined ? { credits } : {}),
        ...(high !== undefined ? { high } : {}),
      };
    });
    const defaultValue = value.defaultValue === undefined ? undefined : value.defaultValue;
    if (defaultValue !== undefined && (typeof defaultValue !== "string" || !options.some(option => option.value === defaultValue))) {
      fail(`inputs[${index}].defaultValue`);
    }
    return { kind: "select", key, required: value.required === true, label, options, ...(defaultValue !== undefined ? { defaultValue } : {}), ...(value.chips === true ? { chips: true } : {}) };
  }
  if (value.kind === "number") {
    const min = numberOf(value.min, `inputs[${index}].min`);
    const max = numberOf(value.max, `inputs[${index}].max`);
    const defaultValue = numberOf(value.defaultValue, `inputs[${index}].defaultValue`);
    if (!(min < max) || defaultValue < min || defaultValue > max) fail(`inputs[${index}] range`);
    const step = value.step === undefined ? undefined : numberOf(value.step, `inputs[${index}].step`);
    return { kind: "number", key, required: value.required === true, label, min, max, defaultValue, ...(step ? { step } : {}) };
  }
  fail(`inputs[${index}].kind`);
}

function priceOf(value: unknown): Price {
  if (!isRecord(value)) fail("price");
  if (value.source === "unavailable") return { source: "unavailable" };
  if (value.source !== "estimate_credits") fail("price.source");
  const unit = value.unit;
  if (unit !== "run" && unit !== "second" && unit !== "image" && unit !== "layer" && unit !== "minute" && unit !== "frames") fail("price.unit");
  const credits = numberOf(value.credits, "price.credits");
  if (credits <= 0) fail("price.credits");
  const high = value.high === undefined ? undefined : numberOf(value.high, "price.high");
  if (high !== undefined && high < credits) fail("price.high");
  const per = value.per === undefined ? undefined : numberOf(value.per, "price.per");
  if (unit === "frames" && (per === undefined || per <= 0)) fail("price.per");
  const exampleQuantity = value.exampleQuantity === undefined ? undefined : numberOf(value.exampleQuantity, "price.exampleQuantity");
  if (exampleQuantity !== undefined && exampleQuantity <= 0) fail("price.exampleQuantity");
  const plus = value.plus === undefined ? undefined : numberOf(value.plus, "price.plus");
  if (plus !== undefined && plus <= 0) fail("price.plus");
  return {
    source: "estimate_credits",
    unit,
    credits,
    ...(high !== undefined ? { high } : {}),
    ...(per !== undefined ? { per } : {}),
    ...(exampleQuantity !== undefined ? { exampleQuantity } : {}),
    ...(plus !== undefined ? { plus } : {}),
    ...(value.llmExtra === true ? { llmExtra: true } : {}),
    ...(value.formula === "seedance" ? { formula: "seedance" as const } : {}),
  };
}

/** Runtime check for one manifest module. A bad file fails at import, not at click. */
export function defineWorkflow(raw: unknown): WorkflowManifest {
  if (!isRecord(raw)) fail("manifest");
  if (raw.schema !== WORKFLOW_SCHEMA) fail("schema");
  const rank = numberOf(raw.rank, "rank");
  if (!Number.isInteger(rank) || rank < 1) fail("rank");
  if (typeof raw.id !== "string" || !ID.test(raw.id)) fail(`id ${String(raw.id)}`);
  if (typeof raw.template !== "string" || !raw.template.trim()) fail("template");
  if (typeof raw.group !== "string" || !(PURPOSE_GROUPS as readonly string[]).includes(raw.group)) fail("group");
  if (!isRecord(raw.placement)) fail("placement");
  let placement: Placement;
  if (raw.placement.surface === "quick") placement = { surface: "quick" };
  else if (raw.placement.surface === "storyweave") {
    const tab = raw.placement.tab;
    if (typeof tab !== "string" || !(STORY_TABS as readonly string[]).includes(tab)) fail("placement.tab");
    placement = { surface: "storyweave", tab: tab as StoryTab };
  } else fail("placement.surface");
  if (typeof raw.billing !== "string" || !(BILLING_TYPES as readonly string[]).includes(raw.billing)) fail("billing");
  const billing = raw.billing as BillingType;
  const localCpu = strings(raw.localCpu, "localCpu");
  const customNodes = strings(raw.customNodes, "customNodes");
  const partnerNodes = strings(raw.partnerNodes, "partnerNodes");
  if (billing === "mixed" && localCpu.length === 0) fail("mixed needs a CPU node");
  if (billing !== "mixed" && localCpu.length > 0) fail("localCpu is only for mixed");
  if (billing !== "gpu" && partnerNodes.length === 0) fail("partner nodes");
  if (billing === "gpu" && partnerNodes.length > 0) fail("a GPU workflow is not a credits partner graph");
  if (typeof raw.model !== "string" || !raw.model.trim()) fail("model");
  if (typeof raw.output !== "string" || !(OUTPUTS as readonly string[]).includes(raw.output)) fail("output");
  if (!Array.isArray(raw.inputs) || raw.inputs.length === 0) fail("inputs");
  const inputs = raw.inputs.map(controlOf);
  const keys = new Set(inputs.map(item => item.key));
  if (keys.size !== inputs.length) fail("duplicate input key");
  const price = priceOf(raw.price);
  if (typeof raw.thumbnail !== "string" || !raw.thumbnail.startsWith("/")) fail("thumbnail");
  if (typeof raw.thumbnailPlaceholder !== "boolean") fail("thumbnailPlaceholder");
  let slots: WorkflowManifest["slots"];
  if (raw.slots !== undefined) {
    if (!Array.isArray(raw.slots)) fail("slots");
    slots = raw.slots.map((slot, index) => {
      if (!isRecord(slot) || typeof slot.key !== "string" || typeof slot.node !== "string" || typeof slot.input !== "string") fail(`slots[${index}]`);
      if (!keys.has(slot.key)) fail(`slots[${index}] does not match an input`);
      return { key: slot.key, node: slot.node.trim(), input: slot.input.trim() };
    });
  }
  if (raw.warning !== undefined && raw.warning !== "seedance-faces") fail("warning");
  if (raw.routerTool !== undefined && (typeof raw.routerTool !== "string" || !raw.routerTool.trim())) fail("routerTool");
  if (raw.consent !== undefined && typeof raw.consent !== "boolean") fail("consent");
  return {
    schema: 1,
    rank,
    id: raw.id,
    template: raw.template.trim(),
    group: raw.group as PurposeGroup,
    placement,
    billing,
    localCpu,
    customNodes,
    partnerNodes,
    model: raw.model.trim(),
    output: raw.output as WorkflowOutput,
    title: copyOf(raw.title, "title"),
    line: copyOf(raw.line, "line"),
    inputs,
    price,
    thumbnail: raw.thumbnail,
    thumbnailPlaceholder: raw.thumbnailPlaceholder,
    ...(raw.consent ? { consent: true } : {}),
    ...(raw.warning === "seedance-faces" ? { warning: "seedance-faces" as const } : {}),
    ...(typeof raw.routerTool === "string" ? { routerTool: raw.routerTool.trim() } : {}),
    ...(slots ? { slots } : {}),
  };
}
