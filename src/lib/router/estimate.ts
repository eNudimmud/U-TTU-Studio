/** Credits from a Router submit body. `estimate.credits`, else cents × 2.11, else USD × 211. */
export function estimateCredits(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as { estimate?: { credits?: unknown; amount?: unknown; max_amount_cents?: unknown } };
  const credits = Number(row.estimate?.credits);
  if (Number.isFinite(credits) && credits >= 0) return Math.round(credits * 100) / 100;
  const cents = Number(row.estimate?.max_amount_cents);
  if (Number.isFinite(cents) && cents >= 0) return Math.round(cents * 2.11 * 100) / 100;
  const usd = Number(row.estimate?.amount);
  if (Number.isFinite(usd) && usd >= 0) return Math.round(usd * 211 * 100) / 100;
  return null;
}
