// Shape of docs/architecture/workflow-import.md (schema 1). The import engine owns the runner.
// A gaming tool is this object in src/workflows/gaming/<id>/manifest.ts and nothing else.

export type Locale = "en" | "fr" | "de" | "es";
export type Copy = Record<Locale, string>;
export type PurposeGroup = "edit" | "video" | "sound" | "3d" | "finish" | "gaming" | "cinema" | "story";
export type StoryTab = "characters" | "locations" | "props" | "scenes" | "audio";
export type Billing = "partner" | "mixed" | "gpu";
export type Output = "image" | "video" | "audio" | "mesh";

export type Control =
  | { kind: "text" | "textarea"; key: string; required: boolean; label: Copy }
  | { kind: "file"; key: string; media: "image" | "video" | "audio" | "mesh"; required: boolean; label: Copy; max?: number }
  | { kind: "select"; key: string; required: boolean; label: Copy; options: { value: string; label: Copy }[] }
  | { kind: "number"; key: string; required: boolean; label: Copy; min: number; max: number; step?: number; defaultValue: number }
  | { kind: "toggle"; key: string; label: Copy };

export type Price =
  | { source: "unavailable" }
  | {
      source: "estimate_credits";
      unit: "run" | "second" | "image" | "layer" | "minute" | "frames";
      credits: number;
      high?: number;
      per?: number;
      exampleQuantity?: number;
      llmExtra?: boolean;
    };

export interface WorkflowManifest {
  schema: 1;
  id: string;
  template: string;
  group: PurposeGroup;
  placement: { surface: "storyweave"; tab: StoryTab } | { surface: "quick" };
  billing: Billing;
  localCpu: string[];
  customNodes: string[];
  partnerNodes: string[];
  model: string;
  output: Output;
  title: Copy;
  line: Copy;
  inputs: Control[];
  price: Price;
  thumbnail: string;
  thumbnailPlaceholder: boolean;
  consent?: boolean;
  warning?: "seedance-faces";
  routerTool?: string;
  slots?: { key: string; node: string; input: string }[];
}
