"use client";

// Story home: a compact door to /storyboard, then Cinema and Anime. The credits catalogue lives on Tools. The tools page
// keeps the prompt, the film door and one shelf per purpose. A new ready tool appears by catalogue entry.

import { outilsAbonnement } from "@/lib/outils/access";
import { lastTake } from "@/lib/barre/thread";
import { THUMB_SIZES } from "@/lib/studio-hero";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AbstractIntlMessages } from "next-intl";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { readLocaleValue } from "@/lib/i18n/config";
import { formatEstimate } from "@/lib/credits";
import { cherche, familleVitrine, intentDe, outilsPublics, type Famille, type Outil } from "@/lib/outils/catalogue";
import { fixRowOf, groupByShelf, PHASE_OF, shelfOf, SHELF_ORDER, type FixRow, type ShelfId } from "@/lib/outils/shelves";
import { outilQuote } from "@/lib/outils/quote";
import { REPERAGE_ID } from "@/lib/outils/vignettes";
import { jobsInGroup, jobsOnShelf, workflowsForIntent, type JobShelf, type WorkflowJob } from "@/lib/workflow-import/jobs";
import { workflowPriceLabel, workflowQuote } from "@/lib/workflow-import/quote";
import { assetPath } from "@/lib/site";
import { TAB_HASH, type Tab } from "@/lib/studio-route";
import { FamilyIcon, scrollToFamily } from "./studio-nav";
import { useStudio } from "./studio-session";
import { useStudioHome } from "./studio-home-context";
import { StoryboardEntry } from "../storyboard/storyboard-entry";
import { ALL_TOOLS_ID, CreationBar } from "./creation-bar";
import { BarreFil, useFil } from "./barre-fil";
import { ImportedSubscription, JobCards } from "./imported-tools";
import { SectionSwitch } from "./section-switch";
import { CardThumb } from "./card-thumb";
import { OWN_IMPORT_WORDS, OwnImportCard, type OwnKind } from "./own-import";

type HomeFam = ShelfId | "all";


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


