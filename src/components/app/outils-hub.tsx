"use client";

// « Outils » : every Comfy tool of the studio in one place, by family. One panel for every
// tool, always in the same order: entrée → consigne → références (repliées) → réglages
// (repliés) → one full-width button named after the action, with its estimate. The run just
// made sits next to the panel as a big preview with « Et ensuite ? » open; past runs live in
// Mes créations, never here. A tool that is not wired yet
// says « bientôt » and why; there is never a button that does nothing. No cancel.

import type { AbstractIntlMessages } from "next-intl";
import { useAgentDraft } from "./use-agent-draft";
import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { BlockoutSheet } from "./blockout-sheet";
import { LienAbonnement } from "./lien-abonnement";
import { RunsMark } from "./runs-mark";
import { ComfyProgress, useComfyElapsed, typicalFor } from "./comfy-progress";
import type { AssetRecord } from "@/lib/creation/assets";
import { formatCredits, formatEstimate, withCreditCounts } from "@/lib/credits";
import { familleVitrine, intentDe, modelesIntent, outilEtat, outilParId, outilsPublics, type Entree, type Outil, type Sortie } from "@/lib/outils/catalogue";
import { cardHeading } from "@/lib/outils/tasks";
import { categoryOf } from "@/lib/outils/categories";
import { estAbonnement } from "@/lib/outils/access";
import { creditRoute } from "@/lib/router/catalog";
import type { HonestQuote } from "@/lib/router/estimate";
import { failView } from "@/lib/render/fail";
import type { FiltreGestes } from "@/lib/workflows/registre";
import { modelPrice, modelPriceLabel, pricePhrase, type ModelQuoteOptions } from "@/lib/outils/model-label";
import { MESH_CHOIX, meshChoisi, outilQuote, type MeshChoix } from "@/lib/outils/quote";
import { AVATAR_MAX_SECONDS, AVATAR_MIN_SECONDS, DEFAULT_DIRECTION, DEFAULT_LIGHT, LIGHT_DIRECTIONS, LIGHT_TYPES, STRUCTURE_STRENGTH, type LightDirection, type LightType } from "@/lib/router/new-tools";
import { GREEN_SHADES, VIDEO_BG_COLORS } from "@/lib/router/nov15";
import { MaskPainter } from "./mask-painter";
import { videoFacts } from "@/lib/render/prepare-upload";
import type { FinaliserSource } from "@/lib/suite/quote";
import { GENJUTSU_DEFAULT_RESOLUTION, GENJUTSU_RESOLUTIONS, genjutsuSeconds, type GenjutsuResolution } from "@/lib/outils/genjutsu";
import { VEED_CIBLES, VEED_CREDITS_PER_SECOND, VEED_DEFAULT, VEED_MAX_SECONDS, VEED_SOURCES, VEED_TIERS, veedMemeLangue, veedSeconds, type VeedChoix } from "@/lib/outils/veed";
import { loadDraft, saveDraft } from "@/lib/outils/brouillon";
import { OUTIL_CAMERAS, OUTIL_PISTES, type OutilCamera, type OutilPiste } from "@/lib/outils/choices";
import { assetPath } from "@/lib/site";
import { isStudioAppPath, STUDIO_PUBLIC } from "@/lib/studio-home";
import { audioSeconds, lastFrame, mediaSize, sourceFile, typeFromName, videoSeconds } from "@/lib/suite/media";
import { CADRES, CADRES_VIDEO, VIDEO_CADRE_TAILLE, cadreDefaut, isCadre, videoCadre, type Cadre } from "@/lib/outils/cadre";
import { ELARGIR_BANDES, type Elargir } from "@/lib/suite/meta";
import { EtEnsuite, SOURCE_KEY, type HandedSource } from "./et-ensuite";
import { MeshViewer } from "./mesh-viewer";
import { MontageButton } from "./montage-button";
import { resolveStudioHandoff } from "@/lib/agent/handoff";
import { ImportedSheet, openImportedJob } from "./imported-tools";
import { modelUsable, workflowsForIntent } from "@/lib/workflow-import/jobs";
import { workflowPriceLabel, workflowQuote } from "@/lib/workflow-import/quote";
import { workflowById } from "@/lib/workflow-import/registry";
import { BarreHome } from "./studio-entry";
import { ALL_TOOLS_ID, openStudioTool } from "./studio-nav";
import { ToolShell, ToolStage, type StageView } from "./tool-shell";
import { ReperageTool } from "./reperage/reperage-tool";
import { REPERAGE_ID, UTTU_PORTRAIT_HD } from "@/lib/outils/vignettes";
import { marquerModeleAbsent, modeleAbsent, pikaRefusModele } from "@/lib/outils/pika-h3-flex";
import { useStudio, type FinaliseOutcome, type FinaliseStage } from "./studio-session";
import { ligneVoix, voixParId } from "@/lib/son/catalogue-voix";
import { VOIX_ID, personnagesDialogue, toursDialogue } from "@/lib/son/voix";
import { appelDePlus, devisPrises, nombrePrises, planPrises, prixDePlus, type ModePrises, type NombrePrises } from "@/lib/son/prises";
import { criFoule, devisFoule, planFoule } from "@/lib/son/foule";
import { assemblerPrises, mixerFoule } from "@/lib/son/deliver";
import { RangVoix, VoixSheet, useApercus } from "./voix-picker";
import { PrisesResultat, ecouterChoix, type ChoixPrises, type LigneChoix } from "./prises-dialogue";
import { warmIntent } from "@/lib/render/template-warm";

export const SAMPLES: Record<Entree, { url: string; name: string }> = {
  image: { url: "/exemples/cast-coursiere.webp", name: "exemple-personnage.webp" },
  image2: { url: "/exemples/decor-quai-nuit.webp", name: "exemple-lieu.webp" },
  video: { url: "/exemples/outils/prise-uttu-quai.mp4", name: "prise-uttu-quai.mp4" },
  audio: { url: "/exemples/voix-exemple.wav", name: "exemple-voix.wav" },
  audio2: { url: "/exemples/voix-exemple.wav", name: "exemple-voix-cible.wav" },
};

const MEDIA: Record<Entree, "image" | "video" | "audio"> = { image: "image", image2: "image", video: "video", audio: "audio", audio2: "audio" };

/** The hash that opens the hub, optionally on one tool: #outils or #outils/<id>. */
export function outilFromHash(hash: string): string | null {
  const match = /^#outils\/([a-z0-9-]+)/.exec(hash);
  return match ? match[1] : null;
}

