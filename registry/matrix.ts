import { shortlist, type Scenario } from "./selection.ts";

export function matrix(scenario: Scenario) {
  return shortlist(scenario).map(p => ({
    modèle: p.name, sortie: p.medium, voie: p.access, état: p.adapter ? "essai" : "fiche", source: p.source,
  }));
}
