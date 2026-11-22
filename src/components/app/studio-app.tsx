"use client";

import dynamic from "next/dynamic";
import type { AbstractIntlMessages } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { liftDelta, openBand } from "@/lib/mobile-band";
import { outilParGeste, outilParId } from "@/lib/outils/catalogue";
import { categoryOf } from "@/lib/outils/categories";
import { retiredHref } from "@/lib/studio-retired";
import { assetPath } from "@/lib/site";
import { TAB_HASH, tabFromLocation, type Tab } from "@/lib/studio-route";
import { useI18n } from "@/components/i18n/provider";
import { FormatProvider } from "./format-switch";
import { outilFromHash, OutilsHub } from "./outils-hub";
import { ConfirmTake, ConnectSheet, CreditSheet } from "./studio-frames";
import { StudioProvider, useStudio } from "./studio-session";
import { RenduSuivi } from "./rendu-suivi";
import "./app.css";
import "./home-2027.css";
import "./tools-page.css";
import { StudioSplash } from "./splash";
import { BOOT_MARKS } from "@/lib/studio-boot";
import { StudioHomeProvider } from "./studio-home-context";
import { TopBar } from "./top-bar";
import { leaveClosedUniverse, retryClosedUniverse, useUniverse, useUniverseGate } from "./universe";
import { UniverseClosed } from "./universe-closed";
import { useCreateBarReserve } from "./create-bar-reserve";
import { AssistantPanel, toggleAssistant } from "./assistant-panel";
import { LienAbonnement } from "./lien-abonnement";
import { panelGenerates, prefetchPanel } from "@/lib/render/template-warm";

/** Cast, décor, PRISE, montage and finish each carry their own panel. The home (Outils) does not wait for them. */
const FilmMontage = dynamic(() => import("./film/film-montage").then(m => m.FilmMontage));
const FilmFinish = dynamic(() => import("./film/film-finish").then(m => m.FilmFinish));
const FilmPlans = dynamic(() => import("./film/film-plans").then(m => m.FilmPlans));
const CastStage = dynamic(() => import("./stage-screens").then(m => m.CastStage));
const DecorStage = dynamic(() => import("./stage-screens").then(m => m.DecorStage));

type Stage = "lora" | "scene" | "prise" | "montage" | "finaliser" | "outils";

/** Next's history sync writes the canonical path and drops the hash. A tool address has to stay. */
function keepToolHash() {
  if (typeof window === "undefined") return;
  const mark = window as Window & { __uToolHash?: boolean };
  if (mark.__uToolHash) return;
  mark.__uToolHash = true;
  const orig = history.replaceState.bind(history);
  history.replaceState = (state, title, url) => {
    const current = window.location.hash;
    const next = url == null ? current : String(url);
    const keep = current.startsWith("#outils/") && !next.includes("#") ? `${next}${current}` : next;
    return orig(state, title, keep);
  };
}
keepToolHash();

function stageOf(tab: Tab): Stage {
  return tab === "scene" || tab === "prise" || tab === "montage" || tab === "finaliser" || tab === "outils" ? tab : "lora";
}

export function StudioApp({ initialTab = null, home = "/studio", storyboardMessages = null }: { initialTab?: Tab | null; home?: string; storyboardMessages?: AbstractIntlMessages | null }) {
  return <StudioHomeProvider home={home}><StudioProvider><AppFrame initialTab={initialTab ?? null} storyboardMessages={storyboardMessages} /></StudioProvider></StudioHomeProvider>;
}

const TYPING = "textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=submit]):not([type=reset]):not([type=color]):not([type=hidden])";

