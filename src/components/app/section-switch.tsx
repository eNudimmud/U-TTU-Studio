"use client";

// The studio's one door into its two sections. Small and isolated on purpose: the Cinema PR and
// the Anime PR both read src/lib/studio-sections.ts, so this file rarely needs edits from either
// side. Progressive disclosure, not a nav bar: two quiet cards, not a row of chips.

import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { STUDIO_SECTIONS } from "@/lib/studio-sections";
import { UniverseCheckWait } from "./universe-closed";
import { enterUniverse, universeChosen, useUniverse, useUniverseGate } from "./universe";

const CARD_IMAGE = {
  cinema: "/studio/cinema-hero.webp",
  anime: "/studio/anime-hero.webp",
} as const;

/** The studio home's only universe selector: two cards, Cinema and Anime. Choosing one swaps the models, never the five steps, and stays on the home. */
export function SectionSwitch() {
  const { t } = useI18n();
  const { active, picked } = useUniverse();
  const gate = useUniverseGate();
  return <nav className="u-sections" aria-label={t("doors.label")} aria-busy={gate.slow || undefined}>
    {STUDIO_SECTIONS.map(section => <button key={section.id} type="button" className="u-section-door u-universe-card" data-section={section.id} aria-pressed={universeChosen(section.id, picked, active)} onClick={() => void enterUniverse(section.id)}>
      <img src={assetPath(CARD_IMAGE[section.id])} alt="" width={112} height={63} loading="lazy" decoding="async" />
      <span className="u-section-copy">
        <i className="u-universe-kicker">{t("clair.closedWord")}</i>
        <strong>{t(`doors.${section.i18nKey}.name`)}</strong>
        <span>{t(`doors.${section.i18nKey}.line`)}</span>
      </span>
    </button>)}
    <p className="u-section-note" data-universe-exception="">{t("universe.exception")}</p>
    {gate.slow && !gate.held && <UniverseCheckWait />}
  </nav>;
}
