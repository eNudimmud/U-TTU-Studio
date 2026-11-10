// Injected into the proxied Comfy document. It must run before Comfy's module.
// The asset list already sends Authorization. <img> and <video> cannot.
// This script copies that header onto the tile request and, when the src is
// a signed storage URL, loads it through /comfy-media-file on this origin.
// A run started inside a Comfy page waits for the visitor to see the balance and tap Lancer.
import { RUN_GATE_JS } from "./run-gate.ts";

export const COMFY_MEDIA_SW = "/comfy-media-sw.js";

export const COMFY_MEDIA_BOOT = `<script type="module">
let listHeaders = null;
const waiting = [];
function storageHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/\\.+$/, "");
  return host === "storage.googleapis.com" || host === "storage.cloud.google.com" || host.endsWith(".storage.googleapis.com") || host.endsWith(".googleusercontent.com");
}
function routeMedia(raw) {
  try {
    const abs = new URL(raw, location.href);
    if (abs.protocol === "blob:" || abs.protocol === "data:") return null;
    const path = abs.pathname;
    if (abs.origin === location.origin && (path === "/api/view" || path === "/api/viewvideo" || path.startsWith("/api/assets/") || path.startsWith("/api/s/"))) {
      let label = path;
      if (path === "/api/view" || path === "/api/viewvideo") {
        const filename = abs.searchParams.get("filename");
        if (filename) label = path + "?filename=" + filename.slice(0, 96);
        else if (abs.search) label = path + abs.search.slice(0, 80);
      }
      return { href: abs.pathname + abs.search, needsToken: true, label: label };
    }
    if (abs.protocol === "https:" && storageHost(abs.hostname)) {
      return { href: "/comfy-media-file?u=" + encodeURIComponent(abs.href), needsToken: false, label: abs.hostname + path };
    }
  } catch (e) {}
  return null;
}
function note(line) {
  const body = document.body || document.documentElement;
  let box = document.getElementById("uttu-media-note");
  if (!box) {
    box = document.createElement("div");
    box.id = "uttu-media-note";
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:72px;padding:8px 10px;border-radius:8px;background:#2a1a19;color:#ededf0;border:1px solid #ff8577;font:600 12px/1.35 sans-serif";
    body.appendChild(box);
  }
  const count = Number(box.dataset.count || 0) + 1;
  box.dataset.count = String(count);
  box.textContent = count > 1 ? line + " · " + count + " tuiles" : line;
}
function clipRun(text) {
  const clean = String(text || "").replace(/\\s+/g, " ").trim();
  if (!clean || /bearer\\s+\\S+/i.test(clean) || clean.indexOf("eyJ") >= 0) return "";
  return clean.slice(0, 240);
}
function runNote(line) {
  const body = document.body || document.documentElement;
  let box = document.getElementById("uttu-run-note");
  if (!box) {
    box = document.createElement("div");
    box.id = "uttu-run-note";
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;z-index:2147483646;left:8px;right:8px;bottom:128px;max-height:28vh;overflow:auto;padding:8px 10px;border-radius:8px;background:#1f1f23;color:#ededf0;border:1px solid #3a3a41;font:600 12px/1.35 sans-serif";
    body.appendChild(box);
  }
  if (box.textContent !== line) box.textContent = line;
}
function pushRun(lines, text) {
  const line = clipRun(text);
  if (line && lines.indexOf(line) < 0) lines.push(line);
}
function linesFromRun(body) {
  const lines = [];
  const nodes = body && body.node_errors;
  if (nodes && typeof nodes === "object") {
    Object.keys(nodes).forEach((id) => {
      const node = nodes[id] || {};
      const errors = node.errors || [];
      errors.forEach((error) => pushRun(lines, (node.class_type || id) + " — " + (error.message || error.details || "")));
    });
  }
  const error = body && body.error;
  if (error && typeof error === "object") pushRun(lines, (error.type ? error.type + " — " : "") + (error.message || error.details || ""));
  else pushRun(lines, typeof error === "string" ? error : "");
  return lines;
}
function inspectRun(response) {
  try {
    const url = String(response && response.url || "");
    if (url.indexOf("/api/prompt") < 0) return;
    const type = (response.headers.get("content-type") || "");
    if (type.indexOf("json") < 0 || !response.clone) return;
    response.clone().json().then((body) => {
      const lines = linesFromRun(body).slice(0, 4);
      if (lines.length) runNote(lines.join(" · "));
    }).catch(() => {});
  } catch (e) {}
}
function piniaStore(id) {
  const root = document.getElementById("app") || document.querySelector("#vue-app");
  const vueApp = root && root.__vue_app__;
  const pinia = vueApp && vueApp.config && vueApp.config.globalProperties && vueApp.config.globalProperties.$pinia;
  return pinia && pinia._s && pinia._s.get(id);
}
function readMissingFiles(lines) {
  const media = piniaStore("missingMedia");
  const list = media && media.missingMediaCandidates;
  if (!list || !list.length) return;
  const names = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || item.isMissing === false) continue;
    const name = clipRun(item.name);
    if (name && names.indexOf(name) < 0) names.push(name);
  }
  if (!names.length) return;
  const extra = names.length > 3 ? " +" + (names.length - 3) : "";
  pushRun(lines, "fichier manquant — " + names.slice(0, 3).join(", ") + extra);
}
function readRunError() {
  try {
    const lines = [];
    readMissingFiles(lines);
    const store = piniaStore("executionError");
    if (store && store.isErrorOverlayOpen) {
      const found = linesFromRun({ node_errors: store.lastNodeErrors, error: store.lastPromptError });
      for (const line of found) pushRun(lines, line);
      const exec = store.lastExecutionError;
      if (exec) pushRun(lines, (exec.node_type || exec.node_id || "nœud") + " — " + (exec.exception_message || ""));
    }
    if (!lines.length) {
      const box = document.getElementById("uttu-run-note");
      if (box && box.parentNode) box.parentNode.removeChild(box);
      return;
    }
    runNote(lines.slice(0, 4).join(" · "));
  } catch (e) {}
}
function remember(map) {
  const next = {};
  if (map.authorization) next.authorization = map.authorization;
  if (map["x-api-key"]) next["x-api-key"] = map["x-api-key"];
  if (!next.authorization && !next["x-api-key"]) return;
  if (listHeaders && listHeaders.authorization === next.authorization && listHeaders["x-api-key"] === next["x-api-key"]) return;
  listHeaders = next;
  const match = /^Bearer\\s+(\\S+)/i.exec(next.authorization || "");
  if (match) {
    try {
      const worker = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (worker) worker.postMessage({ type: "comfy-token", token: match[1] });
    } catch (e) {}
  }
  const batch = waiting.splice(0);
  for (const item of batch) loadMedia(item);
}
${RUN_GATE_JS}
let uttuBalance = null;
let gateChain = Promise.resolve();
function tellStudio(message) {
  try {
    if (window.parent && window.parent !== window) window.parent.postMessage(message, location.origin);
  } catch (e) {}
}
function noteBalance(credits) {
  if (typeof credits !== "number" || !isFinite(credits)) return;
  const next = Math.round(credits);
  if (next === uttuBalance) return;
  uttuBalance = next;
  tellStudio({ type: "uttu-credits", credits: next, readAt: Date.now() });
}
function balanceUrl(url) {
  return /\\/(customers|billing)\\/balance(\\?|$)/.test(String(url || ""));
}
function readBalanceResponse(response) {
  try {
    if (!response || !response.ok || !response.clone || !balanceUrl(response.url)) return;
    response.clone().json().then((body) => noteBalance(gateBalanceFrom(body))).catch(() => {});
  } catch (e) {}
}
function readStoreBalance() {
  try {
    const store = piniaStore("auth");
    if (store && store.balance) noteBalance(gateBalanceFrom(store.balance));
  } catch (e) {}
}
function promptUrl(href) {
  try { return new URL(href, location.href).pathname.replace(/\\/+$/, "") === "/api/prompt"; } catch (e) { return false; }
}
function gateText(input, init) {
  if (init && typeof init.body === "string") return Promise.resolve(init.body);
  if (input instanceof Request) return input.clone().text().catch(() => "");
  return Promise.resolve("");
}
function gateLine(parent, text, css) {
  const line = document.createElement("p");
  line.textContent = text;
  line.style.cssText = "margin:0 0 6px;" + (css || "");
  parent.appendChild(line);
  return line;
}
function gateAsk(label, decision) {
  return new Promise((resolve) => {
    const host = document.body || document.documentElement;
    const wrap = document.createElement("div");
    wrap.id = "uttu-gate";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "uttu-gate-title");
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(15,15,17,.78);font:500 14px/1.5 var(--font-geist), system-ui,-apple-system,sans-serif;color:#ededf0";
    const card = document.createElement("div");
    card.style.cssText = "width:min(420px,calc(100% - 32px));background:#17171a;border:1px solid #3a3a41;border-radius:12px;padding:20px 20px 16px";
    const title = document.createElement("h2");
    title.id = "uttu-gate-title";
    title.textContent = "Lancer ce rendu ?";
    title.style.cssText = "margin:0 0 10px;font:600 20px/1.2 var(--font-geist), system-ui,-apple-system,sans-serif;color:#ededf0";
    card.appendChild(title);
    gateLine(card, label, "color:#ededf0");
    gateLine(card, decision.line, decision.tone === "block" ? "color:#ff8577" : "color:#ededf0");
    gateLine(card, "Rien ne part sans ce clic. Le studio n’encaisse rien.", "color:#a0a0ab;font-size:12px;margin-top:4px");
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:10px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Annuler";
    cancel.style.cssText = "min-height:44px;padding:10px 18px;border:1px solid #6a6a74;background:transparent;color:#ededf0;border-radius:10px;font:600 14px var(--font-geist), system-ui,sans-serif;cursor:pointer";
    const launch = document.createElement("button");
    launch.type = "button";
    launch.id = "uttu-gate-launch";
    launch.textContent = "Lancer";
    launch.disabled = !decision.allow;
    launch.style.cssText = "min-height:44px;padding:10px 18px;border:1px solid #c9a75b;background:#c9a75b;color:#17130a;border-radius:10px;font:600 14px var(--font-geist), system-ui,sans-serif;cursor:pointer" + (decision.allow ? "" : ";opacity:.45;cursor:not-allowed");
    actions.appendChild(cancel);
    actions.appendChild(launch);
    card.appendChild(actions);
    wrap.appendChild(card);
    const finish = (ok) => {
      document.removeEventListener("keydown", onKey, true);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      resolve(ok);
    };
    const onKey = (event) => {
      if (event.key === "Escape") { event.stopPropagation(); finish(false); }
    };
    cancel.addEventListener("click", () => finish(false));
    launch.addEventListener("click", () => { if (decision.allow) finish(true); });
    document.addEventListener("keydown", onKey, true);
    host.appendChild(wrap);
    cancel.focus();
  });
}
function gateRun(input, init) {
  const next = gateChain.then(() => gateText(input, init)).then((text) => gateAsk(gateLabel(text), gateDecide(uttuBalance)))
    .catch(() => window.confirm("Lancer ce rendu ? Le coût n’est pas calibré. Le temps de calcul est débité sur ton compte."));
  gateChain = next.catch(() => false);
  return next;
}
function gateRefusal() {
  return new Response(JSON.stringify({ error: { type: "uttu_gate", message: "Lancement annulé dans le studio. Rien n’est parti.", details: "" }, node_errors: {} }), { status: 400, headers: { "content-type": "application/json" } });
}
function hookFetch() {
  const orig = window.fetch;
  window.fetch = function (input, init) {
    try {
      const headers = new Headers(init && init.headers);
      if (input instanceof Request) input.headers.forEach((value, key) => { if (!headers.has(key)) headers.set(key, value); });
      const map = {};
      const auth = headers.get("authorization");
      const apiKey = headers.get("x-api-key");
      if (auth) map.authorization = auth;
      if (apiKey) map["x-api-key"] = apiKey;
      remember(map);
    } catch (e) {}
    let href = "";
    let method = "GET";
    try {
      href = typeof input === "string" ? input : String((input && input.url) || "");
      method = String((init && init.method) || (input instanceof Request ? input.method : "GET")).toUpperCase();
    } catch (e) {}
    if (method === "POST" && promptUrl(href)) {
      const self = this;
      const args = arguments;
      return gateRun(input, init).then((ok) => {
        if (!ok) return gateRefusal();
        const sent = orig.apply(self, args);
        try {
          if (sent && sent.then) sent.then(inspectRun);
        } catch (e) {}
        return sent;
      });
    }
    const pending = orig.apply(this, arguments);
    try {
      if (pending && pending.then) {
        pending.then(inspectRun);
        pending.then(readBalanceResponse);
      }
    } catch (e) {}
    return pending;
  };
  const setHeader = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    const key = String(name).toLowerCase();
    if (key === "authorization" || key === "x-api-key") {
      if (!this.__uttuAuth) this.__uttuAuth = {};
      this.__uttuAuth[key] = value;
      remember(this.__uttuAuth);
    }
    return setHeader.apply(this, arguments);
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    try { this.__uttuUrl = String(url || ""); this.__uttuMethod = String(method || "GET").toUpperCase(); } catch (e) {}
    return open.apply(this, arguments);
  };
  const send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    // A run queued by XHR waits behind the same dialog as fetch. Refused: nothing leaves, the page hears an error.
    if (this.__uttuMethod === "POST" && promptUrl(this.__uttuUrl)) {
      const xhr = this;
      const args = arguments;
      gateRun(this.__uttuUrl, { method: "POST", body: typeof body === "string" ? body : undefined }).then((ok) => {
        if (ok) return send.apply(xhr, args);
        try { xhr.dispatchEvent(new ProgressEvent("error")); } catch (e) {}
        try { xhr.dispatchEvent(new ProgressEvent("loadend")); } catch (e) {}
      });
      return;
    }
    try {
      if (balanceUrl(this.__uttuUrl)) {
        this.addEventListener("load", () => {
          try {
            if (this.status !== 200) return;
            const body = this.response && typeof this.response === "object" ? this.response : JSON.parse(this.responseText);
            noteBalance(gateBalanceFrom(body));
          } catch (e) {}
        });
      }
    } catch (e) {}
    return send.apply(this, arguments);
  };
}
function loadMedia(item) {
  const el = item.el;
  if (el.dataset.uttuSrc === item.raw && el.dataset.uttuState === "run") return;
  el.dataset.uttuSrc = item.raw;
  el.dataset.uttuState = "run";
  if (item.routed.needsToken && !listHeaders) {
    el.dataset.uttuState = "wait";
    waiting.push(item);
    return;
  }
  const headers = {};
  if (item.routed.needsToken && listHeaders) {
    if (listHeaders.authorization) headers.authorization = listHeaders.authorization;
    if (listHeaders["x-api-key"]) headers["x-api-key"] = listHeaders["x-api-key"];
  }
  fetch(item.routed.href, { headers: headers, credentials: "include", cache: "no-store" }).then(async (response) => {
    const type = (response.headers.get("content-type") || "").split(";")[0];
    if (!response.ok || type.indexOf("json") >= 0 || type.indexOf("text/") === 0) {
      note(response.status + " " + item.routed.label + (type ? " " + type : ""));
      el.dataset.uttuState = "fail";
      item.nativeSet.call(el, item.raw);
      return;
    }
    const blob = await response.blob();
    if (blob.size > 25000000) {
      note("fichier trop lourd " + item.routed.label);
      el.dataset.uttuState = "fail";
      item.nativeSet.call(el, item.raw);
      return;
    }
    el.dataset.uttuState = "ok";
    if (window.HTMLVideoElement && el instanceof HTMLVideoElement) el.preload = "auto";
    item.nativeSet.call(el, URL.createObjectURL(blob));
  }).catch(() => {
    note("réseau " + item.routed.label);
    el.dataset.uttuState = "fail";
    item.nativeSet.call(el, item.raw);
  });
}
function hookSrc(proto) {
  const desc = Object.getOwnPropertyDescriptor(proto, "src");
  if (!desc || !desc.set || !desc.get) return;
  const nativeSet = desc.set;
  const nativeGet = desc.get;
  Object.defineProperty(proto, "src", {
    configurable: true,
    enumerable: true,
    get() { return nativeGet.call(this); },
    set(value) {
      const raw = String(value || "");
      if (this.dataset.uttuSrc === raw && (this.dataset.uttuState === "ok" || this.dataset.uttuState === "wait" || this.dataset.uttuState === "run")) return;
      const routed = routeMedia(raw);
      if (!routed) {
        nativeSet.call(this, value);
        return;
      }
      loadMedia({ el: this, raw: raw, routed: routed, nativeSet: nativeSet });
    }
  });
}
hookFetch();
setInterval(readRunError, 1000);
setInterval(readStoreBalance, 2000);
hookSrc(HTMLImageElement.prototype);
if (window.HTMLMediaElement) hookSrc(HTMLMediaElement.prototype);
setTimeout(() => {
  if (listHeaders || !waiting.length) return;
  const stuck = waiting.splice(0);
  for (const item of stuck) {
    note("aucun jeton sur la liste · " + item.routed.label);
    item.el.dataset.uttuState = "fail";
    item.nativeSet.call(item.el, item.raw);
  }
}, 8000);
function tokenFrom(parsed) {
  if (typeof parsed === "string") {
    try { parsed = JSON.parse(parsed); } catch (e) { return ""; }
  }
  const manager = parsed && parsed.stsTokenManager;
  const token = manager && manager.accessToken;
  const exp = Number(manager && manager.expirationTime);
  if (typeof token === "string" && token && (!(exp > 0) || exp > Date.now() + 15000)) return token;
  return "";
}
function readLocal() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("firebase:authUser:")) continue;
      const token = tokenFrom(JSON.parse(localStorage.getItem(key) || "null"));
      if (token) return token;
    }
  } catch (e) {}
  return "";
}
function readSession() {
  try {
    const token = sessionStorage.getItem("Comfy.Workspace.Token") || "";
    const exp = Number(sessionStorage.getItem("Comfy.Workspace.ExpiresAt"));
    if (token && (!(exp > 0) || exp > Date.now() + 15000)) return token;
  } catch (e) {}
  return "";
}
function arm(token) {
  if (!token) return;
  let maxAge = 3300;
  const parts = token.split(".");
  if (parts.length === 3) {
    try {
      const body = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const payload = JSON.parse(atob(body + "=".repeat((4 - (body.length % 4)) % 4)));
      const exp = Number(payload && payload.exp) * 1000;
      if (exp > Date.now() + 60000) maxAge = Math.floor((exp - Date.now()) / 1000) - 30;
    } catch (e) {}
  }
  document.cookie = "__Host-uttu_media=" + encodeURIComponent(token) + "; Path=/; Secure; SameSite=Lax; Max-Age=" + maxAge;
}
async function readIdb() {
  try {
    if (indexedDB.databases) {
      const known = await indexedDB.databases();
      const row = known.find((db) => db && db.name === "firebaseLocalStorageDb");
      if (!row || !(row.version > 0)) return "";
    }
    const database = await new Promise((resolve) => {
      const open = indexedDB.open("firebaseLocalStorageDb");
      let created = false;
      open.onupgradeneeded = () => {
        created = true;
        try { open.transaction.abort(); } catch (e) {}
      };
      open.onsuccess = () => {
        const db = open.result;
        if (created || !db.objectStoreNames.contains("firebaseLocalStorage")) {
          try { db.close(); } catch (e) {}
          resolve(null);
          return;
        }
        resolve(db);
      };
      open.onerror = () => resolve(null);
    });
    if (!database) return "";
    const rows = await new Promise((resolve) => {
      try {
        const request = database.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => resolve([]);
      } catch (e) { resolve([]); }
    });
    try { database.close(); } catch (e) {}
    for (const row of rows) {
      const token = tokenFrom(row && (row.value || row));
      if (token) return token;
    }
  } catch (e) {}
  return "";
}
async function readToken() {
  const local = readLocal();
  if (local) return local;
  const stored = await readIdb();
  if (stored) return stored;
  return readSession();
}
function publish(worker, token) {
  if (worker) worker.postMessage({ type: "comfy-token", token: token });
}
try {
  let current = await readToken();
  arm(current);
  const sync = async () => {
    const next = await readToken();
    if (next) arm(next);
    current = next;
    publish(navigator.serviceWorker && (navigator.serviceWorker.controller || null), next);
  };
  if ("serviceWorker" in navigator) {
    const reg = await navigator.serviceWorker.register(${JSON.stringify(COMFY_MEDIA_SW)});
    await Promise.race([navigator.serviceWorker.ready, new Promise((resolve) => setTimeout(resolve, 4000))]);
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 4000);
        navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(timer); resolve(); }, { once: true });
      });
    }
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 4000);
      navigator.serviceWorker.addEventListener("message", (event) => {
        if (event.data && event.data.type === "comfy-token-ack") { clearTimeout(timer); resolve(); }
      });
      publish(navigator.serviceWorker.controller || reg.active, current);
    });
    const post = () => sync().then(() => publish(navigator.serviceWorker.controller || reg.active, current));
    setInterval(post, 1000);
    document.addEventListener("visibilitychange", post);
  }
} catch (e) {}
try {
  const entry = document.querySelector("script[data-comfy-main]");
  if (entry) await import(entry.getAttribute("src"));
} catch (e) {}
</script>`;