function openTool(id: string | null) {
  if (isStudioAppPath(window.location.pathname)) openStudioTool(id);
  else window.location.href = assetPath(`${STUDIO_PUBLIC}${id ? `#outils/${id}` : "#outils"}`);
}

/** « ← Tous les outils » replaces the tool in the history instead of stacking the list on top of it:
 * otherwise the phone's Back button reopened the tool the visitor had just left (a loop). */
function backToTools(id: string | null) {
  if (isStudioAppPath(window.location.pathname)) openStudioTool(id, { replace: true });
  else window.location.replace(assetPath(`${STUDIO_PUBLIC}${id ? `#outils/${id}` : "#outils"}`));
}

function titreCarte(t: (key: string) => string, id: string, locale: string) {
  return cardHeading(id, locale)?.title ?? t(`outils.t.${id}.title`);
}

function ligneCarte(t: (key: string) => string, id: string, locale: string) {
  return cardHeading(id, locale)?.line ?? t(`outils.t.${id}.line`);
}

const NAMED_MODELS = new Set(["prod-seedream", "color-seedream", "sheet-seedream", "thumb-seedream", "img-klein", "img-luma", "img-qwen", "img-flux3", "img-ideogram", "img-gpt", "img-seedream", "img-nano", "vid-genjutsu", "vid-wan", "vid-ltx-image", "vid-animer", "vid-kling", "vid-seedance", "vid-h3max", "vid-texte", "vid-veo", "vid-restyle", "vid-finaliser", "vid-prolonger", "vid-prolonger-grok", "3d-ouvert", "3d-tripo", "3d-hunyuan", "3d-meshy", "son-voix-ouverte", "son-voix", "son-dialogue", "son-foule", "son-musique-ouverte", "son-musique", "son-bruitage-ouvert", "son-bruitage", "ret-modifier", "ret-elargir", "ret-detourer", "dec-saison", "ret-finaliser", "ret-eclairer-ouvert", "ret-lumiere-image", "ret-eclairer", "vid-h3-refs", "vid-fasth3", "vid-pika", "vid-vidu", "vid-levres", "vid-levres-sync", "ret-relight", "ret-effacer-texte", "dec-fond", "ret-remplir", "dec-structure", "vid-continuer", "vid-recadrer", "vid-avatar", "ret-effacer-masque", "ret-ajouter", "ret-remplacer-objet", "ret-recolorier", "ret-restaurer", "cast-essayage", "dec-croquis", "dec-style", "dec-transfert", "mont-titre", "vid-effacer-video", "vid-fond-video", "vid-vert", "vid-fond-remplacer", "vid-omni", "3d-point"]);
const REFUSAL_BILLED = new Set(["img-seedream", "ret-modifier", "prod-seedream", "color-seedream", "sheet-seedream", "thumb-seedream", "img-qwen", "img-nano", "son-voix"]);

function nomModele(t: (key: string) => string, id: string) {
  return NAMED_MODELS.has(id) ? t(`outils.modelName.${id}`) : t(`outils.t.${id}.title`);
}

/** `early`: the studio is still opening (F14), only the home is asked for then. */
export function OutilsHub({ tool, early = false, storyboardMessages = null }: { tool: string | null; early?: boolean; storyboardMessages?: AbstractIntlMessages | null }) {
  const { outilsFiltre } = useStudio();
  if (tool === "gaming") return <BarreHome gaming early={early} />;
  if (tool === "vid-blockout") return <BlockoutSheet onBack={() => backToTools(null)} />;
  if (tool === REPERAGE_ID) return <ReperageTool onBack={() => backToTools(null)} />;
  const category = tool ? categoryOf(tool) : null;
  if (category) return <BarreHome category={category} early={early} />;
  if (tool === ALL_TOOLS_ID) return <BarreHome tous early={early} />;
  const opened = tool ? openImportedJob(tool) : null;
  if (opened?.job.intent) {
    const head = opened.job.intent;
    const host = outilParId(head);
    if (host && (outilEtat(host, outilsFiltre).kind === "pret" || estAbonnement(host.id, outilsFiltre))) {
      return <OutilWork key={head} outil={host} head={head} startImported={opened.selected} />;
    }
  }
  if (opened) return <ImportedSheet key={opened.job.id} job={opened.job} selected={opened.selected} onBack={() => backToTools(null)} />;
  const outil = tool ? outilParId(tool) : null;
  const open = Boolean(outil) && (outilEtat(outil!, outilsFiltre).kind === "pret" || estAbonnement(outil!.id, outilsFiltre));
  if (!outil || outil.bientot || !open) {
    if (!tool) return <BarreHome early={early} story storyboardMessages={storyboardMessages} />;
    return <BarreHome early={early} />;
  }
  const head = intentDe(outil.id);
  return <OutilWork key={head} outil={outil} head={head} />;
}

/** Hub tools that use the shared coque (PR B): Retoucher family + Finaliser with before/after slider. */
const SHELL_COMPARE = new Set(["ret-finaliser"]);
const SHELL_OUTILS = new Set([
  "ret-modifier", "ret-finaliser", "ret-elargir", "ret-detourer", "ret-eclairer", "ret-eclairer-ouvert",
]);

/** Stay on the catalogue model when it is on the shelf. A masked model opens the cheapest workflow that can run. */
function openingModel(outil: Outil, filtre: FiltreGestes, start: string | null): { importedId: string | null; catalogueId: string } {
  if (start) return { importedId: start, catalogueId: outil.id };
  if (filtre.openWeightsOnly || modelesIntent(outil.id, filtre).some(item => item.id === outil.id)) return { importedId: null, catalogueId: outil.id };
  return { importedId: workflowsForIntent(intentDe(outil.id)).find(item => modelUsable(item.id))?.id ?? null, catalogueId: outil.id };
}

function OutilWork({ outil, head, startImported = null }: { outil: Outil; head: string; startImported?: string | null }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { connected, setSheet, outilsFiltre } = useStudio();
  const opened = openingModel(outil, outilsFiltre, startImported);
  const [importedId, setImportedId] = useState<string | null>(opened.importedId);
  const [catalogueId, setCatalogueId] = useState(opened.catalogueId);
  const [last, setLast] = useState<ToolRun | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ stage: FinaliseStage; seconds: number; labelKey: string; typical: "son" | "video" | "outil" | "retoucher" } | null>(null);
  const [view, setView] = useState<StageView>(SHELL_COMPARE.has(head) ? "compare" : "result");
  const onShell = SHELL_OUTILS.has(head) || SHELL_OUTILS.has(outil.id);
  const compare = SHELL_COMPARE.has(head) || SHELL_COMPARE.has(outil.id);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setView(compare ? "compare" : "result");
    setLast(null);
    setPreview(null);
    setBusy(null);
  }, [head, compare]);

  // Opening a tool (or landing a result) brings the stage into view — never leave the result under the fold.
  useEffect(() => {
    const node = stageRef.current ?? document.querySelector<HTMLElement>("[data-tool-stage], [data-outils-tool]");
    if (!node) return;
    requestAnimationFrame(() => node.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [head, last?.url, preview]);

  const sourceNode = preview
    ? <img className="src" src={preview} alt="" />
    : <div className="u-tool-stage-empty"><strong>{t("shell.dropSource")}</strong><p>{t("shell.dropSourceLead")}</p></div>;
  const resultNode = last ? (last.kind === "video"
    ? <video className="src" src={last.url} poster={last.poster} controls playsInline muted loop preload="metadata" />
    : <img className="src" src={last.url} alt="" />) : null;

  const progress = busy ? { label: t(busy.labelKey), seconds: busy.seconds, typical: busy.typical } : null;
  const pickedCatalogue = outilParId(catalogueId) ?? outil;
  if (importedId) {
    const opened = openImportedJob(importedId);
    if (opened) {
      return <div className="u-outils-work" data-outils-tool={head}>
        {!connected && <p className="u-entry-link" data-entry-link="">
          <span>{t("entry.linkTitle")}</span>
          <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
        </p>}
        <button type="button" className="u-secondary u-outils-back" data-outils-back="" onClick={() => backToTools(ALL_TOOLS_ID)}>← {t("outils.back")}</button>
        <ImportedSheet embedded job={opened.job} selected={importedId} onCatalogue={id => { setCatalogueId(id); setImportedId(null); }} />
      </div>;
    }
  }
  const stage = onShell ? <div ref={stageRef}><ToolStage
    view={last ? view : "source"}
    onView={last ? setView : undefined}
    source={sourceNode}
    result={resultNode}
    compare={compare}
    progress={progress}
    lab={last ? <>{t("shell.result")}</> : preview ? <>{t("shell.source")}</> : null}
  /></div> : null;

  // Coque shows the run on the stage; keep ToolResult below so « Et ensuite ? » + Mes créations stay (PR #137 panneau unique).
  return <div className="u-outils-work" data-outils-tool={head} data-outil-shell={onShell ? "" : undefined}>
    {!connected && <p className="u-entry-link" data-entry-link="">
      <span>{t("entry.linkTitle")}</span>
      <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
    </p>}
    <button type="button" className="u-secondary u-outils-back" data-outils-back="" onClick={() => backToTools(ALL_TOOLS_ID)}>← {t("outils.back")}</button>
    {onShell ? <ToolShell
      stage={stage}
      bar={<ToolPanel key={pickedCatalogue.id} outil={pickedCatalogue} onImported={setImportedId} onResult={run => { setLast(run); if (run) setView(compare ? "compare" : "result"); }} onPreview={setPreview} onBusy={setBusy} />}
      examples={last ? <ToolResult run={last} label={titreCarte(t, head, locale)} /> : null}
    /> : <div className="u-outils-split" data-has-result={last ? "" : undefined}>
      <ToolPanel key={pickedCatalogue.id} outil={pickedCatalogue} onImported={setImportedId} onResult={setLast} onPreview={setPreview} />
      {last && <ToolResult run={last} label={titreCarte(t, head, locale)} />}
    </div>}
  </div>;
}

interface Picked { url: string; name: string; file?: File; path?: string; aspect?: "horizontal" | "vertical" }

function kindOfAsset(asset: AssetRecord, media: Record<string, string>): "image" | "video" | "audio" | "mesh" | null {
  const path = asset.media || asset.preview || "";
  if (/\.(glb|gltf)$/i.test(path)) return "mesh";
  // A PRISE take is always a video in this picker, even when only the poster path is known yet.
  if (asset.kind === "plan") return "video";
  if (/\.(mp4|webm|mov)$/i.test(path)) return "video";
  if (/\.(mp3|wav|flac|ogg|m4a)$/i.test(path) || asset.kind === "son") return "audio";
  if (/\.(png|jpe?g|webp|gif)$/i.test(path)) return "image";
  return media[path] ? "image" : null;
}

export function useResultAssets(): { asset: AssetRecord; url: string; kind: "image" | "video" | "audio" | "mesh"; thumb: string }[] {
  const { loose, media, studio } = useStudio();
  return useMemo(() => {
    // Prefer the final upscale when present; keep the original as media so the picker can play it.
    const takes: AssetRecord[] = studio.takes.map(take => ({
      id: take.id, kind: "plan", name: take.line || take.id, at: take.at, prompt: take.prompt, geste: "prise-plan", template: "",
      refs: [], devis: take.announcedCredits, cout: take.costCredits,
      media: take.finalVideo || take.video, note: "", preview: take.poster, loose: false,
    }));
    return [...loose, ...takes]
      .map(asset => {
        const playable = asset.media ? (media[asset.media] ?? "") : "";
        const poster = asset.preview ? (media[asset.preview] ?? (asset.preview.startsWith("/") || asset.preview.startsWith("blob:") ? asset.preview : assetPath(asset.preview))) : "";
        // Playable blob first; a public/preview path keeps example assets in the list.
        const url = playable || poster || "";
        const kind = kindOfAsset({ ...asset, media: asset.media || asset.preview || "" }, media);
        return { asset, url, kind, thumb: poster || playable || url };
      })
      .filter((item): item is { asset: AssetRecord; url: string; kind: "image" | "video" | "audio" | "mesh"; thumb: string } => Boolean(item.url && item.kind))
      .sort((a, b) => b.asset.at.localeCompare(a.asset.at));
  }, [loose, media, studio.takes]);
}

function InputSlot({ entree, label, sample, value, busy, busyId, onChange, mark }: { entree: Entree; label?: string; sample?: { url: string; name: string }; value: Picked | null; busy: boolean; busyId: string; onChange(next: Picked | null): void; mark?: string }) {
  const { t } = useI18n();
  const id = useId();
  const [over, setOver] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const want = MEDIA[entree];
  const own = useResultAssets().filter(item => item.kind === want).slice(0, 32);
  const accept = `${want}/*`;
  function take(file: File | undefined) {
    if (!file || !(file.type || typeFromName(file.name)).startsWith(`${want}/`)) return;
    onChange({ url: URL.createObjectURL(file), name: file.name, file });
  }
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    if (!busy) take(event.dataTransfer.files?.[0]);
  }
  const slot = mark ?? entree;
  return <div className="u-outil-input" data-outil-input={slot} data-over={over ? "" : undefined} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
    <span className="u-label" id={`${id}-label`}>{label ?? t(`outils.kind.${entree}`)}</span>
    {value && <div className="u-outil-preview">
      {want === "image" ? <img src={value.url} alt="" /> : want === "video" ? <video src={value.url} muted playsInline controls preload="metadata" /> : <audio src={value.url} controls />}
      <span className="u-small">{value.name}</span>
    </div>}
    <div className="u-outil-input-actions">
      <label className="u-chip u-file-chip" data-outil-file={slot}>
        <span>{value ? t("outils.replace") : t("outils.pick")}</span>
        <input type="file" accept={accept} disabled={busy} aria-labelledby={`${id}-label`} aria-describedby={busy ? busyId : undefined} onChange={event => take(event.target.files?.[0] ?? undefined)} />
      </label>
      <button type="button" className="u-chip" data-outil-sample={entree} disabled={busy} aria-describedby={busy ? busyId : undefined} onClick={() => onChange({ url: assetPath((sample ?? SAMPLES[entree]).url), name: (sample ?? SAMPLES[entree]).name })}>{t("outils.sample")}</button>
      {own.length > 0 && <button type="button" className="u-chip" aria-expanded={studioOpen} data-outil-studio={entree} disabled={busy} aria-describedby={busy ? busyId : undefined} onClick={() => setStudioOpen(open => !open)}>{t("outils.fromStudio")}</button>}
    </div>
    {studioOpen && <div className="u-outil-own" role="group" aria-label={t("outils.fromStudio")}>
      {own.map(item => <button key={item.asset.id} type="button" className="u-outil-own-item" onClick={() => { onChange({ url: item.url, name: item.asset.name, path: item.asset.media || undefined }); setStudioOpen(false); }}>
        {want === "image" ? <img src={item.thumb || item.url} alt="" />
          : want === "video" ? <video src={item.url} poster={item.thumb && item.thumb !== item.url ? item.thumb : undefined} muted playsInline preload="metadata" />
          : <audio src={item.url} preload="metadata" controls={false} />}
        <span className="u-small">{item.asset.name}</span>
      </button>)}
    </div>}
  </div>;
}

const MODELS = "u-ttu-modeles-recents";

function ModelMenu({ current, options, onPick, onImported }: { current: string; options: ModelQuoteOptions; onPick(id: string): void; onImported?(id: string): void }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { outilsFiltre } = useStudio();
  const models = modelesIntent(current, outilsFiltre);
  const modelKey = models.map(item => item.id).join(" ");
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useEffect(() => {
    const ids = modelKey.split(" ").filter(Boolean);
    let saved: string[] = [];
    try { saved = JSON.parse(window.localStorage.getItem(MODELS) ?? "[]") as string[]; } catch { saved = []; }
    const next = [current, ...saved.filter(id => id !== current && ids.includes(id))].slice(0, 5);
    try { window.localStorage.setItem(MODELS, JSON.stringify(next)); } catch { /* memory only */ }
    setRecent(next.filter(id => id !== current && ids.includes(id)));
  }, [current, modelKey]);
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const press = (event: PointerEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press, true);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", press, true); };
  }, [open]);
  const extras = outilsFiltre.openWeightsOnly ? [] : workflowsForIntent(intentDe(current));
  if (models.length + extras.length < 2) return null;
  const routed = outilsFiltre.creditsOnly ? models.filter(item => creditRoute(item.id) || item.id === current) : models;
  if (routed.length + extras.length < 2 && outilsFiltre.creditsOnly) return null;
  const pool = outilsFiltre.creditsOnly ? routed : models;
  const ordered = [...recent.map(id => pool.find(item => item.id === id)).filter((item): item is Outil => Boolean(item)), ...pool.filter(item => !recent.includes(item.id))];
  if (outilsFiltre.creditsOnly) {
    // Router models (credits alone) first, then Comfy Cloud workflows (subscription + credits), cheapest first in each.
    const rows = [
      ...ordered.map(item => ({ id: item.id, kind: "catalogue" as const, name: nomModele(t, item.id), price: modelPrice(item, options), credits: outilQuote(item, { seconds: 5, mesh: "objet" })?.credits ?? Number.POSITIVE_INFINITY })),
      ...extras.map(item => ({ id: item.id, kind: "workflow" as const, name: item.model, price: null as ReturnType<typeof modelPrice>, credits: workflowQuote(item)?.high ?? Number.POSITIVE_INFINITY, label: workflowPriceLabel(item, {}, locale) })),
    ].sort((a, b) => Number(a.kind === "workflow") - Number(b.kind === "workflow") || a.credits - b.credits || a.name.localeCompare(b.name));
    return <div className="u-model-list" ref={root} data-model-menu="" role="radiogroup" aria-label={t("outils.model")}>
      {rows.map(item => <button key={item.id} type="button" role="radio" className="u-model-row" aria-checked={item.id === current} data-model={item.id} onClick={() => item.kind === "workflow" ? onImported?.(item.id) : onPick(item.id)}>
          <span className="u-model-copy"><span className="u-model-name">{item.name}</span><RunsMark on={item.kind === "workflow" ? "cloud" : "credits"} /></span>
          <span className="u-model-side">
            {item.kind === "catalogue" && item.price ? <span className="u-model-price">{pricePhrase(item.price.credits, item.price.unit, locale)}</span> : null}
            {item.kind === "workflow" && item.label ? <span className="u-model-price">{item.label}</span> : null}
            {item.id === current ? <span className="u-model-check" aria-hidden="true">✓</span> : null}
          </span>
        </button>)}
    </div>;
  }
  return <div className="u-model-menu" ref={root} data-model-menu="">
    <button type="button" className="u-chip" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(value => !value)}>{t("outils.modelChange")} <span aria-hidden="true">▾</span></button>
    <div id={menuId} className="u-model-panel" hidden={!open}>
      {recent.length > 0 && <p className="u-label">{t("toolswitch.recent")}</p>}
      <ul role="list" className="u-dd-list">
        {ordered.map(item => <li key={item.id}><button type="button" aria-current={item.id === current ? "true" : undefined} data-model={item.id} onClick={() => { setOpen(false); onPick(item.id); }}>{modelPriceLabel(nomModele(t, item.id), modelPrice(item, options), locale)}</button></li>)}
      </ul>
    </div>
  </div>;
}

