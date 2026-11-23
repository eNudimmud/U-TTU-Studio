import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

// The shapes ComfyUI v0.46.0 uses for partner options (nodes_bytedance.py, nodes_kling.py):
// a helper that builds its list step by step, flags with defaults, `*(… if flag else [])`,
// a helper calling a helper, a flag passed through by name, and a loop over range().
const MODULE = `
from comfy_api.latest import IO

def _common(with_ratio: bool = True, with_edit: bool = False):
    return [
        IO.String.Input("prompt"),
        *([IO.Combo.Input("ratio", options=["16:9"])] if with_ratio else []),
        *([IO.Boolean.Input("video_editing")] if with_edit else []),
    ]

def _model(*, size: bool, batch: bool = True, thinking: bool = True, common: bool = False, with_edit: bool = False):
    inputs = [*_common(with_edit=with_edit)]
    if size:
        inputs.append(IO.Int.Input("width"))
    if batch:
        inputs.append(IO.Int.Input("max_images"))
    if common and thinking:
        inputs.append(IO.Boolean.Input("thinking"))
    return inputs

def _boards(count: int) -> list:
    inputs = []
    for i in range(1, count + 1):
        inputs.extend([IO.String.Input(f"board_{i}_prompt"), IO.Int.Input(f"board_{i}_duration")])
    return inputs

class Demo(IO.ComfyNode):
    @classmethod
    def define_schema(cls):
        return IO.Schema(
            node_id="Demo",
            inputs=[
                IO.DynamicCombo.Input("model", options=[
                    IO.DynamicCombo.Option("lite", _model(size=True)),
                    IO.DynamicCombo.Option("pro", _model(size=False, batch=False, with_edit=True)),
                ]),
                IO.DynamicCombo.Input("boards", options=[IO.DynamicCombo.Option("2 boards", _boards(2))]),
            ],
        )

NODE_CLASS_MAPPINGS = {"Demo": Demo}
`;

test("the vendored node list follows helpers that build their inputs (ComfyUI v0.46.0 shapes)", () => {
  const dir = mkdtempSync(join(tmpdir(), "vendor-"));
  mkdirSync(join(dir, "comfy_extras"));
  mkdirSync(join(dir, "comfy_api_nodes"));
  writeFileSync(join(dir, "nodes.py"), "NODE_CLASS_MAPPINGS = {}\n");
  writeFileSync(join(dir, "comfy_api_nodes", "nodes_demo.py"), MODULE);
  const out = join(dir, "out.json");
  execFileSync("python3", [join(root, "scripts/vendor-comfy-nodes.py"), dir, out, "test"], { stdio: "pipe" });
  const demo = JSON.parse(readFileSync(out, "utf8")).nodes.Demo as { inputs: { name: string; children?: Record<string, { name: string }[]> }[] };
  const kids = (input: string) => Object.fromEntries(Object.entries(demo.inputs.find(item => item.name === input)!.children!).map(([option, list]) => [option, list.map(item => item.name)]));
  assert.deepEqual(kids("model"), {
    lite: ["prompt", "ratio", "width", "max_images"],
    pro: ["prompt", "ratio", "video_editing"],
  });
  assert.deepEqual(kids("boards"), { "2 boards": ["board_1_prompt", "board_1_duration", "board_2_prompt", "board_2_duration"] });
});
