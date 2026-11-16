"use client";

// The picture on a tool card: the house thumbnail (640x400 + @2x) with its silent loop when it has one,
// or the family glyph. Shared by the catalogue cards and the imported job cards.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { intentDe, type Famille } from "@/lib/outils/catalogue";
import { vignette, vignette2x, vignetteAnimee } from "@/lib/outils/vignettes";
import { assetPath } from "@/lib/site";
import { THUMB_SIZES } from "@/lib/studio-hero";
import { FamilyIcon } from "./studio-nav";

/** The thumbnail of a card: a real house render, or a quiet wave for sound. */
// One observer for every animated card: a loop plays only while its card is on screen.
let loopObserver: IntersectionObserver | null = null;
function observeLoop(video: HTMLVideoElement): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  loopObserver ??= new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) { if (v.preload !== "auto") v.preload = "auto"; v.play().catch(() => {}); }
      else v.pause();
    }
  }, { rootMargin: "120px 0px", threshold: 0.25 });
  loopObserver.observe(video);
  return () => { loopObserver?.unobserve(video); video.pause(); };
}

/** One listener for every card. Reduced motion keeps the still poster. */
const motionListeners = new Set<() => void>();
let motionQuery: MediaQueryList | null = null;
function subscribeMotion(onChange: () => void) {
  motionListeners.add(onChange);
  if (!motionQuery) {
    motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.addEventListener("change", () => { for (const listener of motionListeners) listener(); });
  }
  return () => { motionListeners.delete(onChange); };
}
function useMotionOk(): boolean {
  return useSyncExternalStore(subscribeMotion, () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
}

function CardLoop({ webm, mp4, poster }: { webm: string; mp4: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => (ref.current ? observeLoop(ref.current) : undefined), []);
  return <video ref={ref} className="u-outil-loop" data-on={on ? "" : undefined} muted loop playsInline preload="none"
    poster={poster} width={640} height={400} disablePictureInPicture onPlaying={() => setOn(true)}>
    <source src={webm} type="video/webm" />
    <source src={mp4} type="video/mp4" />
  </video>;
}

/* The ~45 card pictures (≈ 2 MB) are fetched once the page has loaded, like the home's later hero slides:
 * they never share the first paint's bandwidth with the entry picture. Same box, same pictures. */
const onLoad = (done: () => void) => {
  if (document.readyState === "complete") return () => {};
  window.addEventListener("load", done, { once: true });
  return () => window.removeEventListener("load", done);
};
const useAfterLoad = () => useSyncExternalStore(onLoad, () => document.readyState === "complete", () => false);

/** Home bands share the card rule: the picture waits until the page has loaded, so it is not in the first HTML. */
export function BandStill({ src }: { src: string }) {
  const loaded = useAfterLoad();
  return <img src={loaded ? assetPath(src) : undefined} alt="" width={640} height={400} />;
}

export function CardThumb({ id, fam }: { id: string; fam: Famille | "reperage" }) {
  const key = intentDe(id);
  const src = vignette(key), src2x = vignette2x(key), loop = vignetteAnimee(key);
  const motion = useMotionOk();
  const loaded = useAfterLoad();
  return <span className="u-outil-thumb" aria-hidden="true">
    {src ? <img src={loaded ? assetPath(src) : undefined} srcSet={loaded && src2x ? `${assetPath(src)} 640w, ${assetPath(src2x)} 1280w` : undefined} sizes={src2x ? THUMB_SIZES : undefined} alt="" width={640} height={400} loading="lazy" decoding="async" /> : <span className="u-outil-glyph"><FamilyIcon fam={fam} /></span>}
    {src && loop && motion && loaded ? <CardLoop webm={assetPath(loop.webm)} mp4={assetPath(loop.mp4)} poster={assetPath(src)} /> : null}
  </span>;
}

