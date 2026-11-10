"use client";

// Uttu proposes one studio tool. The visitor confirms. runOutil stays in the session.
// Every tool comes from the shared catalogue (studioToolBindings); nothing here keeps a second list.

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatCredits } from "@/lib/credits";
import type { ShownCost } from "@/lib/storyweave/cost";
import type { SwCue } from "@/lib/storyweave/script";
import {
  proposeAudio, studioToolBindings, type AudioRole, type Need, type ToolBinding, type ToolHave,
} from "@/lib/storyweave/studio-tools";
import { toolPlan } from "@/lib/storyweave/tool-intent";
import { filtreOutils } from "@/lib/studio-prefs";
import { useStudio } from "../app/studio-session";
import { prefetchPanel, warmIntent } from "@/lib/render/template-warm";

type T = (key: string, values?: Record<string, string>) => string;

const ROLE: Record<SwCue["group"], AudioRole> = {
  narration: "voice",
  dialogue: "dialogue",
  music: "music",
  sound: "effect",
};

export interface ToolRequest {
  cueId: string | null;
  /** The shot the tool works on: its picture or take is the input, and the result goes back to it. */
  shotId?: string | null;
  binding: ToolBinding;
  prompt: string;
  audio?: File;
  audio2?: File;
  /** A picture the visitor attached in the chat, used before the shot's own picture. */
  image?: File;
  consent: boolean;
}

export function priceText(t: T, cost: ShownCost): string {
  if (cost.kind === "before-launch") return t("storyweave.beforeLaunch");
  if (cost.kind === "ceiling") return t("storyweave.ceilingLine", { n: formatCredits(cost.credits) });
  if (cost.kind === "estimated") return t("storyweave.estimatedLine", { n: formatCredits(cost.credits), high: formatCredits(cost.ceiling) });
  return t("storyweave.billedLine", { n: formatCredits(cost.credits), high: formatCredits(cost.ceiling) });
}

export function bindingCost(binding: ToolBinding): ShownCost {
  if (binding.credits === null || binding.ceiling === null || binding.basis === "none") return { kind: "before-launch" };
  if (binding.basis === "measured") return { kind: "billed", credits: binding.credits, ceiling: binding.ceiling };
  return { kind: "estimated", credits: binding.credits, ceiling: binding.ceiling };
}

const KNOWN_WHY = new Set(["multi", "h3Audio", "entree3d", "splat", "clone", "texte", "masque", "svg"]);

function whyText(t: T, reason: string | null): string {
  if (reason && KNOWN_WHY.has(reason)) return t(`outils.why.${reason}`);
  return reason || t("storyweave.toolSoon", { reason: "unwired" });
}

export const NEED_KEY: Record<Need, string> = {
  text: "storyweave.toolNeedText",
  image: "storyweave.toolNeedImage",
  image2: "storyweave.toolNeedImage2",
  video: "storyweave.toolNeedVideo",
  audio: "storyweave.toolNeedAudio",
  audio2: "storyweave.toolNeedVoice",
  consent: "storyweave.toolNeedConsent",
};

/** The one line under a tool button: its price when it can run, else why it can't. */
export function toolReason(t: T, binding: ToolBinding, have: ToolHave): { blocked: boolean; text: string } {
  const plan = toolPlan(binding, have);
  if (plan.blocked === "hidden") return { blocked: true, text: t("storyweave.toolHidden") };
  if (plan.blocked === "soon") return { blocked: true, text: t("storyweave.toolSoon", { reason: whyText(t, binding.reason) }) };
  if (plan.blocked === "missing") return { blocked: true, text: t("storyweave.toolMissing", { need: plan.missing.map(item => t(NEED_KEY[item])).join(", ") }) };
  return { blocked: false, text: `${priceText(t, bindingCost(binding))}${binding.perLength ? ` ${t("storyweave.toolPerLength")}` : ""}` };
}

export function confirmText(t: T, binding: ToolBinding): string {
  const name = t(`outils.t.${binding.id}.title`);
  if (binding.credits === null || binding.ceiling === null) return t("storyweave.toolRun", { name });
  return t("storyweave.toolConfirm", { name, n: formatCredits(binding.credits), high: formatCredits(binding.ceiling) });
}

/** Two reference recordings: the sound to work on, and (for a voice change) the voice to take on. */
function useRefs() {
  const [audio, setAudio] = useState<File | null>(null);
  const [audio2, setAudio2] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  return { audio, setAudio, audio2, setAudio2, consent, setConsent };
}

function RefInputs({ refs }: { refs: ReturnType<typeof useRefs> }) {
  const { t } = useI18n();
  return <div className="sw-refs">
    <label className="sw-txt" data-sw-ref-audio="">
      {refs.audio ? refs.audio.name : t("storyweave.toolNeedAudio")}
      <input className="sw-sr" type="file" accept="audio/*" onChange={event => refs.setAudio(event.target.files?.[0] ?? null)} />
    </label>
    <label className="sw-txt" data-sw-ref-voice="">
      {refs.audio2 ? refs.audio2.name : t("storyweave.voiceRef")}
      <input className="sw-sr" type="file" accept="audio/*" onChange={event => refs.setAudio2(event.target.files?.[0] ?? null)} />
    </label>
    {(refs.audio || refs.audio2) && <label className="sw-txt sw-check"><input type="checkbox" checked={refs.consent} onChange={event => refs.setConsent(event.target.checked)} /> {t("outils.consent")}</label>}
  </div>;
}

