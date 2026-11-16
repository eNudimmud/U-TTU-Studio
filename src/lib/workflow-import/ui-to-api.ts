// Deterministic UI-workflow → ComfyUI API prompt.
// Links are followed through Reroute, Primitive* and bypassed nodes.
// Subgraphs are flattened to parentId:innerId. Note / MarkdownNote are dropped.
// Widget values come from widgets_values_named when the template has it,
// otherwise from widgets_values in the vendored node-schema order.
// A dynamic option with no children drops those widgets, so the next value
// lands on the following input (a size string in seed, a ratio in seed).
// Nothing here contacts Comfy.

import type { ApiGraph, ApiNode } from "../render/take-graph.ts";

export interface CatalogInput {
  name: string;
  kind: "widget" | "connection" | "autogrow" | "load3d" | "dynamic" | "ui";
  optional: boolean;
  controlAfter?: boolean;
  upload?: boolean;
  default?: string | number | boolean;
  children?: Record<string, CatalogInput[]>;
}

export interface NodeCatalog {
  source?: string;
  sha?: string;
  nodes: Record<string, { pack: "core" | "api" | string; inputs: CatalogInput[] }>;
}

export interface Conversion {
  graph: ApiGraph;
  /** Classes that are not in the vendored core or comfy_api_nodes list. */
  unknown: string[];
  /** Required inputs the template does not carry. nodeId.input */
  missing: string[];
  /** Notes that do not by themselves reject the graph. */
  notes: string[];
}

interface UiInput {
  name?: string;
  type?: string;
  link?: number | null;
}

interface UiNode {
  id: number;
  type: string;
  mode?: number;
  title?: string;
  inputs?: UiInput[];
  widgets_values?: unknown;
  widgets_values_named?: Record<string, unknown>;
  properties?: Record<string, unknown>;
  order?: number;
}

interface UiLink {
  id: number;
  origin_id: number;
  origin_slot: number;
  target_id: number;
  target_slot: number;
  type: string;
}

interface Scope {
  nodes: UiNode[];
  byId: Map<number, UiNode>;
  links: Map<number, UiLink>;
  path: string[];
  parent: Scope | null;
  instance: UiNode | null;
  inputNodeId: number;
  outputNodeId: number;
}

type Resolved = { kind: "link"; id: string; slot: number } | { kind: "value"; value: unknown };

