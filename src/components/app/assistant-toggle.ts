"use client";
import { useLayoutEffect, useState } from 'react';

// The Uttu panel's open state, apart from the panel itself, so the top bar and every « Ask Uttu »
// button can open it before its code has loaded (assistant-lazy.tsx loads the panel).
export const ASSISTANT_KEY = 'u-ttu-assistant';
/** A click can land before the panel has subscribed. That one answer is kept until it does. */
let missedOpen: boolean | null = null;
let assistantListening = false;
type AssistantWindow = Window & { __uAssistant?: boolean };
export function toggleAssistant(force?: boolean) {
  let next = force ?? true;
  try { next = force ?? window.localStorage.getItem(ASSISTANT_KEY) !== '1'; window.localStorage.setItem(ASSISTANT_KEY, next ? '1' : '0'); } catch {}
  if (!assistantListening) missedOpen = next;
  (window as AssistantWindow).__uAssistant = next;
  window.dispatchEvent(new CustomEvent(ASSISTANT_KEY, { detail: next }));
}
export function useAssistantOpen(): boolean {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    // Closed on every arrival. ?uttu=1 still opens it once. A previous visit does not leave it covering the work.
    // Layout, not a passive effect: the face is clickable as soon as it is painted, and this has to be listening already.
    assistantListening = true;
    const early = missedOpen !== null ? missedOpen : (window as AssistantWindow).__uAssistant === true;
    missedOpen = null;
    if (early) setOpen(true);
    const sync = (event: Event) => setOpen(Boolean((event as CustomEvent<boolean>).detail));
    window.addEventListener(ASSISTANT_KEY, sync);
    return () => { assistantListening = false; window.removeEventListener(ASSISTANT_KEY, sync); };
  }, []);
  return open;
}
