import { expect, type Page } from "@playwright/test";

/** Imports one file from My studio (« Importer »): the same vault and project as the retired CAST import. */
export async function importOnMyStudio(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto("/mon-studio");
  const input = page.locator('label[aria-label="Importer"] input[type=file]').first();
  await expect(input).toBeAttached();
  await input.setInputFiles(file);
  const stem = file.name.replace(/\.[^.]+$/, "");
  await expect(page.locator(".u-asset-grid article").filter({ hasText: stem })).toHaveCount(1, { timeout: 15_000 });
}