function goHash(tab: Tab) {
  const hash = `#${TAB_HASH[tab]}`;
  if (window.location.hash !== hash) window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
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


const HOME_FAMS: readonly HomeFam[] = ["all", ...SHELF_ORDER];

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
  const [open, setOpen] = useState<ShelfId | null>(null);
  const searchId = useId();
  const lang = readLocaleValue(locale);
  const cards = useMemo(() => outilsPublics(outilsFiltre), [outilsFiltre]);
  const groups = useMemo(() => groupByShelf(cards), [cards]);
  const needle = query.trim();
  const match = (item: Outil) => !needle || cherche(haystack(t, item), query);
  const shown = (id: ShelfId) => groups[id].filter(item => (fam === "all" || fam === id) && match(item));
  const scout = (fam === "all" || fam === "set") && (!needle || cherche(`${t(`outils.t.${REPERAGE_ID}.title`)} ${t(`outils.t.${REPERAGE_ID}.line`)} ${t("clair.browserModel")} ${t("clair.fam.set")} reperage scout lieu place`, query));
  const bench = (fam === "all" || fam === "montage") && (!needle || cherche(`${t("clair.montageTitle")} ${t("clair.montageLine")} ${t("clair.deviceModel")} ${t("clair.fam.montage")} montage edit cut`, query));
  const shelfJobs = (shelf: ShelfId): WorkflowJob[] => {
    if (shelf === "montage" || outilsFiltre.openWeightsOnly || (fam !== "all" && fam !== shelf)) return [];
    return jobsOnShelf(shelf).filter(job => !needle || cherche(`${job.title[lang]} ${job.line[lang]} ${t(`clair.fam.${job.shelf}`)}`, query));
  };
  // Characters and Places open on « import your own picture »: the two things CAST and DÉCOR did that no tool does.
  const own = (shelf: ShelfId): OwnKind | null => {
    const kind = shelf === "cast" ? "personnage" : shelf === "set" ? "decor" : null;
    if (!kind || (fam !== "all" && fam !== shelf)) return null;
    return !needle || cherche(`${t(`ownImport.${kind}`)} ${t("ownImport.model")} ${t(`clair.fam.${shelf}`)} ${OWN_IMPORT_WORDS}`, query) ? kind : null;
  };
  const sections = SHELF_ORDER.map(id => ({ id, items: shown(id), jobs: shelfJobs(id), scout: id === "set" && scout, bench: id === "montage" && bench, own: own(id) }));
  const extras = (item: (typeof sections)[number]) => (item.scout ? 1 : 0) + (item.bench ? 1 : 0) + (item.own ? 1 : 0);
  const total = sections.reduce((n, item) => n + item.items.length + item.jobs.length + extras(item), 0);
  const toggle = (id: ShelfId) => setOpen(current => current === id ? null : id);
  const visible = sections.filter(item => item.items.length + item.jobs.length + extras(item) > 0);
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
        {HOME_FAMS.map((id, index) => {
          const previous = HOME_FAMS[index - 1];
          const split = id !== "all" && previous && previous !== "all" && PHASE_OF[id] !== PHASE_OF[previous];
          return <span key={id} className="u-clair-fam-slot">
            {split ? <span className="u-clair-fam-sep" aria-hidden="true" /> : null}
            <button type="button" className="u-clair-fam" aria-pressed={fam === id} data-clair-fam={id} onClick={() => { setFam(id); if (id !== "all") requestAnimationFrame(() => scrollToFamily(id)); }}>{t(`clair.fam.${id}`)}</button>
          </span>;
        })}
      </div>
    </div>
    {visible.map((item, index) => {
      const phase = PHASE_OF[item.id];
      const head = index === 0 || PHASE_OF[visible[index - 1].id] !== phase;
      return [
        head ? <p key={`phase-${phase}`} className="u-tools-phase" data-tools-phase={phase}><span aria-hidden="true">{["prepare", "shoot", "fix", "finish"].indexOf(phase) + 1}</span>{t(`clair.phase.${phase}`)}</p> : null,
        <Section key={item.id} fam={item.id} items={item.items} jobs={item.jobs} scout={item.scout} bench={item.bench} own={item.own} open={open === item.id} onToggle={() => toggle(item.id)} />,
      ];
    })}
  </>;
}

/** Cloud workflows with no Router path. Hidden on an open-weights build. */
export function SubscriptionTools() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const cards = useMemo(() => outilsAbonnement(outilsFiltre), [outilsFiltre]);
  if (cards.length === 0) return null;
  const groups = groupByShelf(cards);
  const shelves = SHELF_ORDER.filter(fam => fam !== "montage" && groups[fam].length > 0);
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

/** The home: a door to /storyboard first, or the tools page (title, creation bar, film door, every ready tool). */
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
    // A section this build has no tool in (an old #personnage link on an open-weights build) lands on the list.
    if (family) { requestAnimationFrame(() => { if (!scrollToFamily(family)) document.querySelector<HTMLElement>("[data-outils-tools]")?.scrollIntoView({ block: "start", behavior: "instant" }); }); return; }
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
        <StoryboardEntry messages={storyboardMessages} />
        {askLink && <p className="u-entry-link" data-entry-link="">
          <img src={assetPath("/exemples/comfy-logomark-yellow.svg")} alt="" width={18} height={18} />
          <span>{t("entry.linkTitle")}</span>
          <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
        </p>}
      </> : family === "gaming" ? <GamingShelf /> : <div className="u-hero">
        <div className="u-hero-media" aria-hidden="true">
          <img src={assetPath("/images/uttu-portrait-960.webp")} alt="" width={960} height={1440} fetchPriority="high" decoding="async" />
        </div>
        <div className="u-hero-copy">
          <h1 id="u-title" className="u-display u-barre-title" tabIndex={-1}><KeyTitle text={t("barre.title")} word={t("barre.titleKey")} /></h1>
          <p className="u-home-lead">{t("clair.heroLead")}</p>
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
              <span>{t("entry.linkTitle")}</span>
              <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
            </p>}
          </div>
        </div>
      </div>}
      {woven || family === "gaming" ? null : <HomeTools />}
      {woven ? <section className="u-universes" data-universes="" aria-labelledby="u-universes-title">
        <p className="u-universes-kicker">{t("clair.uniKicker")}</p>
        <h2 id="u-universes-title" className="u-clair-title">{t("clair.universesTitle")}</h2>
        <p className="u-clair-lead">{t("clair.universesLead")}</p>
        <div className="u-home-board">
          <SectionSwitch />
        </div>
      </section> : null}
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
  if (!studio.projectName) return null;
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

