"use client";

// Mounted by the storyboard route for public /storyboard and for ?storyboard=sw (StoryWeaveSlot).

import type { AbstractIntlMessages } from "next-intl";
import { StoryboardApp } from "@/components/storyboard/storyboard-app";

export function StoryWeaveApp({ id = null, print = false, initial = null }: {
  id?: string | null;
  print?: boolean;
  initial?: { locale: string; messages: AbstractIntlMessages } | null;
}) {
  return <StoryboardApp id={id ?? null} print={print} sw initial={initial} />;
}