function Fold({ step, label, children }: { step: string; label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="u-tool-fold" data-tool-step={step}>
    <button type="button" className="u-fold-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>{label}</button>
    <div id={id} hidden={!open}>{children}</div>
  </div>;
}

export function ToolPanel({ outil: asked, onResult, onPreview, onBusy, onImported }: { outil: Outil; onResult?(run: ToolRun | null): void; onPreview?(url: string | null): void; onBusy?(busy: { stage: FinaliseStage; seconds: number; labelKey: string; typical: "son" | "video" | "outil" | "retoucher" } | null): void; onImported?(id: string): void }) {
  const { t, say } = useI18n();
  const { locale } = useLocaleSwitch();
  const { connected, creating, runOutil, runSonLot, saveLocalSon, balance, setSheet, outilsFiltre, media } = useStudio();
  const [modelId, setModelId] = useState(asked.id);
  const picked = outilParId(modelId) ?? asked;
  // A model Comfy refused this session (missing weights) opens as its card's default instead.
  const outil = picked.absentSiRefus && modeleAbsent(picked.id) ? outilParId(intentDe(picked.id)) ?? picked : picked;
  const genjutsu = outil.id === "vid-genjutsu";
  const doubler = outil.id === "vid-doubler";
  // The form you left here comes back as it was: pictures, text and settings (never the consent box).
  const draftKey = intentDe(asked.id);
  const [draft] = useState(() => loadDraft(draftKey, path => media[path]));
  const [inputs, setInputs] = useState<Partial<Record<Entree, Picked | null>>>(() => (draft?.inputs ?? {}) as Partial<Record<Entree, Picked | null>>);
  const [text, setText] = useState(draft?.text ?? (genjutsu ? t("genjutsu.promptDefault") : ""));
  const [takeMode, setTakeMode] = useState<ModePrises>("ligne");
  const [takes, setTakes] = useState<NombrePrises>(1);
  const [voices, setVoices] = useState<Record<string, string>>({});
  const [voiceId, setVoiceId] = useState<string>(VOIX_ID.sarah);
  const [picker, setPicker] = useState<{ key: string; title: string } | null>(null);
  const [shout, setShout] = useState("");
  const [ambience, setAmbience] = useState("");
  const [crowdVoices, setCrowdVoices] = useState(4);
  const [crowdSeconds, setCrowdSeconds] = useState<5 | 10>(5);
  const [askCredits, setAskCredits] = useState<number | null>(null);
  const pending = useRef<{ kind: "create" } | { kind: "more"; line: number; credits: number; high: number }>({ kind: "create" });
  const pickRef = useRef<{ mode: ModePrises; lines: LigneChoix[]; ids: string[]; credits: number | null; devis: number; prompt: string; voices: Record<string, string> } | null>(null);
  const apercus = useApercus(outil.id === "son-dialogue" || outil.id === "son-voix" || picker !== null);
  const [aspect, setAspect] = useState<"horizontal" | "vertical">(draft?.aspect ?? "horizontal");
  // Élargir: a target frame (16:9 by default for a portrait source) or, in advanced, a fixed band.
  const [side, setSide] = useState<Elargir>(() => {
    const saved = draft?.side;
    return isCadre(saved) || (ELARGIR_BANDES as readonly string[]).includes(saved ?? "") ? saved as Elargir : "16:9";
  });
  const sideChosen = useRef(Boolean(draft?.side && isCadre(draft.side)));
  const [fluide, setFluide] = useState(draft?.fluide ?? false);
  const [fond, setFond] = useState(false);
  const [mesh, setMesh] = useState<MeshChoix>(meshChoisi(draft?.mesh));
  const [resolution, setResolution] = useState<GenjutsuResolution>(GENJUTSU_RESOLUTIONS.includes(draft?.resolution as GenjutsuResolution) ? draft!.resolution! : GENJUTSU_DEFAULT_RESOLUTION);
  const [camera, setCamera] = useState<OutilCamera>(OUTIL_CAMERAS.includes(draft?.camera as OutilCamera) ? draft!.camera as OutilCamera : OUTIL_CAMERAS[0]);
  const [piste, setPiste] = useState<OutilPiste>(OUTIL_PISTES.includes(draft?.piste as OutilPiste) ? draft!.piste as OutilPiste : OUTIL_PISTES[0]);
  const [light, setLight] = useState<LightType>(DEFAULT_LIGHT);
  const [direction, setDirection] = useState<LightDirection>(DEFAULT_DIRECTION);
  const [strength, setStrength] = useState(STRUCTURE_STRENGTH);
  const [mask, setMask] = useState<string | null>(null);
  const [selectPrompt, setSelectPrompt] = useState("");
  const [maskVideo, setMaskVideo] = useState<Picked | null>(null);
  const [veoFirst, setVeoFirst] = useState<Picked | null>(null);
  const [veoLast, setVeoLast] = useState<Picked | null>(null);
  const [bgColor, setBgColor] = useState<(typeof VIDEO_BG_COLORS)[number]>("Black");
  const [greenShade, setGreenShade] = useState<(typeof GREEN_SHADES)[number]>("broadcast_green");
  const [changeStrength, setChangeStrength] = useState(0.9);
  const [lumaId, setLumaId] = useState("");
  const continueTarget = useRef<{ clipId?: string; editId?: string } | null>(null);
  const [doublage, setDoublage] = useState<VeedChoix>(() => {
    const saved = draft?.doublage;
    return saved && VEED_TIERS.includes(saved.tier) && VEED_CIBLES.includes(saved.cible) && VEED_SOURCES.includes(saved.source) ? saved : VEED_DEFAULT;
  });
  useEffect(() => {
    saveDraft(draftKey, { inputs: inputs as Record<string, Picked | null>, text, aspect, side, fluide, mesh, resolution, camera, piste, doublage });
  }, [draftKey, inputs, text, aspect, side, fluide, mesh, resolution, camera, piste, doublage]);
  const [consent, setConsent] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [ask, setAsk] = useState(false);
  const [fallbackLine, setFallbackLine] = useState("");
  const [liveQuote, setLiveQuote] = useState<number | null>(null);
  const [liveMeta, setLiveMeta] = useState<{ stale: boolean; runs: number; drift: boolean; ceiling: number } | null>(null);
  const [why, setWhy] = useState("");
  const [stage, setStage] = useState<{ stage: FinaliseStage; seconds?: number } | null>(null);
  const outilElapsed = useComfyElapsed(Boolean(stage));
  const typicalKey = outil.sortie === "audio" ? "son" as const : outil.sortie === "video" ? "video" as const : outil.famille === "retoucher" ? "retoucher" as const : "outil" as const;
  useEffect(() => {
    if (!onBusy) return;
    if (!stage) { onBusy(null); return; }
    onBusy({ stage: stage.stage, seconds: outilElapsed, labelKey: `barre.fil.stage.${stage.stage}`, typical: typicalKey });
  }, [stage, outilElapsed, onBusy, typicalKey]);
  const [outcome, setOutcome] = useState<FinaliseOutcome | null>(null);
  const [costPending, setCostPending] = useState(false);
  const titleId = useId();
  const busyId = `${titleId}-busy`;
  const whyId = `${titleId}-why`;
  const askId = `${titleId}-ask`;
  const listed = outilEtat(outil, outilsFiltre);
  // A subscription card on the credits home runs on Comfy Cloud GPUs: it needs an active Cloud subscription and its
  // GPU time is billed in credits. Its estimate always travels with that mention (22.11 audit P0-3).
  const subscription = Boolean(outilsFiltre.creditsOnly) && estAbonnement(outil.id, outilsFiltre);
  const etat = listed.kind === "pret" || !estAbonnement(outil.id, outilsFiltre) ? listed : { kind: "pret" as const };
  const sending = useRef(false);
  useAgentDraft(op => op.toolId === outil.id, (draft, resources) => {
    const remaining = [...resources];
    const placed: Partial<Record<Entree, Picked | null>> = {};
    for (const slot of outil.entrees) {
      const i = remaining.findIndex(r => r.kind === (slot === "image2" ? "image" : slot));
      if (i < 0) continue;
      const [r] = remaining.splice(i, 1);
      placed[slot] = { url: media[r.path], path: r.path, name: r.name };
    }
    setInputs(placed);
    setLumaId("");
    continueTarget.current = null;
    setMask(null);
    setText(outil.texte === "aucun" ? "" : draft.prompt);
    setConsent(false);
    setAsk(false);
    setOutcome(null);
  });


  useEffect(() => { setModelId(asked.id); setAsk(false); setLiveQuote(null); setLiveMeta(null); }, [asked.id]);
  useEffect(() => {
    const url = inputs.image?.url ?? inputs.video?.url ?? null;
    onPreview?.(url);
  }, [inputs.image?.url, inputs.video?.url, onPreview]);
  useEffect(() => {
    function apply() {
      let saved: HandedSource | null = null;
      try {
        const raw = sessionStorage.getItem(SOURCE_KEY);
        if (!raw) return;
        saved = JSON.parse(raw) as HandedSource;
      } catch { return; }
      if (!saved || (saved.kind !== "image" && saved.kind !== "video")) {
        try { sessionStorage.removeItem(SOURCE_KEY); } catch { /* ignore */ }
        return;
      }
      const slot: Entree | null = saved.kind === "video" && outil.entrees.includes("video") ? "video"
        : saved.kind === "image" && outil.entrees.includes("image") ? "image"
        : null;
      if (!slot) {
        try { sessionStorage.removeItem(SOURCE_KEY); } catch { /* ignore */ }
        return;
      }
      const url = resolveStudioHandoff(saved, media);
      if (!url) return;
      try { sessionStorage.removeItem(SOURCE_KEY); } catch { /* ignore */ }
      const placed = saved;
      setInputs(current => ({ ...current, [slot]: { url, name: placed.name || "creation", path: placed.path } }));
      if (outil.id === "vid-continuer") {
        try {
          const raw = sessionStorage.getItem("u-ttu-continue");
          const parsed = raw ? JSON.parse(raw) as { clipId?: string; editId?: string; lumaId?: string } : null;
          continueTarget.current = parsed;
          setLumaId(parsed?.lumaId ?? "");
        } catch { continueTarget.current = null; }
      }
      if ((placed.aspect === "horizontal" || placed.aspect === "vertical") && outil.reglages?.includes("aspect")) setAspect(placed.aspect);
    }
    apply();
    window.addEventListener("u-ttu-source", apply);
    return () => window.removeEventListener("u-ttu-source", apply);
  }, [outil.id, outil.entrees, outil.reglages, media]);
  useEffect(() => {
    if (outil.texte === "aucun") return;
    try {
      const saved = sessionStorage.getItem("u-ttu-consigne");
      if (!saved) return;
      sessionStorage.removeItem("u-ttu-consigne");
      setText(saved);
    } catch { /* the field stays empty */ }
  }, [outil.id, outil.texte]);

  // A bridge (start and end frames) needs both pictures: two visible slots, « départ » and « arrivée ».
  const bridge = outil.template.endsWith("_flf2v");
  // A light pair (subject, then the picture whose light it takes) or a character and its place
  // (FastH3) also needs both, named.
  const pair = bridge || Boolean(outil.paire);
  // Changer de voix: the recording to re-say, then the voice it takes on.
  const revoice = outil.entrees.includes("audio2");
  const main = pair ? outil.entrees : outil.entrees.filter(item => item !== "image2");
  const refs = pair ? [] : outil.entrees.filter(item => item === "image2");
  const slotName = (entree: Entree) => bridge ? (entree === "image" ? "start" : entree === "image2" ? "end" : entree)
    : outil.paire === "lumiere" ? (entree === "image" ? "sujet" : entree === "image2" ? "lumiere" : entree)
    : outil.paire === "lieu" ? (entree === "image" ? "personnage" : entree === "image2" ? "lieu" : entree)
    : outil.paire === "tenue" ? (entree === "image" ? "person" : entree === "image2" ? "garment" : entree)
    : outil.paire === "style" ? (entree === "image" ? "photo" : entree === "image2" ? "style" : entree)
    : outil.paire === "produit" ? (entree === "image" ? "scene" : entree === "image2" ? "produit" : entree)
    : entree;
  // Doubler une prise shows its languages in the open, never folded: they are the whole point.
  const reglages = (outil.reglages ?? []).filter(item => item !== "doublage" && (item !== "mesh" || MESH_CHOIX.length > 1));
  const video = inputs.video;
  const audio = inputs.audio;
  const cadres: readonly Cadre[] = outil.entrees.includes("video") ? CADRES_VIDEO : CADRES;
  const cadreSource = outil.entrees.includes("video") ? video : inputs.image;
  // A new source picks the frame it most likely needs, until the visitor picks one by hand.
  useEffect(() => {
    if (!outil.reglages?.includes("cadre")) return;
    const url = cadreSource?.url;
    if (!url || sideChosen.current) return;
    let gone = false;
    void mediaSize(url, outil.entrees.includes("video") ? "video" : "image").then(size => { if (!gone && !sideChosen.current) setSide(cadreDefaut(size, cadres)); });
    return () => { gone = true; };
  }, [cadreSource?.url, outil.reglages, outil.entrees, cadres]);
  // The video tool only knows its own frames: a band or 4:3 left by the picture tool falls back to 16:9.
  const sideSent: Elargir = outil.entrees.includes("video") && outil.reglages?.includes("cadre") ? videoCadre(isCadre(side) ? side : undefined) : side;
  useEffect(() => {
    // Faire parler bills / renders from the voice length; other tools from the video.
    const source = outil.id === "vid-parler" || (outil.entrees.includes("audio") && !outil.entrees.includes("video"))
      ? audio?.url
      : video?.url;
    if (!source) { setSeconds(null); return; }
    let gone = false;
    const read = outil.id === "vid-parler" || (audio?.url === source) ? audioSeconds : videoSeconds;
    void read(source).then(value => { if (!gone) setSeconds(value); });
    return () => { gone = true; };
  }, [video, audio, outil.id, outil.entrees]);

  // Agrandir une vidéo is billed per frame of the 1080p result: read the clip's size and frame
  // rate locally before quoting (undefined while reading, null when unreadable → studio defaults).
  const [source, setSource] = useState<FinaliserSource | null | undefined>(null);
  useEffect(() => {
    if (outil.id !== "vid-finaliser" || !video) { setSource(null); return; }
    let gone = false;
    setSource(undefined);
    void (async () => {
      const blob = video.file ?? await (await fetch(video.url)).blob();
      const facts = await videoFacts(blob);
      if (!gone) setSource(facts ? { width: facts.width, height: facts.height, fps: facts.fps ?? undefined } : null);
    })().catch(() => { if (!gone) setSource(null); });
    return () => { gone = true; };
  }, [video, outil.id]);
  const relight = outil.id === "ret-relight";
  const erase = outil.id === "ret-effacer-texte";
  const fill = outil.id === "ret-remplir";
  const structure = outil.id === "dec-structure";
  const extend = outil.id === "vid-continuer";
  const avatar = outil.id === "vid-avatar";
  const replaceBg = outil.id === "dec-fond";
  const maskErase = outil.id === "ret-effacer-masque";
  const recolor = outil.id === "ret-recolorier";
  const sketch = outil.id === "dec-croquis";
  const inStyle = outil.id === "dec-style";
  const transfer = outil.id === "dec-transfert";
  const vector = outil.id === "mont-titre";
  const videoErase = outil.id === "vid-effacer-video";
  const videoBg = outil.id === "vid-fond-video";
  const videoGreen = outil.id === "vid-vert";
  const videoReplace = outil.id === "vid-fond-remplacer";
  const omni = outil.id === "vid-omni";
  const point3d = outil.id === "3d-point";
  const veo = outil.id === "vid-veo";
  const essayage = outil.id === "cast-essayage";
  const produit = outil.id === "prod-seedream";
  const miniature = outil.id === "thumb-seedream";
  const imageCount = (["image", "image2"] as const).filter(slot => inputs[slot]).length;
  const crowdTool = outil.id === "son-foule";
  const dialogueTool = outil.id === "son-dialogue";
  const voiceTool = outil.id === "son-voix";
  const quoteOptions: ModelQuoteOptions = crowdTool
    ? { prompt: shout, seconds: crowdSeconds, crowdVoices, images: imageCount }
    : { seconds: seconds ?? undefined, fluidifier: fluide, mesh, resolution, doublage, source: source ?? undefined, prompt: text, images: imageCount, luma: extend ? Boolean(lumaId) : undefined };
  const takesQuote = useMemo(() => dialogueTool ? devisPrises({ prompt: text, mode: takeMode, takes, voices }) : null, [dialogueTool, text, takeMode, takes, voices]);
  const baseQuote = useMemo(() => outilQuote(outil, quoteOptions), [outil, seconds, fluide, mesh, resolution, doublage, source, text, shout, crowdSeconds, crowdVoices, imageCount, extend, lumaId, crowdTool]);
  const quote = takesQuote && takesQuote.total > 0 ? { credits: takesQuote.total, high: takesQuote.high, kind: "estime" as const } : baseQuote;
  const quotePending = Boolean((outil.parTranche || genjutsu || doubler) && inputs.video && (seconds == null || source === undefined)) || Boolean(avatar && inputs.audio && seconds == null);
  // While a Router quote is on screen, the hidden stop is its ceiling. The catalogue figure stays for the first press.
  const spendHigh = liveQuote !== null && liveMeta && !liveMeta.stale ? liveMeta.ceiling : quote?.high;
  const sameLang = doubler && veedMemeLangue(doublage);
  const tooShort = genjutsu && seconds !== null && seconds < 4;
  const busy = stage !== null;
  const missingInput = main.find(item => !inputs[item]);
  const missingText = outil.texte === "requis" && !text.trim();
  const needConsent = Boolean(outil.consentement && (inputs.audio || inputs.audio2) && !consent);
  const lowBalance = Boolean(spendHigh && balance && balance.credits < spendHigh);
  const action = genjutsu ? t("genjutsu.action") : doubler ? t("doublage.action") : outil.entrees.length === 0 || outil.famille === "3d" ? t(`outils.do.${outil.sortie}`) : titreCarte(t, outil.id, locale);
  const lock = { disabled: busy, "aria-describedby": busy ? busyId : undefined };

  function set(entree: Entree, next: Picked | null) {
    if (entree === "video") { setLumaId(""); continueTarget.current = null; }
    if (entree === "audio" || entree === "video") setSeconds(null);
    if (entree === "image") setMask(null);
    setInputs(current => ({ ...current, [entree]: next })); setAsk(false); setOutcome(null); setWhy("");
  }
  function reset() { setAsk(false); setOutcome(null); setWhy(""); }
  function pickModel(id: string) {
    setAsk(false);
    if (intentDe(id) !== intentDe(outil.id)) { openTool(id); return; }
    setModelId(id);
    const hash = `#outils/${id}`;
    if (window.location.hash !== hash) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  }

  function press() {
    if (busy || creating) return;
    if (!connected) { setSheet("connect"); return; }
    if (etat.kind !== "pret") { setWhy(t(etat.kind === "masque" ? "safety.modelBlocked" : "gestes.unwired")); return; }
    if (missingInput) { setWhy(t("outils.needInput", { what: t(`outils.kind.${slotName(missingInput)}`) })); return; }
    if (missingText) { setWhy(t("videoGeste.needText")); return; }
    if (needConsent) { setWhy(t("outils.needConsent")); return; }
    if (tooShort) { setWhy(t("genjutsu.tooShort")); return; }
    if (fill && !mask) { setWhy(t("outils.fill.empty")); return; }
    if (maskErase && !mask) { setWhy(t("outils.maskErase.empty")); return; }
    if (recolor && !selectPrompt.trim()) { setWhy(t("videoGeste.needText")); return; }
    if (videoErase && !maskVideo) { setWhy(t("outils.videoErase.empty")); return; }
    if (veo && veoLast && !veoFirst) { setWhy(t("outils.veoFrames.needFirst")); return; }
    if (avatar && seconds === null) { setWhy(t("outils.costWait")); return; }
    if (replaceBg && !text.trim() && !inputs.image2) { setWhy(t("videoGeste.needText")); return; }
    if (avatar && seconds !== null && seconds < AVATAR_MIN_SECONDS) { setWhy(t("outils.avatar.short")); return; }
    if (avatar && seconds !== null && seconds > AVATAR_MAX_SECONDS) { setWhy(t("outils.avatar.long")); return; }
    if (sameLang) { setWhy(t("doublage.same")); return; }
    if (crowdTool && !ambience.trim()) { setWhy(t("outils.sonLot.needAmbience")); return; }
    if (dialogueTool && !(takesQuote && takesQuote.lines > 0)) { setWhy(t("videoGeste.needText")); return; }
    if (liveMeta?.stale) { setWhy(t("outils.quoteStale")); return; }
    if (!quote) return;
    if (lowBalance) { setWhy(t("finaliser.needCeiling", { ceiling: formatCredits(spendHigh ?? quote.high) })); return; }
    setWhy("");
    pending.current = { kind: "create" };
    setAskCredits(null);
    setAsk(true);
  }

  function publishPick(next: NonNullable<typeof pickRef.current>, busyPick = false) {
    pickRef.current = next;
    const choix: ChoixPrises = {
      mode: next.mode,
      lines: next.lines,
      busy: busyPick,
      onKeep: (line, take) => {
        const current = pickRef.current;
        if (!current) return;
        publishPick({ ...current, lines: current.lines.map((row, index) => index === line ? { ...row, kept: take } : row) });
      },
      onMore: line => {
        const current = pickRef.current;
        const price = current?.lines[line]?.more ?? 0;
        if (!current || price <= 0) return;
        pending.current = { kind: "more", line, credits: price, high: Math.round(price * 150) / 100 };
        setAskCredits(price);
        setAsk(true);
      },
      onListen: () => { const current = pickRef.current; if (current) ecouterChoix(current); },
      onAssemble: () => { void assemblePick(); },
    };
    onResult?.({ url: "pick", path: "", kind: "audio", pick: choix });
  }

  function lignesDepuis(mode: ModePrises, prompt: string, map: Record<string, string>, blobs: Blob[], indexes: { line: number }[]): LigneChoix[] {
    const tours = toursDialogue(prompt, 10, map);
    if (mode === "dialogue") {
      return [{
        key: "all",
        title: t("outils.sonLot.whole"),
        parts: tours.map(tour => ({ plain: tour.speaker ? `${tour.speaker}: ${tour.plain}` : tour.plain, cue: tour.cue })),
        takes: blobs.map(blob => ({ url: URL.createObjectURL(blob) })),
        kept: 0,
        more: devisPrises({ prompt, mode, takes: 1, voices: map }).one,
      }];
    }
    return tours.map((tour, line) => ({
      key: `${tour.key}-${line}`,
      title: tour.speaker ?? t("outils.sonLot.voiceFallback", { n: tour.slot + 1 }),
      parts: [{ plain: tour.plain, cue: tour.cue }],
      takes: indexes.flatMap((item, index) => item.line === line && blobs[index] ? [{ url: URL.createObjectURL(blobs[index]) }] : []),
      kept: 0,
      more: prixDePlus({ prompt, mode, line, voices: map }),
    }));
  }

  async function launchTakes() {
    if (!quote) return;
    const count = Math.max(1, takes * Math.max(1, takesQuote?.lines ?? 1));
    const seeds = Array.from({ length: count }, () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1);
    const plan = planPrises({ prompt: text, mode: takeMode, takes, voices, seeds });
    const result = await runSonLot({ outil: "son-dialogue", calls: plan.map(item => item.call), confirmed: true, quote: quote.credits, high: quote.high, seen: { ids: [], credits: 0 } });
    setStage(null);
    if (!result.ok) { setOutcome({ ok: false, message: result.message }); return; }
    publishPick({ mode: takeMode, lines: lignesDepuis(takeMode, text, voices, result.blobs, plan), ids: result.ids, credits: result.credits, devis: quote.credits, prompt: text, voices: { ...voices } });
    setOutcome({ ok: true, path: "", url: "pick", cost: result.credits });
  }

  async function launchMore() {
    const extra = pending.current.kind === "more" ? pending.current : null;
    pending.current = { kind: "create" };
    setAskCredits(null);
    const current = pickRef.current;
    if (!extra || !current) return;
    const call = appelDePlus({ prompt: current.prompt, mode: current.mode, line: extra.line, voices: current.voices, seed: crypto.getRandomValues(new Uint32Array(1))[0] ?? 1 });
    const result = await runSonLot({ outil: "son-dialogue", calls: [call], confirmed: true, quote: extra.credits, high: extra.high, seen: { ids: current.ids, credits: current.credits } });
    setStage(null);
    if (!result.ok) { setOutcome({ ok: false, message: result.message }); publishPick(current); return; }
    const blob = result.blobs[0];
    if (!blob) return;
    const lines = current.lines.map((row, index) => index === extra.line ? { ...row, takes: [...row.takes, { url: URL.createObjectURL(blob) }] } : row);
    publishPick({ ...current, lines, ids: result.ids, credits: result.credits, devis: Math.round((current.devis + extra.credits) * 100) / 100 });
    setOutcome({ ok: true, path: "", url: "pick", cost: result.credits });
  }

  async function assemblePick() {
    const current = pickRef.current;
    if (!current) return;
    publishPick(current, true);
    try {
      const blobs = await Promise.all(current.lines.map(async line => {
        const url = line.takes[line.kept]?.url;
        if (!url) throw new Error("prise");
        const response = await fetch(url);
        return response.blob();
      }));
      const mixed = await assemblerPrises(blobs);
      const saved = await saveLocalSon({ outil: "son-dialogue", blob: mixed, prompt: current.prompt, devis: current.devis, cout: current.credits });
      if (!saved.ok) { setWhy(saved.message); publishPick(current); return; }
      pickRef.current = null;
      onResult?.({ url: saved.url, path: saved.path, kind: "audio" });
      setOutcome({ ok: true, path: saved.path, url: saved.url, cost: current.credits });
    } catch {
      setWhy(t("outils.sonLot.mixFailed"));
      publishPick(current);
    }
  }

  async function launchCrowd() {
    if (!quote) return;
    const seeds = Array.from({ length: 8 }, () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1);
    const calls = planFoule({ shout, voices: crowdVoices, seconds: crowdSeconds, ambience, seeds });
    const result = await runSonLot({ outil: "son-foule", calls, confirmed: true, quote: quote.credits, high: quote.high, seen: { ids: [], credits: 0 } });
    if (!result.ok) { setStage(null); setOutcome({ ok: false, message: result.message }); return; }
    const voiceCount = calls.filter(call => call.tool === "son-voix").length;
    const bed0 = result.blobs[voiceCount];
    const bed1 = result.blobs[voiceCount + 1];
    const room = result.blobs[voiceCount + 2];
    try {
      if (!bed0 || !bed1 || !room) throw new Error("mix");
      const mixed = await mixerFoule(result.blobs.slice(0, voiceCount), [bed0, bed1], room);
      const saved = await saveLocalSon({ outil: "son-foule", blob: mixed, prompt: [criFoule(shout), ambience.trim()].filter(Boolean).join("\n"), devis: quote.credits, cout: result.credits });
      setStage(null);
      if (!saved.ok) { setOutcome({ ok: false, message: saved.message }); return; }
      onResult?.({ url: saved.url, path: saved.path, kind: "audio" });
      setOutcome({ ok: true, path: saved.path, url: saved.url, cost: result.credits });
    } catch {
      setStage(null);
      setWhy(t("outils.sonLot.mixFailed"));
    }
  }

  async function launch() {
    if (!quote || sending.current || busy) return;
    sending.current = true;
    setAsk(false);
    setOutcome(null);
    setFallbackLine("");
    setLiveQuote(null);
    setLiveMeta(null);
    setStage({ stage: "envoi" });
    const onStage = (next: FinaliseStage, at?: number) => setStage({ stage: next, seconds: at });
    try {
      if (pending.current.kind === "more") { await launchMore(); return; }
      if (crowdTool) { await launchCrowd(); return; }
      if (dialogueTool && takes > 1) { await launchTakes(); return; }
      const toFile = async (entree: Entree) => {
        const picked = inputs[entree];
        if (!picked) return undefined;
        if (picked.file) return picked.file;
        const kind = MEDIA[entree];
        if (kind === "audio") {
          const blob = await (await fetch(picked.url)).blob();
          return new File([blob], picked.name, { type: blob.type || typeFromName(picked.name, "audio/wav") });
        }
        return sourceFile(picked.url, picked.name, kind);
      };
      const images: File[] = [];
      if (outil.geste === "suite-prolonger" && inputs.video) {
        const frame = await lastFrame(inputs.video.url, inputs.video.name);
        if (!frame) throw new Error(t("suite.noFrame"));
        images.push(frame);
      }
      if (extend && inputs.video && !lumaId) {
        const frame = await lastFrame(inputs.video.url, inputs.video.name);
        if (!frame) throw new Error(t("suite.noFrame"));
        images.push(frame);
      }
      for (const entree of ["image", "image2"] as const) {
        const file = await toFile(entree);
        if (file) images.push(file);
      }
      const frameFile = async (picked: Picked | null) => {
        if (!picked) return undefined;
        if (picked.file) return picked.file;
        return sourceFile(picked.url, picked.name, "image");
      };
      if (veo && veoFirst && veoLast) {
        const first = await frameFile(veoFirst);
        if (first) images.push(first);
      }
      const last = veo && veoFirst && veoLast ? await frameFile(veoLast) : undefined;
      const maskClip = videoErase && maskVideo ? (maskVideo.file ?? await sourceFile(maskVideo.url, maskVideo.name, "video")) : undefined;
      const from = inputs.image?.path ?? inputs.video?.path;
      onResult?.(null);
      // The real cost lands after the bytes (deferred balance read). It can land before the result
      // is set: keep it here so it is never dropped and « Coût réel » never sticks on « pas lisible ».
      let measured: number | null | undefined;
      setCostPending(true);
      const result = await runOutil({
        outil: outil.id, images, video: await toFile("video"), audio: await toFile("audio"), audio2: await toFile("audio2"), prompt: text, voiceId: voiceTool ? voiceId : undefined, voices: dialogueTool ? voices : undefined, confirmed: true, aspect, elargir: sideSent, fluidifier: fluide, seconds: seconds ?? undefined, mesh, resolution, camera: outil.reglages?.includes("camera") ? camera : undefined, piste: outil.reglages?.includes("piste") ? piste : undefined, doublage: doubler ? doublage : undefined,         source: source ?? undefined, consent, from, onStage, onNotice: line => setFallbackLine(line), onEstimate: credits => setLiveQuote(credits), onQuote: (next: HonestQuote) => {
          if (next.stale) { setLiveQuote(null); setLiveMeta({ stale: true, runs: 0, drift: false, ceiling: 0 }); return; }
          setLiveQuote(next.displayed);
          setLiveMeta({ stale: false, runs: next.runs, drift: next.drift, ceiling: next.ceiling });
        }, transparent: reglages.includes("fond") ? fond : undefined,
        lightType: relight ? light : undefined, lightDirection: relight ? direction : undefined,
        mask: (fill || maskErase) && mask ? base64File(mask, "mask.png", "image/png") : maskClip,
        controlStrength: structure ? strength : sketch ? 0.7 : undefined,
        selectPrompt: recolor ? selectPrompt : undefined,
        changeStrength: transfer ? changeStrength : undefined,
        background: videoBg ? bgColor : videoGreen ? greenShade : undefined,
        lastImage: last,
        generationId: extend ? lumaId : undefined,
        continueClip: extend ? continueTarget.current?.clipId : undefined,
        continueEdit: extend ? continueTarget.current?.editId : undefined,
        onCost: cost => {
          measured = cost;
          setCostPending(false);
          setOutcome(current => current?.ok ? { ...current, cost } : current);
        },
      });
      // Comfy refused the graph for a weight or node it lacks today: the model leaves « Changer de
      // modèle » for this session and the card goes back to its default (H3 for Pika). Nothing ran.
      if (!result.ok && result.kind === "invalid" && outil.absentSiRefus && pikaRefusModele(result.message)) {
        marquerModeleAbsent(outil.id);
        setOutcome({ ok: false, message: t("outils.modelGone"), kind: "invalid", intact: false, reconnect: false, retry: false });
        pickModel(intentDe(outil.id));
        return;
      }
      setOutcome(result.ok && measured !== undefined ? { ...result, cost: measured } : result);
      if (!result.ok) setCostPending(false);
      if (result.ok) onResult?.({ url: result.url, path: result.path, extras: result.extras, kind: outil.sortie, poster: inputs.image?.url, seconds: result.seconds ?? (genjutsu ? genjutsuSeconds(seconds ?? undefined) ?? undefined : doubler ? veedSeconds(seconds ?? undefined) ?? undefined : avatar && seconds ? Math.min(seconds, AVATAR_MAX_SECONDS) : undefined), aspect: outil.reglages?.includes("aspect") ? aspect : undefined, lumaId: result.lumaId });
    } catch (error) {
      const view = failView(error);
      setOutcome({ ok: false, message: view.message, kind: view.kind, intact: view.intact, reconnect: view.reconnect, retry: view.retry });
    } finally {
      sending.current = false;
      setStage(null);
    }
  }

  return <section className="u-tool-panel" data-tool-panel={intentDe(outil.id)} data-tool-model={outil.id} aria-labelledby={titleId}>
    <header className="u-tool-head">
      <h1 id={titleId} tabIndex={-1}>{titreCarte(t, outil.id, locale)}</h1>
      <ToolSwitch current={outil.id} />
    </header>
    <p className="u-small">{ligneCarte(t, outil.id, locale)}</p>
    {REFUSAL_BILLED.has(outil.id) && <p className="u-small" data-refusal-billed="">{t("outils.refusalBilled")}</p>}
    {outil.id === "vid-seedance" && <p className="u-small" data-seedance-faces="">{t("outils.seedanceFaces")}</p>}
    {outil.id === "vid-h3max" && <p className="u-small" data-h3-frame="">{t("outils.h3Frame")}</p>}
    {genjutsu && <p className="u-small" data-genjutsu-info="">{t("genjutsu.info")}</p>}
    {doubler && <p className="u-small" data-doublage-info="">{t("doublage.info")}</p>}
    <div className="u-tool-step u-model-card" data-tool-step="modele">
      <span className="u-label">{t("outils.model")}</span>
      <strong data-model-current="">{modelPriceLabel(nomModele(t, outil.id), takesQuote && takesQuote.total > 0 ? { credits: takesQuote.total, unit: "run" } : modelPrice(outil, quoteOptions), locale)}</strong>
      {subscription ? <span data-tool-subscription=""><RunsMark on="cloud" /></span> : outilsFiltre.creditsOnly ? <RunsMark on="credits" /> : null}
      {outil.attribution && <span className="u-small" data-model-attribution="">{t(`outils.attribution.${outil.id}`)}</span>}
      <ModelMenu current={outil.id} options={quoteOptions} onPick={pickModel} onImported={onImported} />
    </div>
    {main.length > 0 && <fieldset className="u-tool-step" data-tool-step="entree">
      <legend className="u-label">{t("outils.input")}</legend>
      {main.map(entree => <InputSlot key={entree} entree={entree} label={genjutsu ? t(`genjutsu.${entree}`) : pair ? t(`outils.slot.${slotName(entree)}`) : revoice && (entree === "audio" || entree === "audio2") ? t(`outils.slot.${entree === "audio" ? "performance" : "voix"}`) : undefined} sample={genjutsu && entree === "image" ? { url: UTTU_PORTRAIT_HD, name: "uttu-personnage.webp" } : undefined} value={inputs[entree] ?? null} busy={busy} busyId={busyId} onChange={next => set(entree, next)} />)}
      {tooShort && <p className="u-why" role="alert" data-genjutsu-short="">{t("genjutsu.tooShort")}</p>}
      {genjutsu && seconds !== null && seconds > 30 && <p className="u-small" role="status" data-genjutsu-trim="">{t("genjutsu.trim")}</p>}
      {doubler && seconds !== null && seconds > VEED_MAX_SECONDS && <p className="u-small" role="status" data-doublage-trim="">{t("doublage.trim")}</p>}
      {outil.consentement && (inputs.audio || inputs.audio2) && <button type="button" role="checkbox" className="u-final-confirm" aria-checked={consent} data-tool-consent="" {...lock} onClick={() => { setConsent(value => !value); reset(); }}>
        <span className="u-final-box" aria-hidden="true">{consent ? "✓" : ""}</span><span>{t("outils.consent")}</span>
      </button>}
    </fieldset>}
    {outil.texte !== "aucun" && !crowdTool && <label className="u-field u-tool-step" data-tool-step="consigne">
      <span className="u-label">{erase ? t("outils.erase.object") : recolor ? t("outils.recolor.colour") : t("outils.prompt")}{outil.texte === "facultatif" ? ` ${t("suite.optional")}` : ""}</span>
      <textarea rows={dialogueTool ? 6 : 3} value={text} maxLength={1200} {...lock} onChange={event => { setText(event.target.value); reset(); pickRef.current = null; onResult?.(null); }} />
      {dialogueTool && <span className="u-small">{t("outils.sonLot.promptHint")}</span>}
    </label>}
    {voiceTool && (() => { const voice = voixParId(voiceId); return <RangVoix name={t("outils.sonLot.yourVoice")} lines={t("outils.sonLot.voiceCount", { n: 1 })} voiceName={voice?.name ?? ""} detail={voice ? ligneVoix(voice, locale) : ""} fallback={voiceId === VOIX_ID.sarah} voiceId={voiceId} preview={Boolean(apercus[voiceId])} onChange={() => setPicker({ key: "voix", title: t("outils.sonLot.yourVoice") })} />; })()}
    {dialogueTool && <DialogueVoix text={text} voices={voices} locale={locale} apercus={apercus} onChange={key => {
      const people = personnagesDialogue(text, voices);
      const person = people.find(item => item.key === key);
      setPicker({ key, title: person?.name ?? t("outils.sonLot.voiceFallback", { n: (person?.slot ?? 0) + 1 }) });
    }} />}
    {dialogueTool && takesQuote && <fieldset className="u-son-block" data-tool-step="prises">
      <legend className="u-label">{t("outils.sonLot.mode")}</legend>
      <div className="u-seg" role="group" aria-label={t("outils.sonLot.mode")}>
        {(["ligne", "dialogue"] as const).map(mode => <button key={mode} type="button" className="u-seg-btn" aria-pressed={takeMode === mode} data-take-mode={mode} {...lock} onClick={() => { setTakeMode(mode); reset(); }}>{t(mode === "ligne" ? "outils.sonLot.modeLine" : "outils.sonLot.modeWhole")}</button>)}
      </div>
      <span className="u-label">{t(takeMode === "ligne" ? "outils.sonLot.takes" : "outils.sonLot.takesWhole")}</span>
      <div className="u-seg" role="group" aria-label={t("outils.sonLot.takes")}>
        {([1, 2, 3] as const).map(n => <button key={n} type="button" className="u-seg-btn" aria-pressed={takes === n} data-take={n} {...lock} onClick={() => { setTakes(nombrePrises(n)); reset(); }}>{n}</button>)}
      </div>
      <p className="u-small">{t(takeMode === "ligne" ? "outils.sonLot.modeHintLine" : "outils.sonLot.modeHintWhole", { n: takes })}</p>
      <div className="u-son-bill" data-son-bill="">
        <div className="u-son-bill-row"><span>{t("outils.sonLot.oneTake")}</span><span>{t("outils.estimate", { n: takesQuote.one, credits: formatEstimate(takesQuote.one) })}</span></div>
        <div className="u-son-bill-row"><span>{t("outils.sonLot.chars", { n: takesQuote.chars })}</span><span /></div>
        <div className="u-son-bill-row"><span>{t("outils.sonLot.allTakes", { n: takes })}</span><span>{t("outils.estimate", { n: takesQuote.total, credits: formatEstimate(takesQuote.total) })}</span></div>
        <div className="u-son-bill-row"><span>{t("outils.sonLot.assembly")}</span><span>{t("outils.sonLot.free", { n: 0, credits: formatEstimate(0) })}</span></div>
      </div>
    </fieldset>}
    {crowdTool && <CrowdFields shout={shout} ambience={ambience} voices={crowdVoices} seconds={crowdSeconds} lock={lock} onShout={value => { setShout(value); reset(); }} onAmbience={value => { setAmbience(value); reset(); }} onVoices={value => { setCrowdVoices(value); reset(); }} onSeconds={value => { setCrowdSeconds(value); reset(); }} />}
    {relight && <fieldset className="u-tool-step" data-tool-step="lumiere">
      <legend className="u-label">{t("outils.relight.light")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("outils.relight.light")}>
        {LIGHT_TYPES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={light === id} data-light-type={id} {...lock} onClick={() => { setLight(id); reset(); }}>{t(`outils.relight.types.${id}`)}</button>)}
      </div>
      <span className="u-label">{t("outils.relight.direction")}</span>
      <div className="u-choice-row" role="group" aria-label={t("outils.relight.direction")}>
        {LIGHT_DIRECTIONS.map(id => <button key={id} type="button" className="u-chip" aria-pressed={direction === id} data-light-direction={id} {...lock} onClick={() => { setDirection(id); reset(); }}>{t(`outils.relight.directions.${id}`)}</button>)}
      </div>
    </fieldset>}
    {recolor && <label className="u-field u-tool-step" data-tool-step="select">
      <span className="u-label">{t("outils.recolor.object")}</span>
      <textarea rows={2} value={selectPrompt} maxLength={400} {...lock} onChange={event => { setSelectPrompt(event.target.value); reset(); }} />
    </label>}
    {erase && <p className="u-small" data-erase-hint="">{t("outils.erase.hint")} <button type="button" className="u-link" data-erase-fill="" onClick={() => openTool("ret-remplir")}>{t("outils.erase.useFill")}</button></p>}
    {(fill || maskErase) && inputs.image?.url && <MaskPainter url={inputs.image.url} onMask={value => { setMask(value); reset(); }} />}
    {maskErase && <p className="u-small" data-mask-erase-hint="">{t("outils.maskErase.hint")}</p>}
    {essayage && <p className="u-small" data-tryon-hint="">{t("outils.tryon.hint")}</p>}
    {produit && <p className="u-small" data-product-hint="">{t("outils.produit.hint")}</p>}
    {miniature && <p className="u-small" data-thumb-hint="">{t("outils.miniature.hint")}</p>}
    {sketch && <p className="u-small" data-sketch-hint="">{t("outils.sketch.hint")}</p>}
    {inStyle && <p className="u-small" data-style-hint="">{t("outils.style.hint")}</p>}
    {transfer && <fieldset className="u-tool-step" data-tool-step="transfer">
      <legend className="u-label">{t("outils.transfer.strength")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("outils.transfer.strength")}>
        {[0.5, 0.7, 0.9].map(value => <button key={value} type="button" className="u-chip" aria-pressed={changeStrength === value} data-transfer-strength={value} {...lock} onClick={() => { setChangeStrength(value); reset(); }}>{String(value)}</button>)}
      </div>
      <p className="u-small">{t("outils.transfer.hint")}</p>
    </fieldset>}
    {vector && <p className="u-small" data-vector-hint="">{t("outils.vector.hint")}</p>}
    {videoErase && <div data-tool-step="mask-video">
      <InputSlot entree="video" mark="mask-video" label={t("outils.videoErase.mask")} value={maskVideo} busy={busy} busyId={busyId} onChange={next => { setMaskVideo(next); reset(); }} />
      <p className="u-small" data-video-erase-hint="">{t("outils.videoErase.hint")}</p>
    </div>}
    {videoBg && <fieldset className="u-tool-step" data-tool-step="video-bg">
      <legend className="u-label">{t("outils.videoBg.color")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("outils.videoBg.color")}>
        {VIDEO_BG_COLORS.map(id => <button key={id} type="button" className="u-chip" aria-pressed={bgColor === id} data-video-bg={id} {...lock} onClick={() => { setBgColor(id); reset(); }}>{id}</button>)}
      </div>
      {bgColor === "Transparent" && <p className="u-small" data-video-bg-alpha="">{t("outils.videoBg.transparent")}</p>}
    </fieldset>}
    {videoGreen && <fieldset className="u-tool-step" data-tool-step="green">
      <legend className="u-label">{t("outils.videoGreen.shade")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("outils.videoGreen.shade")}>
        {GREEN_SHADES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={greenShade === id} data-green-shade={id} {...lock} onClick={() => { setGreenShade(id); reset(); }}>{id.replaceAll("_", " ")}</button>)}
      </div>
    </fieldset>}
    {videoReplace && <p className="u-small" data-video-replace-hint="">{t("outils.videoReplace.hint")}</p>}
    {omni && <p className="u-small" data-omni-hint="">{t("outils.omni.hint")}</p>}
    {point3d && <p className="u-small" data-spa-hint="">{t("outils.spa.hint")}</p>}
    {veo && <fieldset className="u-tool-step" data-tool-step="veo-frames">
      <legend className="u-label">{t("outils.veoFrames.last")}</legend>
      <p className="u-small" data-veo-hint="">{t("outils.veoFrames.hint")}</p>
      <InputSlot entree="image" mark="veo-first" label={t("outils.veoFrames.first")} value={veoFirst} busy={busy} busyId={busyId} onChange={next => { setVeoFirst(next); reset(); }} />
      <InputSlot entree="image" mark="veo-last" label={t("outils.veoFrames.last")} value={veoLast} busy={busy} busyId={busyId} onChange={next => { setVeoLast(next); reset(); }} />
    </fieldset>}
    {replaceBg && <p className="u-small" data-replace-ref="">{t("outils.replaceRef")}</p>}
    {structure && <fieldset className="u-tool-step" data-tool-step="structure">
      <legend className="u-label">{t("outils.structure.strength")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("outils.structure.strength")}>
        {[0.7, 0.85, 0.9].map(value => <button key={value} type="button" className="u-chip" aria-pressed={strength === value} data-structure-strength={value} {...lock} onClick={() => { setStrength(value); reset(); }}>{String(value)}</button>)}
      </div>
      <p className="u-small">{t("outils.structure.hint")}</p>
    </fieldset>}
    {extend && <p className="u-small" data-extend-note="">{lumaId ? t("outils.extend.luma") : t("outils.extend.seed")}</p>}
    {avatar && <p className="u-small" data-avatar-hint="">{t("outils.avatar.hint")}</p>}
    {doubler && <fieldset className="u-tool-step u-doublage" data-tool-step="doublage">
      <legend className="u-label">{t("doublage.cible")}</legend>
      <div className="u-choice-row" role="group" aria-label={t("doublage.cible")}>
        {VEED_CIBLES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={doublage.cible === id} data-doublage-cible={id} {...lock} onClick={() => { setDoublage(current => ({ ...current, cible: id })); reset(); }}>{t(`doublage.langues.${id}`)}</button>)}
      </div>
      <span className="u-label">{t("doublage.source")}</span>
      <div className="u-choice-row" role="group" aria-label={t("doublage.source")}>
        {VEED_SOURCES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={doublage.source === id} data-doublage-source={id} {...lock} onClick={() => { setDoublage(current => ({ ...current, source: id })); reset(); }}>{t(`doublage.langues.${id}`)}</button>)}
      </div>
      <span className="u-label">{t("doublage.tier")}</span>
      <div className="u-choice-row" role="group" aria-label={t("doublage.tier")}>
        {VEED_TIERS.map(id => <button key={id} type="button" className="u-chip" aria-pressed={doublage.tier === id} data-doublage-tier={id} {...lock} onClick={() => { setDoublage(current => ({ ...current, tier: id })); reset(); }}>{t(`doublage.tiers.${id}`, withCreditCounts({ credits: String(VEED_CREDITS_PER_SECOND[id]) }, "credits"))}</button>)}
      </div>
      {sameLang && <p className="u-why" role="alert" data-doublage-same="">{t("doublage.same")}</p>}
    </fieldset>}
    {reglages.includes("cadre") && <fieldset className="u-tool-step" data-tool-step="cadre">
      <legend className="u-label">{t("outils.cadre.label")}</legend>
      <div className="u-choice-row" style={{ flexWrap: "wrap" }} role="group" aria-label={t("outils.cadre.label")}>
        {cadres.map(id => <button key={id} type="button" className="u-chip" style={{ whiteSpace: "nowrap", flexShrink: 0 }} aria-pressed={sideSent === id} data-tool-cadre={id} {...lock} onClick={() => { sideChosen.current = true; setSide(id); reset(); }}>{t(`outils.cadre.${id.replace(":", "x")}`)}</button>)}
      </div>
      <p className="u-small" data-tool-cadre-note="">{outil.entrees.includes("video") && isCadre(sideSent)
        ? t("outils.cadre.video", { w: String(VIDEO_CADRE_TAILLE[videoCadre(sideSent)].sortie.width), h: String(VIDEO_CADRE_TAILLE[videoCadre(sideSent)].sortie.height) })
        : isCadre(side) ? t("outils.cadre.image") : t("outils.cadre.bande")}</p>
    </fieldset>}
    {refs.length > 0 && <Fold step="references" label={t("outils.refs")}>
      {refs.map(entree => <InputSlot key={entree} entree={entree} label={genjutsu ? t("genjutsu.image2") : undefined} value={inputs[entree] ?? null} busy={busy} busyId={busyId} onChange={next => set(entree, next)} />)}
    </Fold>}
    {reglages.some(item => item !== "cadre") && <Fold step="reglages" label={t("outils.settings")}>
      {reglages.includes("resolution") && <div className="u-choice-row" role="group" aria-label={t("genjutsu.resolution")}>
        {GENJUTSU_RESOLUTIONS.map(value => <button key={value} type="button" className="u-chip" aria-pressed={resolution === value} data-genjutsu-resolution={value} {...lock} onClick={() => { setResolution(value); reset(); }}>{value}</button>)}
      </div>}
      {reglages.includes("camera") && <div className="u-choice-row" role="group" aria-label={t("outils.camera.label")}>
        {OUTIL_CAMERAS.map(id => <button key={id} type="button" className="u-chip" aria-pressed={camera === id} data-tool-camera={id} {...lock} onClick={() => { setCamera(id); reset(); }}>{t(`outils.camera.${id}`)}</button>)}
      </div>}
      {reglages.includes("piste") && <div className="u-choice-row" role="group" aria-label={t("outils.piste.label")}>
        {OUTIL_PISTES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={piste === id} data-tool-piste={id} {...lock} onClick={() => { setPiste(id); reset(); }}>{t(`outils.piste.${id}`)}</button>)}
      </div>}
      {reglages.includes("aspect") && <div className="u-choice-row" role="group" aria-label={t("outils.format")}>
        {(["horizontal", "vertical"] as const).map(id => <button key={id} type="button" className="u-chip" aria-pressed={aspect === id} data-tool-aspect={id} {...lock} onClick={() => { setAspect(id); reset(); }}>{t(`outils.aspect.${id}`)}</button>)}
      </div>}
      {reglages.includes("elargir") && <>
        <span className="u-label">{reglages.includes("cadre") ? t("outils.cadre.avance") : t("suite.side")}</span>
        <div className="u-choice-row" role="group" aria-label={t("suite.side")}>
          {ELARGIR_BANDES.map(id => <button key={id} type="button" className="u-chip" aria-pressed={side === id} data-tool-side={id} {...lock} onClick={() => { sideChosen.current = true; setSide(id); reset(); }}>{t(`suite.sides.${id}`)}</button>)}
        </div>
      </>}
      {reglages.includes("mesh") && <div className="u-choice-row" role="group" aria-label={t("outils.settings")}>
        {MESH_CHOIX.map(id => <button key={id} type="button" className="u-chip" aria-pressed={mesh === id} data-tool-mesh={id} {...lock} onClick={() => { setMesh(id); reset(); }}>{t(`outils.mesh.${id}`)}</button>)}
      </div>}
      {reglages.includes("fond") && <button type="button" role="checkbox" className="u-final-confirm" aria-checked={fond} data-tool-fond="" {...lock} onClick={() => { setFond(value => !value); reset(); }}>
        <span className="u-final-box" aria-hidden="true">{fond ? "✓" : ""}</span><span>{t("outils.fond")}</span>
      </button>}
      {reglages.includes("fluide") && <button type="button" role="checkbox" className="u-final-confirm" aria-checked={fluide} data-tool-fluide="" {...lock} onClick={() => { setFluide(value => !value); reset(); }}>
        <span className="u-final-box" aria-hidden="true">{fluide ? "✓" : ""}</span><span>{t("suite.fluide")}</span>
      </button>}
    </Fold>}
    <button type="button" className="u-tool-go" data-tool-go="" aria-disabled={busy || liveMeta?.stale || undefined} aria-describedby={busy ? busyId : why ? whyId : undefined} {...warmIntent("outils")} onClick={press}>
      <span>{dialogueTool ? t("outils.sonLot.create", { n: takes }) : crowdTool ? t("outils.sonLot.createCrowd") : action}</span>
      {quote && liveQuote === null && !liveMeta?.stale && <span className="u-tool-go-cost">{t("outils.estimate", { n: quote.credits, credits: formatEstimate(quote.credits) })}{subscription ? <span data-tool-go-subscription=""> · {t("toolsPage.runsCloud")}</span> : null}</span>}
      {!quote && quotePending && <span className="u-tool-go-cost" data-tool-cost-wait="">{t("outils.costWait")}</span>}
    </button>
    {!ask && liveQuote !== null && !liveMeta?.stale && <p className="u-small" data-router-estimate="">{t("outils.estimate", { n: liveQuote, credits: formatEstimate(liveQuote) })}</p>}
    {!ask && liveQuote !== null && !liveMeta?.stale && <p className="u-small" data-quote-basis="">{liveMeta && liveMeta.runs > 0 ? t("outils.quoteBasis", { n: liveMeta.runs }) : t("outils.quoteFirst")}</p>}
    {!ask && liveMeta?.drift && !liveMeta.stale && <p className="u-small" data-quote-drift="">{t("outils.quoteDrift")}</p>}
    {liveMeta?.stale && <p className="u-small" data-quote-stale="">{t("outils.quoteStale")}</p>}
    {fallbackLine && <p className="u-small" role="status" data-quick-fallback-live="">{say(fallbackLine)}</p>}
    {why && !busy && <p className="u-why" id={whyId} data-tool-why="">{why}</p>}
    {stage && !onBusy && <div id={busyId} data-tool-progress-host=""><ComfyProgress label={t(`barre.fil.stage.${stage.stage}`)} elapsedSec={outilElapsed} typicalSec={typicalFor(typicalKey)} note={t("finaliser.keepOpen")} marker="outil" /></div>}{stage && onBusy && <span id={busyId} className="u-sr-only" role="status">{t(`barre.fil.stage.${stage.stage}`)}</span>}
    {outcome && !outcome.ok && <div className="u-why" role="alert" data-tool-fail="" data-fail-kind={outcome.kind ?? "other"}>
      <p>{say(outcome.message)}<LienAbonnement message={outcome.message} />{outcome.intact ? ` ${t("suite.intact")}` : ""}</p>
      {(outcome.reconnect || outcome.retry) && <p className="u-fail-actions">
        {outcome.reconnect && <button type="button" className="u-secondary" data-tool-reconnect="" onClick={() => setSheet("connect")}>{t("recovery.reconnect")}</button>}
        {outcome.retry && <button type="button" className="u-link" data-tool-retry="" onClick={() => { setOutcome(null); press(); }}>{t("recovery.retry")}</button>}
      </p>}
    </div>}
    {outcome?.ok && <p className="u-small" data-tool-done="" data-tool-cost={outcome.cost === null ? (costPending ? "lecture" : "non-lu") : "lu"}>{t("suite.done")} {outcome.cost !== null ? t("finaliser.cost", withCreditCounts({ credits: formatCredits(outcome.cost) }, "credits")) : costPending ? t("finaliser.mesure") : t("outils.costUnread")}</p>}
    {ask && quote && <div className="u-confirm-layer">
      <div role="dialog" aria-modal="true" aria-labelledby={askId} className="u-confirm" data-tool-ask="">
        <h2 id={askId}>{t("outils.confirmTitle")}</h2>
        <p data-tool-quote="">{t("outils.estimate", { n: askCredits ?? (liveQuote !== null && !liveMeta?.stale ? liveQuote : quote.credits), credits: formatEstimate(askCredits ?? (liveQuote !== null && !liveMeta?.stale ? liveQuote : quote.credits)) })}</p>
        {subscription && <p data-tool-quote-subscription="">{t("toolsPage.subNote")}</p>}
        {REFUSAL_BILLED.has(outil.id) && <p data-refusal-billed="">{t("outils.refusalBilled")}</p>}
        {outil.id === "vid-seedance" && <p data-seedance-faces="">{t("outils.seedanceFaces")}</p>}
        <p>{t("outils.confirmNote")}</p>
        {doubler && <p data-doublage-quote="">{t("doublage.quoteFor", { seconds: new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: 2 }).format(veedSeconds(seconds ?? undefined) ?? 0), tier: t(`doublage.tierName.${doublage.tier}`), from: t(`doublage.langues.${doublage.source}`), to: t(`doublage.langues.${doublage.cible}`) })}</p>}
        {genjutsu && <p>{t("genjutsu.quoteFor", { seconds: String(Math.round((genjutsuSeconds(seconds ?? undefined) ?? 0) * 100) / 100), resolution })}</p>}
        <div className="u-confirm-actions">
          <button type="button" className="u-primary" data-tool-confirm="" {...warmIntent("outils")} onClick={() => void launch()}>{t("outils.confirmYes")}</button>
          <button type="button" className="u-link" data-tool-cancel="" onClick={() => setAsk(false)}>{t("outils.confirmNo")}</button>
        </div>
      </div>
    </div>}
    {picker && <VoixSheet open title={t("outils.sonLot.voiceTitle", { name: picker.title })} current={picker.key === "voix" ? voiceId : (personnagesDialogue(text, voices).find(item => item.key === picker.key)?.voiceId ?? VOIX_ID.sarah)} apercus={apercus} onClose={() => setPicker(null)} onChoose={id => {
      if (picker.key === "voix") setVoiceId(id);
      else setVoices(current => ({ ...current, [picker.key]: id }));
      setPicker(null);
      reset();
    }} />}
  </section>;
}

