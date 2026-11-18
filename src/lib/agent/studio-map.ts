/**
 * Read-only production map for the Studio Agent. No workflow execution authority.
 * It is the Tools page itself: every model of every card (tasksFor, optionTool), opened at
 * `#outils/<id>`. A catalogue tool that the page does not show is listed as disabled, never planned.
 * `area` is the pinned kernel's label (kernel/production.ts); the studio's own place is `place`.
 */
import { OUTILS, outilEtat, type Outil } from "../outils/catalogue.ts";
import { optionTool, tasksFor, type ResolvedOption } from "../outils/tasks.ts";
import { REGISTRE, type FiltreGestes } from "../workflows/registre.ts";
import type { Operation } from "./kernel/production.ts";
import type { StudioPlace } from "../studio-route.ts";
import type { Copy } from "../workflow-import/schema.ts";

export interface StudioOperation extends Operation {
  place: StudioPlace;
  toolId: string;
  /** The Tools card that lists this model, or undefined for a tool the page does not show. */
  taskId?: string;
  /** The card's title and line, for models that have no catalogue text of their own. */
  card?: { title: Copy; line: Copy };
  /** True when outils.t.<toolId> names it (a catalogue tool). */
  catalogued: boolean;
  template?: string;
}

/** The registry bounds of a credits tool, as before; other options show their quote on their sheet. */
function quoteOf(option: ResolvedOption, outil: Outil | undefined): Operation["quote"] {
  const row = option.billing === "credits" && outil ? REGISTRE.find(item => item.id === outil.geste) : undefined;
  return row?.credits != null && row.high != null ? { credits: row.credits, ceiling: row.high, estimated: row.nature !== "mesure" } : undefined;
}

export function studioProductionMap(filters: FiltreGestes = {}): StudioOperation[] {
  const operations = new Map<string, StudioOperation>();
  for (const task of tasksFor(filters)) for (const option of task.options) {
    const toolId = optionTool(option);
    if (operations.has(toolId)) continue;
    const outil = option.source.kind === "outil" ? option.source.outil : undefined;
    operations.set(toolId, {
      id: `tool:${toolId}`, area: "outils", place: "tools", label: toolId, status: "ready", toolId, taskId: task.id,
      card: { title: task.title, line: task.line }, catalogued: OUTILS.some(tool => tool.id === toolId),
      inputKinds: outil ? outil.entrees.map(entry => entry === "image2" ? "image" : entry) : [],
      outputKind: outil?.sortie ?? task.category, requiresPrompt: outil?.texte === "requis",
      template: outil?.template, quote: quoteOf(option, outil),
    });
  }
  for (const tool of OUTILS) {
    if (operations.has(tool.id)) continue;
    const state = outilEtat(tool, filters);
    operations.set(tool.id, {
      id: `tool:${tool.id}`, area: "outils", place: "tools", label: tool.id, status: "disabled", toolId: tool.id, catalogued: true,
      inputKinds: tool.entrees.map(entry => entry === "image2" ? "image" : entry), outputKind: tool.sortie,
      requiresPrompt: tool.texte === "requis", template: tool.template,
      reason: state.kind === "bientot" ? state.raison : "not-on-tools-page",
    });
  }
  return [...operations.values()];
}
