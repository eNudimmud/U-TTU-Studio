"use client";
// Uttu, the studio's one agent: a small model on the visitor's own Comfy account via
// /studio-agent/chat, paid per message (« ≈ X crédits estimés »), accepted once per session.
// Without a linked account it only invites to link; cost questions are priced here, by the
// studio, never by the model. The model never launches anything: it proposes, the visitor clicks.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { assetPath } from "@/lib/site";
import { withCreditCounts } from "@/lib/credits";
import { OPEN_WEIGHTS_MODE } from "@/lib/open-weights";
import { routerChatAllowed } from "@/lib/agent/conversation-route";
import { useI18n } from "@/components/i18n/provider";
import { asksCost, formatCr, localReply, searchFaq, simulateText, toolHref, type FaqHit, type Knowledge, type SimResult, type UttuLocale } from "@/lib/agent/uttu";
import { HISTORY, MAX_MESSAGE, type AgentAction, type AgentErrorCode, type ChatResult, type ProjectContext } from "@/lib/agent/uttu-comfy";
import { messageCredits } from "@/lib/storyweave/cost";
import { bytesToBase64 } from "@/lib/router/media";
import { DESCRIBE_MODEL, describeStillBody, readGeminiText } from "@/lib/router/nov15";
import { useStudio } from "./studio-session";

const LOG_KEY = "u-ttu-uttu-log";
/** Per-session consent to paid messages. sessionStorage: it ends with the tab. */
const ACCEPT_KEY = "u-ttu-uttu-comfy-ok";
const ERROR_CODES: readonly AgentErrorCode[] = ["auth", "credits", "subscription", "busy", "invalid", "refused", "network", "timeout", "failed", "ineligible"];
const ERROR_ACTS: Partial<Record<AgentErrorCode, Act[]>> = { auth: ["connect"], credits: ["guide"], subscription: ["guide"] };
function session(key: string): string | null { try { return window.sessionStorage.getItem(key); } catch { return null; } }
function setSession(key: string, value: string) { try { window.sessionStorage.setItem(key, value); } catch {} }

let cache: Promise<Knowledge> | null = null;
function loadKnowledge(): Promise<Knowledge> {
  cache ??= fetch(assetPath("/agent/knowledge.json"), { cache: "force-cache" }).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Knowledge>; });
  cache.catch(() => { cache = null; });
  return cache;
}

type Act = "guide" | "connect" | "sim" | "plan";
interface Turn { role: "user" | "assistant"; text: string; at: number; hits?: FaqHit[]; sim?: SimResult; acts?: Act[]; plan?: string; comfy?: { credits: number; measured: boolean }; tool?: string; local?: boolean; error?: AgentErrorCode }
const FAQ_ACTS: Record<string, Act[]> = { start: ["guide"], key: ["connect"], subscription: ["guide"], credits: ["guide"], cost: ["sim"], estimate: ["sim"] };

function readLog(): Turn[] {
  try { const raw = JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "[]"); return Array.isArray(raw) ? raw.slice(-30) : []; } catch { return []; }
}

/**
 * The panel opened by the top bar's « U*TTU »: a short greeting, the conversation, two or three
 * question ideas, the field, the price per message. Everything else (Comfy account, notes, the
 * production plan) waits behind « Plus d’options », passed in as `more`.
 */
