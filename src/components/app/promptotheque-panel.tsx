"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/components/i18n/provider";
import { idbVault } from "@/lib/coffre/store";
import { readProduction, writeProduction } from "@/lib/sections/model";
import { promptUseForStep } from "@/lib/sections/prompt-step";
import type { PromptUse } from "@/lib/sections/styles";
import { UniverseSwitch, useUniverse } from "./universe";
import "../sections/studio.css";

const PromptLibrary = dynamic(() => import("../sections/prompt-library"), { ssr: false });

let open = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function usePromptOpen() {
  return useSyncExternalStore(subscribe, () => open, () => false);
}

export function setPromptOpen(next: boolean) {
  if (open === next) return;
  open = next;
  emit();
}

async function withLock(name: string, unsupported: string, busy: string, run: () => Promise<void>) {
  if (!navigator.locks) throw new Error(unsupported);
  const ran = await navigator.locks.request(name, { ifAvailable: true }, async lock => {
    if (!lock) return false;
    await run();
    return true;
  });
  if (!ran) throw new Error(busy);
}

const FIELD_LIMIT = 800;

function fillField(use: PromptUse, prompt: string, focus: boolean, project: string | null) {
  const text = prompt.slice(0, FIELD_LIMIT);
  const mode = use === "motion" ? "video" : "image";
  const bar = document.querySelector("[data-barre-input]");
  const onStage = (use === "cast" && document.querySelector('.u-app[data-studio="lora"]'))
    || (use === "set" && document.querySelector('.u-app[data-studio="scene"]'));
  if (!bar && !onStage) {
    try {
      const scope = `u-ttu-creation-draft:${project ?? "nouveau"}`;
      const previous = JSON.parse(localStorage.getItem(scope) || "{}") as Record<string, unknown>;
      localStorage.setItem(scope, JSON.stringify({ ...previous, mode, text }));
    } catch { /* a private tab still gets the event below when the bar is on screen */ }
    const url = new URL(window.location.href);
    url.searchParams.delete("promptotheque");
    url.hash = "";
    window.history.pushState(window.history.state, "", `${url.pathname}${url.search}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  window.dispatchEvent(new CustomEvent("u-ttu-barre-fill", { detail: { mode, text, focus } }));
  window.dispatchEvent(new CustomEvent("u-ttu-stage-fill", { detail: { use, text } }));
}

export function PromptothequePanel({ step = null }: { step?: string | null }) {
  const { t } = useI18n();
  const shown = usePromptOpen();
  const { active, project } = useUniverse();
  const locked = promptUseForStep(step);
  const [picked, setPicked] = useState<PromptUse>(locked ?? "cast");
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (locked === null) return;
    if (new URLSearchParams(window.location.search).get("promptotheque") === "1") setPromptOpen(true);
  }, [locked]);
  useEffect(() => {
    if (locked) setPicked(locked);
  }, [locked]);
  useEffect(() => {
    if (!shown) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPromptOpen(false); };
    document.addEventListener("keydown", onKey);
    const node = document.querySelector("[data-prompt-panel]");
    node?.scrollIntoView({ block: "nearest" });
    return () => document.removeEventListener("keydown", onKey);
  }, [shown]);
  if (!shown || locked === null) return null;
  const close = () => setPromptOpen(false);
  const onSave = async (text: string) => {
    if (!project) throw new Error(t("shell.bibleNeedsProject"));
    const slug = project;
    await withLock(`uttu-production-${slug}`, t("shell.promptLock"), t("shell.promptBusy"), async () => {
      const store = idbVault();
      const current = await readProduction(store, slug);
      const previous = current.bible[active] ?? "";
      await writeProduction(store, slug, {
        ...current,
        bible: { ...current.bible, [active]: [previous, text].filter(Boolean).join("\n\n---\n\n") },
      });
    });
  };
  const steps: PromptUse[] = ["cast", "set", "shoot"];
  const stepLabel = (kind: PromptUse) => kind === "cast" ? t("nav.character") : kind === "set" ? t("nav.scene") : t("nav.take");
  return <section
    className={`u-prompt-panel production-studio ${active === "anime" ? "ps-anime" : "ps-cinema"}`}
    aria-label={t("shell.promptotheque")}
    data-prompt-panel=""
  >
    <button type="button" className="u-shell-btn u-prompt-close" onClick={close} aria-label={t("shell.closePrompt")}>×</button>
    <div className="u-prompt-steps" role="group" aria-label={t("shell.promptStep")}>
      {steps.map(kind => <button
        key={kind}
        type="button"
        data-prompt-step={kind}
        aria-pressed={picked === kind}
        onClick={() => setPicked(kind)}
      >{stepLabel(kind)}</button>)}
    </div>
    {filled && <p className="u-prompt-filled" role="status">{t("shell.promptFilled")}</p>}
    <UniverseSwitch />
    <PromptLibrary
      section={active}
      useFor={picked}
      onPick={(_style, use, prompt) => { fillField(use, prompt, false, project); setFilled(true); }}
      onUse={(_style, use, prompt) => { fillField(use, prompt, true, project); close(); }}
      onSave={onSave}
    />
  </section>;
}
