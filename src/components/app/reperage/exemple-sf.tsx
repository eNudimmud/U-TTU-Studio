"use client";

// The Place Saint-François (Lausanne) example: a 3D frame, one street photo, one result.
// Until a real décor made with the tool is recorded (src/lib/repere3d/exemple.ts), the result is an
// illustration made outside Comfy: it is labelled « Illustration », never « Ton décor », in every language.
// Sources and licences: docs/CREDITS.md.

import { useI18n } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { formatCredits, withCreditCounts } from "@/lib/credits";
import { EXEMPLE_SF } from "@/lib/repere3d/exemple";

export function ExempleSaintFrancois({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const real = EXEMPLE_SF.kind === "studio" ? EXEMPLE_SF : null;
  const items = [
    { file: "sf-vue3d", label: t("rep3d.example.a") },
    { file: "sf-rue", label: t("rep3d.example.b") },
    { file: "sf-exemple", label: real ? t("rep3d.example.c") : t("rep3d.example.cIllu") },
  ];
  return <figure className={compact ? "u-rep3d-example is-compact" : "u-rep3d-example"} data-rep3d-example="">
    <div className="u-rep3d-example-row">
      {items.map((item, index) => <div key={item.file} className="u-rep3d-example-cell">
        <img src={assetPath(`/exemples/reperage/${item.file}.webp`)} alt="" width={960} height={540} loading="lazy" decoding="async" />
        <span>{index === 2 ? "= " : index === 1 ? "+ " : ""}{item.label}</span>
      </div>)}
    </div>
    <figcaption>
      <b>{t("rep3d.example.tag")} · {t("rep3d.example.place")}</b>
      <span data-rep3d-example-note="" data-rep3d-example-kind={EXEMPLE_SF.kind}>{real ? t("rep3d.example.noteReal", withCreditCounts({ date: real.date, modele: real.modele, credits: formatCredits(real.credits) }, "credits")) : t("rep3d.example.note")}</span>
    </figcaption>
  </figure>;
}
