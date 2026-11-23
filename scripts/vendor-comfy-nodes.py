#!/usr/bin/env python3
"""Snapshot ComfyUI core and comfy_api_nodes class names and input schemas.

Reads a local checkout of https://github.com/Comfy-Org/ComfyUI (nodes.py,
comfy_extras, comfy_api_nodes). Does not start Comfy and does not call its API.
The JSON is what CI uses to check a converted graph offline.
"""

from __future__ import annotations

import ast
import copy
import json
import sys
from pathlib import Path

CONNECTION_TYPES = {
    "IMAGE", "MASK", "LATENT", "MODEL", "CLIP", "VAE", "CONDITIONING", "CONTROL_NET",
    "STYLE_MODEL", "CLIP_VISION", "CLIP_VISION_OUTPUT", "GLIGEN", "UPSCALE_MODEL",
    "SIGMAS", "NOISE", "GUIDER", "SAMPLER", "TAESD", "AUDIO", "VIDEO", "MESH",
    "HOOKS", "PHOTOMAKER", "WEBCAM", "LOAD3D_CAMERA", "LOAD_3D", "FILE_3D",
    "FILE_3D_GLB", "FILE_3D_GLTF", "FILE_3D_OBJ", "FILE_3D_FBX", "FILE_3D_STL",
    "FILE_3D_USDZ", "BOUNDING_BOX", "TRACKER", "POSE_KEYPOINT", "STRING",
}
# STRING is a widget when declared as IO.String, and a connection only when the
# type token is the bare IO.STRING used as a socket. Classic INPUT_TYPES uses
# "STRING" as a widget. Keep STRING out of the connection set for classic forms.
CONNECTION_TYPES.discard("STRING")

WIDGET_TOKENS = {"INT", "FLOAT", "STRING", "BOOLEAN", "COMBO"}


def const_str(node: ast.AST) -> str | None:
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    return None


def call_name(node: ast.AST) -> str:
    if not isinstance(node, ast.Call):
        return ""
    func = node.func
    if isinstance(func, ast.Attribute):
        head = func.value
        if isinstance(head, ast.Call):
            return f"{call_name(head)}.{func.attr}"
        if isinstance(head, ast.Name):
            return f"{head.id}.{func.attr}"
        if isinstance(head, ast.Attribute):
            parts = [func.attr]
            cur: ast.AST = head
            while isinstance(cur, ast.Attribute):
                parts.append(cur.attr)
                cur = cur.value
            if isinstance(cur, ast.Name):
                parts.append(cur.id)
            return ".".join(reversed(parts))
    if isinstance(func, ast.Name):
        return func.id
    return ""


def kw(node: ast.Call, name: str) -> ast.AST | None:
    for item in node.keywords:
        if item.arg == name:
            return item.value
    return None


def kw_bool(node: ast.Call, name: str, env: dict | None = None) -> bool:
    value = kw(node, name)
    if isinstance(value, ast.Name) and env and isinstance(env.get(value.id), ast.Constant):
        return env[value.id].value is True
    return isinstance(value, ast.Constant) and value.value is True


def first_str_arg(node: ast.Call) -> str | None:
    if node.args:
        return const_str(node.args[0])
    return None


def is_connection_token(token: str) -> bool:
    if token in WIDGET_TOKENS:
        return False
    if token in CONNECTION_TYPES:
        return True
    if token.endswith("MODEL") or token.startswith("FILE_3D") or token in {"ANY", "*"}:
        return True
    return token.isupper() and token not in WIDGET_TOKENS


class InputSpec:
    def __init__(self, name: str, kind: str, optional: bool = False, control_after: bool = False, upload: bool = False):
        self.name = name
        self.kind = kind  # widget | connection | autogrow | load3d | dynamic
        self.optional = optional
        self.control_after = control_after
        self.upload = upload
        self.default: object | None = None
        self.children: dict[str, list[InputSpec]] = {}

    def as_json(self) -> dict:
        out = {
            "name": self.name,
            "kind": self.kind,
            "optional": self.optional,
        }
        if self.control_after:
            out["controlAfter"] = True
        if self.upload:
            out["upload"] = True
        if self.default is not None:
            out["default"] = self.default
        if self.children:
            out["children"] = {
                option: [child.as_json() for child in specs]
                for option, specs in self.children.items()
            }
        return out


