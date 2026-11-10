import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const exts = [".ts", ".tsx"];
const heavy = new Set([
  "src/lib/suite/base.ts",
  "src/lib/outils/base.ts",
  "src/lib/outils/base-top10.ts",
  "src/lib/render/video-gestes-base.ts",
  "src/lib/render/mesh-base.ts",
  "src/lib/render/klein-base.ts",
  "src/lib/render/ltx-base.ts",
  "src/lib/render/h3-base.ts",
  "src/lib/render/instantx-cadre-base.ts",
  "src/lib/render/decor-3d.ts",
  "src/lib/creation/bubble.ts",
  "src/lib/outils/graphs.ts",
  "src/lib/render/run.ts",
]);

function resolve(from: string, spec: string): string | null {
  if (!spec.startsWith(".") && !spec.startsWith("@/")) return null;
  const rel = spec.startsWith("@/") ? `src/${spec.slice(2)}` : path.posix.join(path.dirname(from), spec);
  const cands = [rel, ...exts.map(ext => rel + ext), ...exts.map(ext => `${rel}/index${ext}`)];
  return cands.find(cand => fs.existsSync(cand) && fs.statSync(cand).isFile()) ?? null;
}

function staticImports(file: string): string[] {
  const out: string[] = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (/^import\s+type\b/.test(trimmed) || trimmed.includes("import(")) continue;
    const match = trimmed.match(/from\s+["']([^"']+)["']/);
    if (!match) continue;
    const resolved = resolve(file, match[1]);
    if (resolved) out.push(resolved);
  }
  return out;
}

function reachable(entry: string): Set<string> {
  const seen = new Set<string>();
  const stack = [entry];
  while (stack.length) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const next of staticImports(file)) stack.push(next);
  }
  return seen;
}

test("the studio home does not statically import Comfy templates", () => {
  const seen = reachable("src/components/app/studio-app.tsx");
  const hit = [...seen].filter(file => heavy.has(file));
  assert.deepEqual(hit, []);
});

test("the landing page does not statically import Comfy templates", () => {
  const seen = reachable("src/components/landing/home.tsx");
  const hit = [...seen].filter(file => heavy.has(file));
  assert.deepEqual(hit, []);
});
