"use client";

// « Repérer un lieu » as a tool of its own, opened from the rail and the 3D row.
// The same sheet as DÉCOR, in three steps: Lieu, Cadre (free, kept in Mes créations › Lieux),
// Décor (the kept frame via InstantX + Lotus; optional photos colour the prompt; quoted before anything runs).

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatCredits } from "@/lib/credits";
import { cadreQuote } from "@/lib/creation/decor-cadre";
import { lieuNote } from "@/lib/repere/lieu";
import { assetPath } from "@/lib/site";
import { isStudioAppPath, STUDIO_PUBLIC } from "@/lib/studio-home";
import { REPERAGE_ID } from "@/lib/outils/vignettes";
import { STEP_TARGET } from "@/lib/studio-retired";
import { useStudio } from "../studio-session";
import { openStudioTool } from "../studio-nav";
import { outilEtat, outilParId } from "@/lib/outils/catalogue";
import { ExempleSaintFrancois } from "./exemple-sf";

const Sheet = dynamic(() => import("./reperage-3d").then(module => module.Reperage3DSheet), { ssr: false, loading: () => <div className="u-rep3d is-boot" role="status" /> });

/** Shots or Places on the Tools page (never the retired PRISE or DÉCOR): same page when the studio is open. */
function goStudio(step: "shoot" | "set") {
  const hash = STEP_TARGET[step];
  if (isStudioAppPath(window.location.pathname)) window.location.hash = hash;
  else window.location.assign(assetPath(`${STUDIO_PUBLIC}#${hash}`));
}

export function ReperageTool({ onBack }: { onBack(): void }) {
  const { t } = useI18n();
  const { saveLieuCapture, saveLieuPhoto, outilsFiltre } = useStudio();
  const layout = outilParId("dec-structure");
  const layoutReady = Boolean(layout && outilEtat(layout, outilsFiltre).kind === "pret");
  const [open, setOpen] = useState(false);
  const [kept, setKept] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const low = cadreQuote(0)!;
  return <div className="u-outils-work u-scout" data-outils-tool={REPERAGE_ID} data-reperage-tool="">
    <button type="button" className="u-secondary u-outils-back" data-outils-back="" onClick={onBack}>← {t("outils.back")}</button>
    <section className="u-scout-card" aria-labelledby="u-title">
      <ExempleSaintFrancois />
      <div className="u-scout-copy">
        <p className="eyebrow">{t("outils.fam.3d")}</p>
        <h1 id="u-title" className="u-display" tabIndex={-1}>{t(`outils.t.${REPERAGE_ID}.title`)}</h1>
        <p className="u-lead">{t(`outils.t.${REPERAGE_ID}.line`)}</p>
        <ol className="u-scout-steps">
          <li>{t("rep3d.stepPick")}</li>
          <li>{t("rep3d.stepLook")}</li>
          <li>{t("rep3d.stepKeep")}</li>
        </ol>
        <button type="button" className="u-primary" data-rep3d-open="" onClick={() => setOpen(true)}>{t("rep3d.open")}</button>
        {layoutReady && <button type="button" className="u-secondary" data-reperage-layout="" onClick={() => openStudioTool("dec-structure")}>{t("outils.t.dec-structure.title")}</button>}
      </div>
    </section>
    <section className="u-scout-next" aria-label={t("nav.scene")}>
      <p className="u-small" data-reperage-kept={kept}>{kept > 0 ? t("rep3d.kept", { n: String(kept) }) : t("rep3d.keptNone")}</p>
      <p className="u-small" data-reperage-decor="">{t("rep3d.toolQuote")} <span className="u-cost-est">{t("rep3d.quote", { n: Math.round(low.credits), credits: formatCredits(low.credits) })}</span> · <span data-runs="cloud">{t("toolsPage.runsCloud")}</span></p>
    </section>
    {open && <Sheet
      onClose={close}
      onCapture={input => saveLieuCapture(input)}
      onCaptured={() => setKept(value => value + 1)}
      onStreetPhoto={async (place, photo) => Boolean(await saveLieuPhoto({ name: place.name, note: lieuNote(place, "debout", false), photo }))}
      onPrise={() => { setOpen(false); goStudio("shoot"); }}
      onDecor={() => { setOpen(false); goStudio("set"); }}
    />}
  </div>;
}