const CONTROL = new Set(["randomize", "fixed", "increment", "decrement"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function asNodes(value: unknown): UiNode[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is UiNode => isRecord(item) && (typeof item.id === "number" || typeof item.id === "string") && typeof item.type === "string")
    .map(item => ({ ...item, id: Number(item.id) }));
}

function asLinks(value: unknown): UiLink[] {
  if (!Array.isArray(value)) return [];
  const links: UiLink[] = [];
  for (const item of value) {
    if (Array.isArray(item) && item.length >= 6) {
      links.push({
        id: Number(item[0]),
        origin_id: Number(item[1]),
        origin_slot: Number(item[2]),
        target_id: Number(item[3]),
        target_slot: Number(item[4]),
        type: String(item[5]),
      });
      continue;
    }
    if (!isRecord(item) || item.id === undefined) continue;
    links.push({
      id: Number(item.id),
      origin_id: Number(item.origin_id),
      origin_slot: Number(item.origin_slot),
      target_id: Number(item.target_id),
      target_slot: Number(item.target_slot),
      type: String(item.type ?? ""),
    });
  }
  return links;
}

function executionId(path: readonly string[], id: number): string {
  return [...path, String(id)].join(":");
}

function virtualKind(type: string): "note" | "reroute" | "primitive" | null {
  if (type === "Note" || type === "MarkdownNote") return "note";
  if (type === "Reroute" || type.startsWith("Reroute")) return "reroute";
  if (type === "PrimitiveNode" || type.startsWith("Primitive")) return "primitive";
  return null;
}

function isControl(value: unknown): boolean {
  return typeof value === "string" && CONTROL.has(value);
}

function unwrap(value: unknown): unknown {
  if (Array.isArray(value)) return { __value__: value };
  return value;
}

function titleOf(node: UiNode): string {
  if (typeof node.title === "string" && node.title.trim()) return node.title;
  const named = node.properties?.["Node name for S&R"];
  if (typeof named === "string" && named.trim()) return named;
  return node.type;
}

function primitiveValue(node: UiNode): unknown {
  const named = node.widgets_values_named;
  if (named) {
    const entries = Object.entries(named).filter(([key]) => key !== "upload" && !key.startsWith("control_after_generate"));
    if (entries.length > 0) return unwrap(entries[0][1]);
  }
  if (Array.isArray(node.widgets_values) && node.widgets_values.length > 0) return unwrap(node.widgets_values[0]);
  return undefined;
}

function indexSubgraphs(workflow: Record<string, unknown>): Map<string, Record<string, unknown>> {
  const found = new Map<string, Record<string, unknown>>();
  const visit = (value: unknown) => {
    if (!isRecord(value)) return;
    const defs = isRecord(value.definitions) ? value.definitions : null;
    const list = defs && Array.isArray(defs.subgraphs) ? defs.subgraphs : [];
    for (const item of list) {
      if (!isRecord(item) || typeof item.id !== "string") continue;
      found.set(item.id, item);
      visit(item);
    }
  };
  visit(workflow);
  return found;
}

function makeScope(source: Record<string, unknown>, path: string[], parent: Scope | null, instance: UiNode | null): Scope {
  const nodes = asNodes(source.nodes);
  const inputNode = isRecord(source.inputNode) ? Number(source.inputNode.id) : -10;
  const outputNode = isRecord(source.outputNode) ? Number(source.outputNode.id) : -20;
  return {
    nodes,
    byId: new Map(nodes.map(node => [node.id, node])),
    links: new Map(asLinks(source.links).map(link => [link.id, link])),
    path,
    parent,
    instance,
    inputNodeId: Number.isFinite(inputNode) ? inputNode : -10,
    outputNodeId: Number.isFinite(outputNode) ? outputNode : -20,
  };
}

function bypassIndex(node: UiNode, slot: number, type: string): number {
  const inputs = node.inputs ?? [];
  if (type === "*" || type === "") return inputs.length > slot ? slot : 0;
  const same = inputs[slot];
  if (same && (same.type === type || same.type === "*" || (same.type ?? "").split(",").includes(type))) return slot;
  const exact = inputs.findIndex(input => input.type === type || (input.type ?? "").split(",").includes(type));
  return exact;
}

function outputLink(scope: Scope, slot: number): UiLink | undefined {
  for (const link of scope.links.values()) {
    if (link.target_id === scope.outputNodeId && link.target_slot === slot) return link;
  }
  return undefined;
}

export function uiToApi(workflow: unknown, catalog: NodeCatalog): Conversion {
  const notes: string[] = [];
  if (!isRecord(workflow)) return { graph: {}, unknown: [], missing: ["workflow"], notes };
  const subgraphs = indexSubgraphs(workflow);
  const root = makeScope(workflow, [], null, null);
  const graph: ApiGraph = {};

  const resolveOutput = (scope: Scope, node: UiNode, slot: number, type: string, visited: Set<string>): Resolved | undefined => {
    const mark = `${scope.path.join("/")}:${node.id}:O:${slot}`;
    if (visited.has(mark)) return undefined;
    visited.add(mark);
    if (node.mode === 2) return undefined;
    if (node.mode === 4) {
      const index = bypassIndex(node, slot, type);
      if (index < 0) return undefined;
      return resolveInput(scope, node, index, type, visited);
    }
    const inner = subgraphs.get(node.type);
    if (inner) {
      const child = makeScope(inner, [...scope.path, String(node.id)], scope, node);
      const link = outputLink(child, slot);
      if (!link) return undefined;
      if (link.origin_id === child.inputNodeId) return resolveInput(scope, node, link.origin_slot, type, visited);
      const origin = child.byId.get(link.origin_id);
      if (!origin) return undefined;
      return resolveOutput(child, origin, link.origin_slot, link.type || type, visited);
    }
    const kind = virtualKind(node.type);
    if (kind === "note") return undefined;
    if (kind === "reroute" || kind === "primitive") {
      const inputs = node.inputs ?? [];
      const index = inputs[slot]?.link != null ? slot : inputs.findIndex(input => input.link != null);
      if (index >= 0) {
        const followed = resolveInput(scope, node, index, type, visited);
        if (followed) return followed;
      }
      if (kind === "primitive") {
        const value = primitiveValue(node);
        if (value !== undefined) return { kind: "value", value };
      }
      return undefined;
    }
    return { kind: "link", id: executionId(scope.path, node.id), slot };
  };

  const resolveInput = (scope: Scope, node: UiNode, slot: number, type: string, visited: Set<string>): Resolved | undefined => {
    const mark = `${scope.path.join("/")}:${node.id}:I:${slot}`;
    if (visited.has(mark)) return undefined;
    visited.add(mark);
    const input = node.inputs?.[slot];
    if (!input || input.link == null) return undefined;
    const link = scope.links.get(input.link);
    if (!link) return undefined;
    if (link.origin_id === scope.inputNodeId && scope.parent && scope.instance) {
      return resolveInput(scope.parent, scope.instance, link.origin_slot, type, visited);
    }
    const origin = scope.byId.get(link.origin_id);
    if (!origin) return undefined;
    return resolveOutput(scope, origin, link.origin_slot, link.type || input.type || type, visited);
  };

  const writeNode = (scope: Scope, node: UiNode) => {
    if (node.mode === 2 || node.mode === 4) return;
    if (virtualKind(node.type)) return;
    if (subgraphs.has(node.type)) {
      const inner = subgraphs.get(node.type);
      if (!inner) return;
      const child = makeScope(inner, [...scope.path, String(node.id)], scope, node);
      const ordered = [...child.nodes].sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id) || a.id - b.id);
      for (const innerNode of ordered) writeNode(child, innerNode);
      return;
    }
    const id = executionId(scope.path, node.id);
    const inputs = widgetInputs(node, catalog, notes);
    for (const [index, input] of (node.inputs ?? []).entries()) {
      if (!input?.name || input.link == null) continue;
      const resolved = resolveInput(scope, node, index, input.type ?? "*", new Set());
      if (!resolved) {
        notes.push(`${id}.${input.name} link did not resolve`);
        continue;
      }
      inputs[input.name] = resolved.kind === "link" ? [resolved.id, resolved.slot] : resolved.value;
    }
    const api: ApiNode = { class_type: node.type, inputs, _meta: { title: titleOf(node) } };
    graph[id] = api;
  };

  const ordered = [...root.nodes].sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id) || a.id - b.id);
  for (const node of ordered) writeNode(root, node);

  for (const api of Object.values(graph)) {
    for (const [key, value] of Object.entries(api.inputs)) {
      if (Array.isArray(value) && value.length === 2 && typeof value[0] === "string" && !graph[value[0]]) {
        delete api.inputs[key];
        notes.push(`dropped ${api.class_type}.${key} linked to a removed node`);
      }
    }
    const spec = catalog.nodes[api.class_type];
    if (spec) fillDefaults(api.inputs, spec.inputs, "");
  }

  return { ...inspect(graph, catalog), notes };
}

