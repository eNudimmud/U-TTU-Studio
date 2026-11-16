"use client";

import { useEffect, useMemo, useState } from "react";
import { FramingDetail, FramingShot, copyFramingText } from "@/components/framing/framing-parts";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { BARRE_STYLE_KEY, safeStudioReturn } from "@/lib/creation/style-slot";
import { searchStyles, STYLE_RECIPES, styleInstruction, type StyleRecipe } from "@/lib/sections/styles";
import { FRAMING_FAMILIES, framingInstruction, isFramingFamily, searchFraming, type FramingCard, type FramingFamily } from "@/lib/sections/framing";
import type { Section } from "@/lib/sections/registry";
import { assetPath } from "@/lib/site";
import "./glossary.css";

export type GlossaryCategory = "framing" | Section;
export const GLOSSARY_CATEGORIES: readonly GlossaryCategory[] = ["framing", "cinema", "anime"];
const ALL = "all";

/** The prompt library, on its own page. Copying a prompt never writes into the studio field.
 * `?cat=` picks the tab (Framing · shots first and by default); `?u=` only picks the skin. */
export function GlossaryPage({ initial, category = "framing", from = null }: { initial: Section; category?: GlossaryCategory; from?: string | null }) {
  const { t } = useI18n();
  const { locale } = useLocaleSwitch();
  const skin = initial;
  const [cat, setCat] = useState<GlossaryCategory>(category);
  const section: Section = cat === "anime" ? "anime" : "cinema";
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState(ALL);
  const [open, setOpen] = useState<FramingCard | null>(null);
  const [limit, setLimit] = useState(12);
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => { setLive(true); }, []);
  const families = useMemo(
    () => [ALL, ...new Set(STYLE_RECIPES.filter(style => style.section === section).map(style => style.family))],
    [section],
  );
  const framing = cat === "framing";
  const results = framing ? [] : searchStyles(section, query, family === ALL ? "Toutes" : family);
  const shots = framing ? searchFraming(query, isFramingFamily(family) ? family : ALL) : [];
  const count = framing ? shots.length : results.length;
  const universe = t(section === "anime" ? "shell.anime" : "shell.cinema");
  const back = safeStudioReturn(from);

  function choose(next: GlossaryCategory) {
    setCat(next);
    setFamily(ALL);
    setQuery("");
    setLimit(12);
    setCopied(null);
    setOpen(null);
    const url = new URL(window.location.href);
    if (next === "framing") url.searchParams.delete("cat");
    else url.searchParams.set("cat", next);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }

  async function copyShot(card: FramingCard) {
    setFailed(!(await copyFramingText(framingInstruction(card))));
    setCopied(card.id);
  }

  function useInBar(style: StyleRecipe) {
    const text = styleInstruction(style);
    try { sessionStorage.setItem(BARRE_STYLE_KEY, text); } catch { /* the copy button remains */ }
    // The creation bar reads its draft on the tools page. Keep the style there too, so a return that
    // does not remount still shows the treatment beside the sentence.
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith("u-ttu-creation-draft:")) continue;
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}") as { style?: string };
        draft.style = text;
        localStorage.setItem(key, JSON.stringify(draft));
      }
    } catch { /* the session copy remains */ }
    const origin = safeStudioReturn(from);
    const parsed = new URL(origin, "http://studio.local");
    const next = new URLSearchParams();
    const project = parsed.searchParams.get("project");
    if (project) next.set("project", project);
    next.set("u", section);
    const hash = parsed.hash.startsWith("#outils") ? parsed.hash : "#outils/tous";
    window.location.assign(assetPath(`/studio?${next}${hash}`));
  }

  async function copy(style: StyleRecipe) {
    const prompt = styleInstruction(style);
    try {
      await navigator.clipboard.writeText(prompt);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setCopied(style.id);
  }

  return <main className="g-page" data-glossary="" data-glossary-live={live ? "" : undefined} data-universe={skin} data-glossary-tab={cat}>
    <a className="g-back" data-glossary-back="" href={assetPath(back)}>{t("shell.glossaryBack")}</a>
    <h1 className="u-display">{t("shell.promptotheque")}</h1>
    <p className="g-lead">{t("shell.promptLead")}</p>
    <div className="g-tools">
      <div className="g-universe" role="group" aria-label={t("framing.category")}>
        {GLOSSARY_CATEGORIES.map(id => <button
          key={id}
          type="button"
          data-glossary-cat={id}
          aria-pressed={cat === id}
          onClick={() => choose(id)}
        >{t(id === "framing" ? "framing.tab" : id === "anime" ? "shell.anime" : "shell.cinema")}</button>)}
      </div>
      <label>
        {t(framing ? "framing.search" : "shell.promptSearch")}
        <input
          type="search"
          data-glossary-search=""
          placeholder={t(framing ? "framing.searchPh" : "shell.promptSearchPh")}
          value={query}
          onChange={event => { setQuery(event.target.value); setLimit(12); }}
        />
      </label>
      <label>
        {t("shell.promptFamily")}
        <select data-glossary-family="" value={family} onChange={event => { setFamily(event.target.value); setLimit(12); }}>
          {framing
            ? [ALL, ...FRAMING_FAMILIES].map(name => <option key={name} value={name}>{name === ALL ? t("shell.promptAll") : t(`framing.family.${name as FramingFamily}`)}</option>)
            : families.map(name => <option key={name} value={name}>{name === ALL ? t("shell.promptAll") : name}</option>)}
        </select>
      </label>
    </div>
    <p className="g-count">{t(framing ? (count === 1 ? "framing.countOne" : "framing.count") : (count === 1 ? "shell.promptCountOne" : "shell.promptCount"), { n: String(count) })}</p>
    {framing && <div className="g-grid" data-framing-grid="">
      {shots.slice(0, limit).map(card => <article key={card.id} className="g-card fr-hover" data-glossary-entry={card.id} data-framing-card={card.id}>
        <div className="g-shot">
          <FramingShot card={card} />
          <button type="button" className="g-copy" data-glossary-copy={card.id} onClick={() => void copyShot(card)}>{t("shell.glossaryCopy")}</button>
        </div>
        <div className="g-body">
          <p className="g-family">{t(`framing.family.${card.family}`)}</p>
          <h2>{card.terms[locale]}</h2>
          <p className="g-blurb">{t(`framing.def.${card.id}`)}</p>
          <button type="button" className="g-use" data-framing-open={card.id} onClick={() => setOpen(card)}>{t("framing.details")}</button>
          {copied === card.id && <p className="g-status" role="status" data-glossary-status="">{failed ? t("shell.promptCopyFail") : t("shell.promptCopied")}</p>}
        </div>
      </article>)}
    </div>}
    {!framing && <div className="g-grid">
      {results.slice(0, limit).map(style => <article key={style.id} className="g-card" data-glossary-entry={style.id}>
        <div className="g-shot">
          <img src={assetPath(`/promptotheque/web/${style.id}.webp`)} alt="" width={640} height={360} loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />
          <button type="button" className="g-copy" data-glossary-copy={style.id} onClick={() => void copy(style)}>{t("shell.glossaryCopy")}</button>
        </div>
        <div className="g-body">
          <p className="g-family">{style.family}</p>
          <h2>{style.title}</h2>
          <p className="g-blurb">{style.treatment}</p>
          <button type="button" className="g-use" data-glossary-use={style.id} onClick={() => useInBar(style)}>{t("shell.useInBar")}</button>
          {copied === style.id && <p className="g-status" role="status" data-glossary-status="">{failed ? t("shell.promptCopyFail") : t("shell.promptCopied")}</p>}
        </div>
      </article>)}
    </div>}
    {!count && <p className="g-empty">{framing ? t("framing.empty") : t("shell.promptEmpty", { section: universe })}</p>}
    {count > limit && <button type="button" className="g-more" onClick={() => setLimit(value => value + 12)}>{t("shell.promptMore", { n: String(Math.min(12, count - limit)) })}</button>}
    {open && <FramingDetail card={open} close={() => setOpen(null)} />}
  </main>;
}
