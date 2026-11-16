"use client";

// Story home: StoryWeave, then a short picture shelf. The tools page keeps the prompt,
// the film door and one shelf per purpose. A new ready tool appears by catalogue entry.

import { outilsAbonnement } from "@/lib/outils/access";
import { lastTake } from "@/lib/barre/thread";
import { THUMB_SIZES } from "@/lib/studio-hero";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { NextIntlClientProvider, useMessages, type AbstractIntlMessages } from "next-intl";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { htmlLang, readLocaleValue } from "@/lib/i18n/config";
import { formatEstimate } from "@/lib/credits";
import { cherche, familleVitrine, intentDe, outilsPublics, type Famille, type Outil } from "@/lib/outils/catalogue";
import { groupByShelf, isCatalogueShelf, shelfOf, SHELF_ORDER, type CatalogueShelf, type ShelfId } from "@/lib/outils/shelves";
import { outilQuote } from "@/lib/outils/quote";
import { REPERAGE_ID, vignette, vignette2x, vignetteAnimee } from "@/lib/outils/vignettes";
import { jobsInGroup, jobsOnShelf, workflowsForIntent, type JobShelf, type WorkflowJob } from "@/lib/workflow-import/jobs";
import { workflowPriceLabel, workflowQuote } from "@/lib/workflow-import/quote";
import { assetPath } from "@/lib/site";
import { TAB_HASH, type Tab } from "@/lib/studio-route";
import { FamilyIcon, scrollToFamily } from "./studio-nav";
import { useStudio } from "./studio-session";
import { useStudioHome } from "./studio-home-context";
import { StoryboardPage } from "../storyboard/storyboard-page";
import { ALL_TOOLS_ID, CreationBar } from "./creation-bar";
import { BarreFil, useFil } from "./barre-fil";
import { ImportedSubscription, JobCards } from "./imported-tools";
import { SectionSwitch } from "./section-switch";

const EXTRA_SHELVES = ["cast", "set", "finish", "cinema", "story"] as const;
type ExtraShelf = typeof EXTRA_SHELVES[number];
type HomeFam = ShelfId | ExtraShelf | "all";
type OpenShelf = ShelfId | ExtraShelf;

/** New shelves sit next to the catalogue row they follow. Image, then Cast and Set; Sound, then Finish; 3D, then Cinema and Story. */
const AFTER: Partial<Record<ShelfId, readonly ExtraShelf[]>> = {
  creer: ["cast", "set"],
  son: ["finish"],
  "3d": ["cinema", "story"],
};


const noSubscribe = () => () => {};

