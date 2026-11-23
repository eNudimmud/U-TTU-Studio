/**
 * Atelier d'import, brick B1: a dated record of what Comfy publishes upstream, and the
 * difference between two records. Pure functions only: the network lives in
 * `scripts/upstream-snapshot.ts`, the comparison is printed by `scripts/upstream-diff.ts`.
 *
 * Sources (all public, free, read-only):
 * - templates: `Comfy-Org/workflow_templates` `templates/index.json`, plus the git blob sha of
 *   each `templates/<name>.json` (one GitHub tree call) so a changed workflow file shows up
 *   even when its index entry did not move;
 * - Router: the `/router-schemas/<provider>/<model>.json` list in docs.comfy.org/llms.txt, and
 *   for each model the media it accepts and a hash of its request schema;
 * - ComfyUI: the latest GitHub releases (tag and date).
 *
 * Nothing here touches the app, a Comfy account or a credit.
 */

export interface TemplateRecord {
  name: string;
  title: string;
  category: string;
  date: string | null;
  models: string[];
  tags: string[];
  /** `null` when the index does not say. */
  openSource: boolean | null;
  requiresCustomNodes: string[];
  /** Load nodes the template exposes, as `NodeType:mediaType`. */
  inputs: string[];
  usage: number | null;
  minComfyUIVersion: string | null;
  /** Git blob sha of `templates/<name>.json`; `null` when the tree did not list it. */
  fileSha: string | null;
}

export interface RouterRecord {
  id: string;
  inputModalities: string[];
  outputModalities: string[];
  /** sha256 of the request schema (hex), `null` when the schema was not read. */
  schemaSha: string | null;
}

export interface ReleaseRecord { tag: string; publishedAt: string }

export interface UpstreamSnapshot {
  version: 1;
  takenAt: string;
  sources: { templatesCommit: string | null; routerList: string; releases: string };
  templates: TemplateRecord[];
  router: RouterRecord[];
  comfyui: ReleaseRecord[];
}

type Json = Record<string, unknown>;
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

/** One record per template of `templates/index.json` (a list of categories, each with `templates`). */
export function templatesFromIndex(index: unknown, fileShas: Readonly<Record<string, string>> = {}): TemplateRecord[] {
  if (!Array.isArray(index)) throw new Error("index.json: expected a list of categories");
  const out = new Map<string, TemplateRecord>();
  for (const category of index as Json[]) {
    const categoryName = text(category?.title) ?? text(category?.category) ?? "";
    for (const entry of (Array.isArray(category?.templates) ? category.templates : []) as Json[]) {
      const name = text(entry?.name);
      if (!name || out.has(name)) continue;
      const io = entry.io as { inputs?: Json[] } | undefined;
      const inputs = (Array.isArray(io?.inputs) ? io.inputs : [])
        .map(input => `${text(input?.nodeType) ?? "?"}:${text(input?.mediaType) ?? "?"}`);
      out.set(name, {
        name,
        title: text(entry.title) ?? name,
        category: categoryName,
        date: text(entry.date),
        models: strings(entry.models),
        tags: strings(entry.tags),
        openSource: typeof entry.openSource === "boolean" ? entry.openSource : null,
        requiresCustomNodes: strings(entry.requiresCustomNodes),
        inputs: [...new Set(inputs)].sort(),
        usage: typeof entry.usage === "number" ? entry.usage : null,
        minComfyUIVersion: text(entry.minComfyUIVersion),
        fileSha: fileShas[name] ?? null,
      });
    }
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** `templates/<name>.json` blob shas from a GitHub `git/trees/<sha>?recursive=1` answer. */
export function templateShasFromTree(tree: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const item of ((tree as { tree?: Json[] })?.tree ?? [])) {
    const path = text(item?.path);
    const sha = text(item?.sha);
    const match = path && /^templates\/([^/]+)\.json$/.exec(path);
    if (match && sha && match[1] !== "index" && !match[1].startsWith("index.")) out[match[1]] = sha;
  }
  return out;
}

/** Router model ids listed in docs.comfy.org/llms.txt (`/router-schemas/<provider>/<model>.json`). */
export function routerIdsFromLlms(llms: string): string[] {
  const ids = new Set<string>();
  for (const match of llms.matchAll(/\/router-schemas\/([a-z0-9._-]+)\/([a-z0-9._-]+)\.json/gi)) ids.add(`${match[1]}/${match[2]}`);
  return [...ids].sort();
}

/** Media lists and the request schema of one Router schema document. */
export function routerRecord(id: string, schema: unknown, sha: (value: string) => string): RouterRecord {
  const doc = schema as Json;
  const paths = (doc?.paths ?? {}) as Record<string, { post?: { requestBody?: unknown } }>;
  const request = Object.values(paths)[0]?.post?.requestBody;
  return {
    id,
    inputModalities: strings(doc?.["x-comfy-router-input-modalities"]).sort(),
    outputModalities: strings(doc?.["x-comfy-router-output-modalities"]).sort(),
    schemaSha: request === undefined ? null : sha(stableJson(request)),
  };
}

export function releasesFromGitHub(releases: unknown, keep = 10): ReleaseRecord[] {
  return ((Array.isArray(releases) ? releases : []) as Json[])
    .filter(release => release?.draft !== true && release?.prerelease !== true)
    .map(release => ({ tag: text(release.tag_name) ?? "", publishedAt: text(release.published_at) ?? "" }))
    .filter(release => release.tag && release.publishedAt)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, keep);
}

