// Atelier d'import, B10: the same chain for a new Comfy Router model (credits only, no Cloud
// subscription). From its published schema: the fields a tool must send, which ones carry media,
// the closest existing tools, and a CreditRoute sketch to finish by hand. The price is never
// guessed: it stays « à estimer » until a free estimate is read.

import type { RouterRecord } from "./upstream.ts";

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => !!value && typeof value === "object" && !Array.isArray(value);

export interface RouterField {
  name: string;
  required: boolean;
  type: string;
  /** Media the field carries, read from its name or format; `null` for a plain setting. */
  media: "image" | "video" | "audio" | "mask" | null;
  options?: unknown[];
  default?: unknown;
}

/** The request body schema of one Router model document, `$ref` into components followed. */
export function requestSchema(doc: unknown): Json {
  if (!isObject(doc) || !isObject(doc.paths)) throw new Error("not a Router schema document");
  const post = Object.values(doc.paths).map(path => (isObject(path) ? path.post : undefined)).find(isObject);
  const schema = isObject(post) && isObject(post.requestBody) && isObject(post.requestBody.content) ? (post.requestBody.content as Json)["application/json"] : undefined;
  let body = isObject(schema) ? schema.schema : undefined;
  for (let depth = 0; isObject(body) && typeof body.$ref === "string" && depth < 5; depth += 1) {
    const path = (body.$ref as string).replace(/^#\//, "").split("/");
    body = path.reduce<unknown>((node, key) => (isObject(node) ? node[key] : undefined), doc);
  }
  if (!isObject(body)) throw new Error("no request body schema");
  return body;
}

const MEDIA: [RegExp, NonNullable<RouterField["media"]>][] = [
  [/mask/i, "mask"],
  [/audio|voice|sound|speech/i, "audio"],
  [/video|clip/i, "video"],
  [/image|img|photo|picture|frame/i, "image"],
];

export function routerFields(body: Json): RouterField[] {
  const properties = isObject(body.properties) ? body.properties : {};
  const required = new Set(Array.isArray(body.required) ? body.required.filter((item): item is string => typeof item === "string") : []);
  return Object.entries(properties).map(([name, raw]) => {
    const spec = isObject(raw) ? raw : {};
    const type = typeof spec.type === "string" ? spec.type : Array.isArray(spec.anyOf) ? "anyOf" : "?";
    const carries = /url$|_url|uri|base64|^file$|^files$/i.test(name) || spec.format === "uri" || spec.format === "byte";
    const media = carries || /^(image|video|audio|mask)s?$/i.test(name) ? MEDIA.find(([pattern]) => pattern.test(name))?.[1] ?? null : null;
    return {
      name, required: required.has(name), type, media,
      ...(Array.isArray(spec.enum) ? { options: spec.enum } : {}),
      ...(spec.default !== undefined ? { default: spec.default } : {}),
    };
  });
}

/** Existing credit tools whose Router model takes and gives the same media: the cards it could join. */
export function closestTools(model: RouterRecord, routes: readonly { tool: string; geste: string; model: string }[], records: readonly RouterRecord[]): string[] {
  const key = (record: RouterRecord) => `${[...record.inputModalities].sort().join("+")}→${[...record.outputModalities].sort().join("+")}`;
  const wanted = key(model);
  const byId = new Map(records.map(record => [record.id, record]));
  return routes.filter(route => route.model !== model.id && byId.has(route.model) && key(byId.get(route.model)!) === wanted).map(route => `${route.geste} (${route.tool}, ${route.model})`);
}

const FILE_FOR: Record<NonNullable<RouterField["media"]>, string> = { image: "input.imageUrl", video: "input.videoUrl", audio: "input.audioUrl", mask: "input.mask" };

/** French draft for the import PR, with a CreditRoute sketch. Nothing here is registered in the app. */
export function routerDraft(model: RouterRecord, fields: readonly RouterField[], closest: readonly string[]): string {
  const prompt = fields.find(field => /^(prompt|text|description)$/i.test(field.name));
  const lines = fields.filter(field => field.required || field.media || field === prompt).map(field => {
    const value = field.media ? FILE_FOR[field.media] : field === prompt ? "input.prompt" : field.default !== undefined ? JSON.stringify(field.default) : "/* à choisir */ undefined";
    return `      ${JSON.stringify(field.name)}: ${value},`;
  });
  const media = (list: readonly string[]) => list.join(" + ") || "?";
  return [
    `## Modèle Router \`${model.id}\``,
    "",
    `- Chemin : Crédits seuls (Comfy Router, sans abonnement Cloud)`,
    `- Reçoit : ${media(model.inputModalities)} ; rend : ${media(model.outputModalities)}`,
    `- Champs obligatoires : ${fields.filter(field => field.required).map(field => `\`${field.name}\``).join(", ") || "aucun"}`,
    `- Champs média : ${fields.filter(field => field.media).map(field => `\`${field.name}\` (${field.media})`).join(", ") || "aucun"}`,
    `- Prix : à estimer (estimation gratuite) — jamais inventé`,
    `- Cartes possibles (mêmes médias) : ${closest.length ? closest.slice(0, 5).join(" ; ") : "aucune : nouvelle carte"}`,
    "",
    "Esquisse à compléter dans `src/lib/router/` (non branchée) :",
    "",
    "```ts",
    "{",
    `  tool: "/* id de l'outil */",`,
    `  geste: "/* carte du registre */",`,
    `  model: ${JSON.stringify(model.id)},`,
    `  delivery: "/* queue ou sync, selon la doc du modèle */" as RouterDelivery,`,
    `  credits: 0, // à estimer, jamais inventé`,
    `  high: 0,`,
    `  build(input) {`,
    `    return {`,
    ...lines,
    `    };`,
    `  },`,
    "}",
    "```",
    "",
  ].join("\n");
}
