"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { UniverseSwitch, UniverseSync, useUniverse } from "./universe";

/** The universe under the five steps. On the studio home the two cards are the only selector, so the row stays empty there. */
export function ShellRow({ home = false }: { home?: boolean }) {
  return <>
    <UniverseSync />
    {!home && <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
    </div>}
  </>;
}

/** The door into the prompt library: a quiet text link in the top bar, next to Guide. Back returns here. */
export function PromptLibraryLink() {
  const { t } = useI18n();
  const { active } = useUniverse();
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
  return <a className="u-guide-link u-library-link" data-promptotheque="" href={assetPath(href)}>{t("shell.promptotheque")}</a>;
}
