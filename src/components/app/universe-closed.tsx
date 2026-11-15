"use client";

// The closed door for Cinema and Anime. One calm screen, in the studio's
// palette. No purchase button: the other tools stay on credits.

import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";

export function UniverseClosed({ reason, onBack, onRetry }: { reason: "closed" | "retry"; onBack(): void; onRetry(): void }) {
  const { t } = useI18n();
  return <section className="u-universe-closed" data-universe-closed="" data-universe-closed-reason={reason} aria-labelledby="u-universe-closed-title">
    <img className="u-universe-closed-still" src={assetPath("/studio/cinema-hero.webp")} alt="" width={1600} height={900} />
    <div className="u-universe-closed-copy">
      <p className="u-label">{t("universe.closed.eyebrow")}</p>
      <h1 id="u-universe-closed-title">{t("universe.closed.title")}</h1>
      <p className="u-universe-closed-lead">{t("universe.closed.lead")}</p>
      <p className="u-universe-closed-tools">{t("universe.closed.tools")}</p>
      {reason === "retry" && <p className="u-universe-closed-retry" data-universe-closed-retry="">{t("universe.closed.retryNote")}</p>}
      <div className="u-universe-closed-actions">
        <button type="button" className="u-primary" data-universe-closed-back="" onClick={onBack}>{t("universe.closed.back")}</button>
        {reason === "retry" && <button type="button" className="u-secondary" data-universe-closed-again="" onClick={onRetry}>{t("universe.closed.retry")}</button>}
      </div>
    </div>
  </section>;
}

export function UniverseCheckWait() {
  const { t } = useI18n();
  return <p className="u-section-note" data-subscription-wait="" role="status">{t("universe.closed.checking")}</p>;
}
