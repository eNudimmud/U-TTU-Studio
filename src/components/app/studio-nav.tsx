"use client";

// The studio's persistent way around, on every studio page:
// - the project rail lists the vault folders (uttu-coffre). Names stay readable from 768 px;
//   below that they wrap in a row. Linking Obsidian, export and import stay on /mon-studio.
// - below 768 px, a bottom bar: Studio · Mes créations · Guide. The account menu and the
//   drawer stay in the top bar. Film left this bar.

import { useEffect } from "react";
import { assetPath } from "@/lib/site";
import { placeHref } from "@/lib/studio-route";
import type { Famille } from "@/lib/outils/catalogue";
import { useI18n } from "@/components/i18n/provider";
import { useStudio } from "./studio-session";
import { useStudioHome } from "./studio-home-context";
import type { Place, StudioView } from "./top-bar";

const ICON = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const FamilyIcon = ({ fam }: { fam: Famille | "reperage" | "film" | "creations" | "home" | "guide" }) => {
  switch (fam) {
    case "creer": return <svg {...ICON}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="m3.5 16 5-5 4 4 3-3 5 5" /><circle cx="15.5" cy="9" r="1.5" /></svg>;
    case "retoucher": return <svg {...ICON}><path d="M4 20 15 9" /><path d="m14 5 1-2 1 2 2 1-2 1-1 2-1-2-2-1z" /><path d="m19 12 .6-1.2L21 10l-1.4-.8L19 8l-.6 1.2L17 10l1.4.8z" /></svg>;
    case "video": return <svg {...ICON}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>;
    case "3d": return <svg {...ICON}><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" /><path d="M4 7.5 12 12l8-4.5M12 12v9" /></svg>;
    case "son": return <svg {...ICON}><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" /></svg>;
    case "reperage": return <svg {...ICON}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>;
    case "film": return <svg {...ICON}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" /></svg>;
    case "creations": return <svg {...ICON}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;
    case "home": return <svg {...ICON}><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></svg>;
    case "guide": return <svg {...ICON}><path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z" /><path d="M9 8h6M9 12h6" /></svg>;
  }
};

/** « Tous les outils »: #outils/tous is the Tools page home. */
export const ALL_TOOLS_ID = "tous";

/** Opens #outils/<id> (a tool, a category, or the Tools home) in the studio. */
export function openStudioTool(id: string | null, { replace = false }: { replace?: boolean } = {}) {
  const hash = id ? `#outils/${id}` : "#outils";
  const url = `${window.location.pathname}${window.location.search}${hash}`;
  if (window.location.hash !== hash) {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** Keeps --u-top-h equal to the top bar's real height, so the rail always starts under it. */
export function useTopHeight() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>(".u-top");
    if (!bar) return;
    const root = document.documentElement;
    // --u-top-reach: how far the header reaches in from the right edge. On a phone held sideways the
    // header floats at the end of the steps row, and the row stops short of it.
    const set = () => {
      const box = bar.getBoundingClientRect();
      root.style.setProperty("--u-top-h", `${Math.round(box.height)}px`);
      root.style.setProperty("--u-top-reach", `${Math.max(0, Math.round(window.innerWidth - box.left))}px`);
    };
    set();
    const watch = new ResizeObserver(set);
    watch.observe(bar);
    window.addEventListener("resize", set);
    return () => { watch.disconnect(); window.removeEventListener("resize", set); };
  }, []);
}

const FOLDER = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

/** Vault projects (uttu-coffre) in the studio rail. The section register stays a separate memory. */
export function StudioProjectRail() {
  const { t } = useI18n();
  const { studio, selectProject } = useStudio();
  if (studio.projects.length === 0) return null;
  return <aside className="u-rail u-rail-folder" aria-label={t("projects.label")} data-rail-projects="">
    <p className="u-rail-folder-label eyebrow">{t("projects.label")}</p>
    <ul role="list" className="u-rail-list">
          {studio.projects.map(project => <li key={project.slug}>
            <button type="button" className="u-rail-item u-rail-project" data-rail-project={project.slug} aria-current={studio.project === project.slug ? "true" : undefined} aria-label={t("projects.openAria", { name: project.name })} onClick={() => void selectProject(project.slug)}>
              <svg {...FOLDER}><path d="M3.5 7.5h6l2 2h9v9.5a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5z" /><path d="M3.5 7.5V6a1.5 1.5 0 0 1 1.5-1.5h4l2 2" /></svg>
              <span className="u-rail-project-name">{project.name}</span>
            </button>
          </li>)}
        </ul>
  </aside>;
}

export function StudioTabs({ place, view }: { place: Place; view?: StudioView }) {
  const { t } = useI18n();
  const home = useStudioHome();
  const mode: StudioView = view ?? (place === "creations" ? "library" : place === "creer" ? "story" : "stage");
  const tabs: { id: string; href: string; label: string; full?: string; icon: Parameters<typeof FamilyIcon>[0]["fam"]; on: boolean }[] = [
    { id: "story", href: placeHref("story", home), label: t("chrome.story"), full: t("chrome.story"), icon: "home", on: mode === "story" },
    { id: "tools", href: placeHref("tools", home), label: t("chrome.tools"), full: t("chrome.tools"), icon: "creer", on: mode === "tools" },
    { id: "library", href: placeHref("library"), label: t("chrome.library"), full: t("chrome.library"), icon: "creations", on: mode === "library" },
    { id: "guide", href: placeHref("guide"), label: t("chrome.guide"), full: t("chrome.guide"), icon: "guide", on: false },
  ];
  return <nav className="u-tabs" aria-label={t("top.nav")} data-tabs="">
    {tabs.map(tab => <a key={tab.id} href={assetPath(tab.href)} data-tab={tab.id} data-studio-guide={tab.id === "guide" ? "" : undefined} aria-label={tab.full} aria-current={tab.on ? "page" : undefined}>
      <FamilyIcon fam={tab.icon} /><span>{tab.label}</span>
    </a>)}
  </nav>;
}
