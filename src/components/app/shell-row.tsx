"use client";

import { useI18n } from "@/components/i18n/provider";
import { PromptothequePanel, setPromptOpen, usePromptOpen } from "./promptotheque-panel";
import { UniverseSwitch, UniverseSync } from "./universe";

/** Universe and the prompt library, on the shell, under the five steps. */
export function ShellRow() {
  const { t } = useI18n();
  const open = usePromptOpen();
  return <>
    <UniverseSync />
    <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
      <button type="button" className="u-shell-btn" data-promptotheque="" aria-expanded={open} onClick={() => setPromptOpen(!open)}>
        {t("shell.promptotheque")}
      </button>
    </div>
    <PromptothequePanel />
  </>;
}
