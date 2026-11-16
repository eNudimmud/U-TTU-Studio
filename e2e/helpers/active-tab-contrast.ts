import { expect, type Locator } from "@playwright/test";

function parseRgb(value: string): { r: number; g: number; b: number; a: number } {
  const m = value.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  if (!m) throw new Error(`unrecognized color: ${value}`);
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }) {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(a: string, b: string) {
  const l1 = relativeLuminance(parseRgb(a));
  const l2 = relativeLuminance(parseRgb(b));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Active filter tab: inverted pill, still readable while the pointer is on it. */
export async function expectReadableActiveTab(tab: Locator) {
  await expect(tab).toHaveAttribute("aria-pressed", "true");
  await tab.hover();
  await expect.poll(async () => {
    const { color, backgroundColor } = await tab.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, backgroundColor: style.backgroundColor };
    });
    if (parseRgb(backgroundColor).a < 0.95) return 0;
    return contrastRatio(color, backgroundColor);
  }, { timeout: 3_000 }).toBeGreaterThanOrEqual(4.5);
}