/** Schema defaults, and a flat codec standing in for format.codec. */
function fillDefaults(inputs: Record<string, unknown>, specs: readonly CatalogInput[], prefix: string) {
  for (const spec of specs) {
    if (spec.kind === "connection" || spec.kind === "autogrow" || spec.kind === "load3d" || spec.kind === "ui") continue;
    const full = prefix + spec.name;
    if (spec.kind === "dynamic") {
      if (inputs[full] === undefined && spec.default !== undefined) inputs[full] = spec.default;
      const selected = inputs[full];
      const option = typeof selected === "string" || typeof selected === "number" || typeof selected === "boolean" ? String(selected) : "";
      const children = spec.children?.[option] ?? [];
      for (const child of children) {
        const dotted = `${full}.${child.name}`;
        if (inputs[dotted] === undefined && inputs[child.name] !== undefined && prefix === "") inputs[dotted] = inputs[child.name];
      }
      fillDefaults(inputs, children, `${full}.`);
      continue;
    }
    if (inputs[full] === undefined && spec.default !== undefined) inputs[full] = spec.default;
  }
}

function widgetInputs(node: UiNode, catalog: NodeCatalog, notes: string[]): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  if (node.type === "Load3D" && Array.isArray(node.widgets_values)) {
    const values = node.widgets_values;
    if (values.length > 0) inputs.model_file = values[0];
    const width = values[values.length - 2];
    const height = values[values.length - 1];
    if (typeof width === "number") inputs.width = width;
    if (typeof height === "number") inputs.height = height;
    notes.push("Load3D.image is a frontend snapshot and is not stored in the template");
    return inputs;
  }
  // The vendored Seedance reference schema omits prompt, resolution and duration.
  // Positional widget lists still follow that real order. Named widgets already do.
  if (node.type === "ByteDance2ReferenceNodeV2" && Array.isArray(node.widgets_values)) {
    return seedanceReferenceWidgets(node.widgets_values);
  }
  const named = node.widgets_values_named;
  if (named && isRecord(named)) {
    for (const [key, value] of Object.entries(named)) {
      if (key === "upload" || key.startsWith("control_after_generate")) continue;
      inputs[key] = unwrap(value);
    }
    return inputs;
  }
  const spec = catalog.nodes[node.type];
  const values = Array.isArray(node.widgets_values) ? node.widgets_values : [];
  if (!spec) {
    if (values.length > 0) notes.push(`${node.type} has widget values and no schema`);
    return inputs;
  }
  let index = 0;
  const take = () => values[index++];
  const walk = (specs: CatalogInput[], prefix: string) => {
    for (const item of specs) {
      if (item.kind === "connection" || item.kind === "autogrow" || item.kind === "load3d" || item.kind === "ui") continue;
      if (index >= values.length) return;
      const value = take();
      if (item.kind === "dynamic") {
        const option = typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";
        inputs[prefix + item.name] = value;
        walk(item.children?.[option] ?? [], `${prefix}${item.name}.`);
        continue;
      }
      inputs[prefix + item.name] = unwrap(value);
      if (item.controlAfter && index < values.length && isControl(values[index])) index += 1;
      if (item.upload && index < values.length) index += 1;
    }
  };
  walk(spec.inputs, "");
  return inputs;
}

