"use client";

// Uttu proposes one studio tool. The visitor confirms. runOutil stays in the session.

import { useMemo, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatCredits } from "@/lib/credits";
import type { ShownCost } from "@/lib/storyweave/cost";
import type { SwCue } from "@/lib/storyweave/script";
import {
  missingNeeds, proposeAudio, studioToolBindings, type AudioRole, type Need, type ToolBinding, type ToolHave,
} from "@/lib/storyweave/studio-tools";
import { filtreOutils } from "@/lib/studio-prefs";
import { useStudio } from "../app/studio-session";

const ROLE: Record<SwCue["group"], AudioRole> = {
  narration: "voice",
  dialogue: "dialogue",
  music: "music",
  sound: "effect",
};

export interface ToolRequest {
  cueId: string | null;
  binding: ToolBinding;
  prompt: string;
  audio?: File;
  consent: boolean;
}

function priceText(t: (key: string, values?: Record<string, string>) => string, cost: ShownCost): string {
  if (cost.kind === "before-launch") return t("storyweave.beforeLaunch");
  if (cost.kind === "ceiling") return t("storyweave.ceilingLine", { n: formatCredits(cost.credits) });
  if (cost.kind === "estimated") return t("storyweave.estimatedLine", { n: formatCredits(cost.credits), high: formatCredits(cost.ceiling) });
  return t("storyweave.billedLine", { n: formatCredits(cost.credits), high: formatCredits(cost.ceiling) });
}

function bindingCost(binding: ToolBinding): ShownCost {
  if (binding.credits === null || binding.ceiling === null || binding.basis === "none") return { kind: "before-launch" };
  if (binding.basis === "measured") return { kind: "billed", credits: binding.credits, ceiling: binding.ceiling };
  return { kind: "estimated", credits: binding.credits, ceiling: binding.ceiling };
}

const KNOWN_WHY = new Set(["multi", "h3Audio", "entree3d", "splat", "clone", "texte", "masque", "svg"]);

function whyText(t: (key: string, values?: Record<string, string>) => string, reason: string | null): string {
  if (reason && KNOWN_WHY.has(reason)) return t(`outils.why.${reason}`);
  return reason || t("storyweave.toolSoon", { reason: "unwired" });
}

const NEED_KEY: Record<Need, string> = {
  text: "storyweave.toolNeedText",
  image: "storyweave.toolNeedImage",
  image2: "storyweave.toolNeedImage2",
  video: "storyweave.toolNeedVideo",
  audio: "storyweave.toolNeedAudio",
  consent: "storyweave.toolNeedConsent",
};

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
  const [audio, setAudio] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const have = useMemo<ToolHave>(() => ({
    text: true,
    image: false,
    image2: false,
    video: false,
    audio: Boolean(audio),
    consent,
  }), [audio, consent]);

  const rows = cues.filter(cue => !cue.recorded).map(cue => {
    const proposal = proposeAudio(ROLE[cue.group], { ...have, text: Boolean(cue.label.trim()) }, filters);
    return proposal ? { cue, proposal } : null;
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return <div className="sw-tools" data-sw-sound="">
    <label className="sw-txt" data-sw-ref-audio="">
      {t("storyweave.toolNeedAudio")}
      <input className="sw-sr" type="file" accept="audio/*" onChange={event => setAudio(event.target.files?.[0] ?? null)} />
    </label>
    {audio && <label className="sw-txt"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> {t("outils.consent")}</label>}
    {rows.map(({ cue, proposal }, index) => {
      const { binding, missing, hidden } = proposal;
      const blocked = binding.state !== "pret" || missing.length > 0;
      const reason = binding.state === "masque"
        ? t("storyweave.toolHidden")
        : binding.state === "bientot"
          ? t("storyweave.toolSoon", { reason: whyText(t, binding.reason) })
          : missing.length
            ? t("storyweave.toolMissing", { need: missing.map(item => t(NEED_KEY[item])).join(", ") })
            : priceText(t, bindingCost(binding));
      const id = `sw-tool-${cue.id}`;
      return <div key={cue.id} className="sw-confirm" data-sw-proposal={binding.id}>
        <h3>{t(`outils.t.${binding.id}.title`)}</h3>
        <p className="sw-q">{cue.label}</p>
        <p id={id} className="sw-fine">{reason}{binding.perLength ? ` ${t("storyweave.toolPerLength")}` : ""}{hidden.length ? ` ${t("storyweave.toolHidden")}` : ""}</p>
        <div className="sw-go">
          <button
            type="button"
            className="sw-primary"
            data-sw-record={index === 0 ? "" : undefined}
            aria-describedby={id}
            disabled={blocked || busy}
            onClick={() => {
              if (armed !== cue.id) { setArmed(cue.id); return; }
              setArmed(null);
              onRun({ cueId: cue.id, binding, prompt: cue.label, audio: audio ?? undefined, consent });
            }}
          >{armed === cue.id ? t("storyweave.toolConfirm", { name: t(`outils.t.${binding.id}.title`), high: formatCredits(binding.ceiling ?? 0) }) : t("storyweave.toolRun", { name: t(`outils.t.${binding.id}.title`) })}</button>
        </div>
      </div>;
    })}
    <ToolList have={have} audio={audio} consent={consent} busy={busy} onRun={onRun} />
  </div>;
}

function ToolList({
  have, audio, consent, busy, onRun,
}: {
  have: ToolHave;
  audio: File | null;
  consent: boolean;
  busy: boolean;
  onRun: (request: ToolRequest) => void;
}) {
  const { t } = useI18n();
  const studio = useStudio();
  const filters = filtreOutils(studio.prefs);
  const [armed, setArmed] = useState<string | null>(null);
  const bindings = studioToolBindings(filters);
  return <details className="sw-fold" data-sw-tools="">
    <summary><h3>{t("storyweave.tools")}</h3><span className="sw-n">{bindings.length}</span></summary>
    {bindings.map(binding => {
      const missing = missingNeeds(binding, have);
      const blocked = binding.state !== "pret" || missing.length > 0 || busy;
      const reason = binding.state === "masque"
        ? t("storyweave.toolHidden")
        : binding.state === "bientot"
          ? t("storyweave.toolSoon", { reason: whyText(t, binding.reason) })
          : missing.length
            ? t("storyweave.toolMissing", { need: missing.map(item => t(NEED_KEY[item])).join(", ") })
            : priceText(t, bindingCost(binding));
      return <div key={binding.id} className="sw-cue" data-sw-tool={binding.id} data-sw-tool-state={binding.state}>
        <span><b>{t(`outils.t.${binding.id}.title`)}</b><small>{reason}</small></span>
        <button
          type="button"
          className="sw-txt"
          aria-describedby={`sw-why-${binding.id}`}
          disabled={blocked}
          onClick={() => {
            if (armed !== binding.id) { setArmed(binding.id); return; }
            setArmed(null);
            onRun({ cueId: null, binding, prompt: "", audio: audio ?? undefined, consent });
          }}
        >{armed === binding.id ? t("storyweave.toolConfirm", { name: t(`outils.t.${binding.id}.title`), high: formatCredits(binding.ceiling ?? 0) }) : t("storyweave.toolRun", { name: t(`outils.t.${binding.id}.title`) })}</button>
        <span id={`sw-why-${binding.id}`} className="sw-sr">{reason}</span>
      </div>;
    })}
  </details>;
}
