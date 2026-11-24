// The same rounding creditQuote uses for Eleven v4 and sound effects.
// 24.14 credits per 1 000 characters sent, tags included.
// 29.54 credits per minute of sound effect, billed by the second.

import { SFX_PER_MINUTE, VOICE_PER_THOUSAND } from "../montage/quotes.ts";

export const round2 = (value: number) => Math.round(value * 100) / 100;

export function devisCaracteres(chars: number): number {
  if (chars <= 0) return 0;
  return Math.max(0.01, round2(VOICE_PER_THOUSAND * chars / 1000));
}

export function devisSfx(seconds: number): number {
  const length = seconds === 10 ? 10 : 5;
  return round2(SFX_PER_MINUTE * length / 60);
}
