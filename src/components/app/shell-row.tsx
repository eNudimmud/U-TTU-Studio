"use client";

import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { UniverseSwitch, UniverseSync, useUniverse } from "./universe";

/** Universe, the prompt library, and a link out to the public guide. The guide is not a bar slot. */
export function ShellRow() {
  const { t } = useI18n();
  const { active } = useUniverse();
  return <>
    <UniverseSync />
    <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
      <a className="u-shell-btn" data-promptotheque="" href={assetPath(`/glossary?u=${active}`)}>{t("shell.promptotheque")}</a>
      <a className="u-shell-btn" data-studio-guide="" href={assetPath("/guide")} aria-label={t("chrome.openGuide")}>{t("chrome.guide")}</a>
    </div>
  </>;
}
