"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ASSISTANT_KEY } from "./assistant-toggle";

const Panel = dynamic(() => import("./assistant-panel").then(m => m.AssistantPanel), { ssr: false });

type IdleWindow = Window & { __uAssistant?: boolean };

/** The Uttu panel's code (about 60 KB) waits until the page has loaded and gone idle, or until
 *  someone opens Uttu, so it is not part of the first screen's download. */
export function LazyAssistantPanel() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if ((window as IdleWindow).__uAssistant) { setReady(true); return; }
    let idle = 0;
    const go = () => setReady(true);
    const whenIdle = () => { idle = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 2000 }) : window.setTimeout(go, 200); };
    window.addEventListener(ASSISTANT_KEY, go);
    if (document.readyState === "complete") whenIdle(); else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      window.removeEventListener(ASSISTANT_KEY, go);
      window.removeEventListener("load", whenIdle);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else window.clearTimeout(idle);
    };
  }, []);
  return ready ? <Panel /> : null;
}
