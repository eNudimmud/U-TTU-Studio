"use client";

import { useId, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatEstimate } from "@/lib/credits";
import { outilQuote } from "@/lib/outils/quote";
import { sectionTools } from "@/lib/sections/tools";
import type { Step } from "@/lib/sections/registry";
import { openStudioTool } from "./studio-nav";

/** The step's own tools, closed until asked. Partners and unwired tools are already out of the inventory. */
export function StepTools({ step }: { step: Step }) {
  const { t } = useI18n();
  const [opened, setOpened] = useState(false);
  const panelId = useId();
  const tools = sectionTools(step);
  if (tools.length === 0) return null;
  return <div className="u-outils-strip u-step-tools" data-step-tools={step}>
    <button type="button" className="u-fold-head" aria-expanded={opened} aria-controls={panelId} onClick={() => setOpened(value => !value)}>
      <span>{t("gestes.more")}</span>
      <span className="u-small">{t("outils.count", { n: String(tools.length) })}</span>
    </button>
    <div id={panelId} className="u-outils-strip-body" hidden={!opened}>
      <div className="u-outils-grid">
        {tools.map(({ tool }) => {
          const quote = outilQuote(tool, { seconds: 5, mesh: "objet" });
          return <button key={tool.id} type="button" className="u-outil-card" data-step-tool={tool.id} data-etat="pret" onClick={() => openStudioTool(tool.id)}>
            <span className="u-outil-name">{t(`outils.t.${tool.id}.title`)}</span>
            {quote && <span className="u-outil-line" data-step-tool-quote="">{t("outils.estimate", { n: quote.credits, credits: formatEstimate(quote.credits) })}{tool.parTranche ? ` · ${t("outils.perBlock")}` : ""}</span>}
          </button>;
        })}
      </div>
    </div>
  </div>;
}
