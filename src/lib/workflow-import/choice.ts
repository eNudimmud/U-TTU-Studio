// A select whose options are file keys: the visitor picks one file.
// The request keeps that file and leaves the others out.

import type { WorkflowManifest } from "./schema.ts";

export function exclusiveFiles(manifest: WorkflowManifest): { key: string; files: string[] } | null {
  const fileKeys = new Set(manifest.inputs.filter(input => input.kind === "file").map(input => input.key));
  for (const input of manifest.inputs) {
    if (input.kind !== "select" || input.options.length < 2) continue;
    const files = input.options.map(option => option.value);
    if (files.every(value => fileKeys.has(value))) return { key: input.key, files };
  }
  return null;
}

/** The file key the visitor picked. The first option is the default. */
export function chosenFile(manifest: WorkflowManifest, values: Record<string, unknown>): string | null {
  const exclusive = exclusiveFiles(manifest);
  if (!exclusive) return null;
  const picked = values[exclusive.key];
  if (typeof picked === "string" && exclusive.files.includes(picked)) return picked;
  return exclusive.files[0] ?? null;
}

export function fileRequired(manifest: WorkflowManifest, key: string, values: Record<string, unknown>): boolean {
  const input = manifest.inputs.find(item => item.key === key);
  if (!input || input.kind !== "file") return false;
  const exclusive = exclusiveFiles(manifest);
  if (exclusive?.files.includes(key)) return chosenFile(manifest, values) === key;
  return input.required;
}
