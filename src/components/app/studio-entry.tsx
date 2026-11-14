"use client";

// The one creation page: « Qu’est-ce qu’on tourne ? », the compact bar (Image · Vidéo · Agent, references,
// settings on demand), the door into the film (CAST → DÉCOR → PRISE → MONTAGE), every ready tool in one
// row per family (the same list as the rail and search).

import { OUTILS_HORS_CATALOGUE } from "@/lib/outils/nombre";
import { outilsAbonnement } from "@/lib/outils/access";
import { lastTake } from "@/lib/barre/thread";
import { THUMB_SIZES } from "@/lib/studio-hero";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/provider";
import { formatEstimate } from "@/lib/credits";
import { FAMILLES, cherche, familleVitrine, intentDe, outilsPublics, type Famille, type Outil } from "@/lib/outils/catalogue";
import { outilQuote } from "@/lib/outils/quote";
import { REPERAGE_ID, vignette, vignette2x, vignetteAnimee } from "@/lib/outils/vignettes";
import { assetPath } from "@/lib/site";
import { TAB_HASH, type Tab } from "@/lib/studio-route";
import { FamilyIcon, scrollToFamily } from "./studio-nav";
import { useStudio } from "./studio-session";
import { CreationBar } from "./creation-bar";
import { BarreFil, useFil } from "./barre-fil";
import { SectionSwitch } from "./section-switch";

type HomeFam = Famille | "montage" | "all";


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

function FilmDoor() {
  const { t } = useI18n();
  return <button type="button" className="u-entry-film" data-entry-film="" onClick={goFilm}>
    <span className="u-entry-film-copy">
      <strong>{t("entry.film")}</strong>
      <span>{t("entry.filmLine")}</span>
    </span>
    <span className="u-entry-film-go" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
  </button>;
}

function titre(t: (key: string) => string, id: string) {
  return t(`outils.t.${id}.title`);
}
function ligne(t: (key: string) => string, id: string) {
  return t(`outils.t.${id}.line`);
}

/** The title with its one gold key word (« créer »), the rest white. */
export function KeyTitle({ text, word }: { text: string; word: string }) {
  const at = word ? text.toLocaleLowerCase().indexOf(word.toLocaleLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<em className="u-key">{text.slice(at, at + word.length)}</em>{text.slice(at + word.length)}</>;
}


const HOME_FAMS: readonly HomeFam[] = ["all", ...FAMILLES, "montage"];

function matchesFam(fam: HomeFam, item: Outil): boolean {
  return fam === "all" || fam === familleVitrine(item);
}

/** The credits catalogue, open on the home: search, a function, then one grid per family. */
function CreationTools() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const [query, setQuery] = useState("");
  const [fam, setFam] = useState<HomeFam>("all");
  const searchId = useId();
  const cards = useMemo(() => outilsPublics(outilsFiltre), [outilsFiltre]);
  const needle = query.trim();
  const shown = cards.filter(item => matchesFam(fam, item) && (!needle || cherche(`${titre(t, item.id)} ${ligne(t, item.id)} ${t(`clair.fam.${familleVitrine(item)}`)} ${t(`outils.fam.${familleVitrine(item)}`)}`, query)));
  const scout = (fam === "all" || fam === "3d") && (!needle || cherche(`${t(`outils.t.${REPERAGE_ID}.title`)} ${t(`outils.t.${REPERAGE_ID}.line`)} ${t("clair.fam.3d")} reperage scout lieu place`, query));
  const edit = (fam === "all" || fam === "montage") && (!needle || cherche(`${t("clair.montageTitle")} ${t("clair.montageLine")} ${t("clair.fam.montage")} montage edit cut`, query));
  const filtered = shown.length + (scout ? 1 : 0) + (edit ? 1 : 0);
  const total = !needle && fam === "all" ? cards.length + OUTILS_HORS_CATALOGUE : filtered;
  return <>
    <div className="u-outils-tools" data-outils-tools="" tabIndex={-1}>
      <div className="u-clair-head">
        <h2 className="u-clair-title" data-home-tools="">{t("clair.creditsTitle")}</h2>
        <p className="eyebrow">{t("outils.entryLead", { n: String(cards.length + OUTILS_HORS_CATALOGUE) })}</p>
      </div>
    </div>
    <div className="u-clair-filters">
      <p className="u-clair-lead">{t("clair.creditsLead")}</p>
      <label className="u-field u-outils-search" htmlFor={searchId}>
        <span className="sr-only">{t("outils.search")}</span>
        <input id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("clair.searchPh")} data-outils-search="" />
      </label>
      <div className="u-clair-fams" role="toolbar" aria-label={t("clair.families")}>
        {HOME_FAMS.map(id => <button key={id} type="button" className="u-clair-fam" aria-pressed={fam === id} data-clair-fam={id} onClick={() => setFam(id)}>{t(`clair.fam.${id}`)}</button>)}
      </div>
      <p className="eyebrow" aria-live="polite" data-outils-count={total}>{total ? t("outils.count", { n: String(total) }) : t("outils.none")}</p>
    </div>
    {FAMILLES.map(id => <Family key={id} fam={id} items={shown.filter(item => familleVitrine(item) === id)} scout={id === "3d" && scout} />)}
    {edit && <EditCard />}
  </>;
}

