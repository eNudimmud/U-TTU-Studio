"use client";

import { useEffect } from "react";

/** The phone's fixed create bar (Cast, Set) covers the end of the page. Its real reach from the
 *  bottom of the window goes into --u-create-reserve, so the page can scroll every field above it. */
export function useCreateBarReserve() {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let watched: Element | null = null;
    const sizes = new ResizeObserver(() => schedule());
    const measure = () => {
      const bar = [...document.querySelectorAll<HTMLElement>(".u-desk .u-create-bar")]
        .find(node => getComputedStyle(node).position === "fixed" && node.getBoundingClientRect().height > 0) ?? null;
      if (bar !== watched) {
        if (watched) sizes.unobserve(watched);
        if (bar) sizes.observe(bar);
        watched = bar;
      }
      const reserve = bar ? Math.max(0, Math.round(window.innerHeight - bar.getBoundingClientRect().top)) : 0;
      if (reserve > 0) root.style.setProperty("--u-create-reserve", `${reserve}px`);
      else root.style.removeProperty("--u-create-reserve");
    };
    const schedule = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      changes.disconnect();
      sizes.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      root.style.removeProperty("--u-create-reserve");
    };
  }, []);
}
