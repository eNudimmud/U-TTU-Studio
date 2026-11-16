"use client";

// The studio Story tab's compact door to /storyboard. The board itself is unchanged
// and only mounts on that route (or `?storyboard=sw` / `?storyboard=legacy`).
// `?storyboard=0` hides the door in this browser and loads no catalog.

import { NextIntlClientProvider, useMessages, type AbstractIntlMessages } from "next-intl";
import { useEffect, useState } from "react";
import { useI18n, useLocaleSwitch } from "@/components/i18n/provider";
import { htmlLang } from "@/lib/i18n/config";
import { STORYBOARD_CLOSED, storyweaveHref } from "@/app/storyboard/closed";
import { loadStoryboardCatalog } from "@/lib/storyboard/catalogue";
import { storyboardDansCePoste } from "@/lib/storyboard/drapeau";
import { assetPath } from "@/lib/site";

function Door() {
  const { t } = useI18n();
  return <p className="u-entry-link" data-storyboard-entry="" data-storyboard-soon={STORYBOARD_CLOSED ? "" : undefined}>
    <span><strong>{t("storyboard.entry.title")}{STORYBOARD_CLOSED ? <em data-storyboard-soon="">{t("storyboard.entry.soon")}</em> : <em data-sw-alpha="">{t("storyweave.alpha")}</em>}</strong> · {t(STORYBOARD_CLOSED ? "storyboard.entry.soonLead" : "storyboard.entry.lead")}</span>
    <a className="u-primary" href={assetPath(storyweaveHref())}>{t(STORYBOARD_CLOSED ? "storyboard.entry.soonOpen" : "storyboard.entry.open")}</a>
  </p>;
}

/** `messages` is the storyboard catalog from the server, so the door is in the first HTML. */
export function StoryboardEntry({ messages = null }: { messages?: AbstractIntlMessages | null }) {
  const { locale } = useLocaleSwitch();
  const base = useMessages();
  const [extra, setExtra] = useState<AbstractIntlMessages | null>(messages);
  useEffect(() => {
    if (extra || !storyboardDansCePoste()) return;
    let gone = false;
    void loadStoryboardCatalog(locale).then(next => { if (!gone) setExtra(next); });
    return () => { gone = true; };
  }, [locale, extra]);
  if (!extra) return null;
  return <NextIntlClientProvider locale={htmlLang(locale)} messages={{ ...base, ...extra }} timeZone="Europe/Zurich"><Door /></NextIntlClientProvider>;
}