export function openStudioTool(id: string | null, { replace = false }: { replace?: boolean } = {}) {
  const hash = id ? `#outils/${id}` : "#outils";
  const url = `${window.location.pathname}${window.location.search}${hash}`;
  if (window.location.hash !== hash) {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}


export function goFilm() {
  // Refonte FILM: the film door opens the plan card (PRISE), CAST and DÉCOR open from Qui and Où.
  goHash("prise");
}

function goHash(tab: Tab) {
  const hash = `#${TAB_HASH[tab]}`;
  if (window.location.hash !== hash) window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

const PATH: readonly { id: "cast" | "decor" | "prise" | "montage"; tab: Tab }[] = [
  { id: "cast", tab: "lora" },
  { id: "decor", tab: "scene" },
  { id: "prise", tab: "prise" },
  { id: "montage", tab: "montage" },
];

/** Cast, Décor, Prise, Montage. Prise keeps the film door (`data-entry-film`). */
function FilmPath() {
  const { t } = useI18n();
  return <nav className="u-path" aria-label={t("clair.pathLabel")}>
    {PATH.map(step => <button key={step.id} type="button" className="u-path-step" data-path={step.id} data-entry-film={step.id === "prise" ? "" : undefined} onClick={() => step.id === "prise" ? goFilm() : goHash(step.tab)}>
      <b>{t(`clair.path.${step.id}`)}</b>
      <span>{t(`clair.path.${step.id}Line`)}</span>
    </button>)}
  </nav>;
}

function titre(t: (key: string) => string, id: string) {
  return t(`outils.t.${id}.title`);
}
function ligne(t: (key: string) => string, id: string) {
  return t(`outils.t.${id}.line`);
}

function modelLabel(t: (key: string) => string, id: string) {
  const key = `outils.modelName.${id}`;
  const named = t as typeof t & { has?: (key: string) => boolean };
  if (typeof named.has === "function" && !named.has(key)) return titre(t, id);
  const value = t(key);
  return value === key ? titre(t, id) : value;
}

/** The title with its one gold key word (« créer »), the rest white. */
export function KeyTitle({ text, word }: { text: string; word: string }) {
  const at = word ? text.toLocaleLowerCase().indexOf(word.toLocaleLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<em className="u-key">{text.slice(at, at + word.length)}</em>{text.slice(at + word.length)}</>;
}


const HOME_FAMS: readonly HomeFam[] = ["all", "creer", "cast", "set", "retoucher", "video", "son", "finish", "3d", "cinema", "story", "montage"];

function haystack(t: (key: string) => string, item: Outil): string {
  const fam = familleVitrine(item);
  const shelf = shelfOf(item);
  return `${titre(t, item.id)} ${ligne(t, item.id)} ${modelLabel(t, item.id)} ${t(`clair.fam.${shelf}`)} ${t(`outils.fam.${fam}`)}`;
}

/** The credits catalogue, open on the home: search, a family, then one shelf per family. */
function CreationTools() {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { outilsFiltre } = useStudio();
  const [query, setQuery] = useState("");
  const [fam, setFam] = useState<HomeFam>("all");
  const [open, setOpen] = useState<OpenShelf | null>(null);
  const searchId = useId();
  const lang = readLocaleValue(locale);
  const cards = useMemo(() => outilsPublics(outilsFiltre), [outilsFiltre]);
  const groups = useMemo(() => groupByShelf(cards), [cards]);
  const needle = query.trim();
  const match = (item: Outil) => !needle || cherche(haystack(t, item), query);
  const shown = (id: ShelfId) => groups[id].filter(item => (fam === "all" || fam === id) && match(item));
  const scout = (fam === "all" || fam === "3d") && (!needle || cherche(`${t(`outils.t.${REPERAGE_ID}.title`)} ${t(`outils.t.${REPERAGE_ID}.line`)} ${t("clair.browserModel")} ${t("clair.fam.3d")} reperage scout lieu place`, query));
  const bench = (fam === "all" || fam === "montage") && (!needle || cherche(`${t("clair.montageTitle")} ${t("clair.montageLine")} ${t("clair.deviceModel")} ${t("clair.fam.montage")} montage edit cut`, query));
  const montage = shown("montage");
  const shelfJobs = (shelf: JobShelf): WorkflowJob[] => {
    if (outilsFiltre.openWeightsOnly || (fam !== "all" && fam !== shelf)) return [];
    return jobsOnShelf(shelf).filter(job => !needle || cherche(`${job.title[lang]} ${job.line[lang]} ${t(`clair.fam.${job.shelf}`)}`, query));
  };
  const importedShown = (["creer", "cast", "set", "retoucher", "video", "son", "finish", "3d", "cinema", "story"] as const).reduce((n, shelf) => n + shelfJobs(shelf).length, 0);
  const listed = SHELF_ORDER.reduce((n, id) => n + shown(id).length, 0) + (scout ? 1 : 0) + (bench ? 1 : 0) + importedShown;
  const total = listed;
  const fams = outilsFiltre.openWeightsOnly ? (["all", ...SHELF_ORDER] as readonly HomeFam[]) : HOME_FAMS;
  const toggle = (id: OpenShelf) => setOpen(current => current === id ? null : id);
  return <>
    <div className="u-outils-tools" data-outils-tools="" tabIndex={-1}>
      <h2 className="u-tools-label" data-home-tools="">{t("entry.tools")}</h2>
      <p className="eyebrow" aria-live="polite" data-outils-count={total}>{total ? t("outils.count", { n: String(total) }) : t("outils.none")}</p>
    </div>
    <div className="u-clair-filters">
      <label className="u-field u-outils-search" htmlFor={searchId}>
        <span className="sr-only">{t("outils.search")}</span>
        <input id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("clair.searchPh")} data-outils-search="" autoComplete="off" />
      </label>
      <div className="u-clair-fams" role="toolbar" aria-label={t("clair.families")}>
        {fams.map(id => <button key={id} type="button" className="u-clair-fam" aria-pressed={fam === id} data-clair-fam={id} onClick={() => { setFam(id); if (id !== "all") requestAnimationFrame(() => scrollToFamily(id)); }}>{t(`clair.fam.${id}`)}</button>)}
      </div>
    </div>
    {SHELF_ORDER.flatMap(id => [
      id === "montage"
        ? ((bench || montage.length > 0) ? <EditCard key={id} items={montage} bench={bench} open={open === id} onToggle={() => toggle(id)} /> : null)
        : <Family key={id} fam={id} items={shown(id)} jobs={shelfJobs(id)} scout={id === "3d" && scout} open={open === id} onToggle={() => toggle(id)} />,
      ...(AFTER[id] ?? []).map(extra => <ExtraShelf key={extra} shelf={extra} jobs={shelfJobs(extra)} open={open === extra} onToggle={() => toggle(extra)} />),
    ])}
  </>;
}

/** Cloud workflows with no Router path. Hidden on an open-weights build. */
export function SubscriptionTools() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const cards = useMemo(() => outilsAbonnement(outilsFiltre), [outilsFiltre]);
  if (cards.length === 0) return null;
  const groups = groupByShelf(cards);
  const shelves = (Object.keys(groups) as ShelfId[]).filter((fam): fam is CatalogueShelf => isCatalogueShelf(fam) && groups[fam].length > 0);
  return <section className="u-subscription" data-subscription-space="" aria-labelledby="u-sub-title">
    <h2 id="u-sub-title" className="u-clair-title">{t("clair.subTitle")}</h2>
    <p className="u-clair-lead">{t("clair.subLead")}</p>
    {shelves.map(fam => <section key={fam} className="u-outils-family u-shelf" data-sub-section={fam} aria-labelledby={`u-sub-${fam}`}>
      <div className="u-family-head">
        <h3 id={`u-sub-${fam}`}>{t(`clair.fam.${fam}`)} <span className="u-family-n">{groups[fam].length}</span></h3>
      </div>
      <div className="u-outils-row u-sub-row">
        {groups[fam].map(item => <SubCard key={item.id} outil={item} />)}
      </div>
    </section>)}
  </section>;
}

/** « Tous les outils » (#outils/tous) is the same page, scrolled to the tools. */
export function StudioHome() {
  return <BarreHome tous />;
}

/** The home: StoryWeave first, or the tools page (title, creation bar, film door, every ready tool). */
export function BarreHome({ tous = false, family = null, early = false, story = false, storyboardMessages = null }: { tous?: boolean; family?: string | null; early?: boolean; story?: boolean; storyboardMessages?: AbstractIntlMessages | null } = {}) {
  const { t } = useI18n();
  const { connected, setSheet, media } = useStudio();
  // F14 · The home is in the server HTML, where no saved link is known: the server and the hydrating
  // client both show « Relier mon compte », then the client's answer. A linked visitor never sees it
  // flash: the boot script's data-u-linked hides it until then (app.css).
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const askLink = hydrated ? !connected : true;
  const runner = useFil();
  const threaded = runner.fil.messages.length > 0;
  const work = lastTake(runner.fil.messages, media);
  const woven = Boolean(story && storyboardMessages);
  useEffect(() => {
    if (family === "gaming") return;
    if (family) { requestAnimationFrame(() => scrollToFamily(family)); return; }
    if (!tous) { requestAnimationFrame(() => scrollToFamily()); return; }
  }, [tous, family]);

  return <section
    className="u-entry u-barre-home u-home-bleed u-home-2027"
    data-studio-entry=""
    data-barre-home=""
    data-barre-v2=""
    data-outils-hub=""
    data-tous={tous ? "" : undefined}
    data-home-story={story && storyboardMessages ? "" : undefined}
    data-threaded={threaded ? "" : undefined}
    data-early={early ? "" : undefined}
    inert={early}
    aria-busy={early || undefined}
    aria-labelledby="u-title"
  >
    <div className="u-home-float">
      {woven && storyboardMessages ? <>
        <h1 id="u-title" className="sr-only" tabIndex={-1}>{t("chrome.storyweave")}</h1>
        <div className="u-home-weave" data-home-weave="">
          <HomeWeave messages={storyboardMessages} />
        </div>
        <PictureShelf />
        <HomeBands />
        {askLink && <p className="u-entry-link u-connect-chip" data-entry-link="">
          <img src={assetPath("/exemples/comfy-logomark-yellow.svg")} alt="" width={18} height={18} />
          <span className="sr-only">{t("entry.linkTitle")}</span>
          <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
        </p>}
      </> : family === "gaming" ? <GamingShelf /> : <div className="u-hero">
        <div className="u-hero-media" aria-hidden="true">
          <img src={assetPath("/images/uttu-portrait-960.webp")} alt="" width={960} height={1440} fetchPriority="high" decoding="async" />
        </div>
        <div className="u-hero-copy">
          <h1 id="u-title" className="u-display u-barre-title" tabIndex={-1}><KeyTitle text={t("barre.title")} word={t("barre.titleKey")} /></h1>
          <p className="u-home-lead">{t("clair.heroLead")}</p>
          <FilmPath />
          <div className="u-home-stage" data-home-stage="">
            <div className="u-home-canvas" data-home-canvas={work ? "work" : "empty"}>
              {work?.kind === "image" && <img src={work.src} alt={work.alt} data-home-work="" />}
              {work?.kind === "video" && <video src={work.src} aria-label={work.alt} data-home-work="" controls playsInline muted loop preload="metadata" />}
            </div>
            <div className="u-home-glass">
              <BarreFil runner={runner} />
              <CreationBar onSend={input => runner.send(input)} preview={runner.preview} />
            </div>
          </div>
          <p className="u-uttu-line"><em>Uttu</em> {t("clair.uttuRest")}</p>
          <div className="u-home-actions">
            <ProjectChip />
            {askLink && <p className="u-entry-link u-connect-chip" data-entry-link="">
              <img src={assetPath("/exemples/comfy-logomark-yellow.svg")} alt="" width={18} height={18} />
              <span className="sr-only">{t("entry.linkTitle")}</span>
              <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
            </p>}
          </div>
        </div>
      </div>}
      {woven || family === "gaming" ? null : <HomeTools />}
      {family === "gaming" ? null : <section className="u-universes" data-universes="" aria-labelledby="u-universes-title">
        <p className="u-universes-kicker">{t("clair.uniKicker")}</p>
        <h2 id="u-universes-title" className="u-clair-title">{t("clair.universesTitle")}</h2>
        <p className="u-clair-lead">{t("clair.universesLead")}</p>
        <div className="u-home-board">
          <SectionSwitch />
        </div>
      </section>}
    </div>
    {woven ? null : <>
      <SubscriptionTools />
      <ImportedSubscription />
    </>}
  </section>;
}

/** A project is optional. The chip opens the switcher; starting a tool does not ask for one. */
function ProjectChip() {
  const { t } = useI18n();
  const { studio } = useStudio();
  const label = studio.projectName || t("clair.noProject");
  return <button type="button" className="u-project-chip" data-project-chip="" onClick={() => {
    document.querySelector<HTMLButtonElement>("[data-project-switcher] .u-proj-toggle")?.click();
  }}>{label}</button>;
}

/** The credits catalogue is the home. A family address still scrolls to that row. */
function HomeTools() {
  return <div className="u-home-tools u-credits-space" data-credits-space="">
    <CreationTools />
  </div>;
}

/** StoryWeave in the home frame. Placement only: the board itself is unchanged. */
function HomeWeave({ messages }: { messages: AbstractIntlMessages }) {
  const { locale } = useLocaleSwitch();
  const base = useMessages();
  return <NextIntlClientProvider locale={htmlLang(locale)} messages={{ ...base, ...messages }} timeZone="Europe/Zurich">
    <StoryboardPage initialId={null} print={false} initialSw />
  </NextIntlClientProvider>;
}

/** Five image tools under StoryWeave. The rest of the catalogue is one tap away. */
function PictureShelf() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const images = useMemo(() => groupByShelf(outilsPublics(outilsFiltre)).creer.slice(0, 5), [outilsFiltre]);
  return <section className="u-picture-shelf" data-picture-shelf="" aria-labelledby="u-picture-title">
    <div className="u-family-head">
      <h2 id="u-picture-title" data-home-tools="">{t("clair.pictureTitle")}</h2>
      <button type="button" className="u-see-all" onClick={() => openStudioTool(ALL_TOOLS_ID)}>{t("clair.allTools")}</button>
    </div>
    <p className="u-clair-lead">{t("clair.pictureLead")}</p>
    <div className="u-outils-row" data-all="">
      {images.map(item => <ToolCard key={item.id} outil={item} />)}
    </div>
  </section>;
}