WIDGET_OWNERS = {"String", "Int", "Float", "Boolean", "Combo", "Number"}
CONNECTION_OWNERS = {
    "Image", "Video", "Audio", "Mask", "Latent", "Model", "Clip", "Vae", "Mesh",
    "Conditioning", "Sigmas", "Sampler", "Noise", "Guider", "Custom",
}


def owner_of(name: str) -> str:
    parts = name.split(".")
    if len(parts) >= 2 and parts[-1] == "Input":
        return parts[-2]
    return ""


def input_from_call(node: ast.Call, consts: dict | None = None, funcs: dict | None = None, env: dict | None = None) -> InputSpec | None:
    consts = consts or {}
    funcs = funcs or {}
    env = env or {}
    name = call_name(node)
    owner = owner_of(name)
    if owner == "" and not name.endswith("Input"):
        return None
    label = ""
    if node.args:
        label = const_str(node.args[0]) or ""
        if not label and isinstance(node.args[0], ast.Name) and isinstance(consts.get(node.args[0].id), str):
            label = consts[node.args[0].id]
    if not label:
        ident = kw(node, "id")
        label = const_str(ident) or ""
    optional = kw_bool(node, "optional", env)
    if owner == "DynamicCombo":
        spec = InputSpec(label or "model", "dynamic", optional)
        options = kw(node, "options")
        if isinstance(options, (ast.List, ast.Tuple)):
            for option in options.elts:
                if not isinstance(option, ast.Call):
                    continue
                option_name = ""
                if option.args:
                    option_name = const_str(option.args[0]) or ""
                    if not option_name and isinstance(option.args[0], ast.Name):
                        value = consts.get(option.args[0].id)
                        option_name = value if isinstance(value, str) else ""
                kids: list[InputSpec] = []
                if len(option.args) > 1:
                    kids = expand_inputs(option.args[1], env, consts, funcs, 0)
                spec.children[option_name or ""] = kids
        return spec if spec.name else None
    if owner == "Autogrow":
        template = kw(node, "template")
        min_zero = isinstance(template, ast.Call) and isinstance(kw(template, "min"), ast.Constant) and kw(template, "min").value == 0
        return InputSpec(label or "items", "autogrow", optional or min_zero)
    if owner == "Load3D":
        return InputSpec(label or "image", "load3d", optional)
    if owner == "MultiType" and node.args and isinstance(node.args[0], ast.Call):
        inner = input_from_call(node.args[0], consts, funcs)
        if inner:
            inner.optional = inner.optional or optional
        return inner
    if owner in WIDGET_OWNERS:
        if not label:
            return None
        spec = InputSpec(label, "widget", optional, kw_bool(node, "control_after_generate", env), kw(node, "upload") is not None)
        default = kw(node, "default")
        if isinstance(default, ast.Constant) and isinstance(default.value, (str, int, float, bool)):
            spec.default = default.value
        return spec
    if owner in CONNECTION_OWNERS or owner.startswith("File3D"):
        return InputSpec(label or owner or "value", "connection", optional)
    if owner:
        # Frontend-only sockets such as ImageCompare. The backend defaults them.
        return InputSpec(label or owner, "ui", True)
    return None


def inputs_from_schema(call: ast.Call, consts: dict | None = None, funcs: dict | None = None) -> list[InputSpec]:
    blob = kw(call, "inputs")
    if blob is None:
        return []
    return expand_inputs(blob, {}, consts or {}, funcs or {}, 0)


