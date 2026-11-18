// Builds public/agent/knowledge.json: what Uttu (free mode, no model) knows about the studio.
// Sources: the top bar's places (studio-route.ts), the Tools page as this build shows it (tasks.ts,
// categories.ts), the tool catalogue (prices), the four message catalogs and a short summary of the
// key docs. Same filter as the studio (filtreOutils). Deterministic: same commit, same file.
// Run: node --experimental-strip-types --no-warnings scripts/agent-knowledge.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { OUTILS, outilEtat, outilRow, outilsPublics } from "../src/lib/outils/catalogue.ts";
import { CATEGORIES, CATEGORY } from "../src/lib/outils/categories.ts";
import { optionModel, optionPrice, optionTool, tasksFor } from "../src/lib/outils/tasks.ts";
import { DEFAULT_PREFS, filtreOutils } from "../src/lib/studio-prefs.ts";
import { STUDIO_PLACES, placeHref } from "../src/lib/studio-route.ts";
import { gpuQueueEnabled } from "../src/lib/gpu-queue.ts";
import { OPEN_WEIGHTS_MODE } from "../src/lib/open-weights.ts";
import { creditQuote } from "../src/lib/router/catalog.ts";
import { UTTU_LOCALES, buildKnowledge, messageAt } from "../src/lib/agent/uttu.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const KEY_DOCS = ["docs/guide/UTTU-PLATFORM.md", "docs/STUDIO_AGENT.md", "docs/WORKFLOWS.md", "docs/LEXIQUE.md", "docs/UX-GUIDE.md", "docs/CREDITS.md"];

function commitSha() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); }
  catch { return "local"; }
}

/** The job cards as the Tools page shows them, each model named and priced the way its sheet writes it. */
export function toolsTasks(filtre, messages) {
  const text = locale => key => messageAt(messages[locale], key);
  const perLocale = fn => Object.fromEntries(UTTU_LOCALES.map(locale => [locale, fn(locale)]));
  return tasksFor(filtre).map(task => ({
    id: task.id, category: task.category, title: task.title, line: task.line, keywords: task.keywords,
    options: task.options.map(option => ({
      tool: optionTool(option), billing: option.billing, ...(option.hint ? { hint: option.hint } : {}),
      model: perLocale(locale => optionModel(option, locale, text(locale))),
      price: perLocale(locale => option.billing === "free" ? text(locale)("toolsPage.free") ?? null : option.billing === "subscription" ? text(locale)("toolsPage.subscription") ?? null : optionPrice(option, locale)),
    })),
  }));
}

export function knowledge(sha = commitSha(), openWeightsMode = OPEN_WEIGHTS_MODE, gpu = gpuQueueEnabled()) {
  // The studio's own filter: Uttu names, links and prices exactly what Tools shows.
  const filtre = filtreOutils(DEFAULT_PREFS, openWeightsMode, gpu);
  const byId = new Map(OUTILS.map(tool => [tool.id, tool]));
  const messages = Object.fromEntries(UTTU_LOCALES.map(locale => [locale, JSON.parse(readFileSync(join(root, `messages/${locale}.json`), "utf8"))]));
  // The button shows the Router quote. Uttu quotes the same figure, as an estimate.
  const priced = (row) => {
    if (!row) return row;
    const routed = creditQuote(row.id);
    if (!routed) return row;
    return { ...row, credits: routed.credits, high: routed.high, nature: "hypothese" };
  };
  return buildKnowledge({
    sha,
    places: STUDIO_PLACES.map(id => ({ id, href: placeHref(id) })),
    categories: CATEGORIES.map(id => ({ id, title: CATEGORY[id].title, line: CATEGORY[id].line })),
    tasks: toolsTasks(filtre, messages),
    tools: OUTILS,
    toolState: id => outilEtat(byId.get(id), filtre).kind,
    publicTools: outilsPublics(filtre).map(tool => tool.id),
    toolRow: id => priced(outilRow(byId.get(id))),
    messages,
    docs: KEY_DOCS.map(file => ({ file, text: readFileSync(join(root, file), "utf8") })),
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(root, "public/agent/knowledge.json");
  mkdirSync(dirname(out), { recursive: true });
  const text = `${JSON.stringify(knowledge())}\n`;
  writeFileSync(out, text);
  console.log(`agent-knowledge: ${out.slice(root.length + 1)} · ${(text.length / 1024).toFixed(1)} KB`);
}