function DialogueVoix({ text, voices, locale, apercus, onChange }: { text: string; voices: Record<string, string>; locale: string; apercus: Record<string, boolean>; onChange: (key: string) => void }) {
  const { t } = useI18n();
  const people = personnagesDialogue(text, voices);
  if (!people.length) return null;
  return <div className="u-son-block" data-tool-step="voix">
    <p className="u-label">{t("outils.sonLot.voices")}</p>
    <p className="u-small">{t("outils.sonLot.voicesHint")}</p>
    {people.map(person => {
      const voice = voixParId(person.voiceId);
      const name = person.name ?? t("outils.sonLot.voiceFallback", { n: person.slot + 1 });
      return <RangVoix key={person.key} name={name} lines={t("outils.sonLot.lines", { n: person.lines })} voiceName={voice?.name ?? ""} detail={voice ? ligneVoix(voice, locale) : ""} fallback={person.fallback} voiceId={person.voiceId} preview={Boolean(apercus[person.voiceId])} onChange={() => onChange(person.key)} />;
    })}
  </div>;
}

function CrowdFields({ shout, ambience, voices, seconds, lock, onShout, onAmbience, onVoices, onSeconds }: { shout: string; ambience: string; voices: number; seconds: 5 | 10; lock: { disabled: boolean; "aria-describedby"?: string }; onShout: (value: string) => void; onAmbience: (value: string) => void; onVoices: (value: number) => void; onSeconds: (value: 5 | 10) => void }) {
  const { t } = useI18n();
  const bill = devisFoule({ shout, voices, seconds, ambience });
  const crowdSum = Math.round((bill.crowd[0].credits + bill.crowd[1].credits) * 100) / 100;
  return <div className="u-son-block" data-tool-step="foule">
    <label className="u-field">
      <span className="u-label">{t("outils.sonLot.shout")} {t("suite.optional")}</span>
      <input value={shout} maxLength={60} {...lock} onChange={event => onShout(event.target.value)} />
      <span className="u-small">{t("outils.sonLot.shoutHint")}</span>
    </label>
    <fieldset>
      <legend className="u-label">{t("outils.sonLot.distinct")}</legend>
      <div className="u-seg" role="group" aria-label={t("outils.sonLot.distinct")}>
        {[3, 4, 5].map(count => <button key={count} type="button" className="u-seg-btn" aria-pressed={voices === count} data-crowd-voices={count} {...lock} onClick={() => onVoices(count)}>{count}</button>)}
      </div>
      <p className="u-small">{t("outils.sonLot.distinctHint")}</p>
    </fieldset>
    <label className="u-field">
      <span className="u-label">{t("outils.sonLot.ambience")}</span>
      <textarea rows={2} value={ambience} maxLength={400} {...lock} onChange={event => onAmbience(event.target.value)} />
      <span className="u-small">{t("outils.sonLot.ambienceHint")}</span>
    </label>
    <fieldset>
      <legend className="u-label">{t("outils.sonLot.duration")}</legend>
      <div className="u-seg" role="group" aria-label={t("outils.sonLot.duration")}>
        {([5, 10] as const).map(count => <button key={count} type="button" className="u-seg-btn" aria-pressed={seconds === count} data-crowd-seconds={count} {...lock} onClick={() => onSeconds(count)}>{t("outils.sonLot.seconds", { n: count })}</button>)}
      </div>
    </fieldset>
    <div className="u-son-bill" data-son-bill="">
      {bill.voices.length > 0 && <div className="u-son-bill-row"><span>{t("outils.sonLot.layerVoices", { n: bill.voices.length, each: formatEstimate(bill.each) })}</span><span>{t("outils.estimate", { n: bill.voiceCredits, credits: formatEstimate(bill.voiceCredits) })}</span></div>}
      <div className="u-son-bill-row"><span>{t("outils.sonLot.layerCrowd", { n: bill.crowd.length, s: seconds })}</span><span>{t("outils.estimate", { n: crowdSum, credits: formatEstimate(crowdSum) })}</span></div>
      <div className="u-son-bill-row"><span>{t("outils.sonLot.layerAmbience", { s: seconds })}</span><span>{t("outils.estimate", { n: bill.ambience.credits, credits: formatEstimate(bill.ambience.credits) })}</span></div>
      <div className="u-son-bill-row"><span>{t("outils.sonLot.assembly")}</span><span>{t("outils.sonLot.free", { n: 0, credits: formatEstimate(0) })}</span></div>
      <div className="u-son-bill-row"><span>{t("outils.sonLot.total")}</span><span>{t("outils.estimate", { n: bill.total, credits: formatEstimate(bill.total) })}</span></div>
    </div>
  </div>;
}


