"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { UniverseSwitch, UniverseSync, useUniverse } from "./universe";

/** Universe, then the door into the prompt library. The guide is a text link by Uttu, not a chip here. */
export function ShellRow() {
  const { t } = useI18n();
  const { active } = useUniverse();
  const [href, setHref] = useState(`/glossary?u=${active}`);
  useEffect(() => {
    const here = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    setHref(`/glossary?u=${active}&from=${encodeURIComponent(here)}`);
  }, [active]);
  return <>
    <UniverseSync />
    <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
      <a className="u-shell-btn" data-promptotheque="" href={assetPath(href)}>{t("shell.promptotheque")}</a>
    </div>
  </>;
}
