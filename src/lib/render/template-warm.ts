// Workflow templates stay out of the studio's first script. A panel warms its
// chunks in the background; Generate then reads the module that is already in
// memory. The same promise is kept for the whole session.

export type TemplateId = "still" | "run" | "video" | "suite" | "graphs" | "bubble" | "mesh";

export type StudioPanel = "lora" | "scene" | "prise" | "montage" | "finaliser" | "outils" | "storyweave";

const PANEL_TEMPLATES: Record<StudioPanel, readonly TemplateId[]> = {
  lora: ["still"],
  scene: ["still", "mesh"],
  prise: ["run", "video"],
  montage: ["suite", "run"],
  finaliser: ["suite", "graphs"],
  outils: ["graphs", "bubble", "mesh"],
  storyweave: ["graphs", "bubble"],
};

type Loader = () => Promise<unknown>;

const LOADERS: Record<TemplateId, Loader> = {
  still: () => import("@/lib/creation/still"),
  run: () => import("@/lib/render/run"),
  video: () => import("@/lib/render/video-gestes"),
  suite: () => import("@/lib/suite/graphs"),
  graphs: () => import("@/lib/outils/graphs"),
  bubble: () => import("@/lib/creation/bubble"),
  mesh: () => import("@/lib/render/mesh-gestes"),
};

export function createTemplateWarm(loaders: Record<TemplateId, Loader>) {
  const settled = new Map<TemplateId, unknown>();
  const pending = new Map<TemplateId, Promise<unknown>>();

  function warm(id: TemplateId): Promise<unknown> {
    const done = settled.get(id);
    if (done) return Promise.resolve(done);
    let job = pending.get(id);
    if (!job) {
      job = loaders[id]().then(mod => {
        settled.set(id, mod);
        pending.delete(id);
        return mod;
      });
      pending.set(id, job);
    }
    return job;
  }

  /** The module when this session already has it. A promise means it is not ready yet. */
  function take<T>(id: TemplateId): T | Promise<T> {
    if (settled.has(id)) return settled.get(id) as T;
    return warm(id) as Promise<T>;
  }

  return { warm, take };
}

const session = createTemplateWarm(LOADERS);

export function warmTemplate(id: TemplateId): Promise<unknown> {
  return session.warm(id);
}

export function takeTemplate<T>(id: TemplateId): T | Promise<T> {
  return session.take<T>(id);
}

/** Resolved module, or undefined when the chunk is still on its way. No await. */
export function templateNow<T>(id: TemplateId): T | undefined {
  const loaded = takeTemplate<T>(id);
  return loaded instanceof Promise ? undefined : loaded;
}

export function templateLoad<T>(id: TemplateId): Promise<T> {
  const loaded = takeTemplate<T>(id);
  return loaded instanceof Promise ? loaded : Promise.resolve(loaded);
}

function warmIds(ids: readonly TemplateId[]) {
  for (const id of ids) void warmTemplate(id);
}

/** Start the panel's chunks now. Used when a Generate control is about to be used. */
export function prefetchPanelNow(panel: StudioPanel) {
  warmIds(PANEL_TEMPLATES[panel]);
}

/**
 * Comfy graphs (outils/base, the top-10 templates…) warm only where something can be generated: a
 * tool sheet or a stage. The Story home and the Tools lists stay light; Generate still warms on
 * hover and focus (warmIntent).
 */
export function panelGenerates(panel: StudioPanel, tool: string | null, isTool: (id: string) => boolean): boolean {
  return panel !== "outils" || Boolean(tool && isTool(tool));
}

/** After the panel paints, warm its chunks on idle so the download is not on the click. */
export function prefetchPanel(panel: StudioPanel) {
  const run = () => warmIds(PANEL_TEMPLATES[panel]);
  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 800 });
  else setTimeout(run, 1);
}

/** Hover or keyboard focus of Generate, if the panel warm has not finished. */
export function warmIntent(panel: StudioPanel) {
  const now = () => prefetchPanelNow(panel);
  return { onPointerEnter: now, onFocus: now };
}
