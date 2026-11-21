"use client";

import type { ReactNode } from "react";
import { LazyAssistantPanel } from "@/components/app/assistant-lazy";
import { ConnectSheet, CreditSheet } from "@/components/app/studio-frames";
import { StudioProvider, useStudio } from "@/components/app/studio-session";
import { useUniverse } from "../app/universe";
import { TopBar } from "@/components/app/top-bar";
import "@/components/app/app.css";

/** The closed storyboard uses the same studio bars as /studio and /look. */
export function HoldingShell({ children }: { children: ReactNode }) {
  return <StudioProvider><HoldingFrame>{children}</HoldingFrame></StudioProvider>;
}

function HoldingFrame({ children }: { children: ReactNode }) {
  const { sheet } = useStudio();
  // Same holding page in both universes; Anime only swaps the studio material and accent.
  const universe = useUniverse().active;
  return <div className="u-app" data-studio="storyboard" data-universe={universe}>
    <TopBar place="storyboard" />
    {children}
    <LazyAssistantPanel />
    {sheet === "credits" && <CreditSheet />}
    {sheet === "connect" && <ConnectSheet />}
  </div>;
}
