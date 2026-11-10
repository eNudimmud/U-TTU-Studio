// The free guide is a browser video. Filming it is the existing prise-previs graph,
// and that spend stays behind a real quote plus an explicit confirmation.

import { spendAllowed } from "../creation/quotes.ts";
import { PREVIS_SECONDS } from "../render/video-gestes.ts";
import { gesteParId } from "../workflows/registre.ts";

export function previsQuote(): { credits: number; high: number; seconds: number } | null {
  const row = gesteParId("prise-previs");
  if (!row || row.credits === null || row.high === null) return null;
  return { credits: row.credits, high: row.high, seconds: PREVIS_SECONDS };
}

/** No image, no guide, or no confirmation: do not call Comfy. */
export function previsReady(input: { image: boolean; video: boolean; confirmed: boolean }): { ok: true } | { ok: false; reason: "files" | "confirm" } {
  if (!input.image || !input.video) return { ok: false, reason: "files" };
  const quote = previsQuote();
  if (!spendAllowed(quote?.credits, input.confirmed)) return { ok: false, reason: "confirm" };
  return { ok: true };
}