/** Cloud workflows with no Router path. Hidden on an open-weights build. */
export function SubscriptionTools() {
  const { t } = useI18n();
  const { outilsFiltre } = useStudio();
  const cards = useMemo(() => outilsAbonnement(outilsFiltre), [outilsFiltre]);
  if (cards.length === 0) return null;
  const groups = FAMILLES.map(fam => ({ fam, items: cards.filter(item => familleVitrine(item) === fam) })).filter(group => group.items.length > 0);
  return <section className="u-subscription" data-subscription-space="" aria-labelledby="u-sub-title">
    <h2 id="u-sub-title" className="u-clair-title">{t("clair.subTitle")}</h2>
    <p className="u-clair-lead">{t("clair.subLead")}</p>
    {groups.map(group => <section key={group.fam} className="u-outils-family" data-sub-section={group.fam} aria-labelledby={`u-sub-${group.fam}`}>
      <h3 id={`u-sub-${group.fam}`}>{t(`clair.fam.${group.fam}`)} <span className="u-family-n">{group.items.length}</span></h3>
      <div className="u-sub-row" data-all="">
        {group.items.map(item => <SubCard key={item.id} outil={item} />)}
      </div>
    </section>)}
  </section>;
}

/** « Tous les outils » (#outils/tous) is the same page, scrolled to the tools. */
export function StudioHome() {
  return <BarreHome tous />;
}

