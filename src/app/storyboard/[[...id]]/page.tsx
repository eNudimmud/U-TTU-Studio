import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { StoryboardApp } from "@/components/storyboard/storyboard-app";
import { holdCopy, StoryboardHolding } from "@/components/storyboard/storyboard-holding";
import { HoldingShell } from "@/components/storyboard/holding-shell";
import { StoryWeaveSlot } from "@/components/storyboard/storyweave-slot";
import { STORYBOARD_COOKIE, storyboardActif } from "@/lib/storyboard/drapeau";
import { loadStoryboardCatalog } from "@/lib/storyboard/catalogue";
import { storyboardU11Actif } from "@/lib/storyboard/u11";
import { requestLocale } from "@/lib/i18n/server";
import { storyboardHeld, storyboardMount } from "../closed";

// /storyboard, /storyboard/<id>, /storyboard/<id>/print.
// STORYBOARD_CLOSED in ../closed.ts is the public gate. While it is false, /storyboard is StoryWeave.
// Flip that one constant to true to show the holding page again. The old board answers only
// ?storyboard=legacy. `?storyboard=sw` is StoryWeave in both states.
// `?storyboard=0` (or its cookie) still answers 404. Nothing here deletes or migrates a board.

const STORYBOARD_DESCRIPTION = "Tell the story. Uttu writes a storyboard you can watch. Nothing is filmed until you approve.";
const SW_TITLE = "StoryWeave Alpha · U*TTU Studio";
const HOLDING_DESCRIPTION = "StoryWeave Alpha is coming. Boards you already made stay where they are. Nothing is deleted or migrated.";
const SW_DESCRIPTION = "Talk with Uttu, shape the board, and keep picture, voice, music and text on one timeline. Nothing is posted publicly.";

function askedStoryboard(search: Record<string, string | string[] | undefined>): string | undefined {
  const value = search.storyboard;
  return Array.isArray(value) ? value[0] : value;
}

function holdingMeta(): Metadata {
  return {
    title: SW_TITLE,
    description: HOLDING_DESCRIPTION,
    robots: { index: false, follow: false },
    openGraph: { title: SW_TITLE, description: HOLDING_DESCRIPTION },
    twitter: { title: SW_TITLE, description: HOLDING_DESCRIPTION },
  };
}

const OPEN_META: Metadata = {
  title: "Storyboard · U*TTU Studio",
  description: STORYBOARD_DESCRIPTION,
  robots: { index: false, follow: false },
  openGraph: { title: "Storyboard · U*TTU Studio", description: STORYBOARD_DESCRIPTION },
  twitter: { title: "Storyboard · U*TTU Studio", description: STORYBOARD_DESCRIPTION },
};

function storyweaveMeta(): Metadata {
  return {
    title: SW_TITLE,
    description: SW_DESCRIPTION,
    robots: { index: false, follow: false },
    openGraph: { title: SW_TITLE, description: SW_DESCRIPTION },
    twitter: { title: SW_TITLE, description: SW_DESCRIPTION },
  };
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const asked = askedStoryboard(await searchParams);
  const mount = storyboardMount(asked);
  if (mount === "storyweave") return storyweaveMeta();
  return mount === "holding" ? holdingMeta() : OPEN_META;
}

export async function generateViewport({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Viewport> {
  const asked = askedStoryboard(await searchParams);
  if (storyboardMount(asked) !== "legacy" || storyboardHeld(asked)) return { colorScheme: "dark", themeColor: "#0f0f11" };
  const u11 = storyboardU11Actif(asked ? `?storyboard=${encodeURIComponent(asked)}` : "", null);
  return u11 ? { colorScheme: "dark", themeColor: "#0f0f11" } : { colorScheme: "light", themeColor: "#f7f4ee" };
}

export default async function StoryboardPage({ params, searchParams }: {
  params: Promise<{ id?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id = [] }, search, jar] = await Promise.all([params, searchParams, cookies()]);
  const asked = askedStoryboard(search);
  const query = asked ? `?storyboard=${encodeURIComponent(asked)}` : "";
  const [board = null, mode = null] = id;
  if (id.length > 2 || (mode !== null && mode !== "print") || (board !== null && !/^[a-z0-9-]{1,80}$/.test(board))) notFound();
  const locale = await requestLocale();
  const messages = await loadStoryboardCatalog(locale);
  const mount = storyboardMount(asked);
  const catalog = { locale, messages };
  // `?storyboard=sw` is always StoryWeave. A previous `?storyboard=0` cookie does not close it.
  if (asked === "sw") return <StoryWeaveSlot copy={holdCopy(messages)} id={board} print={mode === "print"} initial={catalog} gate="sw" />;
  if (!storyboardActif(query, jar.get(STORYBOARD_COOKIE)?.value)) notFound();
  if (mount === "holding") return <HoldingShell><StoryboardHolding copy={holdCopy(messages)} gate="closed" /></HoldingShell>;
  // Gate open: /storyboard is StoryWeave. The old board only on ?storyboard=legacy.
  if (mount === "storyweave") return <StoryWeaveSlot copy={holdCopy(messages)} id={board} print={mode === "print"} initial={catalog} gate="open" />;
  return <StoryboardApp id={board} print={mode === "print"} u11={storyboardU11Actif(query, null)} initial={{ locale, messages }} />;
}
