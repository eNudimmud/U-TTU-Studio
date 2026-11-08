"use client";

import { useEffect, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/components/i18n/provider";
import { idbVault } from "@/lib/coffre/store";
import { readProduction, writeProduction } from "@/lib/sections/model";
import type { PromptUse, StyleRecipe } from "@/lib/sections/styles";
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

async function withLock(name: string, run: () => Promise<void>) {
  if (!navigator.locks) throw new Error("Ce navigateur ne permet pas d’enregistrer la bible. Ouvre Chrome ou Safari à jour.");
  const ran = await navigator.locks.request(name, { ifAvailable: true }, async lock => {
    if (!lock) return false;
    await run();
    return true;
  });
  if (!ran) throw new Error("Une opération est déjà en cours dans un autre onglet.");
}

const STEP_HASH: Record<PromptUse, string> = {
  cast: "personnage",
  set: "decor",
  shoot: "prise",
  motion: "prise",
};

export function PromptothequePanel() {
  const { t } = useI18n();
  const shown = usePromptOpen();
  const { active, project } = useUniverse();
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("promptotheque") === "1") setPromptOpen(true);
  }, []);
  useEffect(() => {
    if (!shown) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPromptOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shown]);
  if (!shown) return null;
  const close = () => setPromptOpen(false);
  const onUse = (_style: StyleRecipe, use: PromptUse) => {
    const url = new URL(window.location.href);
    url.hash = STEP_HASH[use];
    window.history.pushState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    close();
  };
  const onSave = async (text: string) => {
    if (!project) throw new Error(t("shell.bibleNeedsProject"));
    const slug = project;
    await withLock(`uttu-production-${slug}`, async () => {
      const store = idbVault();
      const current = await readProduction(store, slug);
      const previous = current.bible[active] ?? "";
      await writeProduction(store, slug, {
        ...current,
        bible: { ...current.bible, [active]: [previous, text].filter(Boolean).join("\n\n---\n\n") },
      });
    });
  };
  return <div className="u-prompt-scrim" onClick={close}>
    <div
      className={`u-prompt-panel production-studio ${active === "anime" ? "ps-anime" : "ps-cinema"}`}
      role="dialog"
      aria-modal="true"
      aria-label={t("shell.promptotheque")}
      data-prompt-panel=""
      onClick={event => event.stopPropagation()}
    >
      <button type="button" className="u-shell-btn u-prompt-close" onClick={close} aria-label={t("shell.closePrompt")}>×</button>
      <UniverseSwitch />
      <PromptLibrary section={active} onUse={onUse} onSave={onSave} />
    </div>
  </div>;
}
