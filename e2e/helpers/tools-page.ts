import { expect, type Page } from "@playwright/test";
import { intentDe } from "../../src/lib/outils/catalogue";
import { TASKS, type Task } from "../../src/lib/outils/tasks";

/** The option a card is listed under: a catalogue variant is listed under its intent. */
export const optionOf = (card: string) => intentDe(card);

/** The Tools card that offers `card` (a catalogue tool, an imported job, scouting or montage) as a model. */
export function taskWith(card: string): Task {
  const task = TASKS.find(item => item.options.some(option => option.card === optionOf(card)));
  if (!task) throw new Error(`no Tools card offers ${card}`);
  return task;
}

/** The row of the card that offers `card`, found the way a visitor does: by searching its name. */
export async function findTask(page: Page, card: string) {
  const task = taskWith(card);
  await page.locator("[data-tools-search]").fill(task.title.en);
  const row = page.locator(`[data-task="${task.id}"]`);
  await expect(row).toBeVisible();
  return row;
}

/** From the Tools page: search the card, open its sheet, pick the model and open the tool. */
export async function openTool(page: Page, card: string) {
  await (await findTask(page, card)).click();
  await page.locator(`[data-task-option="${optionOf(card)}"]`).click();
  await page.locator("[data-task-go]").click();
}
