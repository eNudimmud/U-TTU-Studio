// Atelier d'import, B4: where a new workflow goes. One card per job (jobs.ts): two templates
// share a card only when they do the same job with the same inputs and differ by model.
// This reads a draft against the cards that exist and proposes; a person edits jobs.ts.

import type { PurposeGroup, WorkflowManifest } from "./schema.ts";

export interface JobLike {
  id: string;
  group: PurposeGroup;
  intent?: string;
  gpu?: boolean;
  models: readonly string[];
}

/** What the card asks and what it gives: « image+image+text→image ». Labels and keys do not count. */
export function shape(manifest: Pick<WorkflowManifest, "inputs" | "output">): string {
  const parts = manifest.inputs.flatMap(input => {
    if (input.kind === "file") return [input.media];
    if (input.kind === "text" || input.kind === "textarea") return ["text"];
    return [];
  }).sort();
  return `${parts.join("+")}→${manifest.output}`;
}

/** Words every card uses: they say nothing about the job. */
const COMMON = new Set(["a", "an", "the", "to", "of", "and", "or", "in", "on", "into", "from", "with", "one", "is", "are", "becomes", "text", "image", "picture", "video", "clip", "shot"]);
const words = (text: string) => text.toLowerCase().split(/[^a-z0-9.]+/).filter(word => word.length > 1 && !COMMON.has(word));
const sameModel = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export interface Suggestion {
  /** Existing workflows with the same model and the same shape: probably the same option twice. */
  duplicates: string[];
  /** Cards that already hold options of the same shape, closest first. */
  cards: { job: string; score: number; why: string }[];
  /** French one-liner for the PR and the sheet. */
  verdict: string;
}

export function suggestAttachment(draft: WorkflowManifest, jobs: readonly JobLike[], workflows: readonly WorkflowManifest[]): Suggestion {
  const draftShape = shape(draft);
  const others = workflows.filter(item => item.id !== draft.id);
  const duplicates = others.filter(item => item.template === draft.template || (sameModel(item.model, draft.model) && shape(item) === draftShape)).map(item => item.id);
  const byId = new Map(others.map(item => [item.id, item]));
  const draftWords = new Set([...words(draft.title.en), ...words(draft.line.en)]);
  const cards = jobs.flatMap(job => {
    const members = job.models.flatMap(id => byId.get(id) ?? []);
    if (!members.some(item => shape(item) === draftShape)) return [];
    if (!!job.gpu !== (draft.billing === "gpu")) return [];
    const common = new Set(members.flatMap(item => [...words(item.title.en), ...words(item.line.en)]).filter(word => draftWords.has(word)));
    const score = (job.group === draft.group ? 2 : 0) + common.size;
    const why = [`même forme (${draftShape})`, job.group === draft.group ? "même groupe" : `groupe ${job.group}`, common.size ? `mots communs : ${[...common].slice(0, 4).join(", ")}` : ""].filter(Boolean).join(", ");
    return [{ job: job.id, score, why }];
  }).sort((a, b) => b.score - a.score || a.job.localeCompare(b.job));
  const verdict = duplicates.length
    ? `doublon probable de ${duplicates.join(", ")} : à écarter, ou à remplacer si le nouveau est meilleur ou moins cher`
    : cards.length && cards[0].score < 2
      ? `à trancher : option possible de la carte « ${cards[0].job} » (${cards[0].why}, seule la forme correspond) ou nouvelle carte`
      : cards.length
      ? `option de la carte « ${cards[0].job} » (${cards[0].why}) : ajouter « ${draft.id} » à ses models, le moins cher d'abord`
      : `nouvelle carte : aucune carte n'a la forme ${draftShape}${draft.billing === "gpu" ? " sur GPU Cloud" : ""}`;
  return { duplicates, cards, verdict };
}
