import { sourceRatio } from "./edit.ts";
import { models, type ModelId, type Profile } from "./index.ts";

export const scenarios = {
  cinema: ["flux31", "banana", "seedance", "happywan", "h3"],
  anime: ["seedream", "animagine", "kling3", "kling4", "kling45", "pixverse", "seedance", "h3"],
  "3d": ["meshy", "tripo", "hunyuan", "trellis"],
} as const satisfies Record<string, readonly ModelId[]>;

export type Scenario = keyof typeof scenarios;

export function shortlist(scenario: Scenario, localOnly = false): Profile[] {
  return scenarios[scenario].map(id => models[id]).filter(card => !localOnly || card.access === "Local");
}

export function selection(scenario: Scenario, id: string): Profile | undefined {
  return shortlist(scenario).find(card => card.id === id);
}

export function estimate(card: Profile, values: Record<string, string>, editing = false) {
  if (editing && (!card.adapter?.edit || values.aspect_ratio !== sourceRatio)) return;
  if (!card.adapter || Object.keys(values).length !== card.adapter.controls.length) return;
  let usdMills: number | undefined;
  for (const control of card.adapter.controls) {
    if (editing && control.key === "aspect_ratio") continue;
    const option = control.options.find(o => o.value === values[control.key]);
    if (!option) return;
    if (option.usdMills !== undefined) usdMills = option.usdMills;
  }
  return usdMills;
}
