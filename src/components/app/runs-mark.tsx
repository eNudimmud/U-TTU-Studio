"use client";

// What a paid model needs, in plain words, wherever a model is offered: the Tools sheet, a tool's model
// list, an imported tool's header. A Router model runs on credits alone. A Comfy Cloud workflow is billed
// in credits too, but Comfy queues it only for an account with an active Comfy Cloud subscription.

import { useI18n } from "@/components/i18n/provider";

export type RunsOn = "credits" | "cloud";

export function RunsMark({ on }: { on: RunsOn }) {
  const { t } = useI18n();
  return <span className="u-runs" data-runs={on}>{t(on === "credits" ? "toolsPage.runsCredits" : "toolsPage.runsCloud")}</span>;
}