/** The home: title, the creation bar and its thread, then the film door and every ready tool. */
export function BarreHome({ tous = false, family = null, early = false }: { tous?: boolean; family?: string | null; early?: boolean } = {}) {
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
  useEffect(() => {
    if (family) { requestAnimationFrame(() => scrollToFamily(family)); return; }
    if (!tous) { requestAnimationFrame(() => scrollToFamily()); return; }
    requestAnimationFrame(() => { const node = document.querySelector<HTMLElement>("[data-outils-tools]"); node?.scrollIntoView({ block: "start", behavior: "instant" }); node?.focus({ preventScroll: true }); });
  }, [tous, family]);

  return <section
    className="u-entry u-barre-home u-home-bleed"
    data-studio-entry=""
    data-barre-home=""
    data-barre-v2=""
    data-outils-hub=""
    data-tous={tous ? "" : undefined}
    data-threaded={threaded ? "" : undefined}
    data-early={early ? "" : undefined}
    inert={early}
    aria-busy={early || undefined}
    aria-labelledby="u-title"
  >
    <div className="u-home-float">
      <div className="u-home-work">
      <div className="u-home-top">
        <div className="u-home-titleblock">
          <h1 id="u-title" className="u-display u-barre-title" tabIndex={-1}><KeyTitle text={t("barre.title")} word={t("barre.titleKey")} /></h1>
          <p className="u-home-lead">{t("clair.heroLead")}</p>
        </div>
        <div className="u-home-actions">
          <ProjectChip />
          {askLink && <p className="u-entry-link u-connect-chip" data-entry-link="">
            <img src={assetPath("/exemples/comfy-logomark-yellow.svg")} alt="" width={18} height={18} />
            <span className="sr-only">{t("entry.linkTitle")}</span>
            <button type="button" className="u-secondary" onClick={() => setSheet("connect")}>{t("entry.link")}</button>
          </p>}
          <FilmDoor />
        </div>
      </div>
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
      </div>
      <HomeTools />
      <section className="u-universes" data-universes="" aria-labelledby="u-universes-title">
        <h2 id="u-universes-title" className="u-clair-title">{t("clair.universesTitle")}</h2>
        <p className="u-clair-lead">{t("clair.universesLead")}</p>
        <div className="u-home-board">
          <SectionSwitch />
        </div>
      </section>
    </div>
    <SubscriptionTools />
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

function Family({ fam, items, scout }: { fam: Famille; items: Outil[]; scout: boolean }) {
  const { t } = useI18n();
  const rowId = useId();
  const count = items.length + (scout ? 1 : 0);
  if (count === 0) return null;
  return <section className="u-outils-family" id={`outils/${fam}`} data-outils-section={fam} aria-labelledby={`${rowId}-h`}>
    <div className="u-family-head">
      <h2 id={`${rowId}-h`} tabIndex={-1}>{t(`clair.fam.${fam}`)} <span className="u-family-n">{count}</span></h2>
    </div>
    <div id={rowId} className="u-outils-row" data-all="">
      {items.map(item => <ToolCard key={item.id} outil={item} />)}
      {scout && <ScoutCard />}
    </div>
  </section>;
}

function EditCard() {
  const { t } = useI18n();
  return <section className="u-outils-family" id="outils/montage" data-outils-section="montage" aria-labelledby="u-edit-h">
    <div className="u-family-head">
      <h2 id="u-edit-h" tabIndex={-1}>{t("clair.fam.montage")} <span className="u-family-n">1</span></h2>
    </div>
    <div className="u-edit-row">
      <button type="button" className="u-local-card" data-local-tool="montage" data-etat="pret" onClick={() => goHash("montage")}>
        <span className="u-outil-thumb" aria-hidden="true"><span className="u-outil-glyph"><FamilyIcon fam="film" /></span></span>
        <span className="u-outil-name">{t("clair.montageTitle")}</span>
        <span className="u-outil-line">{t("clair.montageLine")}</span>
        <span className="u-outil-cost u-cost-est">{t("clair.montageMark")}</span>
      </button>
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

function ToolCard({ outil }: { outil: Outil }) {
  const { t } = useI18n();
  return <button type="button" className="u-outil-card" data-outil={outil.id} data-etat="pret" onClick={() => openStudioTool(outil.id)}>
    <CardThumb id={outil.id} fam={familleVitrine(outil)} />
    <span className="u-outil-name">{titre(t, outil.id)}</span>
    <span className="u-outil-line">{ligne(t, outil.id)}</span>
    <ToolCost outil={outil} />
  </button>;
}

function ToolCost({ outil }: { outil: Outil }) {
  const { t } = useI18n();
  const quote = outilQuote(outil, { seconds: outil.id === "vid-avatar" ? undefined : 5, mesh: "objet" });
  return quote ? <span className="u-outil-cost u-cost-est">{t("outils.estimate", { credits: formatEstimate(quote.credits) })}</span> : null;
}

function ScoutCard() {
  const { t } = useI18n();
  return <button type="button" className="u-outil-card" data-outil-reperage="" data-etat="pret" onClick={() => openStudioTool(REPERAGE_ID)}>
    <CardThumb id={REPERAGE_ID} fam="reperage" />
    <span className="u-outil-name">{t(`outils.t.${REPERAGE_ID}.title`)}</span>
    <span className="u-outil-line">{t(`outils.t.${REPERAGE_ID}.line`)}</span>
    <span className="u-outil-cost u-cost-est">{t("rep3d.cardCost")}</span>
  </button>;
}

function SubCard({ outil }: { outil: Outil }) {
  const { t } = useI18n();
  return <button type="button" className="u-outil-card u-sub-card" data-sub-tool={outil.id} data-etat="pret" onClick={() => openStudioTool(outil.id)}>
    <CardThumb id={outil.id} fam={familleVitrine(outil)} />
    <span className="u-outil-name">{titre(t, outil.id)}</span>
    <span className="u-outil-line">{ligne(t, outil.id)}</span>
    <span className="u-outil-cost u-cost-est">{t("clair.subMark")}</span>
  </button>;
}

