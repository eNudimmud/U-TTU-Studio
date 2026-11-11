"use client";

// The universe stays on this page. Choosing it writes the project look when a
// project is already open, and never creates a project on its own.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { lookAnime } from "@/lib/look/model";
import { useI18n } from "@/components/i18n/provider";
import {
  bindUniverseAuth, cancelUniverseCheck, noteUniverse, pendingUniverseId, readUniverseGate,
  runUniverseCheck, serverUniverseGate, subscribeUniverseGate,
} from "@/lib/render/cloud-subscription";
import { UniverseCheckWait } from "./universe-closed";
import { useStudio } from "./studio-session";

export type Universe = "cinema" | "anime";

let asked: Universe | null = null;
let entryRequest = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function readUniverseParam(): Universe | null {
  const value = new URLSearchParams(window.location.search).get("u");
  return value === "anime" || value === "cinema" ? value : null;
}

export function publishUniverse(next: Universe | null) {
  if (asked === next) return;
  asked = next;
  emit();
}

function dropUniverseParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("u")) return;
  url.searchParams.delete("u");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Cinema and Anime open only after a free subscription check.
 * Subscribed: the address gains `u`. Otherwise the universe stays shut and the closed screen is up.
 */
export async function enterUniverse(next: Universe) {
  const request = ++entryRequest;
  noteUniverse(next);
  const result = await runUniverseCheck((input, init) => globalThis.fetch(input, init));
  if (request !== entryRequest) return;
  if (result === "subscribed") {
    chooseUniverse(next);
    return;
  }
  publishUniverse(null);
  dropUniverseParam();
}

/** Leaves the closed screen for the tools. Does not open Cinema or Anime. */
export function leaveClosedUniverse() {
  entryRequest += 1;
  cancelUniverseCheck();
  publishUniverse(null);
  const url = new URL(window.location.href);
  url.searchParams.delete("u");
  url.hash = "";
  window.history.pushState(null, "", `${url.pathname}${url.search}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function retryClosedUniverse() {
  return enterUniverse(pendingUniverseId());
}

export function useUniverseGate() {
  return useSyncExternalStore(subscribeUniverseGate, readUniverseGate, serverUniverseGate);
}

/** Remember the universe on the current address. A hash also moves to that step. */
export function chooseUniverse(next: Universe, hash?: string) {
  publishUniverse(next);
  const url = new URL(window.location.href);
  url.searchParams.set("u", next);
  if (hash) url.hash = hash;
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (hash) {
    window.history.pushState(window.history.state, "", nextUrl);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else window.history.replaceState(window.history.state, "", nextUrl);
}

/** Gold border only after a real choice. A project already on Anime stays pressed. Cinema is not selected by default. */
export function universeChosen(id: Universe, picked: Universe | null, active: Universe): boolean {
  if (picked === id) return true;
  return picked === null && id === "anime" && active === "anime";
}

export function useUniverse() {
  const askedNow = useSyncExternalStore(subscribe, () => asked, () => null);
  const { studio, animeLook } = useStudio();
  const active: Universe = askedNow ?? (animeLook?.kind === "anime25d" ? "anime" : "cinema");
  return { active, picked: askedNow, project: studio.project ?? null };
}

/** Applies `?u=` to the open project, after the subscription check. An address without a project only shows the choice. */
export function UniverseSync() {
  const { ready, studio, animeLook, confirmLook, agentAuth } = useStudio();
  const askedNow = useSyncExternalStore(subscribe, () => asked, () => null);
  const auth = useRef(agentAuth);
  auth.current = agentAuth;
  useEffect(() => { bindUniverseAuth(() => auth.current()); }, []);
  useEffect(() => {
    const apply = () => {
      const next = readUniverseParam();
      if (!next) return;
      void enterUniverse(next);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);
  useEffect(() => {
    if (!ready || !askedNow || !studio.project) return;
    const isAnime = animeLook?.kind === "anime25d";
    if (askedNow === "anime" && !isAnime) void confirmLook(lookAnime());
    if (askedNow === "cinema" && isAnime) void confirmLook(null);
  }, [ready, askedNow, studio.project, animeLook, confirmLook]);
  return null;
}

export function UniverseSwitch() {
  const { t } = useI18n();
  const { active, picked } = useUniverse();
  const gate = useUniverseGate();
  return <div className="u-universe" role="group" aria-label={t("shell.universe")} data-universe={active} aria-busy={gate.slow || undefined}>
    {(["cinema", "anime"] as const).map(id => <button
      key={id}
      type="button"
      className="u-shell-btn"
      data-universe-pick={id}
      aria-pressed={universeChosen(id, picked, active)}
      onClick={() => void enterUniverse(id)}
    >{t(id === "cinema" ? "shell.cinema" : "shell.anime")}</button>)}
    {gate.slow && !gate.held && <UniverseCheckWait />}
  </div>;
}