/** RagDollz and Gaming sit beside each other, then the two subscription universes. */
function HomeBands() {
  const { t } = useI18n();
  const mesh = vignette("3d-point");
  const still = vignette("img-croquis");
  return <section className="u-home-pair" data-home-pair="">
    <a className="u-home-band" href="#outils/3d" data-home-ragdollz="" onClick={event => { event.preventDefault(); openStudioTool("3d"); }}>
      <BandStill src={mesh ?? "/studio/cinema-hero.webp"} />
      <div>
        <h2>{t("clair.ragdollTitle")}</h2>
        <p className="u-clair-lead">{t("clair.ragdollLead")}</p>
        <span className="u-see-all">{t("clair.ragdollOpen")}</span>
      </div>
    </a>
    <a className="u-home-band" href="#outils/gaming" data-home-gaming="" onClick={event => { event.preventDefault(); openStudioTool("gaming"); }}>
      <BandStill src={still ?? "/studio/anime-hero.webp"} />
      <div>
        <h2>{t("clair.gamingTitle")}</h2>
        <p className="u-clair-lead">{t("clair.gamingLead")}</p>
        <span className="u-see-all">{t("clair.gamingOpen")}</span>
      </div>
    </a>
  </section>;
}

/** Gaming jobs already in the catalogue, on one page. There is no separate playable section. */
function GamingShelf() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const jobs = outilsFiltre.openWeightsOnly ? [] : jobsInGroup("gaming");
  return <div className="u-tools-intro">
    <h1 id="u-title" className="u-display u-barre-title" tabIndex={-1}>{t("clair.gamingTitle")}</h1>
    <p className="u-home-lead">{t("clair.gamingPageLead")}</p>
    <div className="u-outils-row" data-all="" data-gaming-row="">
      <JobCards jobs={jobs} />
    </div>
    <button type="button" className="u-see-all" onClick={() => openStudioTool(ALL_TOOLS_ID)}>{t("clair.allTools")}</button>
  </div>;
}

