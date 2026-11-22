import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AI_NOTICE, exportTags } from "../src/lib/montage/encode.ts";

test("every exported film says it contains AI-generated content, in the studio's four languages", () => {
  for (const phrase of ["AI-generated content", "Contenu généré par IA", "KI-generierte Inhalte", "contenido generado por IA"]) assert.ok(AI_NOTICE.includes(phrase), phrase);
  const at = new Date("2026-11-22T12:00:00Z");
  assert.deepEqual(exportTags("Teaser\nclient", at), { title: "Teaser client", comment: AI_NOTICE, description: AI_NOTICE, date: at });
  assert.deepEqual(exportTags("  ", at), { comment: AI_NOTICE, description: AI_NOTICE, date: at });
});

test("the tags are written right before the MP4 starts (mediabunny ignores them afterwards)", () => {
  const source = readFileSync("src/lib/montage/encode.ts", "utf8");
  assert.ok(source.includes("output.setMetadataTags(exportTags(input.edit.name));\n    await output.start();"));
});
