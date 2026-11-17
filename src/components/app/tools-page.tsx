"use client";

// The Tools page (variant A): six category tiles, one row per job inside a category, and a sheet that
// lists the job's models, cheapest first. Search reaches every job from any view. The tools themselves
// open at #outils/<id>, as before; this page only chooses one.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { readLocaleValue, type Locale } from "@/lib/i18n/config";
import { formatEstimate } from "@/lib/credits";
import { cherche, familleVitrine, type Famille } from "@/lib/outils/catalogue";
import { outilQuote } from "@/lib/outils/quote";
import { CATEGORIES, CATEGORY, type CategoryId } from "@/lib/outils/categories";
import { tasksFor, type ResolvedOption, type ResolvedTask } from "@/lib/outils/tasks";
import { REPERAGE_ID } from "@/lib/outils/vignettes";
import { workflowPriceLabel } from "@/lib/workflow-import/quote";
import { assetPath } from "@/lib/site";
import { TAB_HASH } from "@/lib/studio-route";
import { useStudio } from "./studio-session";
import { CardThumb } from "./card-thumb";
import { JobThumb } from "./imported-tools";
import { openStudioTool } from "./studio-nav";
import { ALL_TOOLS_ID } from "./studio-nav";

type T = ReturnType<typeof useI18n>["t"];

/** Glyph shown when a category thumbnail has no picture. */
const GLYPH: Record<CategoryId, Famille> = {
  "make-image": "creer", "fix-image": "retoucher", "make-video": "video", "fix-video": "video", sound: "son", "3d": "3d",
};

interface OptionView {
  key: string;
  model: string;
  hint: string | null;
  price: string | null;
  billing: ResolvedOption["billing"];
  open(): void;
}

function modelName(t: T, id: string): string {
  const key = `outils.modelName.${id}`;
  return t.has(key) ? t(key) : t(`outils.t.${id}.title`);
}

function view(t: T, option: ResolvedOption, lang: Locale): OptionView {
  const base = { key: option.card, hint: option.hint ? option.hint[lang] : null, billing: option.billing };
  const source = option.source;
  if (source.kind === "reperage") return { ...base, model: t("toolsPage.inBrowser"), price: t("toolsPage.free"), open: () => openStudioTool(REPERAGE_ID) };
  if (source.kind === "montage") return { ...base, model: t("toolsPage.onDevice"), price: t("toolsPage.free"), open: () => openMontage() };
  const subscription = option.billing === "subscription" ? t("toolsPage.subscription") : null;
  if (source.kind === "job") {
    const { job, manifest } = source;
    const price = subscription ?? (manifest ? workflowPriceLabel(manifest, {}, lang) : null);
    return { ...base, model: manifest?.model ?? job.title[lang], price, open: () => openStudioTool(job.id) };
  }
  const { outil, offer } = source;
  if (offer !== outil && "model" in offer) {
    return { ...base, model: offer.model, price: subscription ?? workflowPriceLabel(offer, {}, lang), open: () => openStudioTool(offer.id) };
  }
  const quote = subscription ? null : outilQuote(outil, { seconds: outil.id === "vid-avatar" ? undefined : 5, mesh: "objet" });
  const price = subscription ?? (quote ? t("outils.estimate", { credits: formatEstimate(quote.credits, lang) }) : null);
  return { ...base, model: modelName(t, outil.id), price, open: () => openStudioTool(outil.id) };
}