function AppFrame({ initialTab, storyboardMessages }: { initialTab: Tab | null; storyboardMessages: AbstractIntlMessages | null }) {
  const studio = useStudio();
  const { say } = useI18n();
  const { ready, sheet, notice, setNotice } = studio;
  const [asked, setAsked] = useState<Tab | null>(initialTab);
  const [outil, setOutil] = useState<string | null>(null);

  useEffect(() => {
    const apply = () => {
      // A retired pipeline address (#personnage, #prise, ?step=montage…) is rewritten to Tools first.
      const moved = retiredHref(window.location.hash, window.location.search, geste => outilParGeste(geste)?.id ?? null);
      if (moved?.startsWith("/")) { window.location.replace(assetPath(moved)); return; }
      if (moved) window.history.replaceState(window.history.state, "", `${window.location.pathname}${moved}`);
      const place = tabFromLocation(window.location.hash, window.location.search);
      if (place) setAsked(place);
      let askedTool = place === "outils" ? outilFromHash(window.location.hash) : null;
      // An old Tools section (#outils/creer, #outils/son…) is now the category that holds its tools.
      const category = askedTool ? categoryOf(askedTool) : null;
      if (category && category !== askedTool) {
        askedTool = category;
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#outils/${category}`);
      }
      setOutil(askedTool);
      if (place === "outils") {
        window.scrollTo({ top: 0, behavior: "instant" });
        requestAnimationFrame(() => (document.getElementById("u-title") ?? document.querySelector<HTMLElement>("[data-tool-panel] h1"))?.focus({ preventScroll: true }));
      }
    };
    apply();
    // Old links (landing « Découvrir avec Uttu », ?uttu=1) open the one Uttu agent once, then drop the flag.
    const url = new URL(window.location.href);
    if (url.searchParams.get("uttu") === "1") {
      url.searchParams.delete("uttu");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      toggleAssistant(true);
    }
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const tab: Tab = asked ?? "outils";
  const section: Stage = stageOf(tab);

  // Switching tab mounts a whole stage (PRISE is the heaviest). Render it as a transition so the tap
  // paints at once (the tab lights up, the old stage stays until the new one is ready) instead of
  // freezing the main thread for the full mount. Scroll and focus follow once the new stage is in.
  const [switching, startSwitch] = useTransition();
  const arrive = useRef(false);
  const shownStage = useRef(section); shownStage.current = section;
  const go = useCallback((next: Tab) => {
    // A retired place opens its Tools address (TAB_HASH): a section, or the Montage tool.
    const hash = TAB_HASH[next];
    const shown: Tab = tabFromLocation(`#${hash}`, "") ?? "outils";
    const tool = shown === "outils" ? outilFromHash(`#${hash}`) : null;
    if (stageOf(shown) === shownStage.current && !tool) {
      window.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => document.getElementById("u-title")?.focus({ preventScroll: true }));
    } else if (!tool) arrive.current = true;
    startSwitch(() => { setAsked(shown); setOutil(tool); });
    const url = `${window.location.pathname}${window.location.search}#${hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== url) window.history.pushState(null, "", url);
  }, []);
  useEffect(() => {
    if (switching || !arrive.current) return;
    arrive.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => document.getElementById("u-title")?.focus({ preventScroll: true }));
  }, [switching, section]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 6000);
    return () => window.clearTimeout(timer);
  }, [notice, setNotice]);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    const lift = () => {
      const el = document.activeElement;
      // Only fields that open the keyboard: a checkbox or a file button never moves the page.
      if (!(el instanceof HTMLElement) || !el.matches(TYPING) || !el.closest(".u-app")) return;
      const viewport = window.visualViewport;
      const visibleTop = viewport ? viewport.offsetTop : 0;
      const visibleBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      // Bars that stay on screen: the header, the chain (bottom on a phone held upright,
      // top in MONTAGE, landscape and large screens), the MONTAGE bar and the phone's create bar.
      const bars = [...document.querySelectorAll<HTMLElement>(".u-top, .u-tabs, .u-chain, .u-montage-bar, .u-desk .u-create-bar")]
        .filter(bar => !bar.contains(el) && ["fixed", "sticky"].includes(getComputedStyle(bar).position))
        .map(bar => bar.getBoundingClientRect())
        .map(box => ({ top: box.top, bottom: box.bottom }));
      const rect = el.getBoundingClientRect();
      const band = openBand(bars, visibleTop, visibleBottom, rect.height);
      const delta = liftDelta(rect, band.top, band.bottom);
      if (delta === 0) return;
      // MONTAGE on a large screen scrolls inside its panel, not the page.
      let box: HTMLElement | null = el.parentElement;
      while (box && box !== document.body) {
        const overflow = getComputedStyle(box).overflowY;
        if ((overflow === "auto" || overflow === "scroll") && box.scrollHeight > box.clientHeight + 1) break;
        box = box.parentElement;
      }
      const scroller = box && box !== document.body ? box : document.documentElement;
      const previous = scroller.style.scrollBehavior;
      scroller.style.scrollBehavior = "auto";
      if (scroller === document.documentElement) window.scrollBy(0, delta);
      else scroller.scrollBy(0, delta);
      scroller.style.scrollBehavior = previous;
    };
    const schedule = () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      lift();
      frame = window.requestAnimationFrame(() => {
        lift();
        frame = window.requestAnimationFrame(lift);
      });
      timer = window.setTimeout(lift, 80);
    };
    document.addEventListener("focusin", schedule);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      document.removeEventListener("focusin", schedule);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
    };
  }, []);

  // Once the studio is ready the early home is over: drop the marks STUDIO_BOOT left on <html>.
  useEffect(() => {
    if (ready) for (const mark of BOOT_MARKS) document.documentElement.removeAttribute(mark);
  }, [ready]);

  const generates = panelGenerates(section, outil, id => Boolean(outilParId(id)));
  useEffect(() => { if (generates) prefetchPanel(section); }, [section, generates]);
  useCreateBarReserve();
  const place = section === "montage" ? "montage" : section === "finaliser" ? "finish" : section === "outils" ? "creer" : "realiser";
  const storyHome = section === "outils" && !outil;
  const view = storyHome ? "story" : section === "outils" ? "tools" : "stage";
  const { active: universe } = useUniverse();
  const gate = useUniverseGate();
  return <FormatProvider><div className="u-app" data-studio={section} data-home={storyHome ? "story" : section === "outils" ? "tools" : undefined} data-universe={universe}>
    <TopBar place={place} view={view} />
    <main id="contenu" className="u-main" tabIndex={-1} aria-busy={!ready || switching || gate.slow} data-switching={switching ? "" : undefined}>
      {gate.held ? <UniverseClosed reason={gate.held} onBack={leaveClosedUniverse} onRetry={() => void retryClosedUniverse()} /> : <>
      {ready && <RenduSuivi />}
      {/* F14 · The home (title, bar, the film door with the LCP picture) is in the server HTML and does
          not wait for the local studio. A stage or a tool still opens behind the splash. Same slot before
          and after ready, so the home is never mounted twice. */}
      {section === "outils" && (ready || !outil) ? <OutilsHub tool={outil} early={!ready} storyboardMessages={storyboardMessages} />
        : !ready ? <StudioSplash />
        : section === "scene" ? <DecorStage onPrise={() => go("prise")} />
        : section === "prise" ? <FilmPlans goCast={() => go("lora")} goDecor={() => go("scene")} onMontage={() => go("montage")} />
        : section === "montage" ? <FilmMontage onPlans={() => go("prise")} onFinish={() => go("finaliser")} />
        : section === "finaliser" ? <FilmFinish onEdit={() => go("montage")} />
        : <CastStage onDecor={() => go("scene")} />}
      {/* Shown instead of the home only when the address already asks for a stage (see STUDIO_BOOT). */}
      {!ready && section === "outils" && !outil && <StudioSplash early />}
      </>}
    </main>
    {/* PRISE and MONTAGE show the notice inline (near the action / under the header); the floating toast stays for other tabs and over sheets. */}
    {notice && !gate.held && !((section === "prise" || section === "montage") && !studio.sheet) && <p className="u-toast" role="status" onClick={() => setNotice("")}>{say(notice)}<LienAbonnement message={notice} /></p>}
    <AssistantPanel />
    {/* The Story tab is a compact door now, not the board, so these sheets open here too. */}
    {sheet === "credits" && <CreditSheet />}
    {sheet === "connect" && <ConnectSheet />}
    {sheet === "confirm" && <ConfirmTake />}
  </div></FormatProvider>;
}

