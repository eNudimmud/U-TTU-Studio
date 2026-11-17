"use client";

import { useEffect } from "react";
import { assetPath } from "@/lib/site";
import { retiredHref } from "@/lib/studio-retired";

/** Old bookmark hashes lived on `/`. A pipeline step opens its Tools address; #creer opens Tools. */
export function LegacyStudioHash() {
  useEffect(() => {
    const go = () => {
      const hash = window.location.hash;
      if (!hash || hash === "#") return;
      let raw = "";
      try { raw = decodeURIComponent(hash.replace(/^#/, "").split(/[?&]/)[0]).trim().toLowerCase(); } catch { return; }
      if (raw === "compte") { window.location.replace(assetPath("/studio")); return; }
      if (raw === "creer" || raw === "créer") { window.location.replace(assetPath("/studio#outils")); return; }
      const moved = retiredHref(hash, "");
      if (moved) window.location.replace(assetPath(moved.startsWith("/") ? moved : `/studio${moved}`));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}
