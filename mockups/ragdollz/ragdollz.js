/* RagDollz preview. No network. No spend. */
(function () {
  const OPENING = 1284;
  const SHEET = 38;
  const PATH = 555.62;
  const AI3D = 127;
  const AI_LABEL = "AI 3D ≈ " + AI3D + " credits estimated per piece (coming soon)";
  const RAIL = ["start", "pieces", "sheet", "mesh", "assemble", "rig", "optimise", "play"];
  const ALL = RAIL.concat(["quick"]);
  const LABEL = {
    start: "Start", pieces: "Stack", sheet: "Sheet", mesh: "3D",
    assemble: "Assemble", rig: "Rig", optimise: "Optimise", play: "Play"
  };
  const TYPES = [
    ["follows", "Follows the body"],
    ["soft", "Soft chain"],
    ["rigid", "Rigid"]
  ];

  function item(id, name, lock, kind, type, sheet, mesh) {
    return { id, name, lock, kind, type, sheet, mesh };
  }

  const PEOPLE = {
    nora: {
      title: "Nora", role: "Quay cyclist",
      lede: "Layer 0 is Nora’s naked base body. The coat, scarf and boots are clothes. The cap and the satchel are accessories. Each one is fitted to the body under it.",
      items: [
        item("body", "Body", true, "base", "body", "ready", "ready"),
        item("coat", "Coat", false, "layer", "follows", "check", "needed"),
        item("scarf", "Scarf", false, "layer", "soft", "needed", "needed"),
        item("boots", "Boots", false, "layer", "follows", "needed", "needed"),
        item("cap", "Cap", false, "accessory", "rigid", "needed", "needed"),
        item("satchel", "Satchel", false, "accessory", "rigid", "needed", "needed")
      ]
    },
    elio: {
      title: "Elio", role: "Fisherman",
      lede: "A different stack. The oilskin is a layer. The pipe is an accessory. The body is still layer 0, and it is naked until the layers go on.",
      items: [
        item("body", "Body", true, "base", "body", "needed", "needed"),
        item("oilskin", "Oilskin", false, "layer", "follows", "needed", "needed"),
        item("hat", "Sou'wester", false, "accessory", "rigid", "needed", "needed"),
        item("boots", "Boots", false, "layer", "follows", "needed", "needed"),
        item("pipe", "Pipe", false, "accessory", "rigid", "needed", "needed")
      ]
    },
    uttu: {
      title: "Uttu", role: "From Cast",
      lede: "Uttu’s stack is her own: a naked base, then a cloak and a hood, then a brooch. It is not Nora’s list.",
      items: [
        item("body", "Body", true, "base", "body", "needed", "needed"),
        item("cloak", "Cloak", false, "layer", "soft", "needed", "needed"),
        item("hood", "Hood", false, "layer", "follows", "needed", "needed"),
        item("brooch", "Brooch", false, "accessory", "rigid", "needed", "needed")
      ]
    },
    clothed: {
      title: "Clothed person", role: "Template",
      lede: "A reusable stack. Rename the layers for the character in front of you. The body stays naked at layer 0.",
      items: [
        item("body", "Body", true, "base", "body", "needed", "needed"),
        item("inner", "Inner layer", false, "layer", "follows", "needed", "needed"),
        item("outer", "Outer layer", false, "layer", "follows", "needed", "needed"),
        item("badge", "Badge", false, "accessory", "rigid", "needed", "needed")
      ]
    },
    creature: {
      title: "Creature", role: "Template",
      lede: "The same rule on another body. Layer 0 is the naked creature. The tail, horns and wings are added one by one.",
      items: [
        item("body", "Body", true, "base", "body", "needed", "needed"),
        item("tail", "Tail", false, "layer", "soft", "needed", "needed"),
        item("horns", "Horns", false, "accessory", "rigid", "needed", "needed"),
        item("wings", "Wings", false, "layer", "follows", "needed", "needed")
      ]
    },
    custom: {
      title: "New character", role: "From a description",
      lede: "Uttu kept a naked base body. Add each garment and each accessory yourself.",
      items: [item("body", "Body", true, "base", "body", "needed", "needed")]
    }
  };

  const params = new URLSearchParams(location.search);
  const shot = params.get("shot") === "1";
  if (shot) document.documentElement.classList.add("is-shot");
  const alias = { choose: "mesh", segment: "pieces", label: "pieces" };
  let asked = params.get("step") || "start";
  if (alias[asked]) asked = alias[asked];
  let step = ALL.includes(asked) ? asked : "start";
  let place = "create";
  let cap = null;
  let who = "nora";
  let pieces = PEOPLE.nora.items.map((row) => Object.assign({}, row));
  let focus = "coat";
  let generator = "blender";
  let profile = "phone";
  let eyes = "keep";
  let pose = "rest";
  let holdFoot = false;

  const $ = (id) => document.getElementById(id);
  const stepsNav = $("steps");
  const goBtn = $("go");

  function fmt(n) {
    return n.toLocaleString("en-US");
  }
  function person() { return PEOPLE[who]; }
  function focused() {
    return pieces.find((row) => row.id === focus) || pieces[0];
  }
  function statusLine(row) {
    if (row.sheet === "check") return "Sheet to check";
    if (row.sheet !== "ready") return "Sheet needed";
    if (row.mesh !== "ready") return "Sheet ready · 3D waiting";
    return "Sheet ready · 3D ready";
  }
  function money(n) {
    return "≈ " + fmt(n) + " credits estimated";
  }
  function priceLine(row) {
    if (row.sheet !== "ready") return "Sheet · " + money(SHEET);
    if (row.mesh !== "ready") {
      return generator === "tripo" ? AI_LABEL : "Build in Blender (free)";
    }
    return "In the stack";
  }
  function capSentence() {
    const example = "The per-piece path is " + money(PATH) + ".";
    if (cap == null) return "No cap set. " + example + " Type one for this character. A paid step waits until you do.";
    if (cap < PATH) return "Cap " + fmt(cap) + ". " + example + " This cap would stop a run like that one.";
    return "Cap " + fmt(cap) + ". " + example + " A step that would pass the cap waits.";
  }
  function quote(amount, note) {
    const over = cap != null && amount > cap;
    const capBit = cap == null
      ? "<p>No cap set. This step waits until you type one.</p>"
      : "<p>Cap " + fmt(cap) + " per character." + (over ? " This step would pass it, so it waits." : " A step that would pass it waits.") + "</p>";
    return `
      <p class="big">${money(amount)}</p>
      <p>Balance ${fmt(OPENING)} → ${fmt(OPENING - amount)}</p>
      ${capBit}
      <p class="quiet">211 credits = $1.</p>
      ${note || ""}`;
  }

  function setWho(id) {
    who = PEOPLE[id] ? id : "custom";
    pieces = person().items.map((row) => Object.assign({}, row));
    focus = (pieces.find((row) => row.sheet !== "ready") || pieces[0]).id;
  }

  function whoFromText(text) {
    const s = text.toLowerCase();
    if (s.includes("fisherman") || s.includes("oilskin")) return "elio";
    if (s.includes("creature") || s.includes("horns") || s.includes("wings")) return "creature";
    if (s.includes("uttu") || s.includes("cloak") || s.includes("brooch")) return "uttu";
    if (s.includes("cyclist") || s.includes("scarf") || s.includes("satchel")) return "nora";
    return "custom";
  }

  function show(next) {
    if (!ALL.includes(next)) next = "start";
    step = next;
    place = "create";
    render();
    if (!shot) {
      const url = new URL(location.href);
      url.searchParams.set("step", step);
      history.replaceState(null, "", url);
    }
    window.scrollTo(0, 0);
  }

  function render() {
    ALL.forEach((id) => {
      const el = $("step-" + id);
      if (el) el.hidden = place !== "create" || id !== step;
    });
    ["story", "library", "learn"].forEach((id) => {
      $("place-" + id).hidden = place !== id;
    });
    document.querySelectorAll("a[data-place], button[data-place]").forEach((el) => {
      if (el.dataset.place === place) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    stepsNav.querySelectorAll("button").forEach((btn) => {
      if (btn.dataset.go === step) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
    $("who-line").textContent = step === "start"
      ? "Any character · naked body first"
      : person().title + " · " + person().role;
    $("spent-line").textContent = "Balance " + fmt(OPENING);
    const capInput = $("cap-n");
    if (capInput && document.activeElement !== capInput) capInput.value = cap == null ? "" : String(cap);
    $("credits-n").textContent = fmt(OPENING);
    $("range-line").textContent = "Per-piece path · " + money(PATH);
    $("cap-story").textContent = "Per piece · " + money(SHEET) + " for the sheet, Nano Banana Pro. 3D · Build in Blender (free). " + capSentence();
    renderQuotes();
    renderPieces();
    renderViews();
    renderRails();
    renderGenerators();
    renderAssembly();
    renderPoses();
    renderBudgets();
    drawPreviews();
    syncAction();
    $("action").hidden = place !== "create";
    $("steps").hidden = place !== "create";
  }

  function renderQuotes() {
    const row = focused();
    const name = row ? row.name : "This layer";
    if ($("quote-sheet")) {
      $("quote-sheet").innerHTML = quote(SHEET, "<p class=\"quiet\">" + name + " · one multi-view sheet. Nano Banana Pro, on the Router. Nothing is sent until you click.</p>");
    }
    if ($("quote-mesh")) {
      $("quote-mesh").innerHTML = generator === "blender"
        ? "<p class=\"big\">Free</p><p>Build in Blender (free)</p><p class=\"quiet\">Proven path. The piece is fitted to the body under it. This preview does not run Blender.</p>"
        : quote(AI3D, "<p class=\"warn\">" + AI_LABEL + ". Not on the Router yet. Nothing is sent.</p>");
    }
    if ($("quote-quick")) {
      $("quote-quick").innerHTML = "<p class=\"big\">Side path</p><p class=\"quiet\">The per-piece path is " + money(PATH) + ". This cut is not that path.</p>";
    }
    if ($("quote-hidden")) {
      $("quote-hidden").innerHTML = "<p class=\"big\">Free</p><p class=\"quiet\">Blender bakes each sheet onto its piece.</p>";
    }
    const total = $("stack-total");
    if (total) total.textContent = "Per piece · " + money(SHEET) + " for the sheet. Build in Blender (free). Path · " + money(PATH) + ".";
    ["sheet-focus", "mesh-focus"].forEach((id) => {
      const el = $(id);
      if (!el || !row) return;
      const index = pieces.indexOf(row);
      const kind = row.lock ? "Layer 0 · naked base body" : (row.kind === "accessory" ? "Accessory" : "Layer " + index);
      el.textContent = name + " · " + kind + " · fitted to the body under it · " + priceLine(row);
    });
  }

  function renderPieces() {
    const host = $("piece-list");
    const lede = $("pieces-lede");
    if (lede) lede.textContent = person().lede;
    if (!host) return;
    host.replaceChildren();
    pieces.forEach((row, index) => {
      const wrap = document.createElement("div");
      wrap.className = "piece";
      const title = document.createElement("div");
      if (row.lock) {
        const name = document.createElement("strong");
        name.textContent = "0 · " + row.name;
        const note = document.createElement("p");
        note.className = "lock-row";
        note.textContent = "Naked base body. Locked. It is not removed and it does not move.";
        title.append(name, note);
      } else {
        const name = document.createElement("input");
        name.type = "text";
        name.value = row.name;
        name.setAttribute("aria-label", "Layer name");
        name.addEventListener("input", () => { row.name = name.value; drawPreviews(); });
        const kind = document.createElement("p");
        kind.className = "quiet";
        kind.textContent = (row.kind === "accessory" ? "Accessory" : "Layer " + index) + " · fitted to the body";
        title.append(name, kind);
      }
      const mid = document.createElement("div");
      if (!row.lock) {
        const types = document.createElement("div");
        types.className = "types";
        TYPES.forEach(([id, label]) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "type-btn";
          b.textContent = label;
          b.setAttribute("aria-pressed", row.type === id ? "true" : "false");
          b.addEventListener("click", () => { row.type = id; render(); });
          types.append(b);
        });
        mid.append(types);
      }
      const side = document.createElement("div");
      const state = document.createElement("p");
      state.textContent = statusLine(row);
      const price = document.createElement("p");
      price.className = "quiet";
      price.textContent = priceLine(row);
      side.append(state, price);
      if (!row.lock) {
        const actions = document.createElement("div");
        actions.className = "row-actions";
        const up = document.createElement("button");
        up.type = "button";
        up.className = "text-btn";
        up.textContent = "Up";
        up.disabled = index <= 1;
        up.addEventListener("click", () => move(index, -1));
        const down = document.createElement("button");
        down.type = "button";
        down.className = "text-btn";
        down.textContent = "Down";
        down.disabled = index === pieces.length - 1;
        down.addEventListener("click", () => move(index, 1));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "text-btn";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => {
          pieces.splice(index, 1);
          if (!pieces.some((p) => p.id === focus)) focus = "body";
          render();
        });
        actions.append(up, down, remove);
        side.append(actions);
      }
      const open = document.createElement("button");
      open.type = "button";
      open.className = "text-btn";
      open.textContent = row.sheet !== "ready" ? "Open the sheet" : "Open the 3D";
      open.addEventListener("click", () => {
        focus = row.id;
        show(row.sheet !== "ready" ? "sheet" : "mesh");
      });
      side.append(open);
      wrap.append(title, mid, side);
      host.append(wrap);
    });
  }

  function move(index, dir) {
    const next = index + dir;
    if (index <= 0 || next <= 0 || next >= pieces.length) return;
    const [row] = pieces.splice(index, 1);
    pieces.splice(next, 0, row);
    render();
  }

  function renderRails() {
    ["sheet-rail", "mesh-rail"].forEach((id) => {
      const host = $(id);
      if (!host) return;
      host.replaceChildren();
      pieces.forEach((row, index) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "type-btn";
        b.textContent = (row.lock ? "0 " : index + " ") + row.name;
        b.setAttribute("aria-pressed", row.id === focus ? "true" : "false");
        b.addEventListener("click", () => { focus = row.id; render(); });
        host.append(b);
      });
    });
  }

  function art(kind, row) {
    const id = row ? row.id : "coat";
    const naked = id === "body";
    const showCoat = !naked && (id === "coat" || id === "oilskin" || id === "cloak" || id === "outer" || id === "inner");
    const scarf = id === "scarf" || id === "tail";
    if (kind === "right" && row && row.sheet === "check") {
      return `<svg viewBox="0 0 200 320" role="img" aria-label="Right view missing"><rect width="200" height="320" rx="16" fill="rgba(243,240,232,0.04)"/><text x="100" y="160" text-anchor="middle" fill="#8d877e" font-size="14" font-family="Inter, sans-serif">No right view</text></svg>`;
    }
    if (row && row.sheet === "needed") {
      return `<svg viewBox="0 0 200 320" role="img" aria-label="Not drawn yet"><rect width="200" height="320" rx="16" fill="rgba(243,240,232,0.04)"/><text x="100" y="160" text-anchor="middle" fill="#8d877e" font-size="14" font-family="Inter, sans-serif">Not drawn yet</text></svg>`;
    }
    return `<svg viewBox="0 0 200 320" role="img" aria-label="${kind} view">${figure(["body"].concat(showCoat ? ["coat"] : [], scarf ? ["scarf"] : [], id === "cap" || id === "hat" || id === "hood" ? ["cap"] : [], id === "satchel" || id === "brooch" || id === "badge" || id === "pipe" ? ["bag"] : [], id === "boots" ? ["boots"] : []), kind)}</svg>`;
  }

  function figure(parts, kind) {
    const side = kind === "left" || kind === "right";
    const back = kind === "back";
    const skin = "#e4c4a8";
    const coat = "#1b1822";
    const boot = "#12100e";
    let body = side
      ? `<ellipse cx="100" cy="286" rx="40" ry="7" fill="rgba(243,240,232,0.08)"/>
         <path d="M96 250 h22 v36 h-30 z" fill="${skin}"/>
         <path d="M108 132 h22 v120 h-22 z" fill="${skin}"/>
         <path d="M108 150 L162 196 L152 210 L112 176 Z" fill="${skin}"/>
         <circle cx="96" cy="112" r="24" fill="${skin}"/>`
      : `<ellipse cx="100" cy="292" rx="58" ry="8" fill="rgba(243,240,232,0.08)"/>
         <path d="M78 150 L58 210 L74 222 L86 186 V268 H114 V186 L126 222 L142 210 L122 150 Z" fill="${skin}"/>
         <path d="M84 268 h16 v28 h-22 z M108 268 h16 v28 h-22 z" fill="${skin}"/>
         <circle cx="100" cy="112" r="26" fill="${skin}"/>
         ${back ? "" : `<circle cx="90" cy="112" r="2" fill="#1a120e"/><circle cx="110" cy="112" r="2" fill="#1a120e"/>`}`;
    if (parts.includes("coat")) {
      body += side
        ? `<path d="M104 148 h34 v108 h-34 z" fill="${coat}" opacity="0.92"/>`
        : `<path d="M74 146 L48 214 L64 228 L82 184 V262 H118 V184 L136 228 L152 214 L126 146 Z" fill="${coat}" opacity="0.92"/>`;
    }
    if (parts.includes("scarf")) {
      body += `<path d="M${side ? 112 : 96} 140 C120 180 108 220 124 250" stroke="#c9a75b" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    }
    if (parts.includes("cap")) {
      body += side
        ? `<path d="M70 108 Q96 74 118 104 L112 112 Q96 88 76 112 Z" fill="#2c261e"/>`
        : `<path d="M72 108 Q100 66 128 108 L120 116 Q100 82 80 116 Z" fill="#2c261e"/>`;
    }
    if (parts.includes("boots")) {
      body += side
        ? `<path d="M90 262 h28 v28 h-36 z" fill="${boot}"/>`
        : `<path d="M78 286 h22 v18 h-28 z M108 286 h22 v18 h-28 z" fill="${boot}"/>`;
    }
    if (parts.includes("bag")) {
      body += `<rect x="${back ? 52 : 132}" y="176" width="22" height="30" rx="3" fill="#6a432c"/>`;
    }
    return body;
  }

  function stackSVG() {
    const ids = new Set(pieces.map((row) => row.id));
    const names = pieces.map((row) => row.name.toLowerCase());
    const has = (id, word) => ids.has(id) || names.some((n) => n.includes(word));
    const parts = ["body"];
    if (has("coat", "coat") || has("oilskin", "oilskin") || has("cloak", "cloak") || has("outer", "outer") || has("inner", "inner")) parts.push("coat");
    if (has("scarf", "scarf") || has("tail", "tail")) parts.push("scarf");
    if (has("cap", "cap") || has("hat", "hat") || has("hood", "hood")) parts.push("cap");
    if (has("boots", "boot")) parts.push("boots");
    if (has("satchel", "satchel") || has("brooch", "brooch") || has("badge", "badge") || has("pipe", "pipe") || has("horns", "horn")) parts.push("bag");
    pieces.forEach((row, index) => {
      if (row.lock) return;
      if (["coat", "scarf", "cap", "boots", "bag"].some((key) => parts.includes(key) && (row.id === key || row.name.toLowerCase().includes(key)))) return;
      parts.push("extra-" + index);
    });
    let extra = "";
    parts.forEach((key) => {
      if (!String(key).startsWith("extra-")) return;
      const index = Number(String(key).split("-")[1]);
      const y = 150 + (index * 16);
      extra += `<rect x="70" y="${y}" width="60" height="14" rx="7" fill="#c9a75b" opacity="0.85"/>`;
    });
    return `<svg viewBox="0 0 200 320" role="img" aria-label="Stack preview">${figure(parts.filter((k) => !String(k).startsWith("extra-")), "front")}${extra}</svg>`;
  }

  function renderViews() {
    const host = $("views");
    if (!host) return;
    const row = focused();
    const rightMissing = row && row.sheet === "check";
    const rows = [
      ["front", "Front", rightMissing || row.sheet === "ready" ? "Ready" : "Needed", "good"],
      ["left", "Left", rightMissing || row.sheet === "ready" ? "Ready" : "Needed", "good"],
      ["back", "Back", row.sheet === "ready" ? "Ready" : (rightMissing ? "Check" : "Needed"), rightMissing ? "warn" : "good"],
      ["right", "Right", rightMissing ? "Redo" : (row.sheet === "ready" ? "Ready" : "Needed"), rightMissing ? "bad" : "good"]
    ];
    host.replaceChildren();
    rows.forEach(([kind, label, state, tone]) => {
      const fig = document.createElement("figure");
      fig.className = "view";
      const frame = document.createElement("div");
      frame.className = "sheet-art";
      frame.innerHTML = art(kind, row);
      const cap = document.createElement("figcaption");
      const strong = document.createElement("strong");
      strong.textContent = label;
      const mark = document.createElement("div");
      mark.className = "state " + (state === "Needed" ? "quiet" : tone);
      mark.textContent = state;
      cap.append(strong, mark);
      fig.append(frame, cap);
      host.append(fig);
    });
  }

  function renderGenerators() {
    const host = $("generators");
    if (!host) return;
    host.replaceChildren();
    [["blender", "Build in Blender (free)", "Proven path"], ["tripo", AI_LABEL, "Per piece"]].forEach(([id, name, meta]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gen";
      btn.setAttribute("aria-pressed", generator === id ? "true" : "false");
      const title = document.createElement("div");
      const nm = document.createElement("div");
      nm.className = "g-name";
      nm.textContent = name;
      const md = document.createElement("div");
      md.className = "g-meta";
      md.textContent = meta;
      title.append(nm, md);
      const soon = document.createElement("div");
      soon.className = "warn";
      soon.textContent = id === "blender" ? "Free" : "Coming soon";
      btn.append(title, soon);
      btn.addEventListener("click", () => { generator = id; renderGenerators(); renderQuotes(); });
      host.append(btn);
    });
  }

  function renderAssembly() {
    const host = $("asm-list");
    if (!host) return;
    host.replaceChildren();
    pieces.forEach((row, index) => {
      const line = document.createElement("div");
      line.className = "asm";
      const name = document.createElement("strong");
      name.textContent = (row.lock ? "0" : String(index)) + " · " + row.name;
      const note = document.createElement("p");
      note.className = "lock-row";
      note.textContent = row.lock
        ? "One piece. Head, hands and torso fused. The clothes sit on this body."
        : "Fitted to the body · " + statusLine(row);
      const price = document.createElement("span");
      price.className = "quiet";
      price.textContent = priceLine(row);
      line.append(name, note, price);
      host.append(line);
    });
  }

  function drawPreviews() {
    const svg = stackSVG();
    const stack = $("stack-art");
    if (stack) stack.innerHTML = svg;
    const cap = $("stack-caption");
    if (cap) cap.textContent = pieces.map((row, index) => (row.lock ? "0" : String(index)) + " " + row.name).join(" · ");
    const asm = $("assemble-art");
    if (asm) asm.innerHTML = svg;
  }

  function renderPoses() {
    const host = $("poses");
    if (!host) return;
    if (!host.childElementCount) {
      [["Arms raised", "up"], ["Arms crossed", "cross"], ["Squat", "squat"], ["Upside down", "flip"], ["Held by one foot", "foot"], ["At rest", "rest"]].forEach(([label, id]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pose";
        btn.dataset.pose = id;
        const canvas = document.createElement("canvas");
        canvas.width = 200;
        canvas.height = 230;
        drawPose(canvas.getContext("2d"), id);
        const name = document.createElement("div");
        name.textContent = label;
        const stat = document.createElement("div");
        stat.className = "quiet";
        stat.textContent = "Pokes — · Shift —";
        btn.append(canvas, name, stat);
        btn.addEventListener("click", () => { pose = id; renderPoses(); });
        host.append(btn);
      });
    }
    host.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pose === pose ? "true" : "false"));
    const eyesHost = $("eye-modes");
    if (eyesHost && !eyesHost.childElementCount) {
      [["keep", "Keep the eyes"], ["flatten", "Flatten the eyes"]].forEach(([id, label]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "type-btn";
        b.dataset.eye = id;
        b.textContent = label;
        b.addEventListener("click", () => { eyes = id; renderPoses(); });
        eyesHost.append(b);
      });
    }
    eyesHost?.querySelectorAll("button").forEach((n) => n.setAttribute("aria-pressed", n.dataset.eye === eyes ? "true" : "false"));
  }

  function drawPose(ctx, id) {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (id === "flip") {
      ctx.translate(w / 2, h / 2);
      ctx.rotate(Math.PI);
      ctx.translate(-w / 2, -h / 2);
    }
    const x = w / 2;
    const y = id === "squat" ? 78 : 46;
    const leg = id === "squat" ? 34 : 70;
    ctx.lineCap = "round";
    ctx.fillStyle = "#e4c4a8";
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1b1822";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x, y + 78);
    ctx.stroke();
    const arm = id === "up" ? -2.4 : id === "cross" ? -0.6 : -1.05;
    limb(ctx, x, y + 28, arm, 48);
    limb(ctx, x, y + 28, Math.PI - arm, 48);
    if (id === "foot") {
      limb(ctx, x, y + 78, 1.2, leg);
      limb(ctx, x, y + 78, -2.6, leg + 10);
    } else {
      limb(ctx, x, y + 78, id === "squat" ? 2.2 : 1.35, leg);
      limb(ctx, x, y + 78, id === "squat" ? 0.9 : 1.8, leg);
    }
    ctx.strokeStyle = "#c9a75b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 20);
    ctx.quadraticCurveTo(x + 16, y + 50, x + 8, y + 90);
    ctx.stroke();
    ctx.restore();
  }
  function limb(ctx, x, y, angle, len) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  function renderBudgets() {
    const host = $("budgets");
    if (!host) return;
    host.replaceChildren();
    [["phone", "Phone · 30,000 triangles"], ["web", "Web · 110,000 triangles"]].forEach(([id, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "budget-btn";
      b.textContent = label;
      b.setAttribute("aria-pressed", profile === id ? "true" : "false");
      b.addEventListener("click", () => { profile = id; renderBudgets(); });
      host.append(b);
    });
    const n = profile === "web" ? "110,000" : "30,000";
    if ($("file-note")) $("file-note").textContent = n + " triangles. The worker writes the file size beside that count.";
    if ($("play-budget")) $("play-budget").textContent = (profile === "web" ? "Web" : "Phone") + " · " + n + " triangles · file size after export.";
  }

  function syncAction() {
    const row = focused();
    const note = $("action-note");
    let label = "Continue";
    let hint = "Free";
    if (step === "start") {
      label = $("describe").value.trim() ? "Build the stack" : "Open Nora’s stack";
      hint = "Free · naked body first";
    } else if (step === "pieces") {
      const next = pieces.find((itemRow) => itemRow.sheet !== "ready") || pieces.find((itemRow) => itemRow.mesh !== "ready");
      label = next ? "Open " + next.name : "Assemble";
      hint = next ? priceLine(next) : "Free · Blender";
    } else if (step === "sheet") {
      if (row.sheet === "check") {
        label = "Mirror the left view";
        hint = "Free";
      } else if (row.sheet !== "ready") {
        label = "Make this sheet";
        hint = money(SHEET);
      } else {
        label = "Continue to 3D";
        hint = "Build in Blender (free)";
      }
    } else if (step === "mesh") {
      if (row.mesh === "ready") {
        label = "Piece ready";
        hint = "In the stack";
      } else if (generator === "tripo") {
        label = "AI 3D";
        hint = money(AI3D) + " per piece · Coming soon";
      } else {
        label = "Build in Blender (free)";
        hint = "Free · proven path";
      }
    } else if (step === "quick") {
      label = "Back to the stack";
      hint = "Per-piece path · " + money(PATH);
    } else if (step === "assemble") {
      label = "Fit on the body";
      hint = "Free · Blender";
    } else if (step === "rig") {
      label = "Rig and weight";
      hint = "Free · Coming soon";
    } else if (step === "optimise") {
      label = "Keep this budget";
      hint = "Free · Blender";
    } else if (step === "play") {
      label = "Download GLB";
      hint = "The file is not built in this preview";
    }
    note.textContent = hint;
    goBtn.textContent = label;
    goBtn.disabled = false;
  }

  function toast(text) {
    const el = $("toast");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function openConfirm(title, body, okLabel, onOk) {
    $("confirm-title").textContent = title;
    $("confirm-body").innerHTML = body;
    $("confirm-go").textContent = okLabel;
    $("confirm-go").onclick = () => {
      $("confirm").hidden = true;
      onOk();
    };
    $("confirm").hidden = false;
  }

  function onGo() {
    const row = focused();
    if (step === "start") {
      const text = $("describe").value.trim();
      if (text) setWho(whoFromText(text));
      show("pieces");
      return;
    }
    if (step === "pieces") {
      const next = pieces.find((itemRow) => itemRow.sheet !== "ready") || pieces.find((itemRow) => itemRow.mesh !== "ready");
      if (!next) { show("assemble"); return; }
      focus = next.id;
      show(next.sheet !== "ready" ? "sheet" : "mesh");
      return;
    }
    if (step === "sheet") {
      if (row.sheet === "check") {
        row.sheet = "ready";
        toast("Right view mirrored from the left. Nothing was sent.");
        render();
        return;
      }
      if (row.sheet !== "ready") {
        const blocked = cap == null || SHEET > cap;
        openConfirm("Make this sheet", quote(SHEET, "<p>Nano Banana Pro, on the Router. This preview sends nothing.</p>"), blocked ? "Cap first" : "Send nothing", () => {
          if (blocked) {
            toast("Set a cap that can hold " + money(SHEET) + ". Nothing was sent.");
            return;
          }
          row.sheet = "ready";
          toast("Nothing was sent. The sheet is marked ready in this preview only.");
          render();
        });
        return;
      }
      show("mesh");
      return;
    }
    if (step === "mesh") {
      if (row.mesh === "ready") { show("assemble"); return; }
      if (generator === "tripo") {
        openConfirm(AI_LABEL, quote(AI3D, "<p>Coming soon. Not on the Router yet. The proven pieces were built in Blender. This preview sends nothing.</p>"), "Send nothing", () => {
          toast("Nothing was sent. " + AI_LABEL + ".");
        });
        return;
      }
      openConfirm("Build in Blender (free)", "<p>Free. This is the proven path. The piece is fitted to the body under it. This preview does not run Blender.</p>", "Close", () => {
        row.mesh = "ready";
        toast("Blender was not run. The piece is marked ready in this preview only.");
        render();
      });
      return;
    }
    if (step === "quick") { show("pieces"); return; }
    if (step === "assemble") {
      openConfirm("Fit on the body", "<p>Free. Blender fits each layer to the body under it and bakes its sheet. This preview does not run that step.</p>", "Close", () => toast("Assembly was not run."));
      return;
    }
    if (step === "rig") {
      openConfirm("Rig and weight", "<p>Free in credits. The rig worker is coming soon. The pose bench above is what it will fill. This preview does not rig.</p>", "Close", () => toast("The rig was not run."));
      return;
    }
    if (step === "optimise") { show("play"); return; }
    if (step === "play") toast("This preview does not build a GLB.");
  }

  function uttuText() {
    const copy = {
      start: "Begin with words, drawings, or someone from Cast. I start from a naked base body, then I stack the clothes and the accessories one at a time.",
      pieces: "Layer 0 is the naked body, and it stays one piece. Move a layer up or down. Take one off if it does not belong. Each layer is fitted to the body under it.",
      sheet: "One multi-view sheet for this layer: front, left, back, right. Nano Banana Pro, on the Router, about 38 credits. Then the model.",
      mesh: "Build in Blender (free) is the proven path. The other choice is AI 3D, about 127 credits per piece, and it is coming soon. I will not send anything until you click.",
      assemble: "The body becomes one piece. Head, hands and torso are fused. I bake each sheet and fit every layer on that body. Blender does it for free.",
      rig: "The body is one piece, and it is rigged first. Weights transfer from the body onto the clothes. Then the pose bench runs. Blender is free. I am not running that worker yet.",
      optimise: "Phone is 30,000 triangles. Web is 110,000. The file size shows up with the export.",
      play: "Drag a limb. The download is the rigged file, once the worker exists.",
      quick: "This side path makes one model and cuts it. The main path is the stack."
    };
    return copy[step] || copy.start;
  }

  function bind() {
    RAIL.forEach((id) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.go = id;
      b.textContent = LABEL[id];
      b.addEventListener("click", () => show(id));
      stepsNav.append(b);
    });
    goBtn.addEventListener("click", onGo);
    $("cap-dec").addEventListener("click", () => {
      if (cap == null) return;
      cap = Math.max(0, cap - 50);
      render();
    });
    $("cap-inc").addEventListener("click", () => {
      cap = (cap == null ? 0 : cap) + 50;
      render();
    });
    $("cap-n").addEventListener("input", () => {
      const raw = $("cap-n").value.trim();
      if (raw === "") cap = null;
      else {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) return;
        cap = Math.round(n);
      }
      render();
    });
    document.querySelectorAll("[data-fill]").forEach((b) => {
      b.addEventListener("click", () => { $("describe").value = b.dataset.fill; syncAction(); });
    });
    $("describe").addEventListener("input", syncAction);
    document.querySelectorAll("[data-who]").forEach((b) => {
      b.addEventListener("click", () => { setWho(b.dataset.who); closeLayers(); show("pieces"); });
    });
    $("upload-btn").addEventListener("click", () => $("upload-file").click());
    $("upload-file").addEventListener("change", () => {
      const file = $("upload-file").files && $("upload-file").files[0];
      if (!file) return;
      $("upload-name").textContent = file.name + " · stays on this page";
      show("pieces");
      toast("The file stays here. The stack still starts with the naked body.");
    });
    $("add-piece").addEventListener("click", () => {
      pieces.push(item("layer-" + Date.now(), "New layer", false, "layer", "follows", "needed", "needed"));
      render();
    });
    $("add-accessory").addEventListener("click", () => {
      pieces.push(item("extra-" + Date.now(), "New accessory", false, "accessory", "rigid", "needed", "needed"));
      render();
    });
    $("quick-open").addEventListener("click", () => show("quick"));
    $("uttu-open").addEventListener("click", () => { $("uttu-body").textContent = uttuText(); $("uttu").hidden = false; });
    $("search-open").addEventListener("click", () => { $("search").hidden = false; $("q").focus(); });
    $("more-open").addEventListener("click", () => { $("more").hidden = false; });
    $("more-search").addEventListener("click", () => { $("more").hidden = true; $("search").hidden = false; $("q").focus(); });
    $("projects-open").addEventListener("click", () => { $("projects").hidden = false; });
    $("gboy-open").addEventListener("click", () => { $("gboy").hidden = false; });
    $("gboy-open-2").addEventListener("click", () => { closeLayers(); $("gboy").hidden = false; });
    $("elio-history").addEventListener("click", () => { $("elio").hidden = false; });
    $("elio-history-2").addEventListener("click", () => { closeLayers(); $("elio").hidden = false; });
    $("lang-btn").addEventListener("click", () => toast("This preview is in English."));
    document.querySelectorAll("[data-place]").forEach((el) => {
      el.addEventListener("click", (event) => {
        event.preventDefault();
        place = el.dataset.place;
        closeLayers();
        render();
      });
    });
    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => {
        const node = $(el.dataset.close);
        if (node) node.hidden = true;
      });
    });
    $("q").addEventListener("input", renderHits);
    renderHits();
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeLayers(); });
    $("shake").addEventListener("click", () => kick(1));
    $("hold-foot").addEventListener("click", () => { holdFoot = !holdFoot; });
    $("reset-doll").addEventListener("click", resetDoll);
    const canvas = $("play-canvas");
    canvas.addEventListener("pointerdown", grab);
    canvas.addEventListener("pointermove", moveGrab);
    window.addEventListener("pointerup", () => { grabbed = -1; });
  }

  function closeLayers() {
    ["confirm", "more", "search", "projects", "gboy", "elio", "uttu"].forEach((id) => {
      const node = $(id);
      if (node) node.hidden = true;
    });
  }

  function renderHits() {
    const q = ($("q").value || "").trim().toLowerCase();
    const items = [
      ["RagDollz", () => show("start")],
      ["Stack", () => show("pieces")],
      ["Sheet", () => show("sheet")],
      ["3D", () => show("mesh")],
      ["Assemble", () => show("assemble")],
      ["Rig", () => show("rig")],
      ["Optimise", () => show("optimise")],
      ["Play", () => show("play")],
      ["Nora", () => { setWho("nora"); show("pieces"); }],
      ["Quick option", () => show("quick")]
    ].filter(([name]) => !q || name.toLowerCase().includes(q));
    const host = $("hits");
    host.replaceChildren();
    items.forEach(([name, fn]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hit";
      b.textContent = name;
      b.addEventListener("click", () => { closeLayers(); fn(); });
      host.append(b);
    });
  }

  const canvas = $("play-canvas");
  const ctx = canvas.getContext("2d");
  let nodes = [];
  let links = [];
  let grabbed = -1;

  function resetDoll() {
    const spec = [[320, 150], [320, 230], [320, 340], [250, 250], [210, 320], [390, 250], [430, 320], [290, 470], [280, 590], [350, 470], [360, 590], [340, 210], [355, 280], [360, 350]];
    nodes = spec.map(([x, y]) => ({ x, y, px: x, py: y }));
    links = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10], [1, 11], [11, 12], [12, 13]];
    holdFoot = false;
    if (shot) drawDoll();
  }
  function kick(power) {
    nodes.forEach((n, i) => {
      if (i === 2) return;
      n.px = n.x - (Math.random() - 0.4) * 18 * power;
      n.py = n.y + 8 * power;
    });
  }
  function stepDoll() {
    nodes.forEach((n, i) => {
      if (i === grabbed || (holdFoot && i === 8)) return;
      const vx = (n.x - n.px) * 0.98;
      const vy = (n.y - n.py) * 0.98 + 0.35;
      n.px = n.x;
      n.py = n.y;
      n.x += vx;
      n.y += vy;
      if (n.y > 660) { n.y = 660; n.py = n.y; }
    });
    for (let pass = 0; pass < 6; pass++) {
      links.forEach(([a, b], index) => {
        const A = nodes[a];
        const B = nodes[b];
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const dist = Math.hypot(dx, dy) || 1;
        const rest = index >= 10 ? 70 : 90;
        const diff = (dist - rest) / dist;
        const ix = dx * diff * 0.5;
        const iy = dy * diff * 0.5;
        if (a !== grabbed && !(holdFoot && a === 8)) { A.x += ix; A.y += iy; }
        if (b !== grabbed && !(holdFoot && b === 8)) { B.x -= ix; B.y -= iy; }
      });
    }
  }
  function drawDoll() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c9a75b";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(nodes[11].x, nodes[11].y);
    ctx.lineTo(nodes[12].x, nodes[12].y);
    ctx.lineTo(nodes[13].x, nodes[13].y);
    ctx.stroke();
    ctx.strokeStyle = "#1b1822";
    ctx.lineWidth = 16;
    links.slice(0, 10).forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(nodes[a].x, nodes[a].y);
      ctx.lineTo(nodes[b].x, nodes[b].y);
      ctx.stroke();
    });
    ctx.fillStyle = "#6a432c";
    ctx.fillRect(nodes[2].x + 18, nodes[2].y - 20, 28, 36);
    ctx.fillStyle = "#e4c4a8";
    ctx.beginPath();
    ctx.arc(nodes[0].x, nodes[0].y, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2c261e";
    ctx.beginPath();
    ctx.ellipse(nodes[0].x, nodes[0].y - 18, 30, 12, 0, Math.PI, 0);
    ctx.fill();
  }
  function loop() {
    if (shot) return;
    stepDoll();
    drawDoll();
    requestAnimationFrame(loop);
  }
  function pointerPos(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - r.left) * (canvas.width / r.width),
      y: (event.clientY - r.top) * (canvas.height / r.height)
    };
  }
  function grab(event) {
    const p = pointerPos(event);
    let best = -1;
    let bestD = 46;
    nodes.forEach((n, i) => {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < bestD) { best = i; bestD = d; }
    });
    grabbed = best;
    if (grabbed >= 0) canvas.setPointerCapture(event.pointerId);
  }
  function moveGrab(event) {
    if (grabbed < 0) return;
    const p = pointerPos(event);
    const n = nodes[grabbed];
    n.px = n.x;
    n.py = n.y;
    n.x = p.x;
    n.y = p.y;
  }

  bind();
  resetDoll();
  render();
  if (!shot) requestAnimationFrame(loop);
  else drawDoll();

  if (params.get("audit") === "1") {
    const bad = [];
    document.querySelectorAll("button, a, input, textarea").forEach((el) => {
      if (el.closest("[hidden]")) return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      if (r.width < 44 || r.height < 44) {
        bad.push({
          t: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 48),
          w: Math.round(r.width),
          h: Math.round(r.height)
        });
      }
    });
    const words = document.body.innerText;
    document.documentElement.dataset.audit = JSON.stringify({
      bad,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      aaa: /AAA|triple A/i.test(words),
      mira: /\bMira\b/.test(words),
      fal: /\bfal\b/i.test(words)
    });
  }
  window.__ragdollzReady = true;
})();
