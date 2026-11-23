"use client";

import { useEffect, useRef, useState } from "react";
import { useLocaleSwitch } from "@/components/i18n/provider";
import { assetPath } from "@/lib/site";
import { readLocaleValue } from "@/lib/i18n/config";
import { CATEGORIES, CATEGORY } from "@/lib/outils/categories";
import { guideHome } from "@/lib/guide/home-copy";
import type { GuideCost } from "@/lib/guide/costs";
import { GuideBar } from "./guide-bar";
import "./guide.css";

/** `costs` comes from the server (lib/guide/costs.ts): the prices Tools shows, without loading the catalogue here. */
export function GuideHome({ costs }: { costs: readonly GuideCost[] }) {
  const { locale } = useLocaleSwitch();
  const copy = guideHome(locale);
  const lang = readLocaleValue(locale);
  const active = useActiveSection(copy.toc.map(item => item.id));
  const toc = useRef<HTMLDivElement>(null);
  // Keep the current tab in view inside the scrolling row.
  useEffect(() => {
    const row = toc.current;
    const pill = row?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (!row || !pill) return;
    const left = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);
  return <>
    <GuideBar />
    <div className="g-wrap">
      <div className="g-hero">
        <div className="eyebrow">{copy.kicker}</div>
        <h1>{copy.title} <em>{copy.titleEm}</em></h1>
        <p className="g-lede">{copy.lede}</p>
      </div>
      <nav className="g-toc" aria-label={copy.kicker}>
        <div className="g-toc-row" ref={toc}>
          {copy.toc.map(item => <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>{item.label}</a>)}
        </div>
      </nav>
      <section className="g-sec" id="start">
        <h2>{copy.startTitle}</h2>
        <div className="g-cols">
          {copy.start.map(item => <div className="g-col" key={item.n}>
            <span className="n">{item.n}</span>
            <b>{item.title}</b>
            <span>{item.body}</span>
            {item.href && <a href={assetPath(item.href)}>{item.link} ›</a>}
          </div>)}
        </div>
      </section>
      <section className="g-sec" id="costs">
        <h2>{copy.costsTitle}</h2>
        <div>
          {costs.map(row => <div className="g-row" key={row.id} data-guide-cost={row.id}><span>{row.title[lang]}</span><span>{row.price[lang]}</span></div>)}
        </div>
        <p className="g-muted">{copy.costsNote}</p>
      </section>
      <section className="g-sec g-faq" id="faq">
        <h2>{copy.faqTitle}</h2>
        {copy.faq.map(item => <details key={item.q}><summary>{item.q}{item.q.includes("StoryWeave") && <span className="g-alpha" data-sw-alpha="">{copy.alpha}</span>}</summary><p>{item.a}</p></details>)}
      </section>
      <section className="g-sec" id="sheet">
        <h2>{copy.sheetTitle}</h2>
        <p className="g-muted">{copy.sheetLead}</p>
        <div className="g-cols">
          {copy.sheet.map(item => <div className="g-col" key={item.n}>
            <span className="n">{item.n}</span>
            <b>{item.title}</b>
            <span>{item.body}</span>
          </div>)}
        </div>
        <nav className="g-cats" aria-label={copy.sheetCategories}>
          {CATEGORIES.map(id => <a key={id} className="g-link" href={assetPath(`/studio#outils/${id}`)}>{CATEGORY[id].title[lang]} ›</a>)}
        </nav>
      </section>
      <section className="g-sec" id="cgi">
        <h2>{copy.cgiTitle}</h2>
        <p className="g-muted">{copy.cgiBody}</p>
        <p><a className="g-link" href={assetPath("/studio?u=cinema")}>{copy.cgiLink} ›</a> · <a className="g-link" href={assetPath("/guide/cgi")}>/guide/cgi</a></p>
      </section>
      <section className="g-sec" id="look">
        <h2>{copy.lookTitle}</h2>
        <p className="g-muted">{copy.lookBody}</p>
        <p><a className="g-link" href={assetPath("/anime")}>/anime</a> · <a className="g-link" href={assetPath("/anime/bible")}>/anime/bible</a></p>
        <p><a className="g-link" href={assetPath("/guide/anime")}>{copy.animeGuideLink} ›</a></p>
      </section>
    </div>
  </>;
}

/** The section whose top last reached its anchor landing line: drives the highlighted tab. */
function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? "");
  const key = ids.join(",");
  useEffect(() => {
    const list = key.split(",").filter(Boolean).sort((a, b) => (document.getElementById(a)?.offsetTop ?? 0) - (document.getElementById(b)?.offsetTop ?? 0));
    const pick = () => {
      let current = list[0] ?? "";
      // A section is current once its top reaches the line where an anchor jump puts it (the page's
      // scroll padding plus the section's scroll margin), or the top third of the screen if that is lower.
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      for (const id of list) {
        const el = document.getElementById(id);
        if (!el) continue;
        const landing = padding + (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
        if (el.getBoundingClientRect().top <= Math.max(landing + 2, window.innerHeight / 3)) current = id;
      }
      // The last section is too short to reach the bars: at the bottom of the page it is the current one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = list[list.length - 1] ?? current;
      setActive(current);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    return () => window.removeEventListener("scroll", pick);
  }, [key]);
  return active;
}