export function UttuFree({ locale, isAction, onPlan, refs = [], project, more, moreOpen = false, onMore }: { locale: UttuLocale; isAction(text: string): boolean; onPlan(text: string): void; refs?: string[]; project?: ProjectContext | null; more?: ReactNode; moreOpen?: boolean; onMore?(open: boolean): void }) {
  const { t } = useI18n();
  const { connected, setSheet, agentAuth, linkMode } = useStudio();
  const [knowledge, setKnowledge] = useState<Knowledge | null>(null);
  const [failed, setFailed] = useState(false);
  const [log, setLog] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
    const [accepted, setAccepted] = useState(false);
  const [held, setHeld] = useState<string | null>(null);
  const [still, setStill] = useState<File | null>(null);
  const [describing, setDescribing] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const comfy = connected;
  // Open-weights mode: agentEngine is Qwen3-VL. Do not POST /studio-agent/chat (403 ineligible).
  const native = !routerChatAllowed(OPEN_WEIGHTS_MODE);
  const ceiling = useMemo(() => messageCredits(knowledge), [knowledge]);
  const cost = formatCr(locale, ceiling);
  // The figure the line shows (one decimal) picks singular or plural.
  const costN = Math.round(ceiling * 10) / 10;

  useEffect(() => {
    setLog(readLog()); loadKnowledge().then(setKnowledge, () => setFailed(true));
    setAccepted(session(ACCEPT_KEY) === "1");
  }, []);
  const gateRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (held !== null) requestAnimationFrame(() => { gateRef.current?.scrollIntoView({ block: "nearest" }); gateRef.current?.querySelector<HTMLButtonElement>("[data-uttu-accept]")?.focus(); }); }, [held]);
  useEffect(() => {
    try { window.localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-30))); } catch {}
    const node = logRef.current; if (node) node.scrollTop = node.scrollHeight;
  }, [log]);

  function answer(value: string): Turn {
    const at = Date.now();
    if (!knowledge) return { role: "assistant", text: t(failed ? "uttu.loadError" : "uttu.loading"), at };
    const reply = localReply(knowledge, locale, value, isAction(value));
    if (reply?.kind === "sim") return { role: "assistant", text: t("uttu.sim.reply"), at, sim: reply.sim, local: true };
    if (reply?.kind === "faq") return { role: "assistant", text: reply.hits[0].text, at, hits: reply.hits, local: true };
    if (reply?.kind === "tool") return { role: "assistant", text: t("uttu.toolHint"), at, tool: reply.tool, local: true };
    if (reply?.kind === "plan") return { role: "assistant", text: t("uttu.planHint"), at, acts: native ? ["plan"] : ["plan", "connect"], plan: value, local: native };
    if (native) {
      const hit = searchFaq(knowledge, locale, value, 1)[0];
      if (hit) return { role: "assistant", text: hit.text, at, hits: [hit], local: true };
      return { role: "assistant", text: t("uttu.comfy.nativeGuide"), at, local: true };
    }
    return { role: "assistant", text: t("uttu.comfy.invite", { n: costN, cost }), at, acts: ["connect"] };
  }
  function send(value = text) {
    const clean = value.trim().slice(0, MAX_MESSAGE); if (!clean) return;
    if (comfy && routerChatAllowed(OPEN_WEIGHTS_MODE)) { void sendComfy(clean); return; }
    setLog(current => [...current, { role: "user" as const, text: clean, at: Date.now() }, answer(clean)].slice(-30));
    setText("");
  }
  /** Paid path. Nothing leaves the browser before the visitor accepted this session. */
  async function sendComfy(clean: string, ok = accepted) {
    if (busy.current) return;
    // A priced question is answered by the studio itself, for free.
    const sim = knowledge && asksCost(clean) ? simulateText(knowledge, locale, clean) : null;
    if (sim) {
      setLog(current => [...current, { role: "user" as const, text: clean, at: Date.now() }, { role: "assistant" as const, text: t("uttu.sim.reply"), at: Date.now(), sim, acts: ["sim" as const], local: true }].slice(-30));
      setText(""); return;
    }
    if (!ok) { setHeld(clean); return; }
    busy.current = true; setPending(true); setText("");
    const history = log.filter(turn => !turn.error).slice(-HISTORY).map(turn => ({ role: turn.role, text: turn.text }));
    setLog(current => [...current, { role: "user" as const, text: clean, at: Date.now() }].slice(-30));
    let turn: Turn;
    try {
      const auth = await agentAuth();
      if (!auth) throw Object.assign(new Error("auth"), { code: "auth" });
      const response = await fetch(assetPath("/studio-agent/chat"), { method: "POST", headers: { "content-type": "application/json", ...auth }, body: JSON.stringify({ message: refs.length ? `${clean}\n\n${t("uttu.refs", { list: refs.join(", ") })}`.slice(0, MAX_MESSAGE) : clean, history, locale, ...(project ? { project } : {}) }), cache: "no-store" });
      const data = await response.json().catch(() => ({})) as Partial<ChatResult> & { error?: string };
      if (!response.ok || typeof data.reply !== "string") throw Object.assign(new Error("router"), { code: data.error ?? "failed" });
      const action = (data.action ?? { kind: "none", tool: null, request: null }) as AgentAction;
      turn = { role: "assistant", text: data.reply, at: Date.now(), comfy: { credits: Number(data.credits) || 0, measured: !!data.measured },
        tool: action.kind === "open_tool" && action.tool ? action.tool : undefined,
        acts: action.kind === "plan" ? ["plan"] : undefined, plan: action.kind === "plan" ? action.request ?? clean : undefined };
    } catch (error) {
      const raw = (error as { code?: string })?.code;
      const code = (ERROR_CODES as readonly string[]).includes(raw ?? "") ? raw as AgentErrorCode : "network";
      turn = { role: "assistant", text: t(`uttu.comfy.errors.${code}`), at: Date.now(), error: code, acts: ERROR_ACTS[code] };
    }
    setLog(current => [...current, turn].slice(-30));
    busy.current = false; setPending(false);
  }
  function accept() {
    setAccepted(true); setSession(ACCEPT_KEY, "1");
    const message = held; setHeld(null);
    if (message === "\u0000describe") { void describe(true); return; }
    if (message) void sendComfy(message, true);
  }
  async function describe(ok = accepted) {
    if (!still || busy.current || describing) return;
    if (!ok) { setHeld("\u0000describe"); return; }
    busy.current = true; setDescribing(true);
    const name = still.name;
    setLog(current => [...current, { role: "user" as const, text: t("uttu.describe.button") + " · " + name, at: Date.now() }].slice(-30));
    let turn: Turn;
    try {
      const auth = await agentAuth();
      if (!auth) throw Object.assign(new Error("auth"), { code: "auth" });
      const mime = still.type.startsWith("image/") ? still.type : "image/jpeg";
      const response = await fetch(assetPath(`/api/router/v2/models/${DESCRIBE_MODEL}`), {
        method: "POST",
        headers: { "content-type": "application/json", ...auth },
        body: JSON.stringify(describeStillBody(bytesToBase64(new Uint8Array(await still.arrayBuffer())), mime)),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      const text = response.ok ? readGeminiText(data) : null;
      if (!text) throw Object.assign(new Error("router"), { code: "failed" });
      const spent = Number(response.headers.get("x-comfy-credits-used"));
      turn = { role: "assistant", text, at: Date.now(), comfy: { credits: Number.isFinite(spent) && spent >= 0 ? spent : 0.08, measured: Number.isFinite(spent) && spent >= 0 } };
    } catch (error) {
      const raw = (error as { code?: string })?.code;
      const code = (ERROR_CODES as readonly string[]).includes(raw ?? "") ? raw as AgentErrorCode : "network";
      turn = { role: "assistant", text: code === "network" || code === "failed" ? t("uttu.describe.fail") : t(`uttu.comfy.errors.${code}`), at: Date.now(), error: code, acts: ERROR_ACTS[code] };
    }
    setLog(current => [...current, turn].slice(-30));
    busy.current = false; setDescribing(false);
  }
  function act(kind: Act, turn: Turn) {
    if (kind === "connect") { setSheet("connect"); return; }
    if (kind === "plan") { onPlan(turn.plan ?? ""); return; }
  }

  const perMessage = t("uttu.perMessage", { n: Number(ceiling.toFixed(1)) });
  const asked = log.some(turn => turn.role === "user");
  return <section className="u-uttu-free" data-uttu="" data-uttu-engine={native ? "native-qwen3vl" : "router-chat"} aria-labelledby="u-uttu-log-title">
    <h3 id="u-uttu-log-title" className="sr-only">{t("uttu.log")}</h3>
    <a className="u-link" data-open-guide="" href={assetPath("/guide")}>{t("chrome.openGuide")}</a>
    <div className="u-uttu-log" data-uttu-log="" role="log" aria-live="polite" aria-label={t("uttu.log")} ref={logRef}>
      <article data-role="assistant" className="u-uttu-hello"><p>{t("uttu.greeting")}</p></article>
      {log.map((turn, i) => <article key={`${turn.at}-${i}`} data-role={turn.role}>
        <strong>{turn.role === "user" ? t("uttu.you") : t("uttu.me")}</strong>
        <p>{turn.text}</p>
        {turn.sim && <SimView sim={turn.sim} locale={locale} />}
        {turn.hits && turn.hits.length > 1 && <p className="u-small">{t("uttu.seeAlso")} {turn.hits.slice(1).map((hit, n) => <span key={hit.id}>{n > 0 && " · "}{hit.href ? <a href={assetPath(hit.href)}>{hit.title}</a> : <button type="button" className="u-link" onClick={() => send(hit.title)}>{hit.title}</button>}</span>)}</p>}
        {turn.hits?.[0]?.href && turn.role === "assistant" && <a className="u-uttu-go" href={assetPath(turn.hits[0].href)}>{t("uttu.open")} · {turn.hits[0].title}</a>}
        {turn.tool && knowledge && <ToolLink id={turn.tool} knowledge={knowledge} locale={locale} />}
        {turn.comfy && <p className="u-small u-uttu-spent" data-uttu-spent="">{t(turn.comfy.measured ? "uttu.comfy.spent" : "uttu.comfy.spentMax", { n: Math.round(Math.max(0.01, turn.comfy.credits) * 100) / 100, cost: new Intl.NumberFormat(locale === "en" ? "en-GB" : locale, { maximumFractionDigits: 2 }).format(Math.max(0.01, turn.comfy.credits)) })}</p>}
        {turn.local && <p className="u-small">{t("uttu.comfy.local")}</p>}
        {turn.acts && turn.acts.length > 0 && <div className="u-uttu-acts" data-uttu-error={turn.error}>{turn.acts.filter(kind => kind !== "sim").map(kind => kind === "guide"
          ? <a key={kind} className="u-secondary" data-uttu-act={kind} href={assetPath("/guide")}>{t("uttu.guide.plan.link")}</a>
          : <button key={kind} type="button" className="u-secondary" data-uttu-act={kind} onClick={() => act(kind, turn)}>
            {kind === "connect" ? t("uttu.guide.key.button") : t("uttu.planButton")}
          </button>)}</div>}
      </article>)}
      {pending && <p className="u-small" data-uttu-pending="" role="status">{t("uttu.comfy.thinking")}</p>}
      {failed && <p className="u-small" role="alert">{t("uttu.loadError")}</p>}
    </div>
    {comfy && held !== null && <div className="u-uttu-gate" ref={gateRef} role="alertdialog" aria-labelledby="u-uttu-gate-title" data-uttu-gate="">
      <strong id="u-uttu-gate-title">{t("uttu.comfy.gateTitle")}</strong>
      <p className="u-small">{t("uttu.comfy.gateBody", { n: costN, cost })}</p>
      <div className="u-uttu-acts">
        <button type="button" className="u-primary" data-uttu-accept="" onClick={accept}>{t("uttu.comfy.accept")}</button>
        <button type="button" className="u-secondary" data-uttu-decline="" onClick={() => setHeld(null)}>{t("uttu.comfy.decline")}</button>
      </div>
    </div>}
    {!asked && <div className="u-uttu-suggest" role="group" aria-label={t("uttu.suggest")}>
      {(["start", "cost", "cancel"] as const).map(key => <button key={key} type="button" className="u-chip" data-uttu-suggest={key} onClick={() => send(t(`uttu.suggestions.${key}`))}>{t(`uttu.suggestions.${key}`)}</button>)}
    </div>}
    {refs.length > 0 && <p className="u-small" data-uttu-refs="">{t("uttu.refs", { list: refs.join(", ") })}</p>}
    {comfy && !native && <div className="u-uttu-describe" data-uttu-describe="">
      <p className="u-small">{t("uttu.describe.hint")}</p>
      <p className="u-small" id="u-uttu-describe-why" data-uttu-describe-price="">{t("uttu.describe.price")} {t("uttu.describe.empty")}</p>
      <label className="u-chip u-file-chip" data-uttu-describe-file="">
        <span>{still ? still.name : t("uttu.describe.pick")}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setStill(event.target.files?.[0] ?? null)} />
      </label>
      <button type="button" className="u-secondary" data-uttu-describe-go="" aria-describedby="u-uttu-describe-why" disabled={!still || describing || pending} onClick={() => void describe()}>{t("uttu.describe.button")}</button>
    </div>}
    <form className="u-uttu-ask" onSubmit={e => { e.preventDefault(); send(); }}>
      <label className="u-field"><span className="sr-only">{t("uttu.ask")}</span>
        <textarea data-uttu-input="" rows={1} maxLength={MAX_MESSAGE} value={text} placeholder={t("uttu.ask")} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
      </label>
      <button type="submit" className="u-primary u-uttu-send" data-uttu-send="" aria-busy={pending || undefined} aria-label={comfy ? t("uttu.comfy.send") : t("uttu.send")} title={comfy ? t("uttu.comfy.send") : t("uttu.send")}><span aria-hidden="true">↑</span></button>
    </form>
    {text.length > MAX_MESSAGE - 100 && <p className="u-small u-uttu-count" data-uttu-count="">{t("uttu.comfy.counter", { n: text.length, max: MAX_MESSAGE })}</p>}
    {connected && !native ? <p className="u-small u-uttu-price" data-uttu-mode="comfy" data-uttu-price="">{perMessage}</p> : <p className="u-small u-uttu-price" data-uttu-invite="">
      <span data-uttu-price="">{native ? t("uttu.comfy.local") : perMessage}</span>
      {!connected && <button type="button" className="u-link u-uttu-connect" data-uttu-invite-connect="" onClick={() => setSheet("connect")}>{t("uttu.connectShort")}</button>}
    </p>}
    <details className="u-uttu-more" data-uttu-more="" open={moreOpen} onToggle={e => onMore?.((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>{t("uttu.more")}</summary>
      <div className="u-uttu-more-body">
        <p className="u-small">{t("uttu.comfy.welcome")}</p>
        {comfy ? <p className="u-small" data-uttu-paid-note="">{t(native ? "uttu.comfy.nativeNote" : linkMode === "session" ? "uttu.comfy.paidNoteSession" : "uttu.comfy.paidNote")}</p>
          : <div className="u-uttu-invite"><p className="u-small">{t("uttu.comfy.invite", { n: costN, cost })}</p><button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("uttu.comfy.inviteButton")}</button></div>}
        {knowledge && <p className="u-small u-uttu-version" data-uttu-version={knowledge.version.short}>{t("uttu.version", { version: knowledge.version.short })}</p>}
        {more}
      </div>
    </details>
  </section>;
}


function SimView({ sim, locale }: { sim: SimResult; locale: UttuLocale }) {
  const { t } = useI18n();
  const f = (n: number) => formatCr(locale, n);
  return <div className="u-uttu-sim" data-uttu-result="">
    <ul>{sim.lines.map(line => <li key={line.item.id}>{t("uttu.sim.line", withCreditCounts({ qty: line.qty, name: line.item.title, low: f(line.low), high: f(line.high) }, "high"))}</li>)}</ul>
    <p className="u-uttu-total" data-uttu-total="">{t("uttu.sim.total", withCreditCounts({ low: f(sim.low), high: f(sim.high) }, "high"))}</p>
    {sim.unknown.length > 0 && <p className="u-small">{t("uttu.sim.unknown", { list: sim.unknown.join(", ") })}</p>}
    {sim.tranche && <p className="u-small">{t("uttu.sim.perBlock")}</p>}
    <p className="u-small">{t("uttu.sim.note")}</p>
  </div>;
}


/** The model names a tool; the studio links it and prices it from the registry. Launch stays in the tool. */
function ToolLink({ id, knowledge, locale }: { id: string; knowledge: Knowledge; locale: UttuLocale }) {
  const { t } = useI18n();
  const L = knowledge.locales[locale];
  const tool = knowledge.tools.find(item => item.id === id);
  const task = knowledge.tasks.find(item => item.options.some(option => option.tool === id));
  // A knowledge file built without open-weights mode can still name a partner tool: no link to a hidden page.
  if ((!tool && !task) || (OPEN_WEIGHTS_MODE && tool?.partenaire)) return null;
  const model = task ? L.tasks[task.id]?.options[task.options.findIndex(option => option.tool === id)]?.model : undefined;
  const name = L.tools[id]?.title ?? (task && model ? `${L.tasks[task.id].title} · ${model}` : id);
  return <p className="u-uttu-tool">
    <a className="u-uttu-go" data-uttu-tool={id} href={assetPath(toolHref(id))}>{t("uttu.comfy.openTool", { name })}</a>
    {tool?.cost && <span className="u-small" data-uttu-tool-cost=""> · {t("uttu.comfy.toolCost", withCreditCounts({ low: formatCr(locale, tool.cost[0]), high: formatCr(locale, tool.cost[1]) }, "high"))}</span>}
  </p>;
}