function Family({ fam, items, jobs, scout, open, onToggle }: { fam: CatalogueShelf; items: Outil[]; jobs: WorkflowJob[]; scout: boolean; open: boolean; onToggle(): void }) {
  const { t } = useI18n();
  const rowId = useId();
  const count = items.length + jobs.length + (scout ? 1 : 0);
  if (count === 0) return null;
  return <section className="u-outils-family u-shelf" id={`outils/${fam}`} data-outils-section={fam} data-shelf-open={open ? "" : undefined} aria-labelledby={`${rowId}-h`}>
    <div className="u-family-head">
      <h2 id={`${rowId}-h`} tabIndex={-1}>{t(`clair.fam.${fam}`)} <span className="u-family-n">{count}</span></h2>
      <button type="button" className="u-see-all" data-see={fam} aria-expanded={open} onClick={onToggle}>{open ? t("clair.seeLess") : t("clair.seeAll")}</button>
    </div>
    <div id={rowId} className="u-outils-row" data-all={open ? "" : undefined}>
      {items.map(item => <ToolCard key={item.id} outil={item} />)}
      <JobCards jobs={jobs} />
      {scout && <ScoutCard />}
    </div>
  </section>;
}

function ExtraShelf({ shelf, jobs, open, onToggle }: { shelf: ExtraShelf; jobs: WorkflowJob[]; open: boolean; onToggle(): void }) {
  const { t } = useI18n();
  const rowId = useId();
  if (jobs.length === 0) return null;
  return <section className="u-outils-family u-shelf" id={`outils/${shelf}`} data-outils-section={shelf} data-shelf-open={open ? "" : undefined} aria-labelledby={`${rowId}-h`}>
    <div className="u-family-head">
      <h2 id={`${rowId}-h`} tabIndex={-1}>{t(`clair.fam.${shelf}`)} <span className="u-family-n">{jobs.length}</span></h2>
      <button type="button" className="u-see-all" data-see={shelf} aria-expanded={open} onClick={onToggle}>{open ? t("clair.seeLess") : t("clair.seeAll")}</button>
    </div>
    <div id={rowId} className="u-outils-row" data-all={open ? "" : undefined}>
      <JobCards jobs={jobs} />
    </div>
  </section>;
}

