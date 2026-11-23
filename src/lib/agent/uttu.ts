/**
 * Uttu, free mode: no language model, no network call, no credit.
 * Everything here reads `public/agent/knowledge.json`, built at every release by
 * `scripts/agent-knowledge.mjs` from the studio's own sources: the four places of the top bar
 * (studio-route.ts), the Tools page (tasks.ts and categories.ts: categories, job cards and their
 * models, credits only first, then Cloud workflows, subscription last), the tool catalogue for prices, and the messages.
 * Costs come from the registry table only; nothing is invented.
 */

import type { Copy } from "../workflow-import/schema.ts";
import { studioToolBindings } from "../storyweave/studio-tools.ts";
import { toolForRequest } from "../storyweave/tool-intent.ts";

export const UTTU_LOCALES = ["fr", "en", "de", "es"] as const;
export type UttuLocale = (typeof UTTU_LOCALES)[number];

/** A public, ready catalogue tool with its registry price bounds: what the cost simulator can add up. */
export interface KnowledgeTool {
  id: string; cost: [number, number] | null; nature: string | null; tranche: boolean; partenaire: boolean;
}
/** A place of the top bar: Story, Tools, Library, Guide. */
export interface KnowledgePlace { id: string; href: string }
/** A Tools category, opened at #outils/<id>. */
export interface KnowledgeCategory { id: string; href: string }
/** One model of a job card, in the sheet's order (credits only first, then Cloud workflows, subscription last). */
interface KnowledgeOption { tool: string; billing: "credits" | "cloud" | "subscription" | "free"; href: string }
/** A job card of the Tools page. Its link opens its first (cheapest) model. */
export interface KnowledgeTask { id: string; category: string; href: string; options: KnowledgeOption[] }
export interface KnowledgeFaq { id: string; q: string; k: string; a: string }
export interface KnowledgeLocale {
  places: Record<string, { title: string; line: string }>;
  categories: Record<string, { title: string; line: string }>;
  /** Per job card: its title, line and search words, and per model its name, hint and price as the sheet writes them. */
  tasks: Record<string, { title: string; line: string; keywords: string; options: { model: string; hint?: string; price: string | null }[] }>;
  tools: Record<string, { title: string; model?: string }>;
  faq: KnowledgeFaq[];
  alias: Record<string, string>;
}
export interface KnowledgeDoc { file: string; title: string; summary: string }
export interface Knowledge {
  schema: 2;
  version: { sha: string; short: string };
  places: KnowledgePlace[];
  categories: KnowledgeCategory[];
  tasks: KnowledgeTask[];
  tools: KnowledgeTool[];
  docs: KnowledgeDoc[];
  locales: Record<UttuLocale, KnowledgeLocale>;
}

/* ---------- Build (used by scripts/agent-knowledge.mjs and the unit tests) ---------- */

type MessageTree = { [key: string]: MessageTree | string | undefined };
type Messages = MessageTree;

function asTree(node: MessageTree | string | undefined): MessageTree {
  return node && typeof node === "object" ? node : {};
}

function asString(node: MessageTree | string | undefined): string | undefined {
  return typeof node === "string" ? node : undefined;
}

/** A message by dotted key, or undefined. */
export function messageAt(messages: Messages, key: string): string | undefined {
  let node: MessageTree | string | undefined = messages;
  for (const part of key.split(".")) node = asTree(node)[part];
  return asString(node);
}

/** A job card as the Tools page resolves it, with its models already named and priced per language. */
interface BuildTask {
  id: string; category: string; title: Copy; line: Copy; keywords?: string;
  options: readonly { tool: string; billing: KnowledgeOption["billing"]; hint?: Copy; model: Record<UttuLocale, string>; price: Record<UttuLocale, string | null> }[];
}
interface BuildInput {
  sha: string;
  /** The top bar's places and their addresses (studio-route.ts). */
  places: readonly KnowledgePlace[];
  /** The Tools categories in page order, with their copy (categories.ts). */
  categories: readonly { id: string; title: Copy; line: Copy }[];
  /** The job cards this build shows (tasksFor). */
  tasks: readonly BuildTask[];
  tools: readonly { id: string; parTranche?: boolean }[];
  toolState(id: string): "pret" | "bientot" | "masque";
  publicTools: readonly string[];
  toolRow(id: string): { credits: number | null; high: number | null; nature: string; partenaire: boolean } | null;
  messages: Record<UttuLocale, Messages>;
  docs: readonly { file: string; text: string }[];
}

