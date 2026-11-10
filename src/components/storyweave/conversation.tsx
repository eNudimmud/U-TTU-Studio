"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatCredits } from "@/lib/credits";
import { assetPath } from "@/lib/site";
import type { NameProposal } from "@/lib/storyboard/u11-agent";
import type { ShownCost } from "@/lib/storyweave/cost";
import { Icon, ICON } from "./icons";
import type { TurnPhase } from "./use-turn";
import { warmIntent } from "@/lib/render/template-warm";

export type ChatItem =
  | { id: string; kind: "you"; text: string; refs?: string[] }
  | { id: string; kind: "uttu"; text: string }
  | { id: string; kind: "log"; text: string; onUndo?: () => void }
  | { id: string; kind: "resync"; text: string; onAccept: () => void; onLater: () => void }
  | ToolCard;

/** A plain request that needs a studio tool. Nothing runs before the second press. */
export interface ToolCard {
  id: string;
  kind: "tool";
  toolId: string;
  title: string;
  uses: string;
  /** Price line when it can run; otherwise why the button is off. */
  reason: string;
  blocked: boolean;
  /** When the tool needs the visitor's word that they may use this voice: the line shown until it is ticked. */
  consent: string | null;
  confirm: string;
  run: string;
  onRun: (consent: boolean) => void;
  onBoard: () => void;
  onLater: () => void;
}

function ToolCardView({ item, busy }: { item: ToolCard; busy: boolean }) {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const why = `sw-tc-${item.id}`;
  if (done) return null;
  const needsWord = Boolean(item.consent) && !agreed;
  const off = item.blocked || busy || needsWord;
  const line = item.blocked ? item.reason : busy ? t("storyweave.toolBusy") : needsWord ? item.consent! : item.reason;
  return <div className="sw-u" data-sw-tool-card={item.toolId}><img className="sw-face" src={assetPath("/brand/uttu-mark-h48.png")} alt="" /><div className="sw-confirm">
    <p className="sw-fine">{t("storyweave.toolLead")}</p>
    <h3>{item.title}</h3>
    <p className="sw-q">{item.uses}</p>
    {item.consent && !item.blocked && <label className="sw-txt sw-check"><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /> {t("outils.consent")}</label>}
    <p id={why} className="sw-mono sw-fine" data-sw-tool-cost="">{line}</p>
    <div className="sw-go">
      <button type="button" className="sw-primary" data-sw-tool-go="" aria-describedby={why} disabled={off} {...warmIntent("storyweave")} onClick={() => {
        if (!armed) { setArmed(true); return; }
        setDone(true);
        item.onRun(agreed);
      }}>{armed ? item.confirm : item.run}</button>
      <button type="button" className="sw-txt" data-sw-tool-board="" onClick={() => { setDone(true); item.onBoard(); }}>{t("storyweave.toolBoard")}</button>
      <button type="button" className="sw-txt" onClick={() => { setDone(true); item.onLater(); }}>{t("storyweave.notNow")}</button>
    </div>
  </div></div>;
}

const STEPS = ["read", "library", "writing", "fitting", "quote"] as const;

function quoteText(t: (key: string, values?: Record<string, string>) => string, quote: ShownCost): string {
  if (quote.kind === "before-launch") return t("storyweave.beforeLaunch");
  if (quote.kind === "ceiling") return t("storyweave.ceilingLine", { n: formatCredits(quote.credits) });
  if (quote.kind === "measured" || quote.kind === "billed") return t("storyweave.billedLine", { n: formatCredits(quote.credits), high: formatCredits(quote.ceiling) });
  return t("storyweave.estimatedLine", { n: formatCredits(quote.credits), high: formatCredits(quote.ceiling) });
}

function stepState(current: TurnPhase["step"], step: (typeof STEPS)[number]): "done" | "now" | "next" {
  const at = STEPS.indexOf(current);
  const index = STEPS.indexOf(step);
  if (index < at) return "done";
  if (index === at) return "now";
  return "next";
}