export function SoundDesk({
  cues, busy, onRun,
}: {
  cues: SwCue[];
  busy: boolean;
  onRun: (request: ToolRequest) => void;
}) {
  const { t } = useI18n();
  const studio = useStudio();
  const filters = filtreOutils(studio.prefs);
  const refs = useRefs();
  const [armed, setArmed] = useState<string | null>(null);
  const have = useMemo<ToolHave>(() => ({
    text: true, image: false, image2: false, video: false,
    audio: Boolean(refs.audio), audio2: Boolean(refs.audio2), consent: refs.consent,
  }), [refs.audio, refs.audio2, refs.consent]);

  const rows = cues.filter(cue => !cue.recorded).map(cue => {
    const proposal = proposeAudio(ROLE[cue.group], { ...have, text: Boolean(cue.label.trim()) }, filters);
    return proposal ? { cue, proposal } : null;
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return <div className="sw-tools" data-sw-sound="">
    <RefInputs refs={refs} />
    {rows.map(({ cue, proposal }, index) => {
      const { binding, hidden } = proposal;
      const reason = toolReason(t, binding, { ...have, text: Boolean(cue.label.trim()) });
      const id = `sw-tool-${cue.id}`;
      return <div key={cue.id} className="sw-confirm" data-sw-proposal={binding.id}>
        <h3>{t(`outils.t.${binding.id}.title`)}</h3>
        <p className="sw-q">{cue.label}</p>
        <p id={id} className="sw-fine">{busy && !reason.blocked ? t("storyweave.toolBusy") : reason.text}{hidden.length ? ` ${t("storyweave.toolHidden")}` : ""}</p>
        <div className="sw-go">
          <button
            type="button"
            className="sw-primary"
            data-sw-record={index === 0 ? "" : undefined}
            aria-describedby={id}
            disabled={reason.blocked || busy}
            onClick={() => {
              if (armed !== cue.id) { setArmed(cue.id); return; }
              setArmed(null);
              onRun({ cueId: cue.id, binding, prompt: cue.label, audio: refs.audio ?? undefined, audio2: refs.audio2 ?? undefined, consent: refs.consent });
            }}
          >{armed === cue.id ? confirmText(t, binding) : t("storyweave.toolRun", { name: t(`outils.t.${binding.id}.title`) })}</button>
        </div>
      </div>;
    })}
    <ToolList have={have} refs={refs} busy={busy} onRun={onRun} shotId={null} />
  </div>;
}

/** Every catalogue tool for this shot: its picture and take are the inputs, the result goes back to it. */
export function ShotTools({ shotId, prompt, picture, take, busy, onRun }: {
  shotId: string;
  prompt: string;
  picture: boolean;
  take: boolean;
  busy: boolean;
  onRun: (request: ToolRequest) => void;
}) {
  const refs = useRefs();
  const have = useMemo<ToolHave>(() => ({
    text: Boolean(prompt.trim()), image: picture, image2: picture, video: take,
    audio: Boolean(refs.audio), audio2: Boolean(refs.audio2), consent: refs.consent,
  }), [prompt, picture, take, refs.audio, refs.audio2, refs.consent]);
  return <div className="sw-tools" data-sw-shot-tools="">
    <ToolList have={have} refs={refs} busy={busy} onRun={request => onRun({ ...request, prompt })} shotId={shotId} titleKey="storyweave.shotTools" />
  </div>;
}

function ToolList({
  have, refs, busy, onRun, shotId, titleKey = "storyweave.tools",
}: {
  have: ToolHave;
  refs: ReturnType<typeof useRefs>;
  busy: boolean;
  onRun: (request: ToolRequest) => void;
  shotId: string | null;
  titleKey?: string;
}) {
  const { t } = useI18n();
  const studio = useStudio();
  useEffect(() => { prefetchPanel("storyweave"); }, []);
  const filters = filtreOutils(studio.prefs);
  const [armed, setArmed] = useState<string | null>(null);
  const bindings = studioToolBindings(filters).filter(binding => binding.state !== "masque");
  const scope = shotId ? "shot" : "all";
  return <details className="sw-fold" data-sw-tools={scope}>
    <summary><h3>{t(titleKey)}</h3><span className="sw-n">{bindings.length}</span></summary>
    {shotId && <RefInputs refs={refs} />}
    {bindings.map(binding => {
      const reason = toolReason(t, binding, have);
      const why = `sw-why-${scope}-${binding.id}`;
      return <div key={binding.id} className="sw-cue" data-sw-tool={binding.id} data-sw-tool-state={binding.state}>
        <span><b>{t(`outils.t.${binding.id}.title`)}</b><small id={why}>{busy && !reason.blocked ? t("storyweave.toolBusy") : reason.text}</small></span>
        <button
          type="button"
          className="sw-txt"
          aria-describedby={why}
          disabled={reason.blocked || busy}
          {...warmIntent("storyweave")}
          onClick={() => {
            if (armed !== binding.id) { setArmed(binding.id); return; }
            setArmed(null);
            onRun({ cueId: null, shotId, binding, prompt: "", audio: refs.audio ?? undefined, audio2: refs.audio2 ?? undefined, consent: refs.consent });
          }}
        >{armed === binding.id ? confirmText(t, binding) : t("storyweave.toolRun", { name: t(`outils.t.${binding.id}.title`) })}</button>
      </div>;
    })}
  </details>;
}
