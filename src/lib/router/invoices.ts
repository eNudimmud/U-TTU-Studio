// The last five Router invoices for one setting. The billed figure is
// X-Comfy-Credits-Used. A shared key makes a balance delta unreadable, so it is never stored here.

import type { CostRecord } from "../credits.ts";

export const INVOICE_KEY = "u-ttu-router-invoices";
export const INVOICE_KEEP = 5;

/** Keep the five newest bills of this setting. Older ones leave the calibration. */
export function rememberInvoice(records: readonly CostRecord[], next: CostRecord): CostRecord[] {
  const others = records.filter(item => item.profile !== next.profile);
  const same = [...records.filter(item => item.profile === next.profile && item.at !== next.at), next]
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-INVOICE_KEEP);
  return [...others, ...same].sort((a, b) => a.profile.localeCompare(b.profile) || a.at.localeCompare(b.at));
}

function one(row: unknown): CostRecord | null {
  if (!row || typeof row !== "object") return null;
  const item = row as Record<string, unknown>;
  const profile = typeof item.profile === "string" ? item.profile : "";
  const at = typeof item.at === "string" ? item.at : "";
  if (!profile || !at) return null;
  const credits = typeof item.credits === "number" && item.credits >= 0 ? item.credits : null;
  const shown = typeof item.shown === "number" && item.shown > 0 ? item.shown : undefined;
  const displayed = typeof item.displayed === "number" && item.displayed > 0 ? item.displayed : undefined;
  const model = typeof item.model === "string" ? item.model : undefined;
  return { profile, credits, gpuSeconds: null, at, shown, displayed, model };
}

export function loadInvoices(storage: { getItem(key: string): string | null } | null): CostRecord[] {
  if (!storage) return [];
  try {
    const data = JSON.parse(storage.getItem(INVOICE_KEY) ?? "null");
    if (!Array.isArray(data)) return [];
    return data.flatMap(row => {
      const record = one(row);
      return record ? [record] : [];
    });
  } catch {
    return [];
  }
}

export function saveInvoices(storage: { setItem(key: string, value: string): void } | null, records: readonly CostRecord[]): void {
  storage?.setItem(INVOICE_KEY, JSON.stringify(records));
}
