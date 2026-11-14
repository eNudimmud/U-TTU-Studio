// Where a public tool sits on the studio home.
// Credits: Comfy Router and partner nodes, plus local scouting and edit.
// Subscription: Cloud workflows with no Router path. They are not mixed into the credits list.
// An open-weights build does not announce the subscription group.

import { creditRoute } from "../router/catalog.ts";
import type { FiltreGestes } from "../workflows/registre.ts";
import { intentDe, modelesIntent, outilsPublics, type Outil } from "./catalogue.ts";

/** Cloud workflows that have no Router variant and are not already on this home. */
export function outilsAbonnement(filtre: FiltreGestes = {}): Outil[] {
  if (filtre.openWeightsOnly) return [];
  const shown = new Set(outilsPublics(filtre).map(item => intentDe(item.id)));
  return outilsPublics({}).filter(item => {
    const head = intentDe(item.id);
    if (shown.has(head)) return false;
    const models = modelesIntent(head, {});
    return models.length > 0 && models.every(model => !creditRoute(model.id));
  });
}

/** True when this id is a subscription-only card for the current home. */
export function estAbonnement(id: string, filtre: FiltreGestes = {}): boolean {
  const head = intentDe(id);
  return outilsAbonnement(filtre).some(item => intentDe(item.id) === head);
}