def expand_inputs(expr: ast.AST, env: dict, consts: dict, funcs: dict, depth: int) -> list[InputSpec]:
    # Deep enough for helpers that call helpers (Seedance 2.5: option → helper → *helper → *(list if flag)).
    if depth > 16:
        return []
    if isinstance(expr, ast.Name) and expr.id in env:
        return expand_inputs(env[expr.id], env, consts, funcs, depth + 1)
    if isinstance(expr, (ast.List, ast.Tuple)):
        found: list[InputSpec] = []
        for elt in expr.elts:
            found.extend(expand_inputs(elt, env, consts, funcs, depth + 1))
        return found
    if isinstance(expr, ast.Starred):
        return expand_inputs(expr.value, env, consts, funcs, depth + 1)
    if isinstance(expr, ast.IfExp):
        flag = truth(expr.test, env)
        return expand_inputs(expr.orelse if flag is False else expr.body, env, consts, funcs, depth + 1)
    if isinstance(expr, ast.BinOp) and isinstance(expr.op, ast.Add):
        return expand_inputs(expr.left, env, consts, funcs, depth + 1) + expand_inputs(expr.right, env, consts, funcs, depth + 1)
    if isinstance(expr, ast.Call):
        spec = input_from_call(expr, consts, funcs, env)
        if spec:
            return [spec]
        fname = expr.func.id if isinstance(expr.func, ast.Name) else ""
        func = funcs.get(fname)
        if func is None or depth > 12:
            return []
        bound: dict[str, ast.AST] = {}
        params = [arg for arg in func.args.args if arg.arg not in {"self", "cls"}]
        # Defaults first (positional and keyword-only), then what the call passes.
        for param, default in zip(params[len(params) - len(func.args.defaults):], func.args.defaults):
            bound[param.arg] = default
        for param, default in zip(func.args.kwonlyargs, func.args.kw_defaults):
            if default is not None:
                bound[param.arg] = default
        # A name passed through (`with_ratio=with_ratio`) takes the caller's value.
        here = lambda value: env[value.id] if isinstance(value, ast.Name) and value.id in env else value
        for param, arg in zip(params, expr.args):
            bound[param.arg] = here(arg)
        for item in expr.keywords:
            if item.arg:
                bound[item.arg] = here(item.value)
        returned = run_body(func.body, bound, {})
        if returned is not None:
            return expand_inputs(returned, bound, consts, funcs, depth + 1)
    return []


def truth(test: ast.AST, env: dict) -> bool | None:
    """A flag the helper was called with (`if supports_batch:`); None when it cannot be read."""
    if isinstance(test, ast.Constant):
        return bool(test.value)
    if isinstance(test, ast.Name) and isinstance(env.get(test.id), ast.Constant):
        return bool(env[test.id].value)
    if isinstance(test, ast.BoolOp):
        flags = [truth(value, env) for value in test.values]
        if isinstance(test.op, ast.And):
            return False if False in flags else (True if all(flag is True for flag in flags) else None)
        return True if True in flags else (False if all(flag is False for flag in flags) else None)
    if isinstance(test, ast.UnaryOp) and isinstance(test.op, ast.Not):
        inner = truth(test.operand, env)
        return None if inner is None else not inner
    return None


def int_value(expr: ast.AST, env: dict) -> int | None:
    if isinstance(expr, ast.Constant) and isinstance(expr.value, int):
        return expr.value
    if isinstance(expr, ast.Name) and expr.id in env:
        return int_value(env[expr.id], env)
    if isinstance(expr, ast.BinOp) and isinstance(expr.op, (ast.Add, ast.Sub)):
        left, right = int_value(expr.left, env), int_value(expr.right, env)
        if left is None or right is None:
            return None
        return left + right if isinstance(expr.op, ast.Add) else left - right
    return None


class Bind(ast.NodeTransformer):
    """One loop turn: the loop variable becomes its value, f-strings that are now constant fold."""

    def __init__(self, name: str, value: int):
        self.name, self.value = name, value

    def visit_Name(self, node: ast.Name) -> ast.AST:
        return ast.Constant(self.value) if node.id == self.name else node

    def visit_JoinedStr(self, node: ast.JoinedStr) -> ast.AST:
        self.generic_visit(node)
        parts = []
        for part in node.values:
            if isinstance(part, ast.Constant):
                parts.append(str(part.value))
            elif isinstance(part, ast.FormattedValue) and isinstance(part.value, ast.Constant) and part.format_spec is None:
                parts.append(str(part.value.value))
            else:
                return node
        return ast.Constant("".join(parts))