function base64File(base64: string, name: string, type: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], name, { type });
}

/** Prefer a real .glb/.gltf name from the vault path (never a raw blob id). */
function meshDownloadName(path: string, label: string): string {
  const base = path.split("/").pop()?.trim() || "";
  if (/\.(glb|gltf)$/i.test(base)) return base;
  const safe = label.replace(/[^a-zA-Z0-9._\u00C0-\u024F-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "volume";
  return `${safe}.glb`;
}

/** The run just made in this tool: what came back, shown big, never a file name. */
export interface ToolRun { url: string; path: string; extras?: { url: string; path: string }[]; kind: Sortie; poster?: string; seconds?: number; aspect?: "horizontal" | "vertical"; lumaId?: string; pick?: ChoixPrises }

/** The fresh result, big, with « Et ensuite ? » open and a way to Mes créations. Earlier runs stay in Mes créations. */
function ToolResult({ run, label }: { run: ToolRun; label: string }) {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  // A lot (the 8 angles): the big picture is the one picked below; « Et ensuite ? » follows it.
  const lot = [{ url: run.url, path: run.path }, ...(run.extras ?? [])];
  const [picked, setPicked] = useState(0);
  useEffect(() => { setPicked(0); }, [run.url]);
  const shown = lot[picked] ?? lot[0];
  useEffect(() => {
    // Always bring the result into view (desktop panel + phone).
    root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [run.url]);
  if (run.pick) return <section ref={root} className="u-tool-result" data-tool-result="audio" aria-label={t("outils.sonLot.pick")}>
    <PrisesResultat choix={run.pick} />
  </section>;
  return <section ref={root} className="u-tool-result" data-tool-result={run.kind} aria-label={t("outils.result")}>
    <h2>{t("outils.result")}</h2>
    <div className="u-tool-result-media" data-aspect={run.aspect}>
      {run.kind === "image" && <img src={shown.url} alt={t("outils.result")} />}
      {run.kind === "video" && <video src={run.url} controls playsInline preload="metadata" />}
      {run.kind === "audio" && <audio src={run.url} controls />}
      {run.kind === "mesh" && <>
        <MeshViewer url={run.url} label={t("outils.result")} />
        <div className="u-tool-result-mesh-actions">
          <a className="u-primary" href={run.url} download={meshDownloadName(run.path, label)}>{t("outils.download")}</a>
        </div>
      </>}
    </div>
    {lot.length > 1 && <ul className="u-tool-lot" role="list" data-tool-lot={lot.length} aria-label={t("outils.lot", { count: String(lot.length) })}>
      {lot.map((item, index) => <li key={item.path}><button type="button" className="u-tool-lot-pick" aria-pressed={item.path === shown.path} data-tool-lot-pick={index + 1} onClick={() => setPicked(index)}>
        <img src={item.url} alt={t("outils.lotItem", { n: String(index + 1), count: String(lot.length) })} loading="lazy" />
      </button></li>)}
    </ul>}
    {run.kind === "video" && run.path && <div className="u-fil-actions" data-tool-result-actions="">
      <MontageButton input={{ planId: "outils", label, seconds: run.seconds ?? 5, aspect: run.aspect ?? "horizontal", still: "", video: run.path, prompt: "", sceneName: "", composeur: "", lumaId: run.lumaId }} />
    </div>}
    {(run.kind === "image" || run.kind === "video") && <EtEnsuite source={{ kind: run.kind, url: shown.url, name: t("outils.result"), path: shown.path || undefined, aspect: run.aspect }} defaultOpen />}
    <a className="u-link u-tool-result-lib" data-tool-result-lib="" href={assetPath("/mon-studio")}>{t("outils.inLibrary")}</a>
  </section>;
}

const RECENTS = "u-ttu-outils-recents";

/** Remembers the last tools opened (newest first, five at most). */
function useRecents(current: string): string[] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    let saved: string[] = [];
    try { saved = JSON.parse(window.localStorage.getItem(RECENTS) ?? "[]") as string[]; } catch { saved = []; }
    const next = [current, ...saved.filter(id => id !== current && outilParId(id))].slice(0, 6);
    try { window.localStorage.setItem(RECENTS, JSON.stringify(next)); } catch { /* memory only */ }
    setList(next.filter(id => id !== current));
  }, [current]);
  return list;
}

