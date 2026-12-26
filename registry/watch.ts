import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile, appendFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { registry, revision } from "./index.ts";

// Explicitly reviewed public pages. A new URL in a profile cannot create a network destination.
const pages = [
  ["Kuaishou", "catalogue", "https://app.klingai.com/llms.txt"],
  ["BytePlus", "versions", "https://docs.byteplus.com/en/docs/modelark/model-release-announcement"],
  ["Volcengine", "versions", "https://docs.volcengine.com/docs/ark/seedance-2-5-and-2-6?lang=en"],
  ["Google", "versions", "https://aistudio.google.com/docs/changelog"],
  ["Google", "retraits", "https://aistudio.google.com/docs/deprecations"],
  ["Google Cloud", "retraits", "https://docs.cloud.google.com/gemini/platform/models/model-versions?hl=fr"],
  ["MiniMax", "catalogue", "https://platform.minimax.io/docs/api-reference/api-overview"],
  ["MiniMax", "paramètres", "https://platform.minimax.io/docs/api-reference/video-generation-v2-create"],
  ["Tencent", "retraits", "https://www-sg.tencentcloud.com/announce/detail/101643"],
  ["Tencent", "licence", "https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE"],
  ["Alibaba", "versions", "https://www.alibabacloud.com/help/en/model-studio/newly-released-models"],
  ["Alibaba", "tarifs", "https://www.alibabacloud.com/help/en/model-studio/model-pricing"],
  ["Meta", "catalogue", "https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/amp/"],
  ["OpenAI", "retraits", "https://developers.openai.com/api/docs/deprecations"],
  ["OpenAI", "service", "https://status.openai.com/"],
  ["Black Forest Labs", "catalogue", "https://docs.bfl.ai/llms.txt"],
  ["Black Forest Labs", "tarifs", "https://docs.bfl.ai/quick_start/pricing"],
  ["Black Forest Labs", "MCP", "https://docs.bfl.ai/api_integration/mcp_integration"],
  ["Black Forest Labs", "poids et matériel", "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B"],
  ["xAI", "catalogue", "https://docs.grok.com/developers/models"],
  ["Runway", "tarifs", "https://docs.dev.runwayml.com/guides/pricing/"],
  ["Runway", "catalogue", "https://docs.dev.runwayml.com/guides/models/"],
  ["Luma", "workflow", "https://docs.agents.lumalabs.ai/guides/videos/"],
  ["PixVerse", "capacités", "https://docs.platform.pixverse.ai/model-capability-map-2394982m0"],
  ["ShengShu", "catalogue", "https://platform.vidu.com/docs/model-map"],
  ["Lightricks", "poids et matériel", "https://github.com/Lightricks/LTX-2/blob/main/README.md"],
  ["Krea", "versions", "https://www.krea.ai/docs/changelog"],
  ["Stability AI", "versions", "https://docs.stability.ai/release-notes"],
  ["Meshy", "versions", "https://docs.meshy.ai/en/api/changelog"],
  ["ElevenLabs", "catalogue", "https://elevenlabs.io/docs/overview/models"],
  ["Hermes", "SDK et MCP", "https://github.com/NousResearch/hermes-agent/releases"],
  ["Hermes", "MCP", "https://hermesagent.com/docs/user-guide/features/mcp"],
  ["Hugging Face", "poids", "https://huggingface.co/models"],
  ["Artificial Analysis", "signal secondaire", "https://artificialanalysis.ai/"],
  ["Arena", "signal secondaire", "https://arena.ai/leaderboard/text-to-image"],
  ["fal.ai", "signal secondaire", "https://fal.ai/explore"],
  ["Replicate", "signal secondaire", "https://replicate.com/explore"],
] as const;

export const feeds = pages.map(([provider, topic, url]) => ({
  provider, topic, url,
  scope: registry.filter(p => p.sources.includes(url) || p.changelog === url ||
    p.provider.split(" · ").includes(provider)).map(p => p.id),
}));
const allowlist = new Set(feeds.map(f => String(f.url)));
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const snapshot = z.strictObject({
  hash: z.string().regex(/^[a-f0-9]{64}$/), etag: z.string().max(512).nullable(),
  signals: z.array(z.string().max(180)).max(80), checked: z.iso.datetime(),
});
const state = z.record(z.string(), snapshot);
type Snapshot = z.infer<typeof snapshot>;
const limit = 2_000_000;
const pattern = /version|release|launch|new model|pricing|price|cost|licen[cs]|deprecat|retir|sunset|outage|incident|interrupt|endpoint|api|sdk|mcp|vram|weight|workflow|capabilit|更新|价格|下线|发布|模型|版本|retrait|tarif/iu;

