// One payer: the adherent's own Comfy Cloud account. The studio reads the
// balance that will be charged, and quotes a take's cost only once a take with
// the same settings has been measured from two real balance readings.

import { COMFY_CLOUD } from "./comfy-stack.ts";

export const CREDITS_PER_USD = COMFY_CLOUD.creditsPerUsd;

/** Comfy reports balances in US cents even where the field says micros. */
export const centsToCredits = (cents: number) => Math.round((cents * CREDITS_PER_USD) / 100);

const CREDIT_LOCALE: Record<string, string> = { en: "en-US", fr: "fr-CH", de: "de-DE", es: "es-ES" };
let creditLocale = "en-US";

/** Group credit amounts with the studio language. English is the default. */
export function setCreditLocale(locale: string): void {
  creditLocale = CREDIT_LOCALE[locale] ?? (locale || "en-US");
}

export function formatCredits(value: number, locale?: string): string {
  const tag = locale ? (CREDIT_LOCALE[locale] ?? locale) : creditLocale;
  return new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }).format(Math.round(value));
}

/** Whether « credit » is singular for this figure: French below 2 (« 1,5 crédit »), English, German and Spanish for exactly 1. The rule ICU `plural` applies in the messages. */
export function creditIsSingular(value: number, locale?: string): boolean {
  const tag = locale ? (CREDIT_LOCALE[locale] ?? locale) : creditLocale;
  return new Intl.PluralRules(tag).select(value) === "one";
}

/**
 * The number a shown figure reads as (« 1,5 », « 1.5 », « 1’234 », « 2.345 », « −3 »), so the
 * messages' `{xCount, plural, …}` agree with the figure on screen. No studio formatter writes three
 * decimals, so a separator followed by exactly three digits is a thousands separator.
 */
function creditCount(shown: string | number): number {
  if (typeof shown === "number") return shown;
  const text = shown.replace(/\u2212/g, "-").replace(/[^\d.,-]/g, "");
  const parts = text.split(/[.,]/);
  const last = parts.length > 1 ? parts[parts.length - 1] : null;
  const decimals = last !== null && last.length !== 3 ? last : "";
  const whole = (decimals ? parts.slice(0, -1) : parts).join("");
  const value = Number(`${whole}${decimals ? `.${decimals}` : ""}`);
  return Number.isFinite(value) ? value : 0;
}

/** Message arguments plus `<name>Count` for each named figure: the plural selector of « crédit(s) ». */
export function withCreditCounts<T extends Record<string, string | number>>(args: T, ...names: (keyof T & string)[]): T & Record<`${string}Count`, number> {
  return { ...args, ...Object.fromEntries(names.map(name => [`${name}Count`, creditCount(args[name])])) } as T & Record<`${string}Count`, number>;
}

/** Quote figure with up to two decimals: 0.57 stays 0.57, 9 stays 9. */
export function formatEstimate(value: number, locale?: string): string {
  const tag = locale ? (CREDIT_LOCALE[locale] ?? locale) : creditLocale;
  return new Intl.NumberFormat(tag, { maximumFractionDigits: 2 }).format(value);
}

/** Comfy Cloud bills rtx_pro_6000 at $0.001295 a GPU second (≈ 0.2732 credit), the rate of every billed measure. */
export const BILLED_CREDITS_PER_GPU_SECOND = 0.001295 * CREDITS_PER_USD;

/**
 * When the balance cannot show a job's cost (it has not moved yet, or it rose with a top-up or the
 * monthly grant), its compute time times the billed rate still gives a figure. Shown as « ≈ … estimés ».
 */
export function gpuTimeCredits(gpuSeconds: number | null): number | null {
  return typeof gpuSeconds === "number" && Number.isFinite(gpuSeconds) && gpuSeconds > 0 ? Math.ceil(gpuSeconds * BILLED_CREDITS_PER_GPU_SECOND) : null;
}

export interface Balance {
  credits: number;
  readAt: number;
}

/** What one finished take cost, as the vault keeps it. */
export interface CostRecord {
  profile: string;
  /** Billed credits. For a Router job this is X-Comfy-Credits-Used, never a balance delta. */
  credits: number | null;
  gpuSeconds: number | null;
  at: string;
  /** Precise estimate the screen was built from, before it was rounded up. */
  shown?: number;
  /** The integer the screen printed. */
  displayed?: number;
  model?: string;
}

export type CostClaim =
  | { state: "uncalibrated" }
  | { state: "measured"; credits: number; at: string; runs: number };

/** The highest of the last three measured takes at this setting, or no claim at all. */
export function costClaim(profile: string, records: readonly CostRecord[]): CostClaim {
  const measured = records
    .filter(record => record.profile === profile && typeof record.credits === "number" && record.credits >= 0)
    .sort((a, b) => a.at.localeCompare(b.at));
  if (measured.length === 0) return { state: "uncalibrated" };
  const recent = measured.slice(-3);
  return {
    state: "measured",
    credits: Math.max(...recent.map(record => record.credits as number)),
    at: measured[measured.length - 1].at,
    runs: measured.length,
  };
}

export type RunGate = { allowed: boolean; tone: "ok" | "warn" | "block"; line: string };

const dayFormat = () => new Intl.DateTimeFormat(creditLocale, { day: "numeric", month: "short" });

/** What a measured claim stands on, in the words the studio shows. */
export function claimBasis(claim: Extract<CostClaim, { state: "measured" }>): string {
  return claim.runs > 1 ? `la plus chère de tes ${Math.min(claim.runs, 3)} dernières prises à ce réglage` : `ta prise du ${dayFormat().format(new Date(claim.at))} à ce réglage`;
}

export function runGate(balance: Balance | null, claim: CostClaim): RunGate {
  if (!balance) return { allowed: false, tone: "block", line: "Solde illisible. Rien ne part sans lire le compte qui paiera." };
  if (balance.credits <= 0) return { allowed: false, tone: "block", line: "Solde vide sur ton compte de rendu." };
  if (claim.state === "uncalibrated") {
    return { allowed: false, tone: "block", line: "Devis absent. Le total de cette prise n’est pas un nombre. Rien ne part." };
  }
  const basis = claimBasis(claim);
  if (balance.credits < claim.credits) {
    return {
      allowed: false,
      tone: "block",
      line: `Solde trop bas : ${formatCredits(balance.credits)} crédits. Il en faut environ ${formatCredits(claim.credits)}, mesuré sur ${basis}.`,
    };
  }
  return { allowed: true, tone: "ok", line: `Environ ${formatCredits(claim.credits)} crédits, mesuré sur ${basis}.` };
}

/** Two real readings around a take. A top-up in between makes it unreadable. */
export function measuredCost(before: number | null, after: number | null): number | null {
  if (before === null || after === null) return null;
  const spent = before - after;
  return spent >= 0 ? spent : null;
}
