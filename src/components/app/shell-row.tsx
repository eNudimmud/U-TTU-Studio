"use client";

import { useI18n } from "@/components/i18n/provider";
import { setPromptOpen, usePromptOpen } from "./promptotheque-panel";
import { UniverseSwitch, UniverseSync } from "./universe";

/** Universe and the prompt library, on the shell, under the five steps. Finish does not receive the library. */
export function ShellRow({ step = null }: { step?: string | null }) {
  const { t } = useI18n();
  const open = usePromptOpen();
  const finish = step === "finaliser";
  return <>
    <UniverseSync />
    <div className="u-shell-row" data-shell-row="">
      <UniverseSwitch />
      {!finish && <button type="button" className="u-shell-btn" data-promptotheque="" aria-expanded={open} onClick={() => setPromptOpen(!open)}>
        {t("shell.promptotheque")}
      </button>}
    </div>
  </>;
}
