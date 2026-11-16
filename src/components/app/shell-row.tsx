"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { BARRE_CAMERA_KEY, BARRE_SLOT_EVENT, BARRE_STYLE_KEY, type BarreSlot } from "@/lib/creation/style-slot";
import type { PromptUse } from "@/lib/sections/styles";
import type { LibraryPick } from "@/components/sections/prompt-library";
import { Close } from "./glyphs";
import { UniverseSwitch, UniverseSync, useUniverse, type Universe } from "./universe";
import "@/components/sections/studio.css";

const PromptLibrary = dynamic(() => import("@/components/sections/prompt-library"), { ssr: false });

/** The universe under the five steps. On the studio home the two cards are the only selector, so the row stays empty there. */
export function ShellRow({ home = false }: { home?: boolean }) {
  return <>
    <UniverseSync />
    {!home && <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
    </div>}
  </>;
}

/**
 * The door into the prompt library: a quiet text link in the top bar, next to Guide.
 * A plain click opens the library over the studio (Framing first); the href stays the full
 * /glossary page for a new tab, a modified click or no script. Hidden on Shoot (be01149).
 */
export function PromptLibraryLink() {
  const { t } = useI18n();
  const { active } = useUniverse();
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState(`/glossary?u=${active}`);
  useEffect(() => {
    const sync = () => {
      const here = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      setHref(`/glossary?u=${active}&from=${encodeURIComponent(here)}`);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, [active]);
  const click = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(true);
  };
  return <>
    <a className="u-guide-link u-library-link" data-promptotheque="" href={assetPath(href)} aria-haspopup="dialog" aria-expanded={open} onClick={click}><svg className="u-guide-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.2" /><rect x="13" y="4" width="7" height="7" rx="1.2" /><rect x="4" y="13" width="7" height="7" rx="1.2" /><rect x="13" y="13" width="7" height="7" rx="1.2" /></svg><span className="u-guide-word">{t("shell.promptotheque")}</span></a>
    {open && <LibrarySheet section={active} fullHref={assetPath(href)} close={() => setOpen(false)} />}
  </>;
}

/** The bar reads this draft when it mounts. A session key alone is lost if the effect runs twice. */
function rememberDraft(patch: Record<string, unknown>) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("u-ttu-creation-draft:")) keys.push(key);
    }
    if (keys.length === 0) keys.push("u-ttu-creation-draft:nouveau");
    for (const key of keys) {
      const draft = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...draft, ...patch }));
    }
  } catch { /* the session copy remains */ }
}

/** Sends a library pick to the bar on screen, or keeps it for the bar on the studio home. */
function deliver(pick: BarreSlot, section: Universe): "here" | "away" {
  if (document.querySelector("[data-barre-input]")) {
    window.dispatchEvent(new CustomEvent(BARRE_SLOT_EVENT, { detail: pick }));
    return "here";
  }
  try {
    if (pick.slot === "style") sessionStorage.setItem(BARRE_STYLE_KEY, pick.text);
    else sessionStorage.setItem(BARRE_CAMERA_KEY, JSON.stringify(pick));
  } catch { /* the copy button in the card remains */ }
  rememberDraft(pick.slot === "style" ? { style: pick.text } : { camera: pick, mode: pick.mode });
  const next = new URLSearchParams();
  const project = new URLSearchParams(window.location.search).get("project");
  if (project) next.set("project", project);
  next.set("u", section);
  window.location.assign(assetPath(`/studio?${next}#outils/tous`));
  return "away";
}

/** The library over the studio: same cards, copy and states in both skins; only the material follows the universe. */
function LibrarySheet({ section, fullHref, close }: { section: Universe; fullHref: string; close: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  const use = (card: { title: string }, use: PromptUse, prompt: string, kind: LibraryPick) => {
    const pick: BarreSlot = kind === "framing"
      ? { slot: "camera", name: card.title, text: prompt, mode: use === "motion" ? "video" : "image" }
      : { slot: "style", name: card.title, text: prompt };
    if (deliver(pick, section) === "here") close();
  };
  return <dialog
    ref={ref}
    className="u-library-sheet"
    data-library-sheet=""
    data-universe={section}
    aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}
  >
    <header className="u-library-sheet-head">
      <h2 id={titleId}>{t("shell.promptotheque")}</h2>
      <a className="u-guide-link" data-library-sheet-full="" href={fullHref}>{t("shell.libraryFull")}</a>
      <button type="button" className="u-top-icon" data-library-sheet-close="" aria-label={t("top.close")} onClick={close}><Close /></button>
    </header>
    <div className={`production-studio ps-${section} u-library-body`}>
      <PromptLibrary section={section} target="bar" onUse={use} />
    </div>
  </dialog>;
}
