/**
 * Local adapters complement (never replace) the Tools page map. Each native step opens a live place
 * of the studio: Story (characters, locations, shots), a Tools card (the retired steps' table,
 * STEP_TARGET) or the Library. `area` is the pinned kernel's label; `place` is the studio's.
 */
import { studioProductionMap } from "./studio-map.ts";
import { outilParId } from "../outils/catalogue.ts";
import { STEP_TARGET } from "../studio-retired.ts";
import { placeHref, type StudioPlace } from "../studio-route.ts";
import type { FiltreGestes } from "../workflows/registre.ts";
import type { Operation } from "./kernel/production.ts";
import type { Locale } from "../i18n/config.ts";

export type Adapter = "navigate" | "shots" | "montage" | "backup" | "projects" | "jobs";
export interface StudioAction extends Operation {
  adapter: Adapter;
  place: StudioPlace;
  href?: string;
  toolId?: string;
  gestureId?: string;
  evidenceKey: string;
}

const STORY = placeHref("story");
const LIBRARY = placeHref("library");
const tools = (target: string) => `/studio#${target}`;
type Native = Omit<StudioAction, "label" | "description" | "inputKinds" | "requiresPrompt" | "status"> & Partial<Pick<StudioAction, "inputKinds" | "requiresPrompt" | "status" | "reason">>;
const NATIVES: Native[] = [
  { id: "local:cast", area: "projets", place: "story", href: STORY, adapter: "navigate", evidenceKey: "cast", outputKind: "image" },
  { id: "local:lora", area: "projets", place: "story", adapter: "navigate", evidenceKey: "cast", status: "disabled", reason: "lora", inputKinds: ["image"], outputKind: "lora" },
  { id: "local:decor", area: "projets", place: "story", href: STORY, adapter: "navigate", evidenceKey: "decor", outputKind: "image" },
  { id: "local:scout", area: "outils", place: "tools", href: tools(STEP_TARGET.set), adapter: "navigate", evidenceKey: "decor", outputKind: "image", requiresPrompt: true },
  { id: "local:shots", area: "projets", place: "story", href: STORY, adapter: "shots", evidenceKey: "shots", outputKind: "plan", requiresPrompt: true },
  { id: "local:take", area: "outils", place: "tools", href: tools(STEP_TARGET.shoot), adapter: "navigate", evidenceKey: "takes", outputKind: "video", requiresPrompt: true },
  { id: "local:montage", area: "outils", place: "tools", href: tools(STEP_TARGET.edit), adapter: "montage", evidenceKey: "montage", outputKind: "timeline" },
  { id: "local:export", area: "outils", place: "tools", href: tools(STEP_TARGET.edit), adapter: "navigate", evidenceKey: "export", outputKind: "video" },
  { id: "local:backup", area: "coffre", place: "library", adapter: "backup", evidenceKey: "backup", outputKind: "zip" },
  { id: "local:projects", area: "projets", place: "library", href: LIBRARY, adapter: "projects", evidenceKey: "projects", outputKind: "project" },
  { id: "local:jobs", area: "outils", place: "tools", adapter: "jobs", evidenceKey: "jobs", outputKind: "job" },
];

export function studioActionRegistry(filters: FiltreGestes = {}, translate?: (key: string) => string, lang: Locale = "en"): StudioAction[] {
  const natives = NATIVES.map((op): StudioAction => {
    const key = op.id.slice(6);
    return { status: "ready", inputKinds: [], requiresPrompt: false, ...op, label: translate ? translate(`agent.operations.${key}`) : key, description: translate ? translate(`agent.descriptions.${key}`) : key };
  });
  const actions = studioProductionMap(filters).map((op): StudioAction => ({
    ...op, adapter: "navigate", href: `/studio#outils/${op.toolId}`, gestureId: outilParId(op.toolId)?.geste,
    label: op.card && !op.catalogued ? op.card.title[lang] : translate ? translate(`outils.t.${op.toolId}.title`) : op.label,
    description: op.card && !op.catalogued ? op.card.line[lang] : translate ? translate(`outils.t.${op.toolId}.line`) : op.label,
    evidenceKey: `tool:${op.toolId}`,
  }));
  return [...natives, ...actions];
}