async function boundedText(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("empty");
  let bytes = 0;
  let text = "";
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) throw new Error("size");
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally { await reader.cancel(); }
}

export async function observe(feed: typeof feeds[number], previous?: Snapshot, fetcher = fetch,
  checked = new Date().toISOString()) {
  const { url, topic, scope, provider } = feed;
  if (!allowlist.has(url)) throw new Error("Source hors liste");
  const base = { url, provider, scope, topic, checked, revision, activate: false as const };
  const headers: Record<string, string> = { Accept: "text/html,text/plain,application/json,application/xml" };
  if (previous?.etag) headers["If-None-Match"] = previous.etag;
  let reason = "lecture impossible";
  try {
    const response = await fetcher(url, { method: "GET", redirect: "error", credentials: "omit",
      signal: AbortSignal.timeout(20_000), headers });
    if (response.status === 304 && previous?.etag) return { next: { ...previous, checked }, event: null };
    if (!response.ok) {
      reason = "HTTP " + response.status;
      await response.body?.cancel();
      throw new Error(reason);
    }
    if (!/^(text\/(plain|html|xml|markdown)|application\/(json|xml|atom\+xml))\b/i.test(response.headers.get("content-type") ?? "")) {
      await response.body?.cancel();
      throw new Error("format");
    }
    const raw = await boundedText(response);
    const plain = raw.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]*>/g, "\n").replace(/[ \t\r]+/g, " ").replace(/ *\n\s*/g, "\n").trim();
    if ((response.headers.get("content-type")?.startsWith("text/html") && plain.length < 200) ||
      plain.length < 40 || /just a moment\.\.\.|verify you are human|attention required!|enable javascript and cookies/i.test(plain)) {
      reason = "page vide, incomplète ou protégée";
      throw new Error("challenge");
    }
    const signals = [...new Set(plain.split("\n").filter(l => pattern.test(l)).map(l => l.slice(0, 180)))].slice(0, 80);
    const tag = response.headers.get("etag");
    const next = { hash: digest(plain), checked, signals, etag: tag && tag.length <= 512 ? tag : null };
    if (!previous) return { next, event: { ...base, kind: "baseline", hash: next.hash } };
    if (next.hash === previous.hash) return { next, event: null };
    const added = signals.filter(s => !previous.signals.includes(s)).slice(0, 8);
    const removed = previous.signals.filter(s => !signals.includes(s)).slice(0, 8);
    return { next, event: { ...base, kind: "proposal", before: previous.hash, after: next.hash,
      previousCheck: previous.checked, added, removed, review: "required",
      action: "Lire la source primaire, qualifier la portée et les droits, tester le contrat et le retour arrière en PR.",
    } };
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "TimeoutError") reason = "délai dépassé";
      if (error.message === "size") reason = "réponse trop grande";
      if (error.message === "format") reason = "type de contenu inattendu";
    }
    return { next: previous, event: { ...base, kind: "source-error", reason,
      action: "Recontrôler la source. Aucun changement de disponibilité déduit." } };
  }
}

// Persist the last good sample only. No content is interpreted as code or sent to a model.
export async function scan(directory: string, fetcher = fetch, sources = feeds) {
  await mkdir(directory, { recursive: true });
  const file = join(directory, "state.json");
  let samples: z.infer<typeof state> = {};
  try { samples = state.parse(JSON.parse(await readFile(file, "utf8"))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  const counts = { baseline: 0, proposal: 0, "source-error": 0, unchanged: 0 };
  for (const source of sources) {
    const { event, next } = await observe(source, samples[source.url], fetcher);
    if (event) {
      counts[event.kind as keyof typeof counts]++;
      await appendFile(join(directory, "review.jsonl"), JSON.stringify(event) + "\n", { mode: 0o600 });
    } else counts.unchanged++;
    if (next) samples[source.url] = next;
  }
  await writeFile(file + ".tmp", JSON.stringify(samples), { mode: 0o600 });
  await rename(file + ".tmp", file);
  return counts;
}