def range_of(call: ast.AST, env: dict) -> list[int] | None:
    if not (isinstance(call, ast.Call) and isinstance(call.func, ast.Name) and call.func.id == "range" and 1 <= len(call.args) <= 2):
        return None
    bounds = [int_value(arg, env) for arg in call.args]
    if any(bound is None for bound in bounds):
        return None
    start, stop = (0, bounds[0]) if len(bounds) == 1 else (bounds[0], bounds[1])
    return list(range(start, stop)) if stop - start <= 64 else None


def run_body(stmts: list[ast.stmt], env: dict, lists: dict[str, list[ast.AST]]) -> ast.AST | None:
    """Follow a helper that builds its list step by step: `inputs = [...]`, `if flag: inputs.append(...)`,
    `inputs.extend([...])`, `inputs += [...]`, then `return inputs`. A branch whose flag cannot be read
    is followed (its inputs are listed rather than lost)."""
    for stmt in stmts:
        if isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
            name = stmt.targets[0].id
            if isinstance(stmt.value, (ast.List, ast.Tuple)):
                lists[name] = list(stmt.value.elts)
            else:
                env[name] = stmt.value
        elif isinstance(stmt, ast.AugAssign) and isinstance(stmt.target, ast.Name) and stmt.target.id in lists and isinstance(stmt.op, ast.Add):
            lists[stmt.target.id].append(stmt.value)
        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call) and isinstance(stmt.value.func, ast.Attribute):
            target = stmt.value.func.value
            method = stmt.value.func.attr
            if isinstance(target, ast.Name) and target.id in lists and stmt.value.args:
                if method == "append":
                    lists[target.id].append(stmt.value.args[0])
                elif method == "extend":
                    lists[target.id].append(stmt.value.args[0])
        elif isinstance(stmt, ast.If):
            flag = truth(stmt.test, env)
            if flag is not False:
                found = run_body(stmt.body, env, lists)
                if found is not None:
                    return found
            if flag is not True:
                found = run_body(stmt.orelse, env, lists)
                if found is not None:
                    return found
        elif isinstance(stmt, ast.For) and isinstance(stmt.target, ast.Name):
            turns = range_of(stmt.iter, env)
            for value in turns or []:
                body = [ast.fix_missing_locations(Bind(stmt.target.id, value).visit(copy.deepcopy(item))) for item in stmt.body]
                found = run_body(body, env, lists)
                if found is not None:
                    return found
        elif isinstance(stmt, ast.Return) and stmt.value is not None:
            if isinstance(stmt.value, ast.Name) and stmt.value.id in lists:
                return ast.List(elts=lists[stmt.value.id], ctx=ast.Load())
            return stmt.value
    return None


def classic_type(expr: ast.AST) -> tuple[str, bool, bool]:
    """Return kind, control_after, upload for one INPUT_TYPES entry."""
    if not isinstance(expr, ast.Tuple) or not expr.elts:
        return "widget", False, False
    head = expr.elts[0]
    token = const_str(head)
    if token is None and isinstance(head, ast.Attribute):
        token = head.attr
    if token is None and isinstance(head, ast.Name):
        token = head.id
    control = False
    upload = False
    if len(expr.elts) > 1 and isinstance(expr.elts[1], ast.Dict):
        for key, value in zip(expr.elts[1].keys, expr.elts[1].values):
            label = const_str(key) if key else None
            if label == "control_after_generate" and isinstance(value, ast.Constant) and value.value is True:
                control = True
            if label in {"image_upload", "video_upload", "audio_upload"} and isinstance(value, ast.Constant) and value.value is True:
                upload = True
    if isinstance(head, (ast.List, ast.Tuple)):
        return "widget", control, upload
    if token and is_connection_token(token):
        return "connection", control, upload
    return "widget", control, upload