/** JSON with sorted keys, so a hash does not move when only key order does. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Json).sort().map(key => `${JSON.stringify(key)}:${stableJson((value as Json)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export interface FieldChange { name: string; fields: string[] }

export interface UpstreamDiff {
  from: string;
  to: string;
  templates: { added: TemplateRecord[]; changed: FieldChange[]; removed: TemplateRecord[] };
  router: { added: RouterRecord[]; changed: FieldChange[]; removed: RouterRecord[] };
  comfyui: ReleaseRecord[];
}

/** Fields that make a template « changed ». `usage` moves every day and is not one of them. */
const TEMPLATE_FIELDS = ["title", "date", "models", "tags", "openSource", "requiresCustomNodes", "inputs", "minComfyUIVersion", "fileSha"] as const;
const ROUTER_FIELDS = ["inputModalities", "outputModalities", "schemaSha"] as const;

function changedFields<T>(a: T, b: T, fields: readonly (keyof T)[]): string[] {
  return fields.filter(field => stableJson(a[field]) !== stableJson(b[field])).map(String);
}

function compare<T>(before: readonly T[], after: readonly T[], key: (item: T) => string, fields: readonly (keyof T)[]): { added: T[]; changed: FieldChange[]; removed: T[] } {
  const old = new Map(before.map(item => [key(item), item]));
  const now = new Set(after.map(key));
  const changed: FieldChange[] = [];
  for (const item of after) {
    const prior = old.get(key(item));
    const moved = prior ? changedFields(prior, item, fields) : [];
    if (moved.length) changed.push({ name: key(item), fields: moved });
  }
  return { added: after.filter(item => !old.has(key(item))), changed, removed: before.filter(item => !now.has(key(item))) };
}

export function diffSnapshots(before: UpstreamSnapshot, after: UpstreamSnapshot): UpstreamDiff {
  const knownTags = new Set(before.comfyui.map(release => release.tag));
  return {
    from: before.takenAt,
    to: after.takenAt,
    templates: compare(before.templates, after.templates, item => item.name, TEMPLATE_FIELDS),
    router: compare(before.router, after.router, item => item.id, ROUTER_FIELDS),
    comfyui: after.comfyui.filter(release => !knownTags.has(release.tag)),
  };
}

export function isEmptyDiff(diff: UpstreamDiff): boolean {
  const t = diff.templates;
  const r = diff.router;
  return !t.added.length && !t.changed.length && !t.removed.length && !r.added.length && !r.changed.length && !r.removed.length && !diff.comfyui.length;
}

/** Path the template advertises: open weights (GPU Cloud), partner node (Cloud subscription), or unknown. */
export function templatePath(template: TemplateRecord): string {
  if (template.openSource === true) return "poids ouverts (GPU Cloud)";
  if (template.openSource === false) return "nœud partenaire (abonnement Cloud + crédits)";
  return "non renseigné";
}

/** One line per change, in French, for the daily note in the Vault. Empty diff: one line saying so. */
export function diffMarkdown(diff: UpstreamDiff): string {
  const lines = [`### Relevé Comfy : ${diff.from.slice(0, 10)} → ${diff.to.slice(0, 10)}`, ""];
  if (isEmptyDiff(diff)) return [...lines, "Rien de nouveau.", ""].join("\n");
  const t = diff.templates;
  if (t.added.length) {
    lines.push(`Nouveaux templates (${t.added.length}) :`);
    for (const item of t.added) {
      const extra = [item.models.join(", ") || "modèle non renseigné", templatePath(item), item.requiresCustomNodes.length ? `nœuds en plus : ${item.requiresCustomNodes.join(", ")}` : ""].filter(Boolean).join(" · ");
      lines.push(`- \`${item.name}\` — ${item.title} (${item.date ?? "sans date"}) — ${extra}`);
    }
    lines.push("");
  }
  if (t.changed.length) {
    lines.push(`Templates modifiés (${t.changed.length}) :`);
    for (const item of t.changed) lines.push(`- \`${item.name}\` : ${item.fields.join(", ")}`);
    lines.push("");
  }
  if (t.removed.length) {
    lines.push(`Templates retirés (${t.removed.length}) :`);
    for (const item of t.removed) lines.push(`- \`${item.name}\` — ${item.title}`);
    lines.push("");
  }
  const r = diff.router;
  if (r.added.length) lines.push(`Nouveaux modèles Router (${r.added.length}) :`, ...r.added.map(item => `- \`${item.id}\` (${item.inputModalities.join(" + ") || "?"} → ${item.outputModalities.join(" + ") || "?"})`), "");
  if (r.changed.length) lines.push(`Modèles Router modifiés (${r.changed.length}) :`, ...r.changed.map(item => `- \`${item.name}\` : ${item.fields.join(", ")}`), "");
  if (r.removed.length) lines.push(`Modèles Router retirés (${r.removed.length}) :`, ...r.removed.map(item => `- \`${item.id}\``), "");
  if (diff.comfyui.length) lines.push(`Nouvelles versions ComfyUI : ${diff.comfyui.map(release => `${release.tag} (${release.publishedAt.slice(0, 10)})`).join(", ")}`, "");
  return lines.join("\n");
}
