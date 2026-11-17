"use client";

// Story home: a compact door to /storyboard, then Cinema and Anime. The Tools page (tools-page.tsx)
// is the same frame without the door: six categories, one row per job, a sheet to pick the model.

import { useEffect, useSyncExternalStore } from "react";
import type { AbstractIntlMessages } from "next-intl";
import { useI18n } from "@/components/i18n/provider";
import type { CategoryId } from "@/lib/outils/categories";
import { jobsInGroup } from "@/lib/workflow-import/jobs";
import { assetPath } from "@/lib/site";
import { storyboardDansCePoste } from "@/lib/storyboard/drapeau";
import { ALL_TOOLS_ID, openStudioTool } from "./studio-nav";
import { useStudio } from "./studio-session";
import { StoryboardEntry } from "../storyboard/storyboard-entry";
import { JobCards } from "./imported-tools";
import { SectionSwitch } from "./section-switch";
import { ToolsPage } from "./tools-page";

const noSubscribe = () => () => {};

/** The home: a door to /storyboard first, or the Tools page (no composer: the Uttu bubble asks). */
export function BarreHome({ tous = false, category = null, gaming = false, early = false, story = false, storyboardMessages = null }: { tous?: boolean; category?: CategoryId | null; gaming?: boolean; early?: boolean; story?: boolean; storyboardMessages?: AbstractIntlMessages | null } = {}) {
  const { t } = useI18n();
  const { connected, setSheet } = useStudio();
  // F14 · The home is in the server HTML, where no saved link is known: the server and the hydrating
  // client both show « Relier mon compte », then the client's answer. A linked visitor never sees it
  // flash: the boot script's data-u-linked hides it until then (app.css).
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const askLink = hydrated ? !connected : true;
  const woven = Boolean(story && storyboardMessages);
  // An explicit ?storyboard=0 / =1 on a studio page is kept for this browser, as on /storyboard.
  useEffect(() => { storyboardDansCePoste(); }, []);
  return <section
    className="u-entry u-barre-home u-home-bleed u-home-2027"
    data-studio-entry=""
    data-barre-home=""
    data-barre-v2=""
    data-outils-hub=""
    data-tous={tous ? "" : undefined}
    data-home-story={story && storyboardMessages ? "" : undefined}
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
      </> : gaming ? <GamingShelf /> : <ToolsPage category={category} />}
      {woven ? <section className="u-universes" data-universes="" aria-labelledby="u-universes-title">
        <p className="u-universes-kicker">{t("clair.uniKicker")}</p>
        <h2 id="u-universes-title" className="u-clair-title">{t("clair.universesTitle")}</h2>
        <p className="u-clair-lead">{t("clair.universesLead")}</p>
        <div className="u-home-board">
          <SectionSwitch />
        </div>
      </section> : null}
    </div>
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
