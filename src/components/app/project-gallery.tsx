"use client";

import { useEffect, useRef, useState } from "react";
import { assetFromCast, assetFromDecor, type AssetRecord } from "@/lib/creation/assets";
import { assetPath } from "@/lib/site";
import { isStudioAppPath } from "@/lib/studio-home";
import { studioTarget } from "@/lib/coffre/target";
import { STEP_TARGET } from "@/lib/studio-retired";
import { cleanCardName } from "@/lib/creation/gallery";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { AssetGallery, type LibraryType } from "./asset-gallery";
import { useStudio } from "./studio-session";
import { UndoToast } from "./tool-shell";
import { ALL_TOOLS_ID } from "./studio-nav";
import { formatEstimate, withCreditCounts } from "@/lib/credits";
import { outilParGeste } from "@/lib/outils/catalogue";
import { costFileName, costTotals, projectCostCsv } from "@/lib/creation/project-costs";

function takeLabel(line: string, id: string, at: string): string {
  const cleaned = cleanCardName(line);
  if (cleaned) return cleaned;
  const when = at ? new Date(at) : null;
  if (when && !Number.isNaN(when.getTime())) {
    const stamp = `${String(when.getHours()).padStart(2, "0")}:${String(when.getMinutes()).padStart(2, "0")}`;
    return `Prise · ${stamp}`;
  }
  return id;
}

