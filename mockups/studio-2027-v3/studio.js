/* Static mockup. No network, no spend, no production routes. */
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
    return `≈ ${Number.isInteger(v) ? v : v} credits estimated`;
  };

  const JOBS = [
    { id: "image", name: "Images" },
    { id: "people", name: "People" },
    { id: "places", name: "Places" },
    { id: "fix", name: "Fix and clean" },
    { id: "video", name: "Video" },
    { id: "sound", name: "Sound" },
    { id: "three", name: "3D" },
    { id: "finish", name: "Finishing" },
  ];

  const TOOLS = [
    { id: "img-klein", name: "Quick image", model: "GPT Image 2", price: 1.5, thumb: "img-klein", job: "image", kind: "t2i", run: "Create", sample: "Uttu at the end of the quay, blue hour, one lantern." },
    { id: "img-qwen", name: "Detailed image", model: "Qwen Image 3", price: 9.05, thumb: "img-qwen", job: "image", kind: "t2i", run: "Create", sample: "Close on gold thread, every fibre visible, dusk." },
    { id: "img-flux3", name: "High-quality image", model: "FLUX 3 Image", price: 14.48, thumb: "img-flux3", job: "image", kind: "t2i", run: "Create", sample: "The lakeside vineyard at dusk, large and clear." },
    { id: "img-ideogram", name: "Image with lettering", model: "Ideogram 4.5", price: 9.05, thumb: "img-ideogram", job: "image", kind: "t2i", run: "Create", sample: "A film poster, the words UTTU · THE WEAVER, set cleanly." },
    { id: "img-seedream", name: "Photo image", model: "Seedream 5.5", price: 6.03, thumb: "img-seedream", job: "image", kind: "t2i", run: "Create", sample: "Nora at a café window, natural skin, blue hour." },
    { id: "img-nano", name: "Versatile image", model: "Nano Banana 2.1", price: 13, thumb: "img-nano", job: "image", kind: "t2i", run: "Create", sample: "The same café, told three ways, one quiet strip." },

    { id: "ret-detourer", name: "Remove background", model: "Bria", price: 3.8, thumb: "ret-detourer", job: "people", kind: "i2i", run: "Remove the background", sample: "" },
    { id: "dec-fond", name: "Replace background", model: "Bria", price: 12.07, thumb: "dec-fond", job: "people", kind: "i2i", run: "Replace the background", sample: "Put the vineyard behind her. Keep Nora." },
    { id: "ret-relight", name: "Relight", model: "Bria", price: 12.07, thumb: "ret-relight", job: "people", kind: "i2i", run: "Relight", sample: "Lantern light from the left. Keep the face." },
    { id: "cast-essayage", name: "Virtual try-on", model: "Bria", price: 12.07, thumb: null, job: "people", kind: "i2i", run: "Try it on", sample: "The wool coat, on Nora, same pose." },
    { id: "ret-restaurer", name: "Restore a photo", model: "Bria", price: 12.07, thumb: null, job: "people", kind: "i2i", run: "Restore", sample: "Mend the tear. Keep the year it was taken." },
    { id: "vid-wan", name: "Animate an image", model: "Wan 2.7", price: 105.5, thumb: "vid-wan", job: "people", kind: "i2v", run: "Animate", sample: "She turns her head, once, then holds." },
    { id: "vid-avatar", name: "Talking portrait", model: "Kling", price: 23.63, thumb: "vid-avatar", job: "people", kind: "i2v", run: "Make it talk", sample: "Elio speaks. Mouth closed between the words." },
    { id: "vid-levres", name: "Lip sync", model: "Kling", price: 14.77, thumb: "vid-levres", job: "people", kind: "i2v", run: "Sync the mouth", sample: "Match the mouth to the voice. Do not invent a smile." },

    { id: "dec-saison", name: "Change the season", model: "Bria", price: 12.07, thumb: "dec-saison", job: "places", kind: "i2i", run: "Change the season", sample: "The same lane, now under snow. Do not move the camera." },
    { id: "dec-structure", name: "Keep the layout", model: "Stability", price: 10.55, thumb: "dec-structure", job: "places", kind: "i2i", run: "Keep the layout", sample: "Hold the streets. Render them at blue hour." },
    { id: "ret-elargir", name: "Extend", model: "Bria", price: 6.03, thumb: "ret-elargir", job: "places", kind: "i2i", run: "Extend", sample: "Grow the quay into a wide shot. Soft edge, no frame." },
    { id: "dec-croquis", name: "Sketch to image", model: "Stability", price: 10.55, thumb: "img-croquis", job: "places", kind: "i2i", run: "Render the sketch", sample: "The pencil atelier, rendered, layout held." },
    {
      id: "dec-style", name: "In this style", model: "Stability", price: 10.55, thumb: "dec-style", job: "places", kind: "i2i", run: "Apply the style",
      sample: "The lane, in watercolour. Keep the drawing of the street.",
      modes: [{ id: "reference", name: "From a reference", price: 10.55 }, { id: "transfer", name: "Onto this picture", price: 16.88 }],
    },

    { id: "ret-modifier", name: "Retouch", model: "Seedream 5.5", price: 8.44, thumb: "ret-modifier", job: "fix", kind: "i2i", run: "Retouch", sample: "Light the lantern. Leave the street alone." },
    {
      id: "erase", name: "Erase", model: "Bria", price: 12.07, thumb: "ret-effacer-texte", job: "fix", kind: "i2i", run: "Erase",
      sample: "The bicycle on the left. Keep the chairs and the light.",
      input: "ret-modifier",
      modes: [{ id: "name", name: "Name it", price: 12.07 }, { id: "mask", name: "Paint a mask", price: 6.03 }],
    },
    {
      id: "add-replace", name: "Add or replace", model: "Bria", price: 12.07, thumb: null, job: "fix", kind: "i2i", run: "Place it",
      sample: "A lantern, hung on the bollard.",
      modes: [{ id: "add", name: "Add", price: 12.07 }, { id: "replace", name: "Replace", price: 12.07 }],
    },
    { id: "ret-recolorier", name: "Recolor", model: "Stability", price: 10.55, thumb: "ret-recolorier", job: "fix", kind: "i2i", run: "Recolor", sample: "Her cloak, from ink to crimson." },
    { id: "ret-remplir", name: "Fill an area", model: "Bria", price: 9.05, thumb: "ret-remplir", job: "fix", kind: "i2i", run: "Fill", sample: "Fill the hole in the loom with the same thread." },
    { id: "ret-finaliser", name: "Larger and sharper", model: "SeedVR2", price: 2.11, thumb: "ret-finaliser", job: "fix", kind: "i2i", run: "Sharpen", sample: "" },

    { id: "vid-texte", name: "Video from text", model: "Pruna", price: 22.65, thumb: "vid-texte", job: "video", kind: "t2v", run: "Create the shot", sample: "Rain begins on the quay. The lantern stays still." },
    { id: "vid-omni", name: "From several pictures", model: "Kling", price: 53.17, thumb: "vid-omni", job: "video", kind: "i2v", run: "Create the shot", sample: "Uttu on the night quay, she turns toward the water." },
    { id: "vid-continuer", name: "Continue the shot", model: "Luma Ray 3.2", price: 44.31, thumb: "vid-continuer", job: "video", kind: "i2v", run: "Continue", sample: "Let the boat drift on. Same light." },
    { id: "vid-restyle", name: "Restyle a shot", model: "BFL video edit", price: 45.25, thumb: "vid-restyle", job: "video", kind: "i2v", run: "Restyle", sample: "Keep the motion. Paint it as ink on paper." },
    { id: "vid-recadrer", name: "Extend a video frame", model: "Luma Ray 3.2 · 5 seconds", price: 126.6, thumb: "vid-recadrer", job: "video", kind: "i2v", run: "Extend", sample: "Open the frame from a portrait to a wide quay." },

    { id: "son-voix-ouverte", name: "Voice", model: "From a clip", price: 2.26, thumb: "son-voix-ouverte", job: "sound", kind: "sound", run: "Speak", sample: "The quay keeps its lanterns. She does not look back." },
    { id: "son-dialogue", name: "Dialogue", model: "ElevenLabs", price: 24.14, thumb: "son-dialogue", job: "sound", kind: "sound", run: "Speak", sample: "Elio: The tide is early.\nNora: Then we leave the lamp." },
    { id: "son-bruitage-ouvert", name: "Sound effect", model: "Simple effect", price: 2.46, thumb: "son-bruitage-ouvert", job: "sound", kind: "sound", run: "Make the sound", sample: "Rain on cobbles, close, no music." },

    { id: "3d-point", name: "Image to 3D", model: "Stability", price: 8.44, thumb: "3d-point", job: "three", kind: "mesh", run: "Make the volume", sample: "" },
    { id: "reperage", name: "Scout a place", model: "On this device", price: 0, thumb: "reperage", job: "three", kind: "scout", run: "Scout", sample: "The old town, above the bridges." },

    { id: "mont-titre", name: "Vector title", model: "Recraft", price: 24.14, thumb: "mont-titre", job: "finish", kind: "t2i", run: "Draw the title", sample: "UTTU, over a frame of the quay." },
    { id: "vid-finaliser", name: "Enlarge a video", model: "FlashVSR", price: 25.32, thumb: "vid-finaliser", job: "finish", kind: "i2v", run: "Enlarge", sample: "" },
    { id: "vid-effacer-video", name: "Erase in a video", model: "Bria · 5 seconds", price: 67.9, thumb: "vid-effacer", job: "finish", kind: "i2v", run: "Erase", sample: "The passer-by on the right. Keep the street." },
    {
      id: "vid-bg", name: "Video background", model: "Bria · 5 seconds", price: 52.75, thumb: "vid-detourer", job: "finish", kind: "i2v", run: "Set the background",
      sample: "Nora walking. Keep her, change only what is behind.",
      modes: [{ id: "alpha", name: "Transparent", price: 52.75 }, { id: "green", name: "Green", price: 52.75 }, { id: "place", name: "New place", price: 52.75 }],
    },
  ];

  const byId = (id) => TOOLS.find((t) => t.id === id);
  const toolsIn = (job) => TOOLS.filter((t) => t.job === job);

  const RAIN = {
    logline: "Rain begins on the quay while Uttu waits with the lantern.",
    thinking: "The quay is already the place, and Uttu is already the person. The line adds rain, then a hold. Three shots are enough: empty, she arrives, she stays.",
    reply: "Three shots are on the script. Uttu and the night quay are already in the project. Change a line, or tell me another story in your own words.",
    beats: [
      { title: "The quay, empty", line: "Rain finds the cobbles. The lantern is already lit.", who: "—", where: "Night quay", frame: "Wide", camera: "Still", dur: 5 },
      { title: "She steps in", line: "Uttu comes into the lantern light and turns toward the water.", who: "Uttu", where: "Night quay", frame: "Medium", camera: "Slow push", dur: 8 },
      { title: "She holds", line: "She reads the first line. This is the take we keep.", who: "Uttu", where: "Night quay", frame: "Close", camera: "Locked", dur: 10, kept: true },
    ],
  };

  const state = {
    lang: "en",
    connected: false,
    tab: "script",
    version: "v3",
    toolMode: {},
    sheetPrompt: {},
    ratio: "16:9",
    draft: "",
    logline: RAIN.logline,
    thinking: RAIN.thinking,
    reply: RAIN.reply,
    beats: RAIN.beats.map((b) => ({ ...b })),
    thinkOpen: true,
    asked: "",
    ragStep: "",
  };

  function weave(line) {
    const text = line.trim();
    if (!text) return;
    state.logline = text;
    state.thinking = "I take the sentence as the whole story. I do not look for a prepared case. Opening, change, and a last image we can keep.";
    state.reply = `I read “${text}” as the logline. The three shots below use that sentence. Rename a person or a place if I guessed wrong.`;
    state.beats = [
      { title: "Opening", line: text, who: "Uttu", where: "Night quay", frame: "Wide", camera: "Still", dur: 5 },
      { title: "The change", line: text, who: "Uttu", where: "Night quay", frame: "Medium", camera: "Slow push", dur: 8 },
      { title: "Hold", line: `${text} The last image stays, for a sharper take later.`, who: "Uttu", where: "Night quay", frame: "Close", camera: "Locked", dur: 10, kept: true },
    ];
    state.tab = "script";
  }

  function quote(tool) {
    const picked = state.toolMode[tool.id];
    if (tool.modes && picked) {
      const m = tool.modes.find((x) => x.id === picked);
      if (m) return m.price;
    }
    return tool.price;
  }

  function thumb(tool, alt) {
    if (!tool.thumb) return `<div class="ph" role="img" aria-label="${esc(alt || tool.name)}"><span>${esc(tool.name)}</span></div>`;
    return `<img src="${V(tool.thumb, true)}" alt="${esc(alt || tool.name)}">`;
  }

  function tile(tool) {
    return `<a class="tile" href="#tool/${tool.id}">
      ${thumb(tool)}
      <span class="name">${esc(tool.name)}</span>
      <span class="model">${esc(tool.model)}</span>
      <span class="price">${priceLine(quote(tool))}</span>
    </a>`;
  }

  const TABS = [
    ["script", "Story script"],
    ["audio", "Audio"],
    ["characters", "Characters"],
    ["locations", "Locations"],
    ["props", "Props"],
    ["scenes", "Scenes"],
  ];

  function route() {
    const raw = (location.hash || "#home").slice(1);
    const [path, extra] = raw.split("/");
    return { path: path || "home", extra: extra || "" };
  }

  function render() {
    const { path, extra } = route();
    if (path === "story" && extra && TABS.some(([id]) => id === extra)) state.tab = extra;
    const story = path === "story";
    document.body.classList.toggle("is-story", story);
    document.body.classList.toggle("has-dock", path === "tool" || path === "library" || path === "cinema" || path === "anime");
    const main = document.getElementById("main");
    let html = "";
    if (path === "home") html = homePage();
    else if (path === "story") html = storyPage();
    else if (path === "tools") html = toolsPage(extra);
    else if (path === "tool") html = toolPage(extra);
    else if (path === "library") html = libraryPage();
    else if (path === "ragdollz") html = ragdollPage();
    else if (path === "gaming") html = gamingPage();
    else if (path === "thumbs") html = thumbsPage();
    else if (path === "cinema" || path === "anime") html = closedPage(path);
    else if (path === "learn") html = learnPage();
    else html = homePage();
    main.innerHTML = html;
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const on = el.dataset.nav === path || (el.dataset.nav === "tools" && path === "tool");
      if (el.tagName === "A") el.setAttribute("aria-current", on ? "page" : "false");
    });
    const fab = document.querySelector(".fab");
    if (fab) {
      fab.hidden = !story || window.matchMedia("(min-width: 1080px)").matches;
      fab.dataset.panel = "chat";
    }
  }

  function homePage() {
    const five = toolsIn("image").slice(0, 5).map(tile).join("");
    return `<section class="hero">
      <div class="hero-copy">
        <p class="kicker">StoryWeave</p>
        <h1 class="display">The story <em>comes first</em></h1>
        <p class="lede">Uttu keeps the script, the people, the places, the props, and the shots in one project. The timeline stays open.</p>
        <form class="composer" id="home-story">
          <label class="meta" for="home-line">Any story, in one line</label>
          <input class="bare" id="home-line" name="line" placeholder="A night market, a letter unopened.">
          <button class="primary" type="submit">Open in StoryWeave</button>
        </form>
      </div>
      <div>
        <a class="hero-still" href="#story">
          <img src="${OMNI}" alt="Uttu on the night quay">
          <span class="cap"><span class="kicker">Open project</span><br><strong>The quay at blue hour</strong></span>
        </a>
        <div class="starters">
          <a class="starter" href="#story" data-starter="rain"><img src="${V("vid-continuer", true)}" alt=""><span>Rain on the quay</span></a>
          <a class="starter" href="#story" data-starter="loom"><img src="${PORTRAIT_L}" alt=""><span>The loom at dusk</span></a>
          <a class="starter" href="#story" data-starter="nora"><div class="ph" role="img" aria-label="Nora"><span>Nora</span></div><span>Nora rides home</span></a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="shelf-head"><h2>A picture on its own</h2><a class="text-link" href="#tools">All tools</a></div>
      <p class="lede">Quick credits tools, when the work is one still or one clip. A film is built in Story.</p>
      <div class="grid" style="margin-top:16px">${five}</div>
    </section>

    <section class="section pair-cards">
      <a class="band" href="#ragdollz">
        <img src="${PORTRAIT_L}" alt="">
        <div>
          <h2>RagDollz</h2>
          <p class="lede">A character you can grab. Four views, then a mesh, then a rig, then play.</p>
          <span class="text-link">Open RagDollz</span>
        </div>
      </a>
      <a class="band" href="#gaming">
        <img src="${V("3d-point", true)}" alt="">
        <div>
          <h2>Gaming</h2>
          <p class="lede">Sprite sheets, turnarounds, a multiview mesh, and PBR. Its own section.</p>
          <span class="text-link">Open the entry</span>
        </div>
      </a>
    </section>

    <section class="section">
      <div class="shelf-head"><h2>Two universes</h2><span class="meta">Separate from credits</span></div>
      <div class="universes">
        <a class="uni" href="#cinema"><img src="${PORTRAIT_L}" alt=""><span>Cinema</span></a>
        <a class="uni" href="#anime"><img src="${V("img-croquis", true)}" alt=""><span>Anime</span></a>
      </div>
    </section>`;
  }

  function storyBar() {
    return `<div class="story-bar">
      <div>
        <p class="meta">Project</p>
        <h1>The quay at blue hour</h1>
      </div>
      <button class="quiet" type="button" data-panel="version">Version ${esc(state.version)}</button>
      <button class="primary" type="button" data-panel="export">Export</button>
      <a class="quiet" href="#library">In the library</a>
    </div>`;
  }

  function chat() {
    return `<aside class="chat">
      <div class="uttu-row"><img src="${PORTRAIT}" alt=""><strong>Uttu</strong></div>
      <details class="think" ${state.thinkOpen ? "open" : ""}>
        <summary>Thinking</summary>
        <p>${esc(state.thinking)}</p>
      </details>
      <p class="bubble">${esc(state.reply)}</p>
      <form class="composer" id="story-line">
        <label class="sr" for="story-draft">Tell Uttu</label>
        <textarea class="field" id="story-draft" rows="3" placeholder="Any story. She does not need a prepared case.">${esc(state.draft)}</textarea>
        <button class="primary" type="submit">Tell Uttu</button>
      </form>
    </aside>`;
  }

  function tabRow() {
    return `<div class="tabs-row" role="tablist">${TABS.map(([id, name]) =>
      `<a href="#story" data-tab="${id}" role="tab" aria-current="${state.tab === id ? "page" : "false"}">${esc(name)}</a>`).join("")}</div>`;
  }

  function downloadBtn(what) {
    return `<button class="quiet" type="button" data-download="${esc(what)}">Download</button>`;
  }

  function scriptPane() {
    const beats = state.beats.map((b, i) => `<article class="beat">
      <p class="meta">${i + 1} · ${b.dur} seconds${b.kept ? " · kept" : ""}</p>
      <h3>${esc(b.title)}</h3>
      <p>${esc(b.line)}</p>
    </article>`).join("");
    return `<div class="row-between"><h2>Story script</h2>${downloadBtn("the script")}</div>
      <p class="lede">${esc(state.logline)}</p>
      ${beats}
      <p class="fine">Shots, people, and places are the other tabs. This is the script, not a separate film pipeline.</p>`;
  }

  function audioPane() {
    const voice = byId("son-voix-ouverte");
    const sfx = byId("son-bruitage-ouvert");
    return `<div class="row-between"><h2>Audio</h2>${downloadBtn("the voice")}</div>
      <article class="beat">
        <h3>Voice, on the kept shot</h3>
        <p>The quay keeps its lanterns. She does not look back.</p>
        <p class="meta">${esc(voice.name)} · ${esc(voice.model)}</p>
        <p class="price">${priceLine(voice.price)}</p>
        <button class="primary" type="button" data-run="son-voix-ouverte">Record the line</button>
      </article>
      <article class="beat">
        <h3>Rain</h3>
        <p>Rain on cobbles, close, no music.</p>
        <p class="meta">${esc(sfx.name)} · ${esc(sfx.model)}</p>
        <p class="price">${priceLine(sfx.price)}</p>
        <button class="quiet" type="button" data-run="son-bruitage-ouvert">Make the rain</button>
      </article>
      <p class="fine">Music stays empty until you ask. The four tracks are under this panel.</p>`;
  }

  function charactersPane() {
    const img = byId("img-klein");
    const relight = byId("ret-relight");
    return `<div class="row-between"><h2>Characters</h2>${downloadBtn("Uttu")}</div>
      <p class="lede">Identity from reference stills. The same person can return in another project.</p>
      <article class="asset">
        <img src="${PORTRAIT}" alt="Uttu">
        <div>
          <h3>Uttu</h3>
          <p class="meta">In this project · references below</p>
          <div class="refs" style="margin-top:8px">
            <img src="${PORTRAIT}" alt="">
            <img src="${OMNI}" alt="">
            <img src="${PORTRAIT_L}" alt="">
          </div>
        </div>
      </article>
      <div class="chips">
        <button class="chip" type="button" data-run="img-klein">New from a description · ${priceLine(img.price)}</button>
        <button class="chip" type="button" data-panel="refs">From reference stills</button>
        <button class="chip" type="button" data-run="ret-relight">Relight · ${priceLine(relight.price)}</button>
        <a class="chip" href="#cinema">Turnaround, in Cinema</a>
      </div>
      <article class="asset">
        <div class="ph" role="img" aria-label="Elio"><span>Elio</span></div>
        <div><h3>Elio</h3><p class="meta">Not in this story yet. Add him when a line needs him.</p></div>
      </article>
      <article class="asset">
        <div class="ph" role="img" aria-label="Nora"><span>Nora</span></div>
        <div><h3>Nora</h3><p class="meta">A cyclist. She is a person you can bring in, not a preset costume.</p></div>
      </article>`;
  }

  function locationsPane() {
    const scout = byId("reperage");
    const season = byId("dec-saison");
    return `<div class="row-between"><h2>Locations</h2>${downloadBtn("the night quay")}</div>
      <article class="asset">
        <img src="${QUAY}" alt="The night quay">
        <div>
          <h3>Night quay</h3>
          <p class="meta">Blue hour · wet cobbles · one lantern</p>
        </div>
      </article>
      <div class="chips">
        <button class="chip" type="button" data-run="reperage">Scout a place · ${priceLine(scout.price)}</button>
        <button class="chip" type="button" data-run="dec-saison">Change the season · ${priceLine(season.price)}</button>
        <a class="chip" href="#tool/dec-fond">Replace what is behind</a>
      </div>`;
  }

  function propsPane() {
    const add = byId("add-replace");
    return `<div class="row-between"><h2>Props</h2>${downloadBtn("the lantern")}</div>
      <article class="asset">
        <img src="${V("ret-modifier", true)}" alt="">
        <div>
          <h3>Lantern</h3>
          <p class="meta">On the bollard · used in shot 1</p>
        </div>
      </article>
      <article class="asset">
        <img src="${PORTRAIT_L}" alt="">
        <div>
          <h3>Loom</h3>
          <p class="meta">In the atelier · not in this story’s shots</p>
        </div>
      </article>
      <button class="primary" type="button" data-run="add-replace">Add or replace a prop · ${priceLine(add.price)}</button>`;
  }

  function scenesPane() {
    const shot = byId("vid-omni");
    const up = byId("vid-finaliser");
    const sharp = byId("ret-finaliser");
    const cards = state.beats.map((b, i) => `<article class="beat">
      <div class="row-between"><h3>${i + 1} · ${esc(b.title)}</h3>${b.kept ? `<span class="kicker">Kept</span>` : ""}</div>
      <p>${esc(b.line)}</p>
      <p class="meta">Who ${esc(b.who)} · Where ${esc(b.where)} · ${esc(b.frame)} · ${esc(b.camera)} · ${b.dur} seconds</p>
      <div class="chips" role="group" aria-label="Length">
        ${[5, 8, 10].map((n) => `<button class="chip" type="button" data-dur="${i}:${n}" aria-pressed="${b.dur === n}">${n} seconds</button>`).join("")}
      </div>
      ${b.kept ? `<p class="meta" style="margin-top:8px">Finish raises resolution and sharpness. It does not shoot again.</p>
        <p class="price">${priceLine(up.price)} · ${esc(up.model)}</p>
        <p class="price">${priceLine(sharp.price)} · ${esc(sharp.model)}</p>
        <button class="primary" type="button" data-panel="finish">Sharpen the kept take</button>` : `<button class="quiet" type="button" data-keep="${i}">Keep this take</button>`}
    </article>`).join("");
    return `<div class="row-between"><h2>Scenes</h2>${downloadBtn("the kept take")}</div>
      <p class="lede">Who, where, framing, and camera come from the project. A shot does not start empty.</p>
      <p class="meta">${esc(shot.name)} · ${esc(shot.model)} · ${priceLine(shot.price)}</p>
      ${cards}`;
  }

  function stage() {
    const pane = {
      script: scriptPane, audio: audioPane, characters: charactersPane,
      locations: locationsPane, props: propsPane, scenes: scenesPane,
    }[state.tab] || scriptPane;
    return `<div class="stage-wrap">${tabRow()}<div class="stage">${pane()}</div></div>`;
  }

  function timeline() {
    const total = state.beats.reduce((s, b) => s + b.dur, 0);
    const pics = state.beats.map((b) => `<span class="clip ${b.kept ? "kept" : ""}" style="flex:${b.dur}">${esc(b.title)}</span>`).join("");
    return `<div class="tl" aria-label="Timeline">
      <div class="tl-ruler"><span></span><span>0–${total}s</span></div>
      <div class="tl-row"><span class="tl-label">Picture</span><div class="lane">${pics}</div></div>
      <div class="tl-row"><span class="tl-label">Voice</span><div class="lane"><span class="clip voice">She reads the line</span></div></div>
      <div class="tl-row"><span class="tl-label">Sound</span><div class="lane"><span class="clip">Rain on cobbles</span></div></div>
      <div class="tl-row"><span class="tl-label">Music</span><div class="lane"><span class="clip quiet">Empty</span></div></div>
    </div>`;
  }

  function storyPage() {
    return `${storyBar()}<div class="workspace">${chat()}${stage()}</div>${timeline()}`;
  }

  function toolsPage(jobId) {
    const blocks = JOBS.map((job) => {
      const list = toolsIn(job.id);
      const shown = jobId && jobId !== job.id ? [] : list;
      if (jobId && jobId !== job.id) return "";
      return `<section class="section" id="job-${job.id}">
        <div class="shelf-head"><h2>${esc(job.name)}</h2><span class="meta">${list.length}</span></div>
        <div class="grid">${shown.map(tile).join("")}</div>
      </section>`;
    }).join("");
    return `<p class="kicker">Credits</p>
      <h1>Tools for <em>one result</em></h1>
      <p class="lede">Grouped by what you are making. Names stay under the picture, with the model and the price. Subscription work is not in this list.</p>
      <div class="chips" style="margin-top:14px">${JOBS.map((j) => `<a class="chip" href="#tools/${j.id}">${esc(j.name)}</a>`).join("")}<a class="chip" href="#tools">All</a></div>
      ${blocks}
      <section class="section">
        <h2>With a subscription</h2>
        <p class="lede">Cinema and Anime keep their own models. A credits account does not buy them here.</p>
        <div class="chips" style="margin-top:12px">
          <a class="chip" href="#cinema">Cinema</a>
          <a class="chip" href="#anime">Anime</a>
        </div>
      </section>`;
  }

  function toolPage(id) {
    const tool = byId(id) || byId("img-klein");
    const mode = state.toolMode[tool.id] || (tool.modes ? tool.modes[0].id : "");
    if (tool.modes && !state.toolMode[tool.id]) state.toolMode[tool.id] = mode;
    const q = quote(tool);
    const prompt = state.sheetPrompt[tool.id] ?? tool.sample ?? "";
    const modes = tool.modes ? `<div class="chips" role="group" aria-label="Mode">${tool.modes.map((m) =>
      `<button class="chip" type="button" data-tool-mode="${m.id}" data-tool="${tool.id}" aria-pressed="${mode === m.id}">${esc(m.name)}</button>`).join("")}</div>` : "";
    const imageBlock = tool.kind === "t2i" || tool.kind === "t2v" || tool.kind === "sound"
      ? ""
      : `<div><span class="meta">Picture</span><img src="${tool.input ? V(tool.input, true) : (tool.job === "people" ? PORTRAIT_L : QUAY)}" alt=""></div>`;
    return `<p class="meta"><a class="text-link" href="#tools/${tool.job}">${esc(JOBS.find((j) => j.id === tool.job).name)}</a></p>
      <h1>${esc(tool.name)}</h1>
      <p class="meta" style="margin-top:6px">${esc(tool.model)}</p>
      <div class="sheet" style="margin-top:18px">
        <div>
          ${modes}
          ${imageBlock}
          <label class="meta" for="sheet-prompt">${tool.kind === "sound" ? "Words" : "Prompt"}</label>
          <textarea class="field" id="sheet-prompt" data-sheet="${tool.id}" rows="4">${esc(prompt)}</textarea>
        </div>
        <div>
          <p class="meta">Example</p>
          ${thumb(tool, `${tool.name}, example`)}
          <p class="meta" style="margin-top:16px">Result</p>
          <div class="result">${state.asked === tool.id ? "Asked. Nothing was sent." : "The result will land here, beside the example."}</div>
        </div>
      </div>
      <div class="actionbar">
        <span class="price">${priceLine(q)}</span>
        <button class="primary" type="button" data-run="${tool.id}">${esc(tool.run)}</button>
        <a class="quiet" href="#story" data-use="characters">Use as character</a>
        <a class="quiet" href="#story" data-use="locations">Use as location</a>
        <a class="quiet" href="#story" data-use="props">Use as prop</a>
        <a class="quiet" href="#story" data-use="scenes">Use in a scene</a>
      </div>
      <div class="dock">
        <span class="price">${priceLine(q)}</span>
        <button class="primary" type="button" data-run="${tool.id}">${esc(tool.run)}</button>
      </div>`;
  }

  function libraryPage() {
    return `<h1 class="display">Your <em>library</em></h1>
      <p class="lede">Projects, and the work inside them. The same still can be used in another story.</p>
      <article class="lib-project">
        <img src="${OMNI}" alt="">
        <div>
          <h2>The quay at blue hour</h2>
          <p class="meta">Obsidian · linked · vault Uttu · note The quay</p>
          <a class="text-link" href="#story">Open in StoryWeave</a>
        </div>
      </article>
      <article class="lib-project">
        <div class="ph" role="img" aria-label="Lumen"><span>Lumen</span></div>
        <div>
          <h2>Lumen, a study</h2>
          <p class="meta">Obsidian · not linked</p>
          <button class="quiet" type="button" data-panel="obsidian">Link Obsidian folder</button>
        </div>
      </article>
      <section class="section">
        <h2>Inside the quay</h2>
        <div class="grid" style="margin-top:12px">
          <article class="tile"><img src="${PORTRAIT}" alt=""><span class="name">Uttu</span><span class="model">Character</span><button class="quiet" type="button" data-download="Uttu">Download</button></article>
          <article class="tile"><img src="${QUAY}" alt=""><span class="name">Night quay</span><span class="model">Location</span><button class="quiet" type="button" data-download="the night quay">Download</button></article>
          <article class="tile"><img src="${V("ret-modifier", true)}" alt=""><span class="name">Lantern</span><span class="model">Prop</span><button class="quiet" type="button" data-download="the lantern">Download</button></article>
          <article class="tile"><img src="${OMNI}" alt=""><span class="name">Kept take</span><span class="model">Scene 3</span><button class="quiet" type="button" data-download="the kept take">Download</button></article>
        </div>
      </section>
      <div class="dock"><a class="primary" href="#story">Back to the story</a></div>`;
  }

  function ragdollPage() {
    const steps = [
      ["Four-view sheet", "Front, three-quarter, side, and back, on one board. This is the picture Tripo reads.", "Bring the board you already have, or draw one in Images.", ""],
      ["Tripo, from the four views", "One mesh from the sheet, not from a single snapshot.", priceLine(232) + ". Standing hypothesis for Tripo image-to-model, not a new measurement.", "tripo"],
      ["Smart Segment", "The clothes come apart from the body: hood, cape, shirt, shorts, socks, shoes.", "Part of the same Tripo run. No second price.", ""],
      ["Mesh Complete", "Hidden cloth is filled in, so a sleeve is a sleeve when the arm lifts.", "Part of the same Tripo run.", ""],
      ["Blender cleanup, bake, and rig", "One sealed black body, no cut at the waist. Weights move onto the shirt and the shorts. Twist bones on the arms. The cape collides with the body.", priceLine(0) + ". The v5 pass is free.", "blender"],
      ["Playable ragdoll", "Grab a part, nudge it, stand him up facing the camera, or drop him. Download the GLB.", "Drag, stand, drop. The file is the result.", "play"],
    ];
    return `<p class="kicker">RagDollz</p>
      <h1 class="display">A character you can <em>grab</em></h1>
      <p class="lede">The path is the one used for G*BOY v5. G*BOY is the worked run on this page. The same steps take a character you bring.</p>
      <div class="workspace rag" style="margin-top:18px">
        <div>
          <img src="${PORTRAIT_L}" alt="" style="border-radius:16px">
          <h2 style="margin-top:16px">Pieces on this run</h2>
          <p class="meta">Body is one sealed mesh. Eyes stay in the texture.</p>
          <div class="chips" style="margin-top:10px">
            ${["Body · sealed", "Hood", "Cape and bow", "Mustard shirt", "Chino shorts", "Cream socks", "Lavender sneakers"].map((n) => `<span class="chip">${n}</span>`).join("")}
          </div>
          <p class="fine" style="margin-top:12px">Nothing runs until you click. This mockup does not send the sheet.</p>
          <p style="margin-top:16px"><a class="text-link" href="#gaming">Gaming sits next to this</a></p>
        </div>
        <ol class="steps">
          ${steps.map((s, i) => `<li>
            <span class="n">${i + 1}</span>
            <div>
              <h3>${esc(s[0])}</h3>
              <p>${esc(s[1])}</p>
              <p class="meta">${esc(s[2])}</p>
              ${s[3] === "tripo" ? `<button class="primary" type="button" data-rag="tripo">${state.ragStep === "tripo" ? "Asked. Nothing was sent." : "Generate the mesh"}</button>` : ""}
              ${s[3] === "play" ? `<div class="chips"><button class="chip" type="button" data-rag="stand">Stand up</button><button class="chip" type="button" data-rag="drop">Drop</button><button class="quiet" type="button" data-download="the ragdoll GLB">Download GLB</button></div>` : ""}
            </div>
          </li>`).join("")}
        </ol>
      </div>`;
  }

  function gamingPage() {
    const items = [
      ["Sprite sheets", "The same character, frame after frame, ready for a game."],
      ["Turnarounds", "A full turn, not three copies of one angle."],
      ["Multiview to 3D", "Several views in, one mesh out."],
      ["PBR", "Color, roughness, and a normal, so the mesh can leave the studio."],
    ];
    return `<p class="kicker">Gaming</p>
      <h1 class="display">Beside <em>RagDollz</em></h1>
      <p class="lede">Sprite sheets, turnarounds, a multiview mesh, and PBR. This entry is the door. The section itself is built next to this mockup.</p>
      <div class="grid" style="margin-top:18px">
        ${items.map(([n, d]) => `<article class="tile"><div class="ph"><span>${esc(n.split(" ")[0])}</span></div><span class="name">${esc(n)}</span><span class="model">${esc(d)}</span></article>`).join("")}
      </div>
      <p style="margin-top:18px"><a class="primary" href="../gaming/index.html">Open the Gaming section</a></p>
      <p class="fine" style="margin-top:8px">That page is the other section. It is not part of this file.</p>`;
  }

  const PLANS = [
    ["Quick image", "C", "img-klein", "A fox in grass. Nothing about speed.", "Uttu’s silhouette at the end of the quay, simple and immediate. Before is the empty quay, after is her shape in the gold light."],
    ["Detailed image", "C", "img-qwen", "Cocoa by a fire. A cliché, not her work.", "A close view of gold loom thread, every fibre readable at card size."],
    ["High-quality image", "C", "img-flux3", "An alpine lake, wallpaper.", "The lakeside vineyard at dusk, large and clear, one world with the quay."],
    ["Photo image", "C", "img-seedream", "A stock smile. The same face returns on Lip sync.", "Nora at a café window, natural skin, blue hour."],
    ["Retouch", "C", "ret-modifier", "A café wipe. The change is invisible when small.", "The lantern on the quay comes on. The street does not move. Gold handle, before on the left."],
    ["Larger and sharper", "C", "ret-finaliser", "A fake mosaic, which is not what the tool does.", "A soft small take of the quay, then the same frame crisp. Real blur, not blocks."],
    ["Erase an object", "C", "ret-effacer-texte", "An armchair wipe. What left is unclear.", "Merged into Erase. A bicycle on the quay, then gone, with the mask stroke still visible."],
    ["Keep the layout", "C", "dec-structure", "Looks like a season swap. No layout cue.", "The lane as line art, then the same lane rendered. The streets do not jump."],
    ["Recolor", "C", "ret-recolorier", "A dark room and a green chair. After only.", "Uttu’s cloak, ink on the left, crimson on the right."],
    ["In this style", "C", "dec-style", "A rainy street. No style reference.", "Merged with Transfer a style. The lane, plus a watercolour chip, then the lane in watercolour."],
    ["Animate an image", "C", "vid-wan", "A white horse on a beach.", "Uttu still, then she turns her head. The loop is the turn."],
    ["Video from text", "C", "vid-texte", "Balloons and lavender, one of three near copies.", "Rain beginning on the quay. The lantern stays."],
    ["Enlarge a video", "C", "vid-finaliser", "Balloons again, plus the fake mosaic.", "The same quay shot, soft 480 on the left, sharp and large on the right."],
    ["Lip sync", "C", "vid-levres", "A laugh, which fights the tool. The redhead again.", "Elio speaking. A gold waveform. A closed mouth between the words."],
    ["Image to 3D", "C", "3d-point", "A grey void. No source, no mesh.", "An Uttu still as a chip, then a turntable mesh, wireframe on one half."],
    ["Vector title", "C", "mont-titre", "Letters with broken crossbars, no frame.", "UTTU · THE WEAVER set cleanly over a frame of the quay."],
    ["Erase with a mask", "F", "ret-effacer-masque", "A dark room. No mask, no before.", "Merged into Erase. Same bicycle, the mask stroke is the explanation."],
    ["Add an object", "F", "ret-ajouter", "The same dark room. Nothing added is visible.", "Merged into Add or replace. A lantern appears on the bollard. Before is the empty post."],
    ["Replace an object", "F", "ret-remplacer-objet", "The same room plus a fern. No before.", "The same merged card. The bollard’s old fitting becomes the lantern."],
    ["Restore a photo", "F", "ret-restaurer", "A clean sepia portrait. No damage.", "Elio’s print, torn and faded on the left, mended on the right. The year stays."],
    ["Virtual try-on", "F", "cast-essayage", "A cropped chin. No garment.", "Nora, a coat chip, then Nora wearing the coat. Same pose."],
    ["Sketch to image", "F", "dec-croquis", "Rooftops at sunset. No sketch.", "A pencil drawing of the atelier, then the rendered room. The drawing stays readable."],
    ["Transfer a style", "F", "dec-transfert", "Street and armchair mashed together.", "Merged into In this style. One card, one watercolour result."],
    ["Erase in a video", "F", "vid-effacer-video", "An empty quay. Nothing is removed.", "A passer-by on the right of the quay, then the same frames without them."],
    ["Remove a video background", "F", "vid-fond-video", "Floating bollard fragments on black.", "Merged into Video background. Nora walking, the street gone, a clean cut."],
    ["Green screen", "F", "vid-vert", "Flat green and broken cut-outs.", "The same merged card, green behind Nora, no floating pieces."],
    ["Replace a video background", "F", "vid-fond-remplacer", "A failed composite, rope and bollard.", "The same merged card, Nora kept, the vineyard behind her."],
  ];

  function thumbsPage() {
    return `<p class="kicker">L’atelier d’Uttu</p>
      <h1>Thumbnail <em>plan</em></h1>
      <p class="lede">Twenty-seven credits cards grade C or F. Each still has to explain the tool at a glance: one world, blue hour and gold, a vertical wipe with before on the left. Nothing on this page was generated.</p>
      <p class="fine" style="margin-top:8px">Cards that merge share one future still. The current files stay until those stills exist. Empty cards on Tools are the ones with no honest stand-in.</p>
      <div class="plan" style="margin-top:18px">
        ${PLANS.map((p) => `<article>
          <p><span class="grade">${esc(p[1])}</span> <strong>${esc(p[0])}</strong></p>
          <p class="meta">Now · ${esc(p[2])} · ${esc(p[3])}</p>
          <p>Must show · ${esc(p[4])}</p>
        </article>`).join("")}
      </div>
      <section class="section">
        <h2>Cards that change</h2>
        <p>Erase keeps Name it and Paint a mask. Add or replace keeps Add and Replace. In this style keeps From a reference and Onto this picture. Video background keeps Transparent, Green, and New place. Each merged card gets the one still described above.</p>
      </section>`;
  }

  function closedPage(which) {
    const cinema = which === "cinema";
    return `<figure class="closed">
      <img src="${cinema ? PORTRAIT_L : V("img-croquis", true)}" alt="">
      <figcaption>
        <h1 class="display"><em>${cinema ? "Cinema" : "Anime"}</em></h1>
        <p class="lede">${cinema ? "Cinema" : "Anime"} is its own universe, with its own models. A credits account stays with the tools.</p>
        <a class="primary" href="#tools">Back to the tools</a>
      </figcaption>
    </figure>
    <div class="dock"><a class="primary" href="#tools">Back to the tools</a></div>`;
  }

  function learnPage() {
    return `<h1 class="display"><em>Learn</em> the studio</h1>
      <p class="lede">One path. The story holds the people, the places, and the shots.</p>
      <div class="plan" style="margin-top:18px">
        <div><h2>Guide</h2><p>StoryWeave is where a project is made. Characters, locations, props, and scenes are tabs in that project. Finish makes a kept take sharper. It does not shoot a new one.</p></div>
        <div><h2>Prompt library</h2>
          <p>Uttu at the end of the quay, blue hour, one lantern.</p>
          <p>The same lane in snow. Do not move the camera.</p>
          <p>Rain on cobbles, close, no music.</p>
        </div>
        <div><h2>Glossary</h2>
          <p><strong>Story</strong> — the project: script, audio, people, places, props, shots, and a four-track timeline.</p>
          <p><strong>Finish</strong> — resolution and sharpness on a take you kept.</p>
          <p><strong>Credit</strong> — the price on a quick tool is an estimate. 211 credits are about one dollar.</p>
          <p><strong>Obsidian</strong> — a folder you link, so a project can be read beside the studio.</p>
        </div>
      </div>
      <p style="margin-top:18px"><a class="text-link" href="#thumbs">Thumbnail plan</a></p>`;
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.hidden = false;
    el.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2400);
  }

  function openPanel(name) {
    const layer = document.getElementById("layer");
    let inner = "";
    if (name === "chat") {
      inner = `<div class="uttu-row"><img src="${PORTRAIT}" alt=""><div><h2>Uttu</h2><p class="meta">Thinking</p></div></div>
        <p>${esc(state.thinking)}</p>
        <p class="lede">${esc(state.reply)}</p>
        <form class="composer" id="story-line-2">
          <label class="sr" for="story-draft-2">Tell Uttu</label>
          <textarea class="field" id="story-draft-2" rows="3" placeholder="Any story. She does not need a prepared case.">${esc(state.draft)}</textarea>
          <button class="primary" type="submit">Tell Uttu</button>
        </form>`;
    } else if (name === "uttu") {
      inner = `<div class="uttu-row"><img src="${PORTRAIT}" alt=""><div><h2>Uttu</h2><p class="meta">On every screen</p></div></div>
        <p class="lede">Tell me the story in StoryWeave, or ask for one picture in Tools.</p>
        <p><a class="primary" href="#story">Open the story</a></p>`;
    } else if (name === "search") {
      inner = `<h2>Search</h2>
        <input class="bare" id="q" placeholder="A tool, a story, a person" style="margin-top:12px">
        <div id="hits" class="menu-list"></div>`;
    } else if (name === "lang") {
      inner = `<h2>Language</h2>
        <div class="menu-list">${["EN", "FR", "DE", "ES"].map((l) => `<button type="button" data-lang="${l}">${l}</button>`).join("")}</div>
        <p class="fine">This mockup keeps the English screens.</p>`;
    } else if (name === "credits") {
      inner = `<h2>1,284 credits</h2>
        <p class="lede">${state.connected ? "Comfy is connected. This mockup still sends nothing." : "Connect Comfy to spend credits in the studio. This mockup does not connect."}</p>
        <button class="primary" type="button" id="connect">${state.connected ? "Connected" : "Connect"}</button>`;
    } else if (name === "more") {
      inner = `<h2>More</h2><div class="menu-list">
        <a href="#learn">Learn</a>
        <a href="#ragdollz">RagDollz</a>
        <a href="#gaming">Gaming</a>
        <a href="#thumbs">Thumbnail plan</a>
        <a href="#cinema">Cinema</a>
        <a href="#anime">Anime</a>
        <button type="button" data-panel="lang">Language</button>
        <button type="button" data-panel="credits">Credits and Connect</button>
      </div>`;
    } else if (name === "version") {
      inner = `<h2>Version</h2>
        <div class="menu-list">${["v1", "v2", "v3"].map((v) => `<button type="button" data-version="${v}">${v}${v === state.version ? " · current" : ""}</button>`).join("")}</div>
        <p class="fine">Switching version does not regenerate the film.</p>`;
    } else if (name === "export") {
      inner = `<h2>Export</h2>
        <p class="lede">The mounted video, picture and the three sound tracks, as one file.</p>
        <p class="fine">This mockup does not write the file.</p>
        <button class="primary" type="button" id="do-export">Export the mounted video</button>`;
    } else if (name === "finish") {
      const up = byId("vid-finaliser");
      const sharp = byId("ret-finaliser");
      inner = `<h2>Sharpen the kept take</h2>
        <p class="lede">Resolution and sharpness only. The shot stays the shot.</p>
        <p class="price">${priceLine(up.price)} · ${esc(up.name)} · ${esc(up.model)}</p>
        <p class="price">${priceLine(sharp.price)} · ${esc(sharp.name)} · ${esc(sharp.model)}</p>
        <button class="primary" type="button" id="do-finish">Sharpen</button>
        <p class="fine">Nothing is sent from this mockup.</p>`;
    } else if (name === "refs") {
      inner = `<h2>From reference stills</h2>
        <p class="lede">Use a still you already have. Uttu’s three references stay with her identity.</p>
        <button class="primary" type="button" data-download="the reference stills">Download the references</button>`;
    } else if (name === "obsidian") {
      inner = `<h2>Link an Obsidian folder</h2>
        <p class="lede">The library then shows the vault and the note beside the project.</p>
        <button class="primary" type="button" id="do-obsidian">Link the folder</button>`;
    } else if (name === "run") {
      const tool = byId(state.runId);
      inner = `<h2>${esc(tool.run)}</h2>
        <p class="meta">${esc(tool.name)} · ${esc(tool.model)}</p>
        <p class="price">${priceLine(quote(tool))}</p>
        <button class="primary" type="button" id="do-run">Confirm</button>
        <p class="fine">Nothing is sent. The balance stays 1,284.</p>`;
    }
    layer.hidden = false;
    layer.innerHTML = `<div class="panel" role="dialog" aria-modal="true"><div class="grab"></div>${inner}</div>`;
    const q = layer.querySelector("#q");
    if (q) {
      const fill = () => {
        const query = q.value.trim().toLowerCase();
        const tools = TOOLS.filter((t) => !query || t.name.toLowerCase().includes(query)).slice(0, 6);
        const stories = ["The quay at blue hour", "Rain on the quay", "The loom at dusk", "Nora rides home"].filter((s) => !query || s.toLowerCase().includes(query));
        layer.querySelector("#hits").innerHTML = [
          ...stories.map((s) => `<a href="#story">${esc(s)}</a>`),
          ...tools.map((t) => `<a href="#tool/${t.id}">${esc(t.name)}</a>`),
        ].join("") || `<p class="meta">Nothing under that name.</p>`;
      };
      q.addEventListener("input", fill);
      fill();
      q.focus();
    }
  }

  function closePanel() {
    const layer = document.getElementById("layer");
    layer.hidden = true;
    layer.innerHTML = "";
  }

  document.body.addEventListener("click", (e) => {
    const layer = document.getElementById("layer");
    if (e.target === layer) { closePanel(); return; }
    const panelBtn = e.target.closest("[data-panel]");
    if (panelBtn && layer.hidden) {
      const name = panelBtn.dataset.panel === "uttu" && document.body.classList.contains("is-story")
        ? "chat" : panelBtn.dataset.panel;
      openPanel(name);
      return;
    }
    if (panelBtn && !layer.hidden && panelBtn.dataset.panel !== "more") {
      openPanel(panelBtn.dataset.panel);
      return;
    }
    const lang = e.target.closest("[data-lang]");
    if (lang) {
      state.lang = lang.dataset.lang;
      document.querySelector(".lang").textContent = state.lang;
      closePanel();
      return;
    }
    if (e.target.id === "connect") {
      state.connected = true;
      openPanel("credits");
      return;
    }
    const version = e.target.closest("[data-version]");
    if (version) {
      state.version = version.dataset.version;
      closePanel();
      render();
      return;
    }
    if (e.target.id === "do-export") {
      closePanel();
      toast("Export asked. No file was written.");
      return;
    }
    if (e.target.id === "do-finish") {
      closePanel();
      state.asked = "finish";
      toast("Sharpen asked. Nothing was sent.");
      return;
    }
    if (e.target.id === "do-obsidian") {
      closePanel();
      toast("Folder link asked. Nothing was connected.");
      return;
    }
    if (e.target.id === "do-run") {
      state.asked = state.runId;
      closePanel();
      render();
      return;
    }
    const dl = e.target.closest("[data-download]");
    if (dl) {
      toast(`Download of ${dl.dataset.download} asked. No file was written.`);
      closePanel();
      return;
    }
    const tab = e.target.closest("[data-tab]");
    if (tab) {
      e.preventDefault();
      state.tab = tab.dataset.tab;
      history.replaceState(null, "", "#story/" + state.tab);
      render();
      return;
    }
    const starter = e.target.closest("[data-starter]");
    if (starter) {
      const lines = {
        rain: RAIN.logline,
        loom: "The loom at dusk, and one shuttle moving once.",
        nora: "Nora rides home along the lane before dark.",
      };
      if (starter.dataset.starter === "rain") {
        state.logline = RAIN.logline;
        state.thinking = RAIN.thinking;
        state.reply = RAIN.reply;
        state.beats = RAIN.beats.map((b) => ({ ...b }));
      } else weave(lines[starter.dataset.starter]);
      state.tab = "script";
    }
    const use = e.target.closest("[data-use]");
    if (use) state.tab = use.dataset.use;
    const dur = e.target.closest("[data-dur]");
    if (dur) {
      const [i, n] = dur.dataset.dur.split(":").map(Number);
      state.beats[i].dur = n;
      render();
      return;
    }
    const keep = e.target.closest("[data-keep]");
    if (keep) {
      state.beats.forEach((b, i) => { b.kept = i === Number(keep.dataset.keep); });
      render();
      return;
    }
    const run = e.target.closest("[data-run]");
    if (run) {
      state.runId = run.dataset.run;
      openPanel("run");
      return;
    }
    const rag = e.target.closest("[data-rag]");
    if (rag) {
      state.ragStep = rag.dataset.rag;
      if (rag.dataset.rag === "tripo") toast("Mesh asked. Nothing was sent.");
      if (rag.dataset.rag === "stand") toast("He stands, facing the camera.");
      if (rag.dataset.rag === "drop") toast("He drops, and the cape falls.");
      render();
      return;
    }
    const mode = e.target.closest("[data-tool-mode]");
    if (mode) {
      state.toolMode[mode.dataset.tool] = mode.dataset.toolMode;
      render();
    }
  });

  document.body.addEventListener("submit", (e) => {
    const home = e.target.closest("#home-story");
    const story = e.target.closest("#story-line, #story-line-2");
    if (!home && !story) return;
    e.preventDefault();
    const field = home ? home.line : story.querySelector("textarea");
    const line = (field && field.value || "").trim();
    closePanel();
    if (line) weave(line);
    state.draft = "";
    if (home) location.hash = "#story";
    render();
  });

  document.body.addEventListener("input", (e) => {
    const sheet = e.target.closest("[data-sheet]");
    if (sheet) state.sheetPrompt[sheet.dataset.sheet] = sheet.value;
    if (e.target.id === "story-draft" || e.target.id === "story-draft-2") state.draft = e.target.value;
  });

  window.addEventListener("hashchange", () => { closePanel(); render(); });
  render();
})();
