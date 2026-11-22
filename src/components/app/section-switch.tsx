"use client";

// The studio's one door into its two sections. Small and isolated on purpose: the Cinema PR and
// the Anime PR both read src/lib/studio-sections.ts, so this file rarely needs edits from either
// side. Progressive disclosure, not a nav bar: two quiet cards, not a row of chips.

import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { STUDIO_SECTIONS } from "@/lib/studio-sections";
import { UniverseCheckWait } from "./universe-closed";
import { enterUniverse, universeChosen, useUniverse, useUniverseGate } from "./universe";

// Cards fill half the board on desktop and the full width on phones (object-fit: cover), so they
// need 960–1280 px pictures. AVIF first; the original WebP stays as the fallback.
const CARD_IMAGE = { cinema: "/studio/cinema-hero", anime: "/studio/anime-hero" } as const;
const CARD_SIZES = "(min-width: 900px) 48vw, 94vw";

/** The studio home's only universe selector: two cards, Cinema and Anime. Choosing one swaps the models, never the five steps, and stays on the home. */
export function SectionSwitch() {
  const { t } = useI18n();
  const { active, picked } = useUniverse();
  const gate = useUniverseGate();
  return <nav className="u-sections" aria-label={t("doors.label")} aria-busy={gate.slow || undefined}>
    {STUDIO_SECTIONS.map((section, index) => <button key={section.id} type="button" className="u-section-door u-universe-card" data-section={section.id} aria-pressed={universeChosen(section.id, picked, active)} onClick={() => void enterUniverse(section.id)}>
      <picture>
        <source type="image/avif" sizes={CARD_SIZES} srcSet={`${assetPath(`${CARD_IMAGE[section.id]}-960.avif`)} 960w, ${assetPath(`${CARD_IMAGE[section.id]}-1280.avif`)} 1280w`} />
        <img src={assetPath(`${CARD_IMAGE[section.id]}.webp`)} sizes={CARD_SIZES} srcSet={`${assetPath(`${CARD_IMAGE[section.id]}-960.webp`)} 960w, ${assetPath(`${CARD_IMAGE[section.id]}.webp`)} 1280w`} alt="" width={1280} height={720} loading={index === 0 ? "eager" : "lazy"} decoding="async" />
      </picture>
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