/** The tool card's switch: recent tools and « Voir tous les outils », without leaving the panel. */
function ToolSwitch({ current }: { current: string }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { outilsFiltre } = useStudio();
  const recents = useRecents(current);
  const here = outilParId(current);
  const family = here ? outilsPublics(outilsFiltre).filter(item => familleVitrine(item) === familleVitrine(here) && intentDe(item.id) !== intentDe(current)).slice(0, 8) : [];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const press = (event: PointerEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press, true);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", press, true); };
  }, [open]);
  return <div className="u-tool-switch" ref={root} data-tool-switch="">
    <button type="button" className="u-chip" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(value => !value)}>{t("toolswitch.change")} <span aria-hidden="true">▾</span></button>
    <div id={menuId} className="u-tool-switch-panel" hidden={!open}>
      {recents.length > 0 && <>
        <p className="u-label">{t("toolswitch.recent")}</p>
        <ul role="list" className="u-dd-list">
          {recents.map(id => <li key={id}><button type="button" data-recent-outil={id} onClick={() => { setOpen(false); openTool(id); }}>{titreCarte(t, id, locale)}</button></li>)}
        </ul>
      </>}
      {family.length > 0 && <>
        <p className="u-label">{t("toolswitch.family")}</p>
        <ul role="list" className="u-dd-list">
          {family.map(item => <li key={item.id}><button type="button" data-family-outil={item.id} onClick={() => { setOpen(false); openTool(item.id); }}>{titreCarte(t, item.id, locale)}</button></li>)}
        </ul>
      </>}
      <button type="button" className="u-secondary" data-switch-all="" onClick={() => { setOpen(false); openTool(ALL_TOOLS_ID); }}>{t("outils.seeAll")}</button>
    </div>
  </div>;
}