def inputs_from_input_types(func: ast.FunctionDef) -> list[InputSpec]:
    found: list[InputSpec] = []
    for node in ast.walk(func):
        if not isinstance(node, ast.Return) or not isinstance(node.value, ast.Dict):
            continue
        for key, value in zip(node.value.keys, node.value.values):
            group = const_str(key) if key else None
            if group not in {"required", "optional"} or not isinstance(value, ast.Dict):
                continue
            optional = group == "optional"
            for in_key, in_value in zip(value.keys, value.values):
                name = const_str(in_key) if in_key else None
                if not name:
                    continue
                kind, control, upload = classic_type(in_value)
                found.append(InputSpec(name, kind, optional, control, upload))
        break
    return found


def schema_node_id(call: ast.Call) -> str | None:
    named = kw(call, "node_id")
    if named:
        return const_str(named)
    return None


def collect_file(path: Path, pack: str, out: dict[str, dict]) -> None:
    try:
        tree = ast.parse(path.read_text(encoding="utf-8-sig"))
    except SyntaxError as error:
        print(f"skip {path}: {error}", file=sys.stderr)
        return
    consts: dict[str, object] = {}
    funcs: dict[str, ast.FunctionDef] = {}
    for node in tree.body:
        if isinstance(node, ast.FunctionDef):
            funcs[node.name] = node
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            if isinstance(node.value, ast.Constant):
                consts[node.targets[0].id] = node.value.value
    class_inputs: dict[str, list[InputSpec]] = {}
    for node in tree.body:
        if not isinstance(node, ast.ClassDef):
            continue
        for item in node.body:
            if not isinstance(item, ast.FunctionDef):
                continue
            if item.name == "define_schema":
                for sub in ast.walk(item):
                    if isinstance(sub, ast.Call) and schema_node_id(sub):
                        node_id = schema_node_id(sub)
                        if node_id:
                            class_inputs[node_id] = inputs_from_schema(sub, consts, funcs)
                        break
            if item.name == "INPUT_TYPES":
                # The mapping key is preferred; keep the class name as a fallback.
                class_inputs.setdefault(node.name, inputs_from_input_types(item))
    mappings: dict[str, str] = {}
    for node in tree.body:
        if not isinstance(node, ast.Assign):
            continue
        if not any(isinstance(target, ast.Name) and target.id == "NODE_CLASS_MAPPINGS" for target in node.targets):
            continue
        if not isinstance(node.value, ast.Dict):
            continue
        for key, value in zip(node.value.keys, node.value.values):
            label = const_str(key) if key else None
            if not label:
                continue
            class_name = value.id if isinstance(value, ast.Name) else label
            mappings[label] = class_name
    if mappings:
        for label, class_name in mappings.items():
            specs = class_inputs.get(label) or class_inputs.get(class_name) or []
            out[label] = {"pack": pack, "inputs": [spec.as_json() for spec in specs]}
        return
    for label, specs in class_inputs.items():
        # define_schema node_id is the prompt class_type. Skip the Python class
        # fallback when a node_id was already recorded for this file.
        if label in out:
            continue
        out[label] = {"pack": pack, "inputs": [spec.as_json() for spec in specs]}


def main() -> None:
    root = Path(sys.argv[1])
    dest = Path(sys.argv[2])
    sha = sys.argv[3]
    nodes: dict[str, dict] = {}
    collect_file(root / "nodes.py", "core", nodes)
    for path in sorted((root / "comfy_extras").glob("*.py")):
        collect_file(path, "core", nodes)
    for path in sorted((root / "comfy_api_nodes").glob("*.py")):
        collect_file(path, "api", nodes)
    payload = {
        "source": "https://github.com/Comfy-Org/ComfyUI",
        "sha": sha,
        "nodes": nodes,
    }
    dest.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{len(nodes)} nodes -> {dest}")


if __name__ == "__main__":
    main()