/** The Montage tool's id: it opens at #outils/montage. */
const MONTAGE_TOOL = "montage";

/** A Tools address: a category, a tool or the Montage tool. */
export const toolHref = (id: string) => `/studio#outils/${id}`;

/** Keeps the first paragraph of a Markdown doc, plain and short. */
export function docSummary(file: string, text: string): KnowledgeDoc {
  const lines = text.split("\n");
  const title = (lines.find(line => /^#\s/.test(line)) ?? file).replace(/^#\s+/, "").trim();
  const paragraph: string[] = [];
  for (const line of lines) {
    const plain = line.trim();
    if (/^(#|>|\||```|!\[|<)/.test(plain) || plain.startsWith("- ")) { if (paragraph.length) break; continue; }
    if (!plain) { if (paragraph.length) break; continue; }
    paragraph.push(plain);
  }
  const summary = paragraph.join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`_]/g, "").replace(/\s+/g, " ").trim();
  return { file, title, summary: summary.length > 320 ? `${summary.slice(0, 317).replace(/\s+\S*$/, "")}…` : summary };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildKnowledge(input: BuildInput): Knowledge {
  const sha = input.sha || "local";
  const publicSet = new Set(input.publicTools);
  // Only what the studio shows: public and ready.
  const tools: KnowledgeTool[] = input.tools.filter(tool => publicSet.has(tool.id) && input.toolState(tool.id) === "pret").map(tool => {
    const row = input.toolRow(tool.id);
    return {
      id: tool.id,
      cost: row?.credits != null && row.high != null ? [round2(row.credits), round2(row.high)] : null,
      nature: row?.nature ?? null, tranche: Boolean(tool.parTranche), partenaire: Boolean(row?.partenaire),
    };
  });
  const categories: KnowledgeCategory[] = input.categories.map(c => ({ id: c.id, href: toolHref(c.id) }));
  const tasks: KnowledgeTask[] = input.tasks.map(task => {
    const options = task.options.map(o => ({ tool: o.tool, billing: o.billing, href: toolHref(o.tool) }));
    return { id: task.id, category: task.category, href: options[0]?.href ?? toolHref(task.category), options };
  });
  const locales = {} as Record<UttuLocale, KnowledgeLocale>;
  const montage = input.tasks.find(task => task.options.some(option => option.tool === MONTAGE_TOOL));
  for (const locale of UTTU_LOCALES) {
    const chromeNode = asTree(input.messages[locale].chrome);
    const place = (id: string) => asString(chromeNode[id]) ?? id;
    const montageCategory = montage && input.categories.find(c => c.id === montage.category);
    // Live figures and names in the authored copy: « {tools} has {categoryCount} categories… ».
    const values: Record<string, string> = {
      version: sha.slice(0, 7),
      places: input.places.map(p => place(p.id)).join(", "),
      categoryCount: String(input.categories.length),
      categories: input.categories.map(c => c.title[locale]).join(", "),
      taskCount: String(input.tasks.length),
      editCard: montage && montageCategory ? [place("tools"), montageCategory.title[locale], montage.title[locale]].join(" › ") : place("tools"),
      ...Object.fromEntries(input.places.map(p => [p.id, place(p.id)])),
    };
    const fill = (text: string) => text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
    const m = input.messages[locale];
    const u = asTree(m.uttu);
    const outils = asTree(m.outils);
    const placesNode = asTree(u.tabs);
    const toolsNode = asTree(outils.t);
    const modelName = asTree(outils.modelName);
    locales[locale] = {
      places: Object.fromEntries(input.places.map(p => [p.id, { title: place(p.id), line: fill(asString(placesNode[p.id]) ?? "") }])),
      categories: Object.fromEntries(input.categories.map(c => [c.id, { title: c.title[locale], line: c.line[locale] }])),
      tasks: Object.fromEntries(input.tasks.map(task => [task.id, {
        title: task.title[locale], line: task.line[locale], keywords: task.keywords ?? "",
        options: task.options.map(o => ({ model: o.model[locale], ...(o.hint ? { hint: o.hint[locale] } : {}), price: o.price[locale] })),
      }])),
      tools: Object.fromEntries(tools.map(t => {
        const card = asTree(toolsNode[t.id]);
        const model = asString(modelName[t.id]);
        return [t.id, { title: asString(card.title) ?? t.id, ...(model ? { model } : {}) }] as const;
      })),
      faq: Object.entries(asTree(u.faq)).map(([id, item]) => {
        const row = asTree(item);
        return { id, q: asString(row.q) ?? "", k: asString(row.k) ?? "", a: fill(asString(row.a) ?? "") };
      }),
      alias: Object.fromEntries(Object.entries(asTree(u.alias)).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
    };
  }
  return {
    schema: 2,
    version: { sha, short: sha.slice(0, 7) },
    places: [...input.places], categories, tasks, tools,
    docs: input.docs.map(doc => docSummary(doc.file, doc.text)),
    locales,
  };
}

/* ---------- Text helpers ---------- */

export const fold = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const STOP: Record<UttuLocale, Set<string>> = {
  fr: new Set("le la les un une des du de d l et ou a au aux en dans sur pour par avec sans ce cet cette ces mon ma mes ton ta tes son sa ses je tu il elle on nous ils est sont suis es etre ai as avoir que qui quoi quel quelle quels quelles comment est-ce pas ne y me te se moi toi faire fait peux peut veux puis".split(" ")),
  en: new Set("the a an of and or to in on for by with without this that these those my your is are am be do does i you it we can how what which who".split(" ")),
  de: new Set("der die das den dem des ein eine einen einem einer und oder zu im in an auf fur mit ohne ist sind bin du ich es wir kann wie was welche welcher wer mein meine dein deine".split(" ")),
  es: new Set("el la los las un una unos unas de del y o a al en con sin para por este esta estos estas mi mis tu tus es son soy ser yo puedo puede como que cual quien".split(" ")),
};
export function words(text: string, locale: UttuLocale): string[] {
  return fold(text).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !STOP[locale].has(w));
}
/** Same word, or same stem (first five letters) for words of five letters or more. */
const near = (a: string, b: string) => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5)) || (a.length >= 4 && b.length >= 4 && (a === `${b}s` || b === `${a}s`));

/* ---------- FAQ search ---------- */

export interface FaqHit { kind: "faq" | "place" | "category" | "task" | "doc"; id: string; title: string; text: string; href?: string; score: number }

type Entry = Omit<FaqHit, "score"> & { q: string; key: string };
function entries(k: Knowledge, locale: UttuLocale): Entry[] {
  const L = k.locales[locale];
  const list: Entry[] = [];
  for (const f of L.faq) list.push({ kind: "faq", id: f.id, title: f.q, text: f.a, q: f.q, key: f.k });
  for (const place of k.places) { const t = L.places[place.id]; if (t) list.push({ kind: "place", id: place.id, title: t.title, text: t.line, href: place.href, q: t.title, key: "" }); }
  for (const c of k.categories) {
    const t = L.categories[c.id]; if (!t) continue;
    // The answer names the category's cards, as its page lists them.
    const cards = k.tasks.filter(task => task.category === c.id).map(task => L.tasks[task.id]?.title).filter(Boolean).join(", ");
    list.push({ kind: "category", id: c.id, title: t.title, text: cards ? `${t.line} — ${cards}` : t.line, href: c.href, q: t.title, key: L.places.tools?.title ?? "" });
  }
  for (const task of k.tasks) {
    const t = L.tasks[task.id]; if (!t) continue;
    const models = t.options.map(o => `${o.model} ${o.hint ?? ""}`).join(" ");
    list.push({ kind: "task", id: task.id, title: t.title, text: t.line, href: task.href, q: t.title, key: `${t.keywords} ${L.categories[task.category]?.title ?? ""} ${models}` });
  }
  if (locale === "fr" || locale === "en") for (const d of k.docs) if (d.summary) list.push({ kind: "doc", id: d.file, title: d.title, text: d.summary, q: d.title, key: "" });
  return list;
}

const WEIGHT = { faq: 1, place: 0.9, category: 0.85, task: 0.8, doc: 0.45 } as const;

/** Best local answers for a question, highest score first. Empty when nothing is close enough. */
export function searchFaq(k: Knowledge, locale: UttuLocale, question: string, limit = 3): FaqHit[] {
  const query = [...new Set(words(question, locale))];
  if (!query.length) return shortQuestion(k, locale, question);
  const hits: FaqHit[] = [];
  for (const entry of entries(k, locale)) {
    const strong = [...words(entry.q, locale), ...words(entry.key, locale)];
    const weak = words(entry.text, locale);
    let sum = 0, strongHits = 0;
    for (const w of query) {
      if (strong.some(s => near(s, w))) { sum += 1; strongHits++; }
      else if (weak.some(s => near(s, w))) sum += 0.35;
    }
    if (!strongHits) continue;
    const score = (sum / query.length) * WEIGHT[entry.kind] + Math.min(strongHits, 3) * 0.05;
    if (score >= (entry.kind === "faq" ? 0.5 : 0.6)) hits.push({ kind: entry.kind, id: entry.id, title: entry.title, text: entry.text, href: entry.href, score: Math.round(score * 1000) / 1000 });
  }
  return hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
}

/** A question made only of small words (« Qui es-tu ? », "Who are you?"): a FAQ entry whose keywords hold every word. */
function shortQuestion(k: Knowledge, locale: UttuLocale, question: string): FaqHit[] {
  const raw = [...new Set(fold(question).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1))];
  if (raw.length < 2) return [];
  for (const f of k.locales[locale].faq) {
    const keys = new Set(fold(f.k).split(/[^\p{L}\p{N}]+/u));
    if (raw.every(w => keys.has(w))) return [{ kind: "faq", id: f.id, title: f.q, text: f.a, score: 0.5 }];
  }
  return [];
}

/* ---------- Cost simulator ---------- */

interface SimItem { id: string; kind: "tool"; title: string; group: string; cost: [number, number]; tranche: boolean; nature: string }
export interface SimLine { item: SimItem; qty: number; low: number; high: number }
export interface SimResult { lines: SimLine[]; low: number; high: number; unknown: string[]; tranche: boolean }

/** Every public ready tool of the catalogue, with its registry bounds. Nothing else has a price. */
export function simItems(k: Knowledge, locale: UttuLocale): SimItem[] {
  const L = k.locales[locale];
  const items: SimItem[] = [];
  for (const t of k.tools) {
    if (!t.cost) continue;
    const model = L.tools[t.id]?.model;
    items.push({ id: t.id, kind: "tool", title: `${L.tools[t.id]?.title ?? t.id}${model ? ` · ${model}` : ""}`, group: L.places.tools?.title ?? "Tools", cost: t.cost, tranche: t.tranche, nature: t.nature ?? "hypothese" });
  }
  return items;
}

const NUMBER_WORDS: Record<UttuLocale, string[]> = {
  fr: ["zero", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
  de: ["null", "ein", "zwei", "drei", "vier", "funf", "sechs", "sieben", "acht", "neun", "zehn"],
  es: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"],
};
const EXTRA_ONE: Record<UttuLocale, string[]> = { fr: ["une"], en: ["a", "an"], de: ["eine", "einen", "einem"], es: ["una", "un"] };
const COST_WORDS = /\b(combien|cout\w*|prix|credit\w*|cr|estim\w*|devis|budget|how much|cost\w*|price|wie ?viel\w*|kost\w*|preis|kalkulation|cuanto\w*|cuesta\w*|costar\w*|precio|presupuesto)\b/;
/** An order to the production plan (« Prépare trois prises… »), not a cost question. */
const ACTION = /^\s*(prepare\w*|cree\w*|creer|fais|faire|genere\w*|lance\w*|tourne\w*|monte\w*|assemble\w*|make|create|generate|build|render|run|bereite\w*|erstell\w*|mach\w*|generier\w*|prepara\w*|crea\w*|haz|genera\w*|monta\w*)\b/;
const SPLIT = /\s*(?:\+|,|;|\n|&|\bet\b|\bpuis\b|\bplus\b|\band\b|\bthen\b|\bund\b|\bdann\b|\by\b|\bmas\b|\bluego\b)\s*/;

/** « 5 s », « 10 secondes », "5 seconds": a length, never a count of renders. */
const DURATION = /(?:^|[^\p{L}\p{N}])(\d{1,3})\s*(?:seconds|secondes|sekunden|segundos|second|seconde|sekunde|segundo|secs|sec|sek|seg|s)\b/gu;
const BLOCK_SECONDS = 5;
const PICTURE = /\b(photo|photos|picture|pictures|image|images|foto|fotos|bild|bilder|imagen|imagenes)\b/;
const MOTION = /\b(animate|animation|animer|animier\w*|anima|anime[rz]?)\b/;

function stripDuration(segment: string): { rest: string; seconds: number | null } {
  let seconds: number | null = null;
  const rest = segment.replace(DURATION, (full, raw: string) => {
    const n = Number(raw);
    if (n > 0 && n <= 180 && seconds === null) seconds = n;
    return full.startsWith(raw) ? " " : full[0] + " ";
  });
  return { rest, seconds };
}

/** A photo that should move is image-to-video, even when the sentence also says « vidéo ». */
function preferPictureMotion(segment: string, item: SimItem | null, table: { item: SimItem; tokens: string[] }[]): SimItem | null {
  if (!PICTURE.test(segment) || !MOTION.test(segment)) return item;
  return table.find(entry => entry.item.id === "vid-wan")?.item ?? item;
}

/** A quantity the visitor wrote: digits or a number word. « un », « a », « eine » are articles, not counts. */
function quantity(segment: string, locale: UttuLocale): { n: number; explicit: boolean } | null {
  const digits = /(?:^|[^\p{L}\p{N}.,])(?:x\s*)?(\d{1,3})(?:\s*(?:x|×))?(?![\p{N}])/u.exec(segment);
  if (digits) return { n: Math.min(99, Math.max(0, Number(digits[1]))), explicit: true };
  for (const w of fold(segment).split(/[^\p{L}]+/u)) {
    const n = NUMBER_WORDS[locale].indexOf(w);
    if (n > 1) return { n, explicit: true };
    if (n === 1 || EXTRA_ONE[locale].includes(w)) return { n: 1, explicit: false };
  }
  return null;
}

/** All the ways to name one priced item: authored aliases first, then its own title. */
function aliases(k: Knowledge, locale: UttuLocale, items: SimItem[]): { item: SimItem; tokens: string[] }[] {
  const L = k.locales[locale];
  const byId = new Map(items.map(item => [item.id, item]));
  const out: { item: SimItem; tokens: string[] }[] = [];
  for (const [id, list] of Object.entries(L.alias)) {
    const item = byId.get(id); if (!item) continue;
    for (const name of list.split(",")) { const tokens = fold(name).split(/[^\p{L}\p{N}]+/u).filter(Boolean); if (tokens.length) out.push({ item, tokens }); }
  }
  for (const item of items) {
    const [title, model] = item.title.split(" · ");
    for (const name of [title, model]) { const tokens = name ? words(name, locale) : []; if (tokens.length) out.push({ item, tokens }); }
  }
  return out;
}

function matchSegment(segment: string, table: { item: SimItem; tokens: string[] }[]): SimItem | null {
  const seg = fold(segment).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  let best: { item: SimItem; size: number } | null = null;
  for (const entry of table) {
    if (!entry.tokens.every(token => seg.some(w => near(w, token)))) continue;
    if (!best || entry.tokens.length > best.size) best = { item: entry.item, size: entry.tokens.length };
  }
  return best?.item ?? null;
}

const floor1 = (n: number) => Math.floor(n * 10 + 1e-9) / 10;
const ceil1 = (n: number) => Math.ceil(n * 10 - 1e-9) / 10;

export function simulate(picks: readonly { item: SimItem; qty: number }[], unknown: string[] = []): SimResult {
  const merged = new Map<string, { item: SimItem; qty: number }>();
  for (const pick of picks) {
    if (pick.qty <= 0) continue;
    const prev = merged.get(pick.item.id);
    merged.set(pick.item.id, { item: pick.item, qty: Math.min(99, (prev?.qty ?? 0) + pick.qty) });
  }
  const lines = [...merged.values()].map(({ item, qty }) => ({ item, qty, low: floor1(item.cost[0] * qty), high: ceil1(item.cost[1] * qty) }));
  const low = floor1(lines.reduce((sum, line) => sum + line.item.cost[0] * line.qty, 0));
  const high = ceil1(lines.reduce((sum, line) => sum + line.item.cost[1] * line.qty, 0));
  return { lines, low, high, unknown, tranche: lines.some(line => line.item.tranche) };
}

/**
 * Reads « 3 images rapides + 2 voix ». Returns null when the text is not a cost question:
 * no priced item named, or items named without a quantity or a cost word.
 * A length (« 5 s », « 10 secondes ») is not a count. On a tool priced per block it becomes
 * blocks of 5 s. « Animer ma photo en vidéo » is image-to-video, not text-to-video.
 */
export function simulateText(k: Knowledge, locale: UttuLocale, text: string): SimResult | null {
  const items = simItems(k, locale);
  const table = aliases(k, locale, items);
  const asksCost = COST_WORDS.test(fold(text));
  if (!asksCost && ACTION.test(fold(text))) return null;
  const picks: { item: SimItem; qty: number }[] = [];
  const unknown: string[] = [];
  let counted = false;
  for (const raw of fold(text).replace(/[?!.:]/g, " ").split(SPLIT)) {
    const segment = raw.trim(); if (!segment) continue;
    const { rest, seconds } = stripDuration(segment);
    const qty = quantity(rest, locale);
    const item = preferPictureMotion(segment, matchSegment(segment, table), table);
    if (item) {
      const blocks = item.tranche && seconds ? Math.max(1, Math.ceil(seconds / BLOCK_SECONDS)) : 1;
      picks.push({ item, qty: Math.min(99, (qty?.n ?? 1) * blocks) });
      if (qty?.explicit) counted = true;
    } else if (qty?.explicit && /\d/.test(rest)) unknown.push(rest.replace(COST_WORDS, "").trim());
  }
  if (!picks.length || (!asksCost && !counted)) return null;
  return simulate(picks, unknown.filter(Boolean));
}

let toolBindings: ReturnType<typeof studioToolBindings> | null = null;

/** The tool a plain request names (« enlève le fond »), or null. Nothing is launched. */
export function toolAsked(text: string): string | null {
  toolBindings ??= studioToolBindings({ openWeightsOnly: false });
  return toolForRequest(text, toolBindings, false)?.toolId ?? null;
}

export type LocalReply =
  | { kind: "sim"; sim: SimResult }
  | { kind: "faq"; hits: FaqHit[] }
  | { kind: "tool"; tool: string }
  | { kind: "plan" };

/**
 * What the studio can answer without a paid message: a quote, a guide answer, or a tool to open.
 * A question about the studio stays a question. Anything else is left to the caller.
 */
export function localReply(k: Knowledge, locale: UttuLocale, text: string, action: boolean): LocalReply | null {
  const sim = simulateText(k, locale, text);
  if (sim) return { kind: "sim", sim };
  if (asksAboutStudio(locale, text)) {
    const hits = searchFaq(k, locale, text, 2);
    if (hits.length) return { kind: "faq", hits };
  }
  const tool = toolAsked(text);
  if (tool) return { kind: "tool", tool };
  const hits = searchFaq(k, locale, text, 2);
  if (hits[0]?.kind === "faq") return { kind: "faq", hits };
  if (action) return { kind: "plan" };
  return null;
}

/** The visitor asks about a price (« combien », "cost", « Kosten »…), not only names items. */
export const asksCost = (text: string) => COST_WORDS.test(fold(text));

/** « Où est… ? », « Quels outils… ? »: a question about the studio, answered by the guide, never
 *  handed to the production plan even when it names a job (montage, retouche…). */
const ASKS_WHERE: Record<UttuLocale, RegExp> = {
  fr: /^(ou|quel|quels|quelle|quelles|comment|qu est ce|c est quoi|a quoi)\b/,
  en: /^(where|which|what|how)\b/,
  de: /^(wo|welche[rsmn]?|was|wie)\b/,
  es: /^(donde|cual|cuales|que|como)\b/,
};
export const asksAboutStudio = (locale: UttuLocale, text: string) => ASKS_WHERE[locale].test(fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim());

export function formatCr(locale: UttuLocale, value: number): string {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : locale, { maximumFractionDigits: 1 }).format(value);
}