function openMontage() {
  const hash = `#${TAB_HASH.montage}`;
  if (window.location.hash !== hash) window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function OptionThumb({ option }: { option: ResolvedOption }) {
  const source = option.source;
  if (source.kind === "outil") return <CardThumb id={source.outil.id} fam={familleVitrine(source.outil)} />;
  if (source.kind === "job") return <JobThumb id={source.job.id} group={source.job.group} />;
  if (source.kind === "reperage") return <CardThumb id={REPERAGE_ID} fam="reperage" />;
  return <span className="u-outil-thumb" aria-hidden="true"><img src={assetPath("/guide/tools/film-interpolation.webp")} alt="" width={640} height={400} loading="lazy" /></span>;
}

function searchText(t: T, task: ResolvedTask, views: readonly OptionView[]): string {
  const copies = [task.title, task.line, CATEGORY[task.category].title];
  return [
    ...copies.flatMap(copy => Object.values(copy)),
    task.keywords ?? "",
    ...views.flatMap(item => [item.model, item.hint ?? ""]),
    ...task.options.flatMap(option => option.hint ? Object.values(option.hint) : []),
  ].join(" ");
}

/** The price line of a row: the cheapest paid model, then how many models the sheet offers. */
function PriceLine({ views }: { views: readonly OptionView[] }) {
  const { t } = useI18n();
  const first = views.find(item => item.billing !== "subscription");
  const count = views.length > 1 ? <span className="u-tp-models">{t("toolsPage.models", { n: views.length })}</span> : null;
  if (!first) return <><span className="u-tp-tag">{t("toolsPage.subscription")}</span>{count}</>;
  if (first.billing === "free") return <><span className="u-tp-tag" data-free="">{t("toolsPage.free")}</span>{count}</>;
  return <>{first.price ? <span className="u-tp-price u-cost-est">{first.price}</span> : null}{count}</>;
}

interface Row {
  task: ResolvedTask;
  views: OptionView[];
  text: string;
}

function TaskRow({ row, onOpen, place }: { row: Row; onOpen(id: string): void; place?: string }) {
  const { locale } = useLocaleSwitch();
  const lang = readLocaleValue(locale);
  const { task, views } = row;
  return <button type="button" className="u-tp-row" data-task={task.id} data-task-cards={task.options.map(option => option.card).join(" ")} onClick={() => onOpen(task.id)}>
    <OptionThumb option={task.options[0]} />
    <span className="u-tp-row-copy">
      {place ? <span className="u-tp-place">{place}</span> : null}
      <span className="u-tp-name">{task.title[lang]}</span>
      <span className="u-tp-line">{task.line[lang]}</span>
      <span className="u-tp-meta"><PriceLine views={views} /></span>
    </span>
    <span className="u-tp-chev" aria-hidden="true">›</span>
  </button>;
}

function SearchIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
}

function TaskSheet({ row, onClose }: { row: Row; onClose(): void }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const lang = readLocaleValue(locale);
  const ref = useRef<HTMLDialogElement>(null);
  const [pick, setPick] = useState(0);
  const { task, views } = row;
  const chosen = views[pick] ?? views[0];
  const cheapest = views.length > 1 ? views.findIndex(item => item.billing === "credits") : -1;
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  const note = chosen.billing === "subscription" ? t("toolsPage.subNote") : chosen.billing === "free" ? t("toolsPage.freeNote") : t("toolsPage.quote");
  return <dialog ref={ref} className="u-tp-sheet" data-task-sheet={task.id} aria-labelledby="u-tp-sheet-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) ref.current?.close(); }}>
    <div className="u-tp-panel">
      <div className="u-tp-grab">
        <i aria-hidden="true" />
        <button type="button" className="u-tp-x" onClick={() => ref.current?.close()} aria-label={t("toolsPage.close")}>×</button>
      </div>
      <div className="u-tp-sheet-lead">
        <OptionThumb option={task.options[pick] ?? task.options[0]} />
        <h2 id="u-tp-sheet-title" className="u-display">{task.title[lang]}</h2>
        <p className="u-tp-lede">{task.line[lang]}</p>
      </div>
      <div className="u-tp-sheet-pick">
        <div className="u-tp-pick-head">
          <p className="u-tp-label">{t("toolsPage.choose")}</p>
          <span className="u-tp-count">{t("toolsPage.models", { n: views.length })}</span>
        </div>
        <div className="u-tp-options" role="radiogroup" aria-label={t("toolsPage.choose")}>
          {views.map((item, index) => <button key={item.key} type="button" role="radio" aria-checked={index === pick} className="u-tp-option" data-task-option={item.key} onClick={() => setPick(index)}>
            <span className="u-tp-dot" aria-hidden="true" />
            <span className="u-tp-option-copy">
              <span className="u-tp-option-name">{item.model}</span>
              {item.hint ? <span className="u-tp-hint">{item.hint}</span> : null}
              {item.price ? <span className="u-tp-price u-cost-est">{item.price}</span> : null}
              {index === cheapest ? <span className="u-tp-cheap">{t("toolsPage.cheapest")}</span> : null}
            </span>
          </button>)}
        </div>
        <div className="u-tp-stick">
          <button type="button" className="u-tp-cta" data-task-go={chosen.key} onClick={() => { ref.current?.close(); chosen.open(); }}>{t("toolsPage.open", { model: chosen.model })}</button>
          <p className="u-tp-note">{note}</p>
        </div>
      </div>
    </div>
  </dialog>;
}

