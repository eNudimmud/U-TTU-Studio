// Atelier d'import, B8: the French summary of an import PR, written for JD.
// What the card does, where it shows, path, price, licence, screenshots, what is still open.

import type { WorkflowManifest } from "./schema.ts";

export interface SummaryInput {
  manifest: WorkflowManifest;
  /** The card that holds it (jobs.ts), `null` when not attached yet. */
  card: { id: string; title: string; route: string } | null;
  gaps: readonly string[];
  licence: string | null;
  /** B4 verdict and B5 twin, when known. */
  attach?: string;
  twin?: string;
  /** Lines still to read, from the draft header. */
  review: readonly string[];
  /** Screenshot paths or URLs, desktop and mobile. */
  shots: readonly string[];
}

const PATH: Record<WorkflowManifest["billing"], string> = {
  partner: "Abonnement Cloud + crédits",
  mixed: "Abonnement Cloud + crédits (une étape sur le CPU Cloud)",
  gpu: "Abonnement Cloud (GPU) + crédits",
};

export function priceText(price: WorkflowManifest["price"]): string {
  if (price.source === "unavailable") return "pas encore de prix : la carte reste cachée (aucun crédit dépensé)";
  const unit = { run: "le rendu", second: "la seconde", image: "l'image", layer: "le calque", minute: "la minute", frames: `${price.per} images` }[price.unit];
  const range = price.high ? `≈ ${price.credits} à ${price.high} crédits estimés` : `≈ ${price.credits} crédits estimés`;
  return `${range} pour ${unit} (estimation, pas une mesure)`;
}

export function prSummary(input: SummaryInput): string {
  const { manifest } = input;
  const open = [
    ...(input.card ? [] : ["rattacher à une carte de jobs.ts"]),
    ...input.gaps.map(gap => `trou du graphe : ${gap} (la carte reste cachée)`),
    ...input.review,
  ];
  return [
    `## ${manifest.title.fr}`,
    "",
    `**Ce que fait la carte :** ${manifest.line.fr}`,
    "",
    `- Où elle apparaît : ${input.card ? `carte « ${input.card.title} » (\`/studio#outils/${input.card.route}\`)` : "pas encore rattachée"}`,
    `- Modèle : ${manifest.model}`,
    `- Chemin : ${PATH[manifest.billing]}${input.twin ? ` — jumeau Router en crédits seuls : \`${input.twin}\` (à vérifier)` : ""}`,
    `- Prix : ${priceText(manifest.price)}`,
    `- Licence : ${input.licence ?? "à lire"}`,
    ...(input.attach ? [`- Rattachement proposé : ${input.attach}`] : []),
    `- Template Comfy : \`${manifest.template}\``,
    "",
    "### Captures",
    "",
    ...(input.shots.length ? input.shots.map(shot => `- ${shot}`) : ["- aucune (la carte n'est pas visible : prix ou trou)"]),
    "",
    "### Reste à faire",
    "",
    ...(open.length ? open.map(line => `- ${line}`) : ["- rien"]),
    "",
    "Rien n'est fusionné sans l'OK de JD.",
    "",
  ].join("\n");
}
