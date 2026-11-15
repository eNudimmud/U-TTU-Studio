"use client";

import { useState } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { GAMING_GROUPS, RAGDOLLZ_HREF, toolsInGroup } from "@/lib/gaming/catalog";
import { gamingPriceLine } from "@/lib/gaming/price";
import type { Locale, WorkflowManifest } from "@/lib/gaming/types";
import { assetPath } from "@/lib/site";
import { AssistantPanel } from "../app/assistant-panel";
import { ConnectSheet, CreditSheet } from "../app/studio-frames";
import { StudioProvider, useStudio } from "../app/studio-session";
import { TopBar } from "../app/top-bar";
import { LienAbonnement } from "../app/lien-abonnement";
import "../app/app.css";
import "./gaming.css";
import { SpritePreview } from "./sprite-preview";

export function GamingPage() {
  return <StudioProvider><GamingFrame /></StudioProvider>;
}

function GamingFrame() {
  const { t, say } = useI18n();
  const { locale } = useLocaleSwitch();
  const { notice, setNotice, sheet } = useStudio();
  const [open, setOpen] = useState<string | null>("sprite-sheet");

  return <div className="u-app" data-gaming="">
    <TopBar place="creer" />
    <main id="contenu" className="u-main" tabIndex={-1}>
      <article className="g-page" data-gaming-page="">
        <a className="g-back" href={assetPath("/studio")}>{t("gaming.back")}</a>
        <header>
          <p className="g-kicker">{t("gaming.kicker")}</p>
          <h1 id="u-title" className="g-title" tabIndex={-1}>{t("gaming.title")}</h1>
          <p className="g-lead">{t("gaming.lead")}</p>
        </header>
        <div className="g-doors">
          <a className="g-door" href={assetPath("/gaming")} data-gaming-entry="" aria-current="page">
            <strong>{t("gaming.title")}</strong>
            <span>{t("gaming.doorLine")}</span>
          </a>
          <a className="g-door" href={RAGDOLLZ_HREF} data-ragdollz-link="" target="_blank" rel="noreferrer">
            <strong>{t("gaming.ragdollName")}</strong>
            <span>{t("gaming.ragdollLine")}</span>
          </a>
        </div>
        {GAMING_GROUPS.map(group => {
          const tools = toolsInGroup(group.tools);
          return <section key={group.id} className="g-group" data-gaming-group={group.id} aria-labelledby={`g-${group.id}`}>
            <h2 id={`g-${group.id}`}>{t(`gaming.groups.${group.id}`)}</h2>
            <p>{t(`gaming.groups.${group.id}Line`)}</p>
            {group.id === "sprites" && <SpritePreview />}
            {group.id === "turnaround" && <a className="g-door" href={assetPath("/storyboard")} data-turnaround-link="">{t("gaming.groups.turnaroundGo")}</a>}
            {tools.length > 0 && <div className="g-cards">
              {tools.map(tool => <ToolCard key={tool.id} tool={tool} locale={locale} pressed={open === tool.id} onOpen={() => setOpen(current => current === tool.id ? null : tool.id)} />)}
            </div>}
            {tools.filter(tool => tool.id === open).map(tool => <ToolDetail key={tool.id} tool={tool} locale={locale} />)}
          </section>;
        })}
      </article>
    </main>
    {notice && <p className="u-toast" role="status" onClick={() => setNotice("")}>{say(notice)}<LienAbonnement message={notice} /></p>}
    <AssistantPanel />
    {sheet === "credits" && <CreditSheet />}
    {sheet === "connect" && <ConnectSheet />}
  </div>;
}

function ToolCard({ tool, locale, pressed, onOpen }: { tool: WorkflowManifest; locale: Locale; pressed: boolean; onOpen(): void }) {
  const { t } = useI18n();
  const price = gamingPriceLine(tool, locale);
  return <button type="button" className="g-card" data-gaming-tool={tool.id} data-billing={tool.billing} data-thumb-placeholder={tool.thumbnailPlaceholder ? "" : undefined} aria-pressed={pressed} onClick={onOpen}>
    <span className="g-thumb">
      <img src={assetPath(tool.thumbnail)} alt={t("gaming.placeholder")} width={640} height={400} />
    </span>
    <span className="g-copy">
      <span className="g-name">{tool.title[locale]}</span>
      <span className="g-meta">{tool.model}</span>
      {price ? <span className="g-cost">{price}</span> : tool.billing !== "gpu" ? <span className="g-cost">{t("gaming.noQuote")}</span> : null}
      {tool.billing === "gpu" && <span className="g-mark">{t("gaming.subscription")}</span>}
      {tool.billing === "mixed" && <span className="g-mark">{t("gaming.mixed")}</span>}
    </span>
  </button>;
}

function ToolDetail({ tool, locale }: { tool: WorkflowManifest; locale: Locale }) {
  const { t } = useI18n();
  const lang = locale;
  const price = gamingPriceLine(tool, locale);
  return <div className="g-detail" data-gaming-detail={tool.id}>
    <h3>{tool.title[lang]}</h3>
    <p>{tool.line[lang]}</p>
    <p className="g-meta">{t("gaming.model")} · {tool.model}</p>
    {price && <p className="g-cost" data-gaming-price="">{price}</p>}
    {tool.price.source === "estimate_credits" && tool.price.llmExtra && <p>{t("gaming.llm")}</p>}
    {tool.billing === "gpu" && <p className="g-mark" data-subscription-mark="">{t("gaming.subscription")}</p>}
    {tool.billing === "mixed" && <p data-cpu-node="">{tool.localCpu.join(", ")}. {t("gaming.mixed")}</p>}
    <h4>{t("gaming.inputs")}</h4>
    <ul>
      {tool.inputs.map(input => <li key={input.key}>
        {input.label[lang]}
        {"required" in input ? ` · ${input.required ? t("gaming.required") : t("gaming.optional")}` : ""}
      </li>)}
    </ul>
  </div>;
}
