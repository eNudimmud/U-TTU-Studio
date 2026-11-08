"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n/provider";
import { BARRE_STYLE_KEY, safeStudioReturn } from "@/lib/creation/style-slot";
import { searchStyles, STYLE_RECIPES, styleInstruction, type StyleRecipe } from "@/lib/sections/styles";
import type { Section } from "@/lib/sections/registry";
import { assetPath } from "@/lib/site";
import "./glossary.css";

/** The prompt library, on its own page. Copying a prompt never writes into the studio field. */
export function GlossaryPage({ initial, from = null }: { initial: Section; from?: string | null }) {
  const { t } = useI18n();
  const [section, setSection] = useState<Section>(initial);
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("Toutes");
  const [limit, setLimit] = useState(12);
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => { setLive(true); }, []);
  const families = useMemo(
    () => ["Toutes", ...new Set(STYLE_RECIPES.filter(style => style.section === section).map(style => style.family))],
    [section],
  );
  const results = searchStyles(section, query, family);
  const universe = t(section === "anime" ? "shell.anime" : "shell.cinema");
  const back = safeStudioReturn(from);

  function choose(next: Section) {
    setSection(next);
    setFamily("Toutes");
    setQuery("");
    setLimit(12);
    setCopied(null);
    const url = new URL(window.location.href);
    url.searchParams.set("u", next);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }

  function useInBar(style: StyleRecipe) {
    try { sessionStorage.setItem(BARRE_STYLE_KEY, styleInstruction(style)); } catch { /* the copy button remains */ }
    const origin = safeStudioReturn(from);
    const parsed = new URL(origin, "http://studio.local");
    const next = new URLSearchParams();
    const project = parsed.searchParams.get("project");
    if (project) next.set("project", project);
    next.set("u", section);
    window.location.assign(assetPath(`/studio?${next}`));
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

  return <main className="g-page" data-glossary="" data-glossary-live={live ? "" : undefined} data-universe={section}>
    <a className="g-back" data-glossary-back="" href={assetPath(back)}>{t("shell.glossaryBack")}</a>
    <h1 className="u-display">{t("shell.promptotheque")}</h1>
    <p className="g-lead">{t("shell.promptLead")}</p>
    <div className="g-tools">
      <div className="g-universe" role="group" aria-label={t("shell.universe")}>
        {(["cinema", "anime"] as const).map(id => <button
          key={id}
          type="button"
          data-universe-pick={id}
          aria-pressed={section === id}
          onClick={() => choose(id)}
        >{t(id === "anime" ? "shell.anime" : "shell.cinema")}</button>)}
      </div>
      <label>
        {t("shell.promptSearch")}
        <input
          type="search"
          placeholder={t("shell.promptSearchPh")}
          value={query}
          onChange={event => { setQuery(event.target.value); setLimit(12); }}
        />
      </label>
      <label>
        {t("shell.promptFamily")}
        <select data-glossary-family="" value={family} onChange={event => { setFamily(event.target.value); setLimit(12); }}>
          {families.map(name => <option key={name} value={name}>{name === "Toutes" ? t("shell.promptAll") : name}</option>)}
        </select>
      </label>
    </div>
    <p className="g-count">{t(results.length === 1 ? "shell.promptCountOne" : "shell.promptCount", { n: String(results.length) })}</p>
    <div className="g-grid">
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
    </div>
    {!results.length && <p className="g-empty">{t("shell.promptEmpty", { section: universe })}</p>}
    {results.length > limit && <button type="button" className="g-more" onClick={() => setLimit(count => count + 12)}>{t("shell.promptMore", { n: String(Math.min(12, results.length - limit)) })}</button>}
  </main>;
}