function EditCard({ items, bench, open, onToggle }: { items: Outil[]; bench: boolean; open: boolean; onToggle(): void }) {
  const { t } = useI18n();
  const count = items.length + (bench ? 1 : 0);
  return <section className="u-outils-family u-shelf" id="outils/montage" data-outils-section="montage" data-shelf-open={open ? "" : undefined} aria-labelledby="u-edit-h">
    <div className="u-family-head">
      <h2 id="u-edit-h" tabIndex={-1}>{t("clair.fam.montage")} <span className="u-family-n">{count}</span></h2>
      <button type="button" className="u-see-all" data-see="montage" aria-expanded={open} onClick={onToggle}>{open ? t("clair.seeLess") : t("clair.seeAll")}</button>
    </div>
    <div className="u-outils-row u-edit-row" data-all={open ? "" : undefined}>
      {items.map(item => <ToolCard key={item.id} outil={item} />)}
      {bench && <button type="button" className="u-local-card" data-local-tool="montage" data-etat="pret" onClick={() => goHash("montage")}>
        <span className="u-outil-thumb" aria-hidden="true"><img src={assetPath("/guide/tools/film-interpolation.webp")} alt="" width={640} height={400} /></span>
        <span className="u-tile-copy">
          <span className="u-outil-name">{t("clair.montageTitle")}</span>
          <span className="u-outil-meta"><span className="u-outil-model">{t("clair.deviceModel")}</span> <span className="u-outil-cost u-cost-est">{t("clair.montageMark")}</span></span>
        </span>
      </button>}
    </div>
  </section>;
}

