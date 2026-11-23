// Atelier d'import, B9: what is going away, and the default-model rule.
// Alerts go on JD's Monday sheet; a « retirer » or « remplacer » PR follows only after his choice.

import type { WorkflowManifest } from "./schema.ts";
import type { UpstreamDiff } from "./upstream.ts";

/** Shutdowns published by providers, checked by hand at the source. */
export const KNOWN_SHUTDOWNS: readonly { model: string; date: string; replacement: string; source: string }[] = [
  { model: "openai/gpt-5-nano", date: "2026-12-11", replacement: "openai/gpt-6-luna", source: "https://developers.openai.com/api/docs/deprecations (lu le 22.11.2026)" },
];

export interface Alert {
  kind: "template retiré" | "template modifié" | "modèle Router retiré" | "arrêt annoncé";
  /** What in the studio is concerned: workflow id, Router model of a tool, or the agent. */
  target: string;
  detail: string;
}

/**
 * Alerts for one B1 diff: an imported template removed from the index (its card must go or be
 * replaced), an imported template whose file changed (refresh its graph), a Router model the
 * studio uses that left the Router list, and a published shutdown date for a model in use.
 */
export function retirementAlerts(diff: UpstreamDiff, workflows: readonly Pick<WorkflowManifest, "id" | "template">[], routerModels: readonly string[], today: string): Alert[] {
  const byTemplate = new Map(workflows.map(item => [item.template, item.id]));
  const removedRouter = new Set(diff.router.removed.map(item => item.id));
  return [
    ...diff.templates.removed.flatMap(item => byTemplate.has(item.name) ? [{ kind: "template retiré" as const, target: byTemplate.get(item.name)!, detail: `${item.name} n'est plus dans l'index Comfy : retirer la carte ou la remplacer` }] : []),
    ...diff.templates.changed.flatMap(change => byTemplate.has(change.name) && change.fields.includes("fileSha") ? [{ kind: "template modifié" as const, target: byTemplate.get(change.name)!, detail: `${change.name} a changé chez Comfy : reconvertir le graphe et relancer les tests` }] : []),
    ...routerModels.filter(model => removedRouter.has(model)).map(model => ({ kind: "modèle Router retiré" as const, target: model, detail: `${model} n'est plus dans la liste Router : l'outil qui l'utilise va échouer` })),
    ...KNOWN_SHUTDOWNS.filter(item => routerModels.includes(item.model)).map(item => ({ kind: "arrêt annoncé" as const, target: item.model, detail: `arrêt le ${item.date}${item.date <= today ? " (passé)" : ""}, remplaçant ${item.replacement} — ${item.source}` })),
  ];
}

export function alertsMarkdown(alerts: readonly Alert[]): string {
  if (!alerts.length) return "## Retraits et arrêts\n\nAucune alerte.\n";
  return ["## Retraits et arrêts", "", ...alerts.map(alert => `- **${alert.kind}** — \`${alert.target}\` : ${alert.detail}`), ""].join("\n");
}

/**
 * The default model of a card is its first option: the cheapest that passes the card's quality
 * check. Options priced in the same unit must run from cheapest to dearest; other units cannot be
 * compared without a measure and are left to JD. Returns one line per option out of order.
 */
export function orderIssues(jobs: readonly { id: string; models: readonly string[] }[], workflows: readonly Pick<WorkflowManifest, "id" | "price">[]): string[] {
  const byId = new Map(workflows.map(item => [item.id, item]));
  return jobs.flatMap(job => {
    const priced = job.models.flatMap(id => {
      const price = byId.get(id)?.price;
      return price && price.source === "estimate_credits" ? [{ id, unit: price.unit, credits: price.credits }] : [];
    });
    return priced.flatMap((item, index) => {
      const dearer = priced.slice(0, index).find(before => before.unit === item.unit && before.credits > item.credits);
      return dearer ? [`${job.id} : ${item.id} (${item.credits}/${item.unit}) après ${dearer.id} (${dearer.credits}/${dearer.unit})`] : [];
    });
  });
}