/** One Tools section. Fix splits into a picture row and a shot row; Montage ends on the on-device bench. */
function Section({ fam, items, jobs, scout, bench, own = null, open, onToggle }: { fam: ShelfId; items: Outil[]; jobs: WorkflowJob[]; scout: boolean; bench: boolean; own?: OwnKind | null; open: boolean; onToggle(): void }) {
  const { t } = useI18n();
  const rowId = useId();
  const count = items.length + jobs.length + (scout ? 1 : 0) + (bench ? 1 : 0) + (own ? 1 : 0);
  if (count === 0) return null;
  const row = (id: string, cardItems: Outil[], cardJobs: WorkflowJob[], extra: React.ReactNode = null, className = "u-outils-row") =>
    <div id={id} className={className} data-all={open ? "" : undefined}>
      {own && <OwnImportCard kind={own} />}
      {cardItems.map(item => <ToolCard key={item.id} outil={item} />)}
      <JobCards jobs={cardJobs} />
      {extra}
    </div>;
  let body: React.ReactNode;
  if (fam === "retoucher") {
    const rows = (["picture", "shot"] as const satisfies readonly FixRow[]).map(kind => ({
      kind,
      items: items.filter(item => fixRowOf(item) === kind),
      jobs: jobs.filter(job => fixRowOf(job) === kind),
    })).filter(item => item.items.length + item.jobs.length > 0);
    body = rows.map(item => <div key={item.kind} className="u-fix-row" data-fix-row={item.kind}>
      <h3 className="u-fix-row-title">{t(`clair.fixRow.${item.kind}`)} <span className="u-fix-row-n">{item.items.length + item.jobs.length}</span></h3>
      {row(`${rowId}-${item.kind}`, item.items, item.jobs)}
    </div>);
  } else {
    const extra = <>
      {scout && <ScoutCard />}
      {bench && <BenchCard />}
    </>;
    body = row(rowId, items, jobs, extra, fam === "montage" ? "u-outils-row u-edit-row" : "u-outils-row");
  }
  return <section className="u-outils-family u-shelf" id={`outils/${fam}`} data-outils-section={fam} data-tools-phase-of={PHASE_OF[fam]} data-shelf-open={open ? "" : undefined} aria-labelledby={`${rowId}-h`}>
    <div className="u-family-head">
      <h2 id={`${rowId}-h`} tabIndex={-1}>{t(`clair.fam.${fam}`)} <span className="u-family-n">{count}</span></h2>
      <button type="button" className="u-see-all" data-see={fam} aria-expanded={open} onClick={onToggle}>{open ? t("clair.seeLess") : t("clair.seeAll")}</button>
    </div>
    {body}
  </section>;
}

/** Montage on this device: no credits. */
function BenchCard() {
  const { t } = useI18n();
  return <button type="button" className="u-local-card" data-local-tool="montage" data-etat="pret" onClick={() => goHash("montage")}>
    <span className="u-outil-thumb" aria-hidden="true"><img src={assetPath("/guide/tools/film-interpolation.webp")} alt="" width={640} height={400} /></span>
    <span className="u-tile-copy">
      <span className="u-outil-name">{t("clair.montageTitle")}</span>
      <span className="u-outil-meta"><span className="u-outil-model">{t("clair.deviceModel")}</span> <span className="u-outil-cost u-cost-est">{t("clair.montageMark")}</span></span>
    </span>
  </button>;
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

