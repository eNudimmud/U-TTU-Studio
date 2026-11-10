import type { ComponentType } from "react";
import type { AbstractIntlMessages } from "next-intl";
// Direct import, no build-time alias: on 2 Nov prod served the holding page on ?storyboard=sw
// while local webpack and Turbopack builds of the same commit mounted StoryWeave.
import * as StoryWeave from "@/components/storyweave/storyweave-app";
import { StoryboardHolding, type HoldCopy } from "./storyboard-holding";

type StoryWeaveProps = {
  id?: string | null;
  print?: boolean;
  initial?: { locale: string; messages: AbstractIntlMessages } | null;
};

/**
 * Public /storyboard and `?storyboard=sw` both mount here.
 * src/components/storyweave/storyweave-app.tsx mounts when it exports
 * StoryWeaveApp, StoryWeave, or a default component. If it exports none of them
 * (or sets STORYWEAVE_MOUNTED to false), the holding page shows.
 */
export function StoryWeaveSlot({ copy, id, print, initial = null, gate = "sw" }: {
  copy: HoldCopy;
  id: string | null;
  print: boolean;
  initial?: { locale: string; messages: AbstractIntlMessages } | null;
  gate?: "sw" | "open";
}) {
  const mod = StoryWeave as Record<string, unknown>;
  if (mod.STORYWEAVE_MOUNTED === false) return <StoryboardHolding copy={copy} gate="sw" />;
  const View = [mod.StoryWeaveApp, mod.StoryWeave, mod.default].find((item): item is ComponentType<StoryWeaveProps> => typeof item === "function");
  if (!View) return <StoryboardHolding copy={copy} gate="sw" />;
  return <div data-storyboard-gate={gate} data-storyweave="" style={{ minHeight: "100dvh" }}><View id={id} print={print} initial={initial} /></div>;
}