/** The Tools page body. `category` comes from #outils/<category>; none is the home. */
export function ToolsPage({ category }: { category: CategoryId | null }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const lang = readLocaleValue(locale);
  const { outilsFiltre } = useStudio();
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<string | null>(null);
  const tasks = useMemo(() => tasksFor(outilsFiltre), [outilsFiltre]);
  const rows = useMemo<Row[]>(() => tasks.map(task => {
    const views = task.options.map(option => view(t, option, lang));
    return { task, views, text: searchText(t, task, views) };
  }), [tasks, t, lang]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map(id => [id, rows.filter(row => row.task.category === id).length])) as Record<CategoryId, number>, [rows]);
  const needle = query.trim();
  const found = needle ? rows.filter(row => cherche(row.text, needle)) : [];
  const open = rows.find(row => row.task.id === sheet) ?? null;
  const [before, after] = t("toolsPage.ask", { word: "\u0000" }).split("\u0000");
  const go = (id: CategoryId | null) => openStudioTool(id ?? ALL_TOOLS_ID);
  const list = category ? rows.filter(row => row.task.category === category) : [];

  let body: ReactNode;
  if (needle) {
    body = <div className="u-tp-results" data-tools-results={found.length}>
      <p className="u-tp-count" aria-live="polite">{t("toolsPage.results", { n: found.length })}</p>
      {found.length ? <div className="u-tp-rows">
        {found.map(row => <TaskRow key={row.task.id} row={row} onOpen={setSheet} place={CATEGORY[row.task.category].title[lang]} />)}
      </div> : <p className="u-tp-empty">{t("toolsPage.none")}</p>}
    </div>;
  } else if (!category) {
    body = <div className="u-tp-tiles">
      {CATEGORIES.filter(id => counts[id] > 0).map(id => <button key={id} type="button" className="u-tp-tile" data-tools-category={id} onClick={() => go(id)}>
        <CardThumb id={CATEGORY[id].thumb} fam={GLYPH[id]} />
        <span className="u-tp-tile-copy">
          <span className="u-tp-name">{CATEGORY[id].title[lang]}</span>
          <span className="u-tp-line">{CATEGORY[id].line[lang]}</span>
          <span className="u-tp-count">{t("toolsPage.tools", { n: counts[id] })}</span>
        </span>
      </button>)}
    </div>;
  } else {
    const shown = CATEGORIES.filter(id => counts[id] > 0);
    body = <div className="u-tp-layout">
      <nav className="u-tp-side" aria-label={t("toolsPage.categories")}>
        {shown.map(id => <button key={id} type="button" aria-current={id === category ? "page" : undefined} data-tools-side={id} onClick={() => go(id)}>
          <span>{CATEGORY[id].title[lang]}</span><span className="u-tp-count">{counts[id]}</span>
        </button>)}
      </nav>
      <section aria-labelledby="u-tp-cat-title">
        <button type="button" className="u-tp-back" data-tools-back="" onClick={() => go(null)}>‹ {t("clair.allTools")}</button>
        <nav className="u-tp-switch" aria-label={t("toolsPage.categories")}>
          {shown.map(id => <button key={id} type="button" aria-current={id === category ? "page" : undefined} data-tools-switch={id} onClick={() => go(id)}>{CATEGORY[id].short[lang]}</button>)}
        </nav>
        <h2 id="u-tp-cat-title" className="u-display u-tp-cat-title">{CATEGORY[category].title[lang]}</h2>
        <p className="u-tp-lede">{CATEGORY[category].line[lang]} · {t("toolsPage.tools", { n: list.length })}</p>
        <div className="u-tp-rows">
          {list.map(row => <TaskRow key={row.task.id} row={row} onOpen={setSheet} />)}
        </div>
      </section>
    </div>;
  }

  return <div className="u-tp" data-tools-page={category ?? ""} data-outils-tools="" data-in-category={category && !needle ? "" : undefined}>
    <div className="u-tp-head">
      <div className="u-tp-titles">
        <h1 id="u-title" className="u-display u-tp-title" data-home-tools="" tabIndex={-1}>{t("entry.tools")}</h1>
        <p className="u-display u-tp-ask">{before}<em>{t("toolsPage.askWord")}</em>{after}</p>
      </div>
      <div className="u-tp-search">
        <label>
          <SearchIcon />
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("toolsPage.search")} aria-label={t("toolsPage.search")} data-tools-search="" autoComplete="off" />
          {query ? <button type="button" className="u-tp-clear" onClick={() => setQuery("")} aria-label={t("toolsPage.clear")}>×</button> : null}
        </label>
      </div>
    </div>
    {body}
    {open ? <TaskSheet key={open.task.id} row={open} onClose={() => setSheet(null)} /> : null}
  </div>;
}
