/* Static mockup behaviour. No network, no spend, no production routes. */
(function () {
  const V = (id, big) => `../../public/exemples/vignettes/${id}${big ? "@2x" : ""}.webp`;
  const PORTRAIT = "../../public/images/uttu-portrait.webp";
  const PORTRAIT_L = "../../public/images/uttu-portrait-large.webp";
  const QUAY = V("ret-angles-decor", true);
  const OMNI = V("vid-omni", true);

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

  const priceLine = (n) => {
    const v = Math.round(Number(n) * 100) / 100;
    const s = Number.isInteger(v) ? String(v) : String(v);
    return `≈ ${s} credits estimated`;
  };

  const JOBS = [
    { id: "image", name: "Make an image" },
    { id: "video", name: "Make a video" },
    { id: "people", name: "People and motion" },
    { id: "change", name: "Change an image" },
    { id: "sound", name: "Sound" },
    { id: "three", name: "3D" },
    { id: "finish", name: "Finish" },
  ];

  const TOOLS = [
    { id: "img-klein", name: "Quick image", model: "GPT Image 2", price: 1.5, thumb: "img-klein", job: "image", kind: "t2i", run: "Create", sample: "Uttu at the end of the quay, blue hour, one lantern." },
    { id: "img-qwen", name: "Detailed image", model: "Qwen Image 3", price: 9.05, thumb: "img-qwen", job: "image", kind: "t2i", run: "Create", sample: "Close on gold thread, every fibre visible, dusk." },
    { id: "img-flux3", name: "High-quality image", model: "FLUX 3 Image", price: 14.48, thumb: "img-flux3", job: "image", kind: "t2i", run: "Create", sample: "The lakeside vineyard at dusk, large and clear." },
    { id: "img-ideogram", name: "Image with lettering", model: "Ideogram 4.5", price: 9.05, thumb: "img-ideogram", job: "image", kind: "t2i", run: "Create", sample: "A film poster, the words UTTU · THE WEAVER, set cleanly." },
    { id: "img-seedream", name: "Photo image", model: "Seedream 5.5", price: 6.03, thumb: "img-seedream", job: "image", kind: "t2i", run: "Create", sample: "Nora at a café window, natural skin, blue hour." },
    { id: "img-nano", name: "Versatile image", model: "Nano Banana 2.1", price: 13, thumb: "img-nano", job: "image", kind: "t2i", run: "Create", sample: "The same café, told three ways, one quiet strip." },

    { id: "vid-texte", name: "Video from text", model: "Pruna", price: 22.65, thumb: "vid-texte", job: "video", kind: "t2v", run: "Create the shot", sample: "Rain begins on the quay. The lantern stays still." },
    { id: "vid-omni", name: "From several pictures", model: "Kling", price: 53.17, thumb: "vid-omni", job: "video", kind: "i2v", run: "Create the shot", sample: "Uttu on the night quay, she turns toward the water." },
    { id: "vid-continuer", name: "Continue the shot", model: "Luma Ray 3.2", price: 44.31, thumb: "vid-continuer", job: "video", kind: "i2v", run: "Continue", sample: "Let the boat drift on. Same light." },
    { id: "vid-restyle", name: "Restyle a shot", model: "BFL video edit", price: 45.25, thumb: "vid-restyle", job: "video", kind: "i2v", run: "Restyle", sample: "Keep the motion. Paint it as ink on paper." },
    { id: "vid-recadrer", name: "Extend a video frame", model: "Luma Ray 3.2 · 5 seconds", price: 126.6, thumb: "vid-recadrer", job: "video", kind: "i2v", run: "Extend", sample: "Open the frame from a portrait to a wide quay." },
    { id: "vid-finaliser", name: "Enlarge a video", model: "FlashVSR", price: 25.32, thumb: "vid-finaliser", job: "video", kind: "i2v", run: "Enlarge", sample: "" },

    { id: "ret-detourer", name: "Remove background", model: "Bria", price: 3.8, thumb: "ret-detourer", job: "people", kind: "i2i", run: "Remove the background", sample: "" },
    { id: "dec-fond", name: "Replace background", model: "Bria", price: 12.07, thumb: "dec-fond", job: "people", kind: "i2i", run: "Replace the background", sample: "Put the vineyard behind her. Keep Nora." },
    { id: "ret-relight", name: "Relight", model: "Bria", price: 12.07, thumb: "ret-relight", job: "people", kind: "i2i", run: "Relight", sample: "Lantern light from the left. Keep the face." },
    { id: "cast-essayage", name: "Virtual try-on", model: "Bria", price: 12.07, thumb: null, job: "people", kind: "i2i", run: "Try it on", sample: "The wool coat, on Nora, same pose." },
    { id: "ret-restaurer", name: "Restore a photo", model: "Bria", price: 12.07, thumb: null, job: "people", kind: "i2i", run: "Restore", sample: "Mend the tear. Keep the year it was taken." },
    { id: "vid-wan", name: "Animate an image", model: "Wan 2.7", price: 105.5, thumb: "vid-wan", job: "people", kind: "i2v", run: "Animate", sample: "She turns her head, once, then holds." },
    { id: "vid-avatar", name: "Talking portrait", model: "Kling", price: 23.63, thumb: "vid-avatar", job: "people", kind: "i2v", run: "Make it talk", sample: "Elio speaks. Mouth closed between the words." },
    { id: "vid-levres", name: "Lip sync", model: "Kling", price: 14.77, thumb: "vid-levres", job: "people", kind: "i2v", run: "Sync the mouth", sample: "Match the mouth to the voice. Do not invent a smile." },

    { id: "ret-modifier", name: "Retouch", model: "Seedream 5.5", price: 8.44, thumb: "ret-modifier", job: "change", kind: "i2i", run: "Retouch", sample: "Light the lantern. Leave the street alone." },
    { id: "dec-saison", name: "Change the season", model: "Bria", price: 12.07, thumb: "dec-saison", job: "change", kind: "i2i", run: "Change the season", sample: "The same lane, now under snow. Do not move the camera." },
    { id: "dec-structure", name: "Keep the layout", model: "Stability", price: 10.55, thumb: "dec-structure", job: "change", kind: "i2i", run: "Keep the layout", sample: "Hold the streets. Render them at blue hour." },
    { id: "ret-elargir", name: "Extend", model: "Bria", price: 6.03, thumb: "ret-elargir", job: "change", kind: "i2i", run: "Extend", sample: "Grow the quay into a wide shot. Soft edge, no frame." },
    { id: "dec-croquis", name: "Sketch to image", model: "Stability", price: 10.55, thumb: "img-croquis", job: "change", kind: "i2i", run: "Render the sketch", sample: "The pencil atelier, rendered, layout held." },
    {
      id: "dec-style", name: "In this style", model: "Stability", price: 10.55, thumb: "dec-style", job: "change", kind: "i2i", run: "Apply the style",
      sample: "The lane, in watercolour. Keep the drawing of the street.",
      modes: [{ id: "reference", name: "From a reference", price: 10.55 }, { id: "transfer", name: "Onto this picture", price: 16.88 }],
    },
    { id: "ret-recolorier", name: "Recolor", model: "Stability", price: 10.55, thumb: "ret-recolorier", job: "change", kind: "i2i", run: "Recolor", sample: "Her cloak, from ink to crimson." },
    {
      id: "erase", name: "Erase", model: "Bria", price: 12.07, thumb: "ret-effacer-texte", job: "change", kind: "i2i", run: "Erase",
      sample: "The bicycle on the left. Keep the chairs and the light.",
      input: "ret-modifier",
      modes: [{ id: "name", name: "Name it", price: 12.07 }, { id: "mask", name: "Paint a mask", price: 6.03 }],
    },
    {
      id: "add-replace", name: "Add or replace", model: "Bria", price: 12.07, thumb: null, job: "change", kind: "i2i", run: "Place it",
      sample: "A lantern, hung on the bollard.",
      modes: [{ id: "add", name: "Add", price: 12.07 }, { id: "replace", name: "Replace", price: 12.07 }],
    },
    { id: "ret-remplir", name: "Fill an area", model: "Bria", price: 9.05, thumb: "ret-remplir", job: "change", kind: "i2i", run: "Fill", sample: "Fill the hole in the loom with the same thread." },
    { id: "ret-finaliser", name: "Larger and sharper", model: "SeedVR2", price: 2.11, thumb: "ret-finaliser", job: "change", kind: "i2i", run: "Sharpen", sample: "" },

    { id: "son-voix-ouverte", name: "Voice", model: "From a clip", price: 2.26, thumb: "son-voix-ouverte", job: "sound", kind: "sound", run: "Speak", sample: "The quay keeps its lanterns. She does not look back." },
    { id: "son-dialogue", name: "Dialogue", model: "ElevenLabs", price: 24.14, thumb: "son-dialogue", job: "sound", kind: "sound", run: "Speak", sample: "Elio: The tide is early.\nNora: Then we leave the lamp." },
    { id: "son-bruitage-ouvert", name: "Sound effect", model: "Simple effect", price: 2.46, thumb: "son-bruitage-ouvert", job: "sound", kind: "sound", run: "Make the sound", sample: "Rain on cobbles, close, no music." },

    { id: "3d-point", name: "Image to 3D", model: "Stability", price: 8.44, thumb: "3d-point", job: "three", kind: "mesh", run: "Make the volume", sample: "" },
    { id: "reperage", name: "Scout a place", model: "On this device", price: 0, thumb: "reperage", job: "three", kind: "scout", run: "Scout", sample: "The old town, above the bridges." },

    { id: "mont-titre", name: "Vector title", model: "Recraft", price: 24.14, thumb: "mont-titre", job: "finish", kind: "t2i", run: "Draw the title", sample: "UTTU, over a frame of the quay." },
    { id: "vid-effacer-video", name: "Erase in a video", model: "Bria · 5 seconds", price: 67.9, thumb: "vid-effacer", job: "finish", kind: "i2v", run: "Erase", sample: "The passer-by on the right. Keep the street." },
    {
      id: "vid-bg", name: "Video background", model: "Bria · 5 seconds", price: 52.75, thumb: "vid-detourer", job: "finish", kind: "i2v", run: "Set the background",
      sample: "Nora walking. Keep her, change only what is behind.",
      modes: [{ id: "alpha", name: "Transparent", price: 52.75 }, { id: "green", name: "Green", price: 52.75 }, { id: "place", name: "New place", price: 52.75 }],
    },
  ];

  const byId = (id) => TOOLS.find((t) => t.id === id);
  const jobById = (id) => JOBS.find((j) => j.id === id);
  const toolsIn = (job) => TOOLS.filter((t) => t.job === job);

  const state = {
    prompt: "",
    mode: "image",
    ratio: "16:9",
    lang: "en",
    connected: false,
    toolMode: {},
    sheetPrompt: {},
    story: "rain",
    source: "describe",
    desc: "A lighthouse keeper in a wool coat, scarf, and boots, carrying a lantern.",
    assetId: "coat",
    gen: "tripo",
    second: false,
    complete: false,
    held: 0,
    did3d: false,
    didCombine: false,
    projects: 2,
    idea: "Uttu waits on the quay while the rain begins.",
    panels: [
      "The quay, empty, at blue hour",
      "Rain finds the cobbles",
      "Uttu steps into the frame",
      "She looks out at the water",
      "The lantern flares",
      "She turns, and holds",
    ],
    sheetDrawn: false,
    clipReady: false,
    ideaAction: "",
  };
  const SHEET_CREDITS = 9;
  const CLIP_CREDITS = 1100;

  const lists = {
    describe: [
      { id: "body", name: "Body", kind: "one", locked: true },
      { id: "coat", name: "Wool coat", kind: "follows" },
      { id: "scarf", name: "Scarf", kind: "soft" },
      { id: "boots", name: "Boots", kind: "follows" },
      { id: "lantern", name: "Lantern", kind: "rigid" },
    ],
    cast: [
      { id: "body", name: "Body", kind: "one", locked: true },
      { id: "cloak", name: "Cloak", kind: "soft" },
      { id: "hood", name: "Hood", kind: "follows" },
      { id: "cords", name: "Cords", kind: "rigid" },
    ],
    upload: [
      { id: "body", name: "Body", kind: "one", locked: true },
    ],
  };
  state.assets = lists.describe.map((a) => ({ ...a }));

  const KINDS = [
    { id: "one", name: "One piece" },
    { id: "follows", name: "Follows the body" },
    { id: "soft", name: "Soft chain" },
    { id: "rigid", name: "Rigid" },
  ];

  const STORIES = {
    rain: {
      title: "Rain on the quay",
      html: "<em>Rain</em> on the quay",
      line: "Three beats. Each one names its tool and its price before it runs.",
      beats: [
        { t: "Rain begins on the cobbles", tool: "vid-texte", img: V("vid-effacer-video", true) },
        { t: "Uttu steps into the lantern light", tool: "vid-omni", img: OMNI },
        { t: "She reads the first line", tool: "son-voix-ouverte", img: PORTRAIT },
      ],
    },
    loom: {
      title: "The loom at dusk",
      html: "The loom at <em>dusk</em>",
      line: "A quieter story. Still a tool and a price on every beat.",
      beats: [
        { t: "Threads fill the frame", tool: "img-qwen", img: PORTRAIT_L },
        { t: "The shuttle moves once", tool: "vid-wan", img: PORTRAIT },
        { t: "A title settles over the shot", tool: "mont-titre", img: V("mont-titre", true) },
      ],
    },
    nora: {
      title: "Nora rides home",
      html: "<em>Nora</em> rides home",
      line: "Nora is not drawn yet. The beats are ready for her still.",
      beats: [
        { t: "The lane, just before dark", tool: "dec-saison", img: V("dec-saison", true) },
        { t: "She passes the fountain", tool: "vid-texte", ph: "Nora" },
        { t: "Two lines, her and Elio", tool: "son-dialogue", img: V("son-dialogue", true) },
      ],
    },
  };

  function quote(tool) {
    const picked = state.toolMode[tool.id];
    if (tool.modes && picked) {
      const m = tool.modes.find((x) => x.id === picked);
      if (m) return m.price;
    }
    return tool.price;
  }

  function routeIntent() {
    const text = state.prompt.toLowerCase();
    if (/\bstory|storyboard|\bbeats?\b/.test(text)) {
      return { href: "#story", line: "Uttu opens Story for this.", priceLine: "", go: "Open Story" };
    }
    let tool;
    if (state.mode === "sound" || /\b(voice|dialogue|narrat|sound)\b/.test(text)) tool = byId("son-voix-ouverte");
    else if (/\b(erase|remove the)\b/.test(text)) tool = byId("erase");
    else if (/\b(3d|volume|mesh)\b/.test(text)) tool = byId("3d-point");
    else if (/\brelight\b/.test(text)) tool = byId("ret-relight");
    else if (state.mode === "video" || /\b(video|shot|rain|animate)\b/.test(text)) tool = byId("vid-texte");
    else tool = byId("img-klein");
    return {
      href: `#tool/${tool.id}`,
      line: `Uttu routes this to ${tool.name} · ${tool.model}`,
      priceLine: priceLine(quote(tool)),
      go: "Route",
    };
  }

  function thumb(tool, alt, big) {
    const label = esc(alt || tool.name);
    if (!tool.thumb) return `<div class="ph" role="img" aria-label="${label}"><span>Atelier</span></div>`;
    return `<img src="${V(tool.thumb, big)}" alt="${label}">`;
  }

  function tile(tool) {
    return `<a class="tile" href="#tool/${tool.id}">
      ${thumb(tool)}
      <span class="name">${esc(tool.name)}</span>
      <span class="model">${esc(tool.model)}</span>
      <span class="price">${priceLine(quote(tool))}</span>
    </a>`;
  }

  function parse() {
    const parts = (location.hash || "#create").slice(1).split("/").filter(Boolean);
    return { root: parts[0] || "create", a: parts[1] || "", b: parts[2] || "", parts };
  }

  function syncShell() {
    const { root } = parse();
    const more = root === "learn" || root === "ragdollz" || root === "cinema" || root === "anime";
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const id = el.dataset.nav;
      const on = id === "more" ? more : id === root || (id === "create" && (root === "film" || root === "job" || root === "tool"));
      if (on) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    const lang = { en: "EN", fr: "FR", de: "DE", es: "ES" }[state.lang] || "EN";
    document.querySelectorAll(".lang").forEach((b) => { b.textContent = lang; });
    const titles = {
      create: "Create", story: "Story", library: "Library", learn: "Learn",
      ragdollz: "RagDollz", cinema: "Cinema", anime: "Anime", film: "Film",
      job: "Tools", tool: "Tool",
    };
    document.title = `U*TTU Studio — ${titles[root] || "Create"}`;
  }

  function dockFlag() {
    const on = !!document.querySelector(".tray, .actionbar");
    document.body.classList.toggle("has-dock", on);
  }

  function render() {
    const { root, a, b } = parse();
    const main = document.getElementById("main");
    let html = "";
    if (root === "story") html = a === "board" ? storyBoard(b || state.story) : storyStart();
    else if (root === "job") html = jobPage(a);
    else if (root === "tool") html = toolPage(a);
    else if (root === "film") html = filmPage(a || "cast");
    else if (root === "library") html = libraryPage();
    else if (root === "ragdollz") html = ragdollPage();
    else if (root === "cinema" || root === "anime") html = closedPage(root);
    else if (root === "learn") html = learnPage();
    else html = createPage();
    main.innerHTML = `<div class="wrap">${html}</div>`;
    syncShell();
    dockFlag();
    const at = new URLSearchParams(location.search).get("at");
    if (at) {
      const el = document.getElementById(at);
      if (el) el.scrollIntoView({ block: "start" });
    } else window.scrollTo(0, 0);
  }

  function createPage() {
    const r = routeIntent();
    const shelves = JOBS.map((job) => {
      const all = toolsIn(job.id);
      const shown = all.length > 5 ? all.slice(0, 5) : all;
      const more = all.length > 5 ? `<a href="#job/${job.id}">See all</a>` : `<a href="#job/${job.id}">See all</a>`;
      return `<section class="section">
        <div class="shelf-head"><h2>${esc(job.name)}</h2>${more}</div>
        <div class="row">${shown.map(tile).join("")}</div>
      </section>`;
    }).join("");
    return `
      <div class="intro">
        <div>
          <h1 class="display">What do you want to <em>make</em>?</h1>
          <form class="composer" id="ask">
            <label class="sr" for="prompt">Describe it for Uttu</label>
            <textarea id="prompt" rows="2" placeholder="Describe it. Uttu will route you.">${esc(state.prompt)}</textarea>
            <div class="chips" role="group" aria-label="Kind">
              ${["image", "video", "sound"].map((m) => `<button class="chip" type="button" data-mode="${m}" aria-pressed="${state.mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join("")}
              ${["16:9", "9:16", "1:1"].map((m) => `<button class="chip" type="button" data-ratio="${m}" aria-pressed="${state.ratio === m}">${m}</button>`).join("")}
            </div>
            <div class="composer-foot">
              <p class="route-line" id="route-live">${esc(r.line)}</p>
              <p class="price" id="route-price">${esc(r.priceLine)}</p>
              <button class="primary phone-hide" type="submit">${esc(r.go)}</button>
            </div>
          </form>
        </div>
        <div>
          <a class="hero" href="#story">
            <video autoplay muted loop playsinline poster="${V("vid-parler")}" src="${V("vid-parler").replace(".webp", ".webm")}"></video>
            <span class="hero-copy">
              <span class="meta">Story</span>
              <strong>Start a story with Uttu</strong>
            </span>
          </a>
          <div class="starters">
            <a href="#story">Idea to 15-second film</a>
            <a href="#story/board/rain">Rain on the quay</a>
            <a href="#story/board/loom">The loom at dusk</a>
            <a href="#story/board/nora">Nora rides home</a>
          </div>
        </div>
      </div>

      <section class="section">
        <div class="shelf-head"><h2>Make a film</h2><span class="meta">The quay at blue hour</span></div>
        <div class="steps5">
          ${filmModes().map((m) => `<a class="step-tile" href="#film/${m.id}">
            <img src="${m.img}" alt="">
            <span>${m.name}</span>
            <small>${esc(m.count)}</small>
          </a>`).join("")}
        </div>
      </section>

      <a class="band" href="#ragdollz">
        <img src="${PORTRAIT}" alt="">
        <div>
          <h2>RagDollz</h2>
          <p class="lede">Any character you bring, in separate pieces, then a rigged ragdoll. Your design, not a preset.</p>
          <span class="text-link">Open RagDollz</span>
        </div>
      </a>

      <div id="jobs">${shelves}</div>

      <section class="section">
        <div class="shelf-head"><h2>Two universes</h2><span class="meta">Separate from credits</span></div>
        <div class="universes">
          <a class="uni" href="#cinema"><img src="${PORTRAIT_L}" alt=""><span>Cinema</span></a>
          <a class="uni" href="#anime"><img src="${V("img-croquis", true)}" alt=""><span>Anime</span></a>
        </div>
      </section>
      ${phoneDock(r.priceLine, r.go, "dock-go")}`;
  }

  function phoneDock(price, label, id) {
    return `<div class="tray phone-dock">
      <div class="tray-go">
        ${price ? `<span class="price" id="dock-price">${esc(price)}</span>` : ""}
        <button class="primary" type="button" id="${id || "dock-go"}">${esc(label)}</button>
      </div>
    </div>`;
  }

  function filmModes() {
    return [
      { id: "cast", name: "Cast", img: PORTRAIT, count: "Uttu" },
      { id: "set", name: "Set", img: QUAY, count: "Night quay" },
      { id: "shoot", name: "Shoot", img: OMNI, count: "2 takes" },
      { id: "edit", name: "Edit", img: V("vid-parler"), count: "1 timeline" },
      { id: "finish", name: "Finish", img: OMNI, count: "Kept take" },
    ];
  }

  function jobPage(id) {
    const job = jobById(id) || JOBS[0];
    const list = toolsIn(job.id);
    return `<h1>${esc(job.name)}</h1>
      <p class="lede">${list.length} tools. The name stays under the picture, with the model and the price.</p>
      <div class="grid" style="margin-top:22px">${list.map(tile).join("")}</div>`;
  }

  function toolPage(id) {
    const tool = byId(id) || byId("erase");
    const mode = state.toolMode[tool.id] || (tool.modes ? tool.modes[0].id : "");
    if (tool.modes && !state.toolMode[tool.id]) state.toolMode[tool.id] = mode;
    const q = quote(tool);
    const prompt = state.sheetPrompt[tool.id] ?? tool.sample ?? "";
    const inputSrc = tool.input ? V(tool.input, true) : (tool.job === "people" ? PORTRAIT_L : QUAY);
    const modes = tool.modes ? `<div class="chips" role="group" aria-label="Mode">${tool.modes.map((m) =>
      `<button class="chip" type="button" data-tool-mode="${m.id}" data-tool="${tool.id}" aria-pressed="${mode === m.id}">${esc(m.name)}</button>`).join("")}</div>` : "";
    const promptBlock = tool.kind === "mesh" || tool.kind === "scout" && !tool.sample
      ? ""
      : `<label class="meta" for="sheet-prompt">${tool.kind === "sound" ? "Words" : "Prompt"}</label>
         <textarea class="field" id="sheet-prompt" data-sheet="${tool.id}" rows="4">${esc(prompt)}</textarea>`;
    const imageBlock = tool.kind === "t2i" || tool.kind === "t2v" || tool.kind === "sound"
      ? ""
      : `<div class="drop">
          <span class="meta">${tool.kind === "scout" ? "Place" : "Picture"}</span>
          <img src="${tool.kind === "scout" ? V("reperage", true) : inputSrc}" alt="">
          <button class="quiet" type="button" data-panel="soon">Replace</button>
        </div>`;
    const ratio = (tool.kind === "t2i" || tool.kind === "t2v")
      ? `<div class="chips" role="group" aria-label="Frame">${["16:9", "9:16", "1:1"].map((m) =>
          `<button class="chip" type="button" data-ratio="${m}" aria-pressed="${state.ratio === m}">${m}</button>`).join("")}</div>`
      : "";
    return `<h1>${esc(tool.name)}</h1>
      <p class="meta" style="margin-top:8px">${esc(tool.model)}</p>
      <div class="sheet" style="margin-top:22px">
        <div class="stack">
          ${modes}
          ${imageBlock}
          ${promptBlock}
          ${ratio}
        </div>
        <div>
          <div class="example">
            <span class="meta">Example</span>
            ${thumb(tool, `${tool.name}, example`, true)}
          </div>
          <div class="example" style="margin-top:18px">
            <span class="meta">Result</span>
            <div class="result">The result will land here, beside the example.</div>
          </div>
        </div>
      </div>
      <div class="actionbar fixed-phone">
        <span class="price">${priceLine(q)}</span>
        <button class="primary" type="button" data-panel="run" data-run-name="${esc(tool.run)}">${esc(tool.run)}</button>
        <div class="send">
          <a class="quiet" href="#film/cast">Send to Cast</a>
          <a class="quiet" href="#film/set">Send to Set</a>
          <a class="quiet" href="#film/shoot">Send to Shoot</a>
          <a class="quiet" href="#film/edit">Send to Edit</a>
        </div>
      </div>`;
  }

  function storyStart() {
    const cards = [
      ["rain", "Rain on the quay", V("vid-effacer-video", true)],
      ["loom", "The loom at dusk", PORTRAIT_L],
      ["nora", "Nora rides home", ""],
    ];
    const sheet = state.panels.map((line, i) => `<div class="panel6">
      <div class="cell">
        <span class="fine">Panel ${i + 1} · 2.5 s</span>
        <span>${state.sheetDrawn ? "Redraw asked" : "Hand-drawn panel"}</span>
      </div>
      <label class="sr" for="beat-${i}">Panel ${i + 1}</label>
      <input class="bare" id="beat-${i}" data-beat="${i}" value="${esc(line)}">
      <button class="quiet" type="button" data-redraw="${i}">Redraw panel</button>
    </div>`).join("");
    return `<div class="quick">
      <div class="quick-intro">
        <p class="meta">Story · quick start</p>
        <h1>Idea to <em>15-second film</em></h1>
        <p class="lede">One character. One line. A sheet, then a clip.</p>
        <p class="meta">1 · Character and a one-line idea</p>
        <img class="stage-still who-still" src="${PORTRAIT}" alt="Character, Uttu">
        <button class="quiet" type="button" data-panel="character">Replace character</button>
        <label class="meta" for="idea">One-line idea</label>
        <input class="bare" id="idea" value="${esc(state.idea)}">
      </div>
      <div class="quick-sheet">
        <div class="shelf-head"><h2>Six-panel sheet</h2><span class="meta">Edit any line</span></div>
        <div class="sheet6">${sheet}</div>
        ${state.clipReady ? `<div class="result" style="margin-top:16px">The 15-second clip is held for the timeline. Nothing was sent.</div>` : ""}
      </div>
      <div class="quick-actions">
        <p class="meta">2 · GPT Image 2 draws one hand-drawn sheet</p>
        <p class="price">${priceLine(SHEET_CREDITS)}</p>
        <button class="primary" type="button" data-redraw="all">${state.sheetDrawn ? "Regenerate the sheet" : "Draw the sheet"}</button>
        <p class="meta">3 · Seedance 2.0 · 15 seconds · 16:9 · 2.5 seconds a panel</p>
        <p class="fine">The same character, in order, in one clip.</p>
        <p class="price">${priceLine(CLIP_CREDITS)}</p>
        <button class="primary phone-hide" type="button" id="animate-clip">Animate</button>
        <p class="meta">4 · Send the clip to the timeline</p>
        <a class="text-link" href="#story/board/film15">Send to the timeline</a>
        <p class="fine">Placeholder prices, not a measured quote. Nothing runs until you click.</p>
      </div>
    </div>
    <section class="section">
      <div class="shelf-head"><h2>Full editor</h2><span class="meta">The advanced path</span></div>
      <p class="lede">Open a story on the timeline, with a tool and a price on every beat.</p>
      <div class="starter-grid story-start">
        ${cards.map(([id, name, src]) => `<a class="starter" href="#story/board/${id}">
          ${src ? `<img src="${src}" alt="">` : `<div class="ph" role="img" aria-label="Nora"><span>Nora</span></div>`}
          <span class="name" style="font-weight:600">${esc(name)}</span>
        </a>`).join("")}
      </div>
    </section>
    ${phoneDock(priceLine(CLIP_CREDITS), "Animate", "dock-animate")}`;
  }

  function quickTimeline() {
    const clip = state.clipReady
      ? "The 15-second clip is on the timeline. Trim it, or open a panel."
      : "Animate on the quick start, then the clip lands here. The six panels are already marked.";
    const marks = state.panels.map((line, i) => `<a href="#story">
      <div class="ph"><span>${i + 1}</span></div>
      <span class="fine">${i * 2.5}–${(i + 1) * 2.5} s</span>
      <span class="name" style="font-size:14px">${esc(line)}</span>
    </a>`).join("");
    return `<div class="board">
      <aside class="chat">
        <div class="uttu-row"><img src="${PORTRAIT}" alt=""><strong>Uttu</strong></div>
        <p>${clip}</p>
        <p class="meta">Full editor</p>
        <div class="suggest">
          <a class="hit" href="#story">Back to Idea to 15-second film</a>
          <a class="hit" href="#story/board/rain">Rain on the quay</a>
        </div>
      </aside>
      <div>
        <h1>The <em>15-second</em> film</h1>
        <p class="lede">Seedance 2.0 · 16:9 · one clip, the character held across all six panels.</p>
        <p class="price">${priceLine(CLIP_CREDITS)}</p>
        <div class="result clip-well">${state.clipReady ? "Clip held for editing. Nothing was sent." : "The clip will sit here after Animate."}</div>
        <div class="timeline six" aria-label="Timeline">${marks}</div>
      </div>
    </div>
    <div class="tray">
      <div class="tray-items"><span class="meta">Six panels · 2.5 seconds each</span></div>
      <div class="tray-go"><a class="primary" href="#film/edit">Send to Edit</a></div>
    </div>`;
  }

  function storyBoard(id) {
    if (id === "film15") return quickTimeline();
    const story = STORIES[id] || STORIES.rain;
    state.story = story.title ? (STORIES[id] ? id : "rain") : "rain";
    const beats = story.beats.map((b, i) => {
      const tool = byId(b.tool);
      const img = b.ph
        ? `<div class="ph" role="img" aria-label="${esc(b.ph)}"><span>${esc(b.ph)}</span></div>`
        : `<img src="${b.img}" alt="">`;
      return `<article class="beat">
        ${img}
        <div>
          <h3>${esc(b.t)}</h3>
          <p class="meta">${esc(tool.name)} · ${esc(tool.model)}</p>
          <p class="price">${priceLine(quote(tool))}</p>
        </div>
      </article>`;
    }).join("");
    const strip = story.beats.map((b, i) => {
      const tool = byId(b.tool);
      const img = b.ph
        ? `<div class="ph" style="width:140px"><span>${esc(b.ph)}</span></div>`
        : `<img src="${b.img}" alt="">`;
      return `<a href="#tool/${tool.id}">${img}<span class="fine">${i + 1} · ${esc(tool.name)}</span><span class="price">${priceLine(quote(tool))}</span></a>`;
    }).join("");
    return `<div class="board">
      <aside class="chat">
        <div class="uttu-row"><img src="${PORTRAIT}" alt=""><strong>Uttu</strong></div>
        <div class="bubble">
          <p>${esc(story.line)}</p>
        </div>
        <p class="meta">Try another opening</p>
        <div class="suggest">
          <a class="hit" href="#story/board/rain">Rain on the quay</a>
          <a class="hit" href="#story/board/loom">The loom at dusk</a>
          <a class="hit" href="#story/board/nora">Nora rides home</a>
          <a class="hit" href="#story">Idea to 15-second film</a>
        </div>
      </aside>
      <div>
        <h1 class="display">${story.html}</h1>
        <div>${beats}</div>
        <div class="timeline" aria-label="Timeline">${strip}</div>
      </div>
    </div>
    <div class="tray">
      <div class="tray-items"><span class="meta">Timeline stays with the story</span></div>
      <div class="tray-go"><a class="primary" href="#film/edit">Send to Edit</a></div>
    </div>`;
  }

  function filmPage(mode) {
    const known = ["cast", "set", "shoot", "edit", "finish"];
    if (!known.includes(mode)) mode = "cast";
    const modes = filmModes().map((m) => `<a class="mode" href="#film/${m.id}" ${m.id === mode ? 'aria-current="page"' : ""}>
      <img src="${m.img}" alt="">
      <b>${m.name}</b>
    </a>`).join("");
    const head = `<p class="meta">The quay at blue hour</p>
      <div class="modes" aria-label="Film">${modes}</div>`;
    let body = "";
    let go = "";
    if (mode === "cast") {
      body = `<h1 class="display"><em>Cast</em></h1>
        <p class="lede">Uttu is already in this project.</p>
        <img class="stage-still" src="${PORTRAIT_L}" alt="Uttu">
        <div class="who"><img src="${PORTRAIT}" alt=""><div><p class="meta">Who</p><p>Uttu</p></div></div>
        <button class="quiet" type="button" data-panel="someone">Describe someone new</button>`;
      go = `<a class="primary" href="#film/set">Continue to Set</a>`;
    } else if (mode === "set") {
      body = `<h1 class="display"><em>Set</em></h1>
        <p class="lede">The night quay is already the place.</p>
        <img class="stage-still" src="${QUAY}" alt="The night quay">
        <div class="who"><img src="${QUAY}" alt=""><div><p class="meta">Where</p><p>The night quay</p></div></div>
        <a class="quiet" href="#tool/reperage">Scout another place</a>`;
      go = `<a class="primary" href="#film/shoot">Continue to Shoot</a>`;
    } else if (mode === "shoot") {
      body = `<h1 class="display"><em>Shoot</em></h1>
        <p class="lede">Who and where come from the project. This step does not start empty.</p>
        <div class="pair">
          <div class="who"><img src="${PORTRAIT}" alt=""><div><p class="meta">Who</p><p>Uttu</p></div></div>
          <div class="who"><img src="${QUAY}" alt=""><div><p class="meta">Where</p><p>The night quay</p></div></div>
        </div>
        <label class="meta" for="shoot-prompt">Shot</label>
        <textarea class="field" id="shoot-prompt" rows="3">Uttu stands on the wet quay. A lantern flickers. She turns toward the water.</textarea>
        <p class="meta" style="margin-top:8px">From several pictures · Kling</p>
        <p class="price">${priceLine(53.17)}</p>`;
      go = `<span class="price">${priceLine(53.17)}</span><button class="primary" type="button" data-panel="run" data-run-name="Shoot">Shoot</button>`;
    } else if (mode === "edit") {
      body = `<h1 class="display"><em>Edit</em></h1>
        <p class="lede">Takes from this project. Keep one. Finish will not invent another.</p>
        <div class="takes">
          <article class="take"><img src="${OMNI}" alt=""><div><p>Uttu on the quay</p><p class="kept">Kept</p></div></article>
          <article class="take"><img src="${V("vid-parler", true)}" alt=""><div><p>She turns</p><p class="meta">Second take</p></div></article>
        </div>`;
      go = `<a class="primary" href="#film/finish">Keep this take</a>`;
    } else {
      body = `<h1 class="display"><em>Finish</em></h1>
        <p class="lede">Finish improves the take you kept. It does not generate a new shot.</p>
        <img class="stage-still" src="${OMNI}" alt="The kept take">
        <p>Kept take · Uttu on the quay</p>
        <div class="suggest" style="margin-top:12px">
          <p class="price">${priceLine(25.32)} · Upscale · FlashVSR</p>
          <p class="price">${priceLine(2.11)} · Enhance · SeedVR2</p>
        </div>`;
      go = `<span class="price">${priceLine(25.32)}</span><button class="primary" type="button" data-panel="run" data-run-name="Upscale the kept take">Upscale</button>`;
    }
    const tray = `<div class="tray">
      <div class="tray-items">
        <a class="tray-bit" href="#film/cast"><img src="${PORTRAIT}" alt=""><span>Uttu</span></a>
        <a class="tray-bit" href="#film/set"><img src="${QUAY}" alt=""><span>Night quay</span></a>
        <a class="tray-bit" href="#film/edit"><img src="${OMNI}" alt=""><span>Kept take</span></a>
      </div>
      <div class="tray-go">${go}</div>
    </div>`;
    return `${head}${body}${tray}`;
  }

  function libraryPage() {
    const extra = state.projects > 2 ? `<article class="project">
      <div class="ph" role="img" aria-label="New project"><span>New</span></div>
      <div><h2>Untitled</h2><p class="meta">Obsidian · not linked</p><p class="fine">Just added on this device.</p></div>
    </article>` : "";
    return `<h1 class="display">Your <em>library</em></h1>
      <p class="lede">Projects, and the work inside them, in one place.</p>
      <article class="project">
        <img src="${OMNI}" alt="">
        <div>
          <h2>The quay at blue hour</h2>
          <p class="meta">Obsidian · linked</p>
          <p class="fine">Vault Uttu · note The quay</p>
        </div>
      </article>
      <article class="project">
        <div class="ph" role="img" aria-label="Lumen"><span>Lumen</span></div>
        <div>
          <h2>Lumen, a study</h2>
          <p class="meta">Obsidian · not linked</p>
          <button class="quiet" type="button" data-panel="obsidian">Link Obsidian folder</button>
        </div>
      </article>
      ${extra}
      <section class="section">
        <h2>Characters</h2>
        <div class="row asset-row"><a class="tile" href="#film/cast"><img src="${PORTRAIT}" alt=""><span class="name">Uttu</span><span class="model">In The quay at blue hour</span></a></div>
      </section>
      <section class="section">
        <h2>Places</h2>
        <div class="row asset-row"><a class="tile" href="#film/set"><img src="${QUAY}" alt=""><span class="name">Night quay</span><span class="model">Set</span></a></div>
      </section>
      <section class="section">
        <h2>Takes</h2>
        <div class="row asset-row">
          <a class="tile" href="#film/edit"><img src="${OMNI}" alt=""><span class="name">Uttu on the quay</span><span class="model">Kept</span></a>
          <a class="tile" href="#film/edit"><img src="${V("vid-parler")}" alt=""><span class="name">She turns</span><span class="model">Second take</span></a>
        </div>
      </section>
      <section class="section">
        <h2>Sounds</h2>
        <div class="row asset-row"><a class="tile" href="#tool/son-bruitage-ouvert">${thumb(byId("son-bruitage-ouvert"))}<span class="name">Rain on cobbles</span><span class="model">Sound effect</span></a></div>
      </section>
      <section class="section">
        <h2>3D</h2>
        <p class="lede">No volumes yet. RagDollz and Image to 3D will file them here.</p>
      </section>
      <div class="tray phone-dock"><div class="tray-go"><button class="primary" type="button" id="new-project">New project</button></div></div>`;
  }

  function assetChips() {
    return state.assets.map((a) => `<span class="asset" ${a.id === state.assetId ? 'aria-current="true"' : ""}>
      <button type="button" data-pick="${a.id}">${esc(a.name)}${a.locked ? " · locked" : ""}</button>
      ${a.locked ? "" : `<button type="button" data-remove="${a.id}" aria-label="Remove ${esc(a.name)}">×</button>`}
    </span>`).join("") + `<button class="chip" type="button" id="add-asset">Add an asset</button>`;
  }

  function planNumbers() {
    const base = state.gen === "rodin" ? 317 : 127;
    const second = state.second ? (state.gen === "rodin" ? 127 : 317) : 0;
    const gen = base + second;
    const combine = 116 + (state.complete ? 106 : 0);
    return { gen, combine, total: gen + combine };
  }

  function ragdollPage() {
    const picked = state.assets.find((a) => a.id === state.assetId) || state.assets[0];
    const plan = planNumbers();
    const over3d = state.held + plan.gen > 400;
    const overCombine = state.held + plan.combine > 400;
    const source = state.source;
    const sourceBody = source === "upload"
      ? `<div class="drop" style="margin-top:12px"><div class="ph" role="img" aria-label="Upload"><span>Your sheet</span></div><p class="meta">Drop a design, or a few views. Each piece you name is built on its own.</p></div>`
      : source === "cast"
        ? `<div class="who" style="margin-top:12px"><img src="${PORTRAIT}" alt=""><div><p>Uttu</p><p class="meta">From Cast · The quay at blue hour. The list on the right is hers, and you can edit it.</p></div></div>`
        : `<label class="meta" for="desc">Description</label>
           <textarea class="field" id="desc" rows="3">${esc(state.desc)}</textarea>
           <p class="fine">Uttu proposed the list from this description. It is not a fixed costume.</p>
           <button class="quiet" type="button" id="ask-list">Ask Uttu for the list</button>`;
    const editor = `<div class="editor">
      <label for="asset-name">${picked.locked ? "Body stays one piece" : "Piece name"}</label>
      <input class="bare" id="asset-name" data-asset="${picked.id}" value="${esc(picked.name)}" ${picked.locked ? "readonly" : ""}>
      <label for="asset-kind">How it moves</label>
      <select class="bare" id="asset-kind" data-kind="${picked.id}" ${picked.locked ? "disabled" : ""}>
        ${KINDS.filter((k) => picked.locked ? k.id === "one" : k.id !== "one").map((k) =>
          `<option value="${k.id}" ${picked.kind === k.id ? "selected" : ""}>${esc(k.name)}</option>`).join("")}
      </select>
    </div>`;
    const steps = [
      ["Bring a character", "A description, an upload, or someone already in Cast.", 0, ""],
      ["Asset list", "Uttu names the pieces. You rename, add, or remove them. The body stays one piece, for every character.", 0, ""],
      ["Multi-view sheet", "Each asset, on its own: front, left, back, right, and a three-quarter.", 0, ""],
      ["Turn each sheet into 3D", "One asset at a time. The price is shown before the click.", plan.gen, "3d"],
      ["Combine", "The chosen assets come together. Hidden areas stay off unless you ask.", plan.combine, "combine"],
      ["Rig and weights", "Blender / Modal rig · coming soon. Not yet approved.", 0, "soon"],
      ["Pose bench and ragdoll", "Six poses, then a playable ragdoll and a GLB download.", 0, ""],
    ];
    return `<div class="rag-grid">
      <div>
        <h1 class="display">RagDollz</h1>
        <p class="lede">A reusable path for any character. You bring the design. Uttu breaks it into pieces. Each piece travels the same steps.</p>
        <div class="chips" role="group" aria-label="Where the character comes from" style="margin-top:16px">
          <button class="chip" type="button" data-source="describe" aria-pressed="${source === "describe"}">Describe</button>
          <button class="chip" type="button" data-source="upload" aria-pressed="${source === "upload"}">Upload</button>
          <button class="chip" type="button" data-source="cast" aria-pressed="${source === "cast"}">From Cast</button>
        </div>
        ${sourceBody}
        <h2 style="margin-top:22px">Pieces</h2>
        <div class="assets">${assetChips()}</div>
        ${editor}
        <p class="meta" style="margin-top:16px">Cap for this character: 400 credits. Reserved ${state.held}.</p>
        <p class="price">Together ${priceLine(plan.total)}</p>
        <p class="fine">${plan.total > 400 ? "That plan is over the 400 credit cap, so the step that breaks it stays off." : "Within the 400 credit cap. Nothing runs until you click."}</p>
        <aside style="margin-top:28px">
          <h2>Example project</h2>
          <p class="lede">G*BOY is a worked run you can open. It is not this template, and its pieces are not the list above.</p>
          <a class="text-link" href="../ragdollz/index.html#example">Look at the example</a>
        </aside>
      </div>
      <div>
        <h2>Seven steps</h2>
        <div class="chips" role="group" aria-label="Generator" style="margin-top:10px">
          <button class="chip" type="button" data-gen="tripo" aria-pressed="${state.gen === "tripo"}">Tripo · ${priceLine(127)}</button>
          <button class="chip" type="button" data-gen="rodin" aria-pressed="${state.gen === "rodin"}">Rodin · ${priceLine(317)}</button>
          <button class="chip" type="button" data-second aria-pressed="${state.second}">Also the other generator</button>
          <button class="chip" type="button" data-complete aria-pressed="${state.complete}">Complete hidden areas · ${priceLine(106)}</button>
        </div>
        <ol class="steps" id="steps">
          ${steps.map((s, i) => `<li>
            <span class="n">${i + 1}</span>
            <div>
              <h3>${esc(s[0])}</h3>
              <p>${esc(s[1])}</p>
              ${s[3] === "soon" ? `<p class="soon">Coming soon</p>` : `<p class="price">${priceLine(s[2])}</p>`}
              ${s[3] === "3d" ? `<button class="primary" type="button" data-paid="3d" ${over3d || state.did3d ? "disabled" : ""}>${state.did3d ? "Waiting on the full flow" : "Generate this asset"}</button>` : ""}
              ${s[3] === "combine" ? `<button class="primary" type="button" data-paid="combine" ${overCombine || state.didCombine ? "disabled" : ""}>${state.didCombine ? "Waiting on the full flow" : "Combine the assets"}</button>` : ""}
              ${s[3] === "soon" ? `<button class="primary" type="button" disabled>Rig and weights</button>` : ""}
            </div>
          </li>`).join("")}
        </ol>
        <p class="fine" style="margin-top:14px">Open the full flow for the sheets, the views, and the pose bench.</p>
        <a class="text-link" href="../ragdollz/index.html">Open the full RagDollz flow</a>
      </div>
    </div>`;
  }

  function closedPage(which) {
    const cinema = which === "cinema";
    const img = cinema ? PORTRAIT_L : V("img-croquis", true);
    const name = cinema ? "Cinema" : "Anime";
    return `<figure class="closed">
      <img src="${img}" alt="">
      <figcaption>
        <h1 class="display"><em>${name}</em></h1>
        <p class="lede">${name} is its own universe. A credits account stays with the tools.</p>
        <a class="primary" href="#create">Back to the tools</a>
      </figcaption>
    </figure>
    <div class="tray phone-dock"><div class="tray-go"><a class="primary" href="#create">Back to the tools</a></div></div>`;
  }

  function learnPage() {
    return `<h1 class="display"><em>Learn</em> the studio</h1>
      <p class="lede">One vocabulary, from the first still to the kept take.</p>
      <div class="glossary">
        <div><h2>Guide</h2><p>Cast chooses who. Set chooses where. Shoot uses both. Edit keeps a take. Finish only improves that take.</p></div>
        <div><h2>Prompt library</h2>
          <p>Uttu at the end of the quay, blue hour, one lantern.</p>
          <p>The same lane in snow. Do not move the camera.</p>
          <p>Rain on cobbles, close, no music.</p>
        </div>
        <div><h2>Glossary</h2>
          <p><strong>Story</strong> — beats, each with a tool and a price, then Send to Edit.</p>
          <p><strong>RagDollz</strong> — any character, in pieces, then a ragdoll.</p>
          <p><strong>Credit</strong> — 211 credits are about one dollar. The price on a tool is an estimate.</p>
          <p><strong>Obsidian</strong> — a folder you link, so a project can be read beside the studio. The library shows whether it is linked.</p>
        </div>
      </div>`;
  }

  function openPanel(name) {
    const layer = document.getElementById("layer");
    let inner = "";
    if (name === "search") {
      inner = `<h2>Search</h2>
        <input class="bare" id="q" type="search" placeholder="Tools, stories, pieces" aria-label="Search">
        <div class="list" id="results"></div>`;
    } else if (name === "credits") {
      inner = `<h2>1,284 credits</h2>
        <p class="lede">${state.connected ? "Connected." : "Not connected."} One menu for the balance and the account.</p>
        <button class="primary" type="button" id="connect">${state.connected ? "Connected" : "Connect"}</button>`;
    } else if (name === "lang") {
      inner = `<h2>Language</h2>
        <div class="list">
          ${[["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"]].map(([id, label]) =>
            `<button type="button" data-lang="${id}">${label}${state.lang === id ? " · current" : ""}</button>`).join("")}
        </div>
        <p class="fine">This mockup keeps the English screens.</p>`;
    } else if (name === "uttu") {
      inner = `<div class="uttu-row"><img src="${PORTRAIT}" alt=""><div><h2>Uttu</h2><p class="meta">Here on every screen</p></div></div>
        <p>Tell me what you want to make, or pick up a story. I will name the tool and the price before anything runs.</p>
        <div class="suggest">
          <a href="#story">Idea to 15-second film</a>
          <a href="#story/board/rain">Start a story on the quay</a>
          <a href="#tool/img-klein">Make a still of Uttu at blue hour</a>
          <a href="#film/finish">Send the kept take to Finish</a>
        </div>`;
    } else if (name === "more") {
      inner = `<h2>More</h2>
        <div class="list">
          <a href="#ragdollz">RagDollz</a>
          <a href="#learn">Learn</a>
          <a href="#cinema">Cinema</a>
          <a href="#anime">Anime</a>
          <button type="button" data-panel="lang">Language</button>
          <button type="button" data-panel="credits">Credits and Connect</button>
        </div>`;
    } else if (name === "run") {
      inner = `<h2>Nothing was sent</h2>
        <p class="lede">The price was on the button before the click. This mockup does not spend credits.</p>
        <button class="primary" type="button" data-close>Close</button>`;
    } else if (name === "soon" || name === "someone" || name === "obsidian" || name === "character") {
      const copy = {
        soon: ["Replace", "A real file would sit in this picture. The mockup does not upload."],
        someone: ["Someone new", "Describe them on Create, or bring them through RagDollz. Cast already holds Uttu for this project."],
        obsidian: ["Obsidian", "Linking a folder is one action, on the project that is not linked yet. This mockup does not open a folder."],
        character: ["Replace character", "Use a still from Cast, or one of your own. This mockup keeps Uttu in the frame."],
      }[name];
      inner = `<h2>${copy[0]}</h2><p class="lede">${copy[1]}</p><button class="primary" type="button" data-close>Close</button>`;
    } else if (name === "idea") {
      const sheet = state.ideaAction === "sheet" || state.ideaAction === "panel";
      const need = state.ideaAction === "need";
      const title = need ? "Draw the sheet first" : sheet ? "Draw the storyboard sheet" : "Animate the 15-second film";
      const amount = sheet || need ? SHEET_CREDITS : CLIP_CREDITS;
      const detail = need
        ? "Seedance follows the six panels. Draw the sheet, then animate."
        : sheet
          ? "GPT Image 2 draws the six panels on one hand-drawn sheet. You can edit a line or redraw."
          : "Seedance 2.0 turns the six panels into one 15-second, 16:9 clip. 2.5 seconds a panel. The character stays consistent.";
      inner = `<h2>${title}</h2>
        <p class="price">${priceLine(amount)}</p>
        <p class="lede">${detail}</p>
        <p class="fine">Placeholder price. Nothing is sent from this mockup.</p>
        <div class="tray-go" style="margin-top:12px">
          ${need ? "" : `<button class="primary" type="button" id="confirm-idea">${sheet ? "Draw" : "Animate"}</button>`}
          <button class="quiet" type="button" data-close>Not now</button>
        </div>`;
    } else if (name === "paid") {
      const plan = planNumbers();
      const which = state.payWhich;
      const amount = which === "combine" ? plan.combine : plan.gen;
      const next = state.held + amount;
      const blocked = next > 400;
      inner = `<h2>${which === "combine" ? "Combine the assets" : "Generate this asset"}</h2>
        <p class="price">${priceLine(amount)}</p>
        <p class="lede">Balance stays 1,284. Reserved after this click would be ${blocked ? state.held : next} of 400.</p>
        <p class="fine">${blocked ? "Over the 400 credit cap. The studio will not run it." : "Nothing runs until you confirm. This mockup still will not spend."}</p>
        <div class="tray-go" style="margin-top:12px">
          <button class="primary" type="button" id="confirm-paid" ${blocked ? "disabled" : ""}>Run this step</button>
          <button class="quiet" type="button" data-close>Not now</button>
        </div>`;
    }
    layer.innerHTML = `<div class="panel" role="dialog" aria-modal="true"><div class="grab"></div>${inner}</div>`;
    layer.hidden = false;
    const q = layer.querySelector("#q");
    if (q) {
      q.focus();
      const paint = () => {
        const query = q.value.trim().toLowerCase();
        const hits = TOOLS.filter((t) => !query || `${t.name} ${t.model} ${jobById(t.job).name}`.toLowerCase().includes(query)).slice(0, 8);
        const stories = ["Idea to 15-second film", "Rain on the quay", "The loom at dusk", "Nora rides home"].filter((s) => !query || s.toLowerCase().includes(query));
        layer.querySelector("#results").innerHTML = [
          ...hits.map((t) => `<a href="#tool/${t.id}">${esc(t.name)}<span class="fine">${esc(jobById(t.job).name)}</span></a>`),
          ...stories.map((s) => `<a href="#story">${esc(s)}<span class="fine">Story</span></a>`),
        ].join("") || `<p class="meta">Nothing under that name.</p>`;
      };
      q.addEventListener("input", paint);
      paint();
    }
    const connect = layer.querySelector("#connect");
    if (connect) connect.addEventListener("click", () => { state.connected = true; openPanel("credits"); });
  }

  function closePanel() {
    const layer = document.getElementById("layer");
    layer.hidden = true;
    layer.innerHTML = "";
  }

  function paintRoute() {
    const r = routeIntent();
    const live = document.getElementById("route-live");
    const price = document.getElementById("route-price");
    const dock = document.getElementById("dock-price");
    const go = document.querySelector(".composer .primary");
    const dockGo = document.getElementById("dock-go");
    if (live) live.textContent = r.line;
    if (price) price.textContent = r.priceLine;
    if (dock) dock.textContent = r.priceLine;
    if (go) go.textContent = r.go;
    if (dockGo && document.getElementById("ask")) dockGo.textContent = r.go;
    document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode)));
    document.querySelectorAll("[data-ratio]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ratio === state.ratio)));
  }

  function onClick(e) {
    const panelBtn = e.target.closest("[data-panel]");
    if (panelBtn && panelBtn.dataset.panel !== "run") {
      openPanel(panelBtn.dataset.panel);
      return;
    }
    if (e.target.closest("[data-close]")) { closePanel(); return; }
    const mode = e.target.closest("[data-mode]");
    if (mode) { state.mode = mode.dataset.mode; paintRoute(); return; }
    const ratio = e.target.closest("[data-ratio]");
    if (ratio) { state.ratio = ratio.dataset.ratio; paintRoute(); return; }
    const toolMode = e.target.closest("[data-tool-mode]");
    if (toolMode) {
      state.toolMode[toolMode.dataset.tool] = toolMode.dataset.toolMode;
      render();
      return;
    }
    if (e.target.closest("#dock-go")) {
      const ask = document.getElementById("ask");
      if (ask) ask.requestSubmit();
      return;
    }
    if (e.target.closest("#dock-animate") || e.target.closest("#animate-clip")) {
      state.ideaAction = state.sheetDrawn ? "clip" : "need";
      openPanel("idea");
      return;
    }
    const redraw = e.target.closest("[data-redraw]");
    if (redraw) {
      state.ideaAction = redraw.dataset.redraw === "all" ? "sheet" : "panel";
      openPanel("idea");
      return;
    }
    if (e.target.closest("#confirm-idea")) {
      if (state.ideaAction === "sheet" || state.ideaAction === "panel") state.sheetDrawn = true;
      if (state.ideaAction === "clip") { state.clipReady = true; state.sheetDrawn = true; }
      closePanel();
      render();
      return;
    }
    if (e.target.closest("#new-project")) { state.projects += 1; render(); return; }
    const source = e.target.closest("[data-source]");
    if (source) {
      state.source = source.dataset.source;
      state.assets = lists[state.source].map((a) => ({ ...a }));
      state.assetId = state.assets[1] ? state.assets[1].id : state.assets[0].id;
      render();
      return;
    }
    const pick = e.target.closest("[data-pick]");
    if (pick) { state.assetId = pick.dataset.pick; render(); return; }
    const remove = e.target.closest("[data-remove]");
    if (remove) {
      state.assets = state.assets.filter((a) => a.id !== remove.dataset.remove);
      state.assetId = state.assets[0].id;
      render();
      return;
    }
    if (e.target.closest("#add-asset")) {
      const id = `p${Date.now()}`;
      state.assets.push({ id, name: "New piece", kind: "follows" });
      state.assetId = id;
      render();
      return;
    }
    if (e.target.closest("#ask-list")) {
      state.assets = lists.describe.map((a) => ({ ...a }));
      state.assetId = "coat";
      render();
      return;
    }
    const gen = e.target.closest("[data-gen]");
    if (gen) { state.gen = gen.dataset.gen; render(); return; }
    if (e.target.closest("[data-second]")) { state.second = !state.second; render(); return; }
    if (e.target.closest("[data-complete]")) { state.complete = !state.complete; render(); return; }
    const paid = e.target.closest("[data-paid]");
    if (paid) { state.payWhich = paid.dataset.paid; openPanel("paid"); return; }
    if (e.target.closest("#confirm-paid")) {
      const plan = planNumbers();
      const amount = state.payWhich === "combine" ? plan.combine : plan.gen;
      if (state.held + amount <= 400) {
        state.held += amount;
        if (state.payWhich === "combine") state.didCombine = true;
        else state.did3d = true;
      }
      closePanel();
      render();
      return;
    }
    const lang = e.target.closest("[data-lang]");
    if (lang) { state.lang = lang.dataset.lang; closePanel(); syncShell(); return; }
    if (e.target.closest("[data-panel='run']")) { openPanel("run"); return; }
  }

  function onInput(e) {
    const t = e.target;
    if (t.id === "prompt") { state.prompt = t.value; paintRoute(); }
    if (t.id === "idea") state.idea = t.value;
    if (t.dataset.beat != null && t.dataset.beat !== "") state.panels[Number(t.dataset.beat)] = t.value;
    if (t.id === "desc") state.desc = t.value;
    if (t.dataset.sheet) state.sheetPrompt[t.dataset.sheet] = t.value;
    if (t.dataset.asset) {
      const a = state.assets.find((x) => x.id === t.dataset.asset);
      if (a && !a.locked) a.name = t.value;
      const chip = document.querySelector(`[data-pick="${t.dataset.asset}"]`);
      if (chip && a) chip.textContent = a.name;
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.dataset.kind) {
      const a = state.assets.find((x) => x.id === t.dataset.kind);
      if (a && !a.locked) a.kind = t.value;
    }
  }

  document.addEventListener("click", (e) => {
    const layer = document.getElementById("layer");
    if (e.target === layer) { closePanel(); return; }
    if (e.target.closest("a[href^='#']")) closePanel();
    onClick(e);
  });
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChange);
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "ask") return;
    e.preventDefault();
    const r = routeIntent();
    if (r.href.startsWith("#tool/")) {
      const id = r.href.slice(6);
      if (state.prompt) state.sheetPrompt[id] = state.prompt;
    }
    location.hash = r.href;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePanel();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPanel("search");
    }
  });
  window.addEventListener("hashchange", () => { closePanel(); render(); });
  if (!location.hash) history.replaceState(null, "", "#create");
  render();
})();