export function Conversation({
  items, phase, elapsed, counts, quote, proposals, onAcceptName, onConfirm, onDismiss, onStop, onSend, onOpen, seed = "", waiting = null, toolBusy = false,
}: {
  items: ChatItem[];
  phase: TurnPhase | null;
  elapsed: number;
  counts: { shots: number; library: number };
  quote: ShownCost | null;
  proposals: NameProposal[];
  onAcceptName: (proposal: NameProposal) => void;
  onConfirm: () => void;
  onDismiss: () => void;
  onStop: () => void;
  onSend: (text: string, files: File[]) => void;
  onOpen: (view: "script" | "audio") => void;
  seed?: string;
  /** A render or tool this screen is waiting on. Stop waiting never cancels the Comfy job. */
  waiting?: { text: string; onStop: () => void } | null;
  toolBusy?: boolean;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [dictateNote, setDictateNote] = useState("");
  const [folded, setFolded] = useState<number | null>(null);
  const [openThought, setOpenThought] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  useEffect(() => { if (seed) setText(current => current || seed); }, [seed]);
  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [items, phase, quote, waiting]);

  const seen = useRef(0);
  if (elapsed > 0) seen.current = elapsed;
  useEffect(() => {
    if (!phase && seen.current > 0) setFolded(seen.current);
  }, [phase]);

  const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const dictate = () => {
    const host = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = host.SpeechRecognition || host.webkitSpeechRecognition;
    if (!Ctor) { setDictateNote(t("storyweave.dictateOff")); return; }
    if (recRef.current) { recRef.current.stop(); recRef.current = null; return; }
    const rec = new Ctor();
    rec.lang = document.documentElement.lang || "en";
    rec.onresult = event => {
      const said = event.results?.[0]?.[0]?.transcript ?? "";
      if (said) setText(current => (current ? `${current} ${said}` : said));
    };
    rec.onend = () => { recRef.current = null; };
    rec.start();
    recRef.current = rec;
  };

  const send = () => {
    const value = text.trim();
    // phase updates on the next render. The ref blocks a second submit in the same turn.
    if (!value || phase || sending.current) return;
    sending.current = true;
    const files = fileRef.current?.files ? [...fileRef.current.files] : [];
    if (fileRef.current) fileRef.current.value = "";
    setText("");
    onSend(value, files);
  };
  // A tool request answers with a card, not a turn: phase never changes. The line landing in the
  // thread frees the composer; a real turn stays blocked by `phase` from its first render on.
  useEffect(() => { if (!phase) sending.current = false; }, [phase, items.length]);

  return <div className="sw-chat">
    <div className="sw-hist" ref={scroller}>
      <div className="sw-hist-in">
        {items.map(item => {
          if (item.kind === "you") return <div key={item.id} className="sw-you">{item.text}{item.refs?.length ? <small className="sw-faint"> {item.refs.map(path => path.split("/").pop()).join(", ")}</small> : null}</div>;
          if (item.kind === "uttu") return <div key={item.id} className="sw-u"><img className="sw-face" src={assetPath("/brand/uttu-mark-h48.png")} alt="" /><div>
            <p>{item.text}</p>
            <div className="sw-acts">
              <button type="button" className="sw-chip" data-sw-script-link="" onClick={() => onOpen("script")}>{t("storyweave.readScript")}</button>
              <button type="button" className="sw-chip" data-sw-audio-link="" onClick={() => onOpen("audio")}>{t("storyweave.listen")}</button>
            </div>
          </div></div>;
          if (item.kind === "tool") return <ToolCardView key={item.id} item={item} busy={toolBusy} />;
          if (item.kind === "log") return <div key={item.id} className="sw-log">{item.text}{item.onUndo && <button type="button" className="sw-txt" data-sw-undo="" onClick={item.onUndo}>{t("storyweave.undo")}</button>}</div>;
          return <div key={item.id} className="sw-log" data-sw-resync="">{item.text}
            <button type="button" className="sw-txt" onClick={item.onAccept}>{t("storyweave.resyncDo")}</button>
            <button type="button" className="sw-txt" onClick={item.onLater}>{t("storyweave.notNow")}</button>
          </div>;
        })}
        {proposals.map(proposal => <div key={`${proposal.role}:${proposal.name}`} className="sw-log">
          {proposal.name}
          <button type="button" className="sw-txt" onClick={() => onAcceptName(proposal)}>{proposal.role === "qui" ? t("storyweave.proposalCast") : t("storyweave.proposalPlace")}</button>
        </div>)}
        {phase && <div className="sw-u sw-think" data-sw-thinking="">
          <img className="sw-face" src={assetPath("/brand/uttu-mark-h48.png")} alt="" />
          <div>
            <div className="sw-head"><span className="sw-dot" /><b>{t("storyweave.thinking")}</b><span className="sw-mono sw-faint">{clock(elapsed)}</span></div>
            <ul className="sw-steps">
              {STEPS.map(step => <li key={step} className={stepState(phase.step, step) === "next" ? "" : stepState(phase.step, step) === "now" ? "is-now" : "is-done"}>{t(`storyweave.step.${step}`, { shots: String(counts.shots), library: String(counts.library) })}</li>)}
            </ul>
            {quote && <div className="sw-quote" data-sw-quote="">
              <p>{t("storyweave.quoteLead")}</p>
              <p className="sw-mono" data-sw-agent-cost="">{quoteText(t, quote)}</p>
              <div className="sw-go">
                <button type="button" className="sw-primary" data-sw-quote-go="" onClick={onConfirm}>{t("storyweave.quoteGo")}</button>
                <button type="button" className="sw-txt" onClick={onDismiss}>{t("storyweave.notNow")}</button>
              </div>
            </div>}
          </div>
        </div>}
        {!phase && folded !== null && <button type="button" className="sw-thought" aria-expanded={openThought} onClick={() => setOpenThought(open => !open)}>
          {t("storyweave.thought", { time: clock(folded) })} <Icon d={ICON.chev} size={16} />
        </button>}
        {openThought && !phase && <ul className="sw-steps">{STEPS.map(step => <li key={step} className="is-done">{t(`storyweave.step.${step}`, { shots: String(counts.shots), library: String(counts.library) })}</li>)}</ul>}
      </div>
    </div>
    <div className="sw-dock"><div className="sw-dock-in">
      {waiting && <div className="sw-wait" data-sw-waiting="" role="status">
        <span className="sw-dot" /><span>{waiting.text}</span>
        <button type="button" className="sw-txt" data-sw-stop-waiting="" aria-describedby="sw-wait-why" onClick={waiting.onStop}>{t("storyweave.stopWaiting")}</button>
        <small id="sw-wait-why" className="sw-faint">{t("storyweave.stopWaitingNote")}</small>
      </div>}
      <form className="sw-ask" onSubmit={event => { event.preventDefault(); send(); }}>
        <input ref={fileRef} className="sw-sr" type="file" multiple aria-hidden="true" tabIndex={-1} data-sw-file="" onChange={() => undefined} />
        <button type="button" className="sw-ib" aria-label={t("storyweave.attach")} onClick={() => fileRef.current?.click()}><Icon d={ICON.plus} /></button>
        <input value={text} placeholder={t("storyweave.ask")} aria-label={t("storyweave.ask")} data-sw-ask="" onChange={event => setText(event.target.value)} />
        <button type="button" className="sw-ib" aria-label={t("storyweave.dictate")} onClick={dictate}><Icon d={ICON.mic} /></button>
        {phase && !phase.sent && <button type="button" className="sw-stop" data-sw-stop="" aria-label={t("storyweave.stop")} onClick={onStop}><i />{t("storyweave.stop")}</button>}
        {!phase && <button type="submit" className="sw-ib" aria-label={t("storyweave.send")} data-sw-send="" disabled={!text.trim()} aria-describedby="sw-send-why"><Icon d={ICON.send} /></button>}
      </form>
      <p id="sw-send-why" className="sw-note">{dictateNote || (!text.trim() && !phase ? t("storyweave.sendNeed") : t("storyweave.stopNote"))}</p>
    </div></div>
  </div>;
}

interface SpeechRec {
  lang: string;
  onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