/** The thumbnail of a card: a real house render, or a quiet wave for sound. */
// One observer for every animated card: a loop plays only while its card is on screen.
let loopObserver: IntersectionObserver | null = null;
function observeLoop(video: HTMLVideoElement): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  loopObserver ??= new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) { if (v.preload !== "auto") v.preload = "auto"; v.play().catch(() => {}); }
      else v.pause();
    }
  }, { rootMargin: "120px 0px", threshold: 0.25 });
  loopObserver.observe(video);
  return () => { loopObserver?.unobserve(video); video.pause(); };
}

/** One listener for every card. Reduced motion keeps the still poster. */
const motionListeners = new Set<() => void>();
let motionQuery: MediaQueryList | null = null;
function subscribeMotion(onChange: () => void) {
  motionListeners.add(onChange);
  if (!motionQuery) {
    motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.addEventListener("change", () => { for (const listener of motionListeners) listener(); });
  }
  return () => { motionListeners.delete(onChange); };
}
function useMotionOk(): boolean {
  return useSyncExternalStore(subscribeMotion, () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
}

function CardLoop({ webm, mp4, poster }: { webm: string; mp4: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => (ref.current ? observeLoop(ref.current) : undefined), []);
  return <video ref={ref} className="u-outil-loop" data-on={on ? "" : undefined} muted loop playsInline preload="none"
    poster={poster} width={640} height={400} disablePictureInPicture onPlaying={() => setOn(true)}>
    <source src={webm} type="video/webm" />
    <source src={mp4} type="video/mp4" />
  </video>;
}

/* The ~45 card pictures (≈ 2 MB) are fetched once the page has loaded, like the home's later hero slides:
 * they never share the first paint's bandwidth with the entry picture. Same box, same pictures. */
const onLoad = (done: () => void) => {
  if (document.readyState === "complete") return () => {};
  window.addEventListener("load", done, { once: true });
  return () => window.removeEventListener("load", done);
};
const useAfterLoad = () => useSyncExternalStore(onLoad, () => document.readyState === "complete", () => false);

/** Home bands share the card rule: the picture waits until the page has loaded, so it is not in the first HTML. */
function BandStill({ src }: { src: string }) {
  const loaded = useAfterLoad();
  return <img src={loaded ? assetPath(src) : undefined} alt="" width={640} height={400} />;
}

export function CardThumb({ id, fam }: { id: string; fam: Famille | "reperage" }) {
  const key = intentDe(id);
  const src = vignette(key), src2x = vignette2x(key), loop = vignetteAnimee(key);
  const motion = useMotionOk();
  const loaded = useAfterLoad();
  return <span className="u-outil-thumb" aria-hidden="true">
    {src ? <img src={loaded ? assetPath(src) : undefined} srcSet={loaded && src2x ? `${assetPath(src)} 640w, ${assetPath(src2x)} 1280w` : undefined} sizes={src2x ? THUMB_SIZES : undefined} alt="" width={640} height={400} loading="lazy" decoding="async" /> : <span className="u-outil-glyph"><FamilyIcon fam={fam} /></span>}
    {src && loop && motion && loaded ? <CardLoop webm={assetPath(loop.webm)} mp4={assetPath(loop.mp4)} poster={assetPath(src)} /> : null}
  </span>;
}

function TileCopy({ name, model, cost }: { name: string; model: string; cost: string | null }) {
  return <span className="u-tile-copy">
    <span className="u-outil-name">{name}</span>
    <span className="u-outil-meta"><span className="u-outil-model">{model}</span>{cost ? <> <span className="u-outil-cost u-cost-est">{cost}</span></> : null}</span>
  </span>;
}

function ToolCard({ outil }: { outil: Outil }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const { outilsFiltre } = useStudio();
  const offer = cheapestOffer(t, outil, locale, outilsFiltre.creditsOnly === true);
  return <button type="button" className="u-outil-card" data-outil={outil.id} data-etat="pret" onClick={() => openStudioTool(outil.id)}>
    <CardThumb id={outil.id} fam={familleVitrine(outil)} />
    <TileCopy name={titre(t, outil.id)} model={offer.model} cost={offer.cost} />
  </button>;
}

/** The card names the cheapest model that can run this job. Other models stay in the sheet. */
function cheapestOffer(t: (key: string, values?: Record<string, string>) => string, outil: Outil, locale: string, creditsOnly: boolean): { model: string; cost: string | null } {
  const quote = outilQuote(outil, { seconds: outil.id === "vid-avatar" ? undefined : 5, mesh: "objet" });
  let model = modelLabel(t, outil.id);
  let credits = quote?.credits ?? Number.POSITIVE_INFINITY;
  let cost = quote ? t("outils.estimate", { credits: formatEstimate(quote.credits) }) : null;
  if (!creditsOnly) return { model, cost };
  for (const extra of workflowsForIntent(intentDe(outil.id))) {
    const next = workflowQuote(extra);
    const amount = next?.credits ?? Number.POSITIVE_INFINITY;
    if (amount < credits) {
      credits = amount;
      model = extra.model;
      cost = workflowPriceLabel(extra, {}, readLocaleValue(locale));
    }
  }
  return { model, cost };
}

function ScoutCard() {
  const { t } = useI18n();
  return <button type="button" className="u-outil-card" data-outil-reperage="" data-etat="pret" onClick={() => openStudioTool(REPERAGE_ID)}>
    <CardThumb id={REPERAGE_ID} fam="reperage" />
    <TileCopy name={t(`outils.t.${REPERAGE_ID}.title`)} model={t("clair.browserModel")} cost={t("clair.montageMark")} />
  </button>;
}

function SubCard({ outil }: { outil: Outil }) {
  const { t } = useI18n();
  return <button type="button" className="u-outil-card u-sub-card" data-sub-tool={outil.id} data-etat="pret" onClick={() => openStudioTool(outil.id)}>
    <CardThumb id={outil.id} fam={familleVitrine(outil)} />
    <TileCopy name={titre(t, outil.id)} model={modelLabel(t, outil.id)} cost={t("clair.subMark")} />
  </button>;
}