function seedanceReferenceWidgets(values: unknown[]): Record<string, unknown> {
  const keys = [
    "model", "model.prompt", "model.resolution", "model.ratio", "model.duration",
    "model.generate_audio", "model.task_type", "model.output_format",
    "model.auto_downscale", "model.auto_upscale", "seed",
  ];
  const inputs: Record<string, unknown> = {};
  let index = 0;
  for (const key of keys) {
    if (index >= values.length) break;
    inputs[key] = unwrap(values[index++]);
    if (key === "seed" && index < values.length && isControl(values[index])) index += 1;
  }
  if (index < values.length) inputs.watermark = unwrap(values[index]);
  return inputs;
}

function present(inputs: Record<string, unknown>, name: string, kind: CatalogInput["kind"]): boolean {
  if (kind === "autogrow") return Object.keys(inputs).some(key => key === name || key.startsWith(`${name}.`));
  const value = inputs[name];
  return value !== undefined && value !== null;
}

function requireChildren(inputs: Record<string, unknown>, specs: readonly CatalogInput[], prefix: string, missing: string[], nodeId: string) {
  for (const spec of specs) {
    if (spec.optional || spec.kind === "ui") continue;
    const full = prefix + spec.name;
    if (spec.kind === "dynamic") {
      if (!present(inputs, full, "widget")) missing.push(`${nodeId}.${full}`);
      const selected = inputs[full];
      const option = typeof selected === "string" || typeof selected === "number" || typeof selected === "boolean" ? String(selected) : "";
      requireChildren(inputs, spec.children?.[option] ?? [], `${full}.`, missing, nodeId);
      continue;
    }
    if (!present(inputs, full, spec.kind)) missing.push(`${nodeId}.${full}`);
  }
}

/** Class must be core or comfy_api_nodes, and every required input must be set. */
export function inspect(graph: ApiGraph, catalog: NodeCatalog): Pick<Conversion, "graph" | "unknown" | "missing"> {
  const unknown: string[] = [];
  const missing: string[] = [];
  for (const [id, node] of Object.entries(graph)) {
    const spec = catalog.nodes[node.class_type];
    if (!spec || (spec.pack !== "core" && spec.pack !== "api")) {
      unknown.push(node.class_type);
      continue;
    }
    requireChildren(node.inputs, spec.inputs, "", missing, id);
  }
  return { graph, unknown: [...new Set(unknown)], missing };
}