export function ProjectGallery({ onUseRef, defaultFilter = "tout", type, dense, sort, title }: {
  onUseRef?(asset: AssetRecord): void;
  type?: LibraryType;
  dense?: boolean;
  sort?: "recent" | "nom";
  title?: string;
  defaultFilter?: "tout" | "personnage" | "decor" | "plan" | "son" | "importe";
}) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const session = useStudio();
  const { cast, decor, media, studio, loose, renameCast, renameDecor, duplicateCast, duplicateDecor, deleteCast, deleteDecor, deleteAsset, copyCastTo, copyDecorTo, importAssets, refreshStudio, holdRef, holdClip } = session;
  const [pending, setPending] = useState<AssetRecord | null>(null);
  const timer = useRef<number | null>(null);

  const pendingRef = useRef<AssetRecord | null>(null);
  pendingRef.current = pending;
  useEffect(() => () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      const asset = pendingRef.current;
      if (asset) {
        if (asset.kind === "personnage") void deleteCast(asset.id);
        else if (asset.kind === "decor") void deleteDecor(asset.id);
        else void deleteAsset(asset);
      }
    }
  }, [deleteAsset, deleteCast, deleteDecor]);

  const assets: AssetRecord[] = [
    ...cast.map(assetFromCast),
    ...decor.map(card => assetFromDecor(card)),
    ...studio.takes.map(take => ({
      id: take.id,
      kind: "plan" as const,
      name: takeLabel(take.line, take.id, take.at),
      at: take.at,
      prompt: take.prompt,
      geste: "prise-plan",
      template: "",
      refs: [],
      devis: take.announcedCredits,
      cout: take.costCredits,
      media: take.poster || take.video,
      note: "",
      preview: null,
      loose: false,
    })),
    ...loose,
  ].filter(asset => asset.id !== pending?.id);

  function commitDelete(asset: AssetRecord) {
    if (asset.kind === "personnage") void deleteCast(asset.id);
    else if (asset.kind === "decor") void deleteDecor(asset.id);
    else void deleteAsset(asset);
  }

  function scheduleDelete(asset: AssetRecord) {
    if (pending && timer.current) {
      window.clearTimeout(timer.current);
      commitDelete(pending);
    }
    setPending(asset);
    timer.current = window.setTimeout(() => {
      commitDelete(asset);
      setPending(null);
      timer.current = null;
    }, 8000);
  }

  function holdAsRef(asset: AssetRecord) {
    if (onUseRef) {
      onUseRef(asset);
      return;
    }
    const role = asset.kind === "decor" ? "lieu" as const : asset.kind === "personnage" ? "visage" as const : "style" as const;
    const url = asset.preview ? assetPath(asset.preview) : (asset.media && media[asset.media]) || "";
    holdRef({ id: `ref-${asset.id}`, role, name: asset.name, url, assetId: asset.preview ? null : asset.id });
    // The held reference waits in the creation bar at the top of Tools (CAST and DÉCOR are retired).
    window.location.hash = `outils/${ALL_TOOLS_ID}`;
  }

  // « Coûts du projet » : what each creation was quoted and really cost, for the client's invoice.
  const totals = costTotals(assets);
  function downloadCosts() {
    const csv = projectCostCsv(assets, {
      kind: kind => t(`creations.costs.kind.${kind}`),
      tool: geste => { const outil = outilParGeste(geste); return outil ? t(`outils.t.${outil.id}.title`) : ""; },
      header: [t("creations.costs.h.date"), t("creations.costs.h.kind"), t("creations.costs.h.name"), t("creations.costs.h.tool"), t("creations.costs.h.model"), t("creations.costs.h.quote"), t("creations.costs.h.real"), t("creations.costs.h.file")],
      total: t("creations.costs.h.total"),
    }, locale === "en" ? "." : ",");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = costFileName(studio.projectName || studio.project || "", new Date(), t("creations.costs.file"));
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const thumb = pending ? (pending.preview ? assetPath(pending.preview) : (pending.media && media[pending.media]) || "") : "";

  return <>
    {type && totals.count > 0 && <div className="u-costs" data-project-costs="">
      <p className="u-small" data-costs-total="">
        {t("creations.costs.count", { count: totals.count })} · {t("creations.costs.total", withCreditCounts({ credits: formatEstimate(totals.real) }, "credits"))}
        {totals.unread > 0 && <> · <span data-costs-unread={totals.unread}>{t("creations.costs.unread", { count: totals.unread })}</span></>}
      </p>
      <button type="button" className="u-secondary" data-costs-csv="" onClick={downloadCosts}>{t("creations.costs.csv")}</button>
    </div>}
    <AssetGallery
      assets={assets}
      media={media}
      defaultFilter={defaultFilter}
      type={type}
      dense={dense}
      sort={sort}
      title={title}
      projects={studio.projects.filter(item => item.slug !== studio.project)}
      onRefresh={() => void refreshStudio()}
      onImport={files => void importAssets(files, defaultFilter === "personnage" || defaultFilter === "decor" ? defaultFilter : undefined)}
      onUseRef={holdAsRef}
      onMontage={asset => {
        if (!isStudioAppPath(window.location.pathname)) {
          window.location.href = assetPath(studioTarget('asset', asset.id, studio.project));
          return;
        }
        const take = studio.takes.find(item => item.id === asset.id);
        const source = take?.video || asset.media;
        if (!source) return;
        holdClip({
          source,
          label: asset.name,
          kind: asset.kind === "son" ? "audio" : /\.(mp4|webm|mov)$/i.test(source) ? "video" : "image",
          seconds: take?.settings.seconds,
        });
        window.location.hash = STEP_TARGET.edit;
      }}
      onRename={(asset, name) => {
        if (asset.kind === "personnage") void renameCast(asset.id, name);
        if (asset.kind === "decor") void renameDecor(asset.id, name);
      }}
      onDuplicate={asset => {
        if (asset.kind === "personnage") void duplicateCast(asset.id);
        if (asset.kind === "decor") void duplicateDecor(asset.id);
      }}
      onDelete={scheduleDelete}
      onCopy={(asset, slug) => {
        if (asset.kind === "personnage") void copyCastTo(asset.id, slug);
        if (asset.kind === "decor") void copyDecorTo(asset.id, slug);
      }}
    />
    {pending && <UndoToast
      message={t("create.deleted", { name: pending.name })}
      thumb={thumb || undefined}
      onUndo={() => {
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = null;
        setPending(null);
      }}
      onGone={() => {
        /* timeout already commits; toast dismiss after undo uses onGone from UndoToast click */
      }}
    />}
  </>;
}
