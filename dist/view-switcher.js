const Q = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class Y {
  pending = /* @__PURE__ */ new Map();
  subscribers = /* @__PURE__ */ new Map();
  constructor() {
    self.addEventListener("message", this.handleMessage);
  }
  call(e, t) {
    const s = Q(), i = { kind: "request", id: s, method: e, params: t };
    return new Promise((a, l) => {
      this.pending.set(s, { resolve: a, reject: l }), self.postMessage(i);
    });
  }
  emit(e, t) {
    const s = { kind: "event", method: e, params: t };
    self.postMessage(s);
  }
  subscribe(e, t) {
    let s = this.subscribers.get(e);
    return s || (s = /* @__PURE__ */ new Set(), this.subscribers.set(e, s)), s.add(t), () => {
      s?.delete(t);
    };
  }
  handleMessage = (e) => {
    const t = e.data;
    if (!(!t || typeof t != "object")) {
      if (t.kind === "response") {
        this.handleResponse(t);
        return;
      }
      t.kind === "push" && this.handlePush(t);
    }
  };
  handleResponse(e) {
    const t = this.pending.get(e.id);
    t && (this.pending.delete(e.id), e.ok ? t.resolve(e.result) : t.reject(new Error(e.error ?? "RPC call failed.")));
  }
  handlePush(e) {
    const t = this.subscribers.get(e.channel);
    if (t?.size)
      for (const s of [...t])
        s(e.payload);
  }
}
let k = null;
const Z = () => (k || (k = new Y()), k), D = /* @__PURE__ */ new Map(), ee = (n) => String(n ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), te = (n) => {
  const e = D.get(n);
  if (e)
    return e;
  const t = n.replace(/\bthis\b/g, "__item"), s = new Function("scope", `with (scope) { return (${t}); }`);
  return D.set(n, s), s;
}, E = (n, e) => {
  try {
    return te(n)(e);
  } catch {
    return "";
  }
}, P = (n, e = 0, t) => {
  const s = [];
  let i = e;
  for (; i < n.length; ) {
    const a = n.indexOf("{{", i);
    if (a === -1)
      return s.push({ type: "text", value: n.slice(i) }), { nodes: s, index: n.length };
    a > i && s.push({ type: "text", value: n.slice(i, a) });
    const l = n.indexOf("}}", a + 2);
    if (l === -1)
      return s.push({ type: "text", value: n.slice(a) }), { nodes: s, index: n.length };
    const d = n.slice(a + 2, l).trim();
    if (i = l + 2, d === "/if" || d === "/each") {
      if (t === d)
        return { nodes: s, index: i };
      s.push({ type: "text", value: `{{${d}}}` });
      continue;
    }
    if (d.startsWith("#if ")) {
      const h = P(n, i, "/if");
      s.push({
        type: "if",
        condition: d.slice(4).trim(),
        children: h.nodes
      }), i = h.index;
      continue;
    }
    if (d.startsWith("#each ")) {
      const h = P(n, i, "/each");
      s.push({
        type: "each",
        source: d.slice(6).trim(),
        children: h.nodes
      }), i = h.index;
      continue;
    }
    s.push({ type: "expr", value: d });
  }
  return { nodes: s, index: i };
}, _ = (n, e) => {
  let t = "";
  for (const s of n) {
    if (s.type === "text") {
      t += s.value;
      continue;
    }
    if (s.type === "expr") {
      t += ee(E(s.value, e));
      continue;
    }
    if (s.type === "if") {
      E(s.condition, e) && (t += _(s.children, e));
      continue;
    }
    const i = E(s.source, e);
    if (Array.isArray(i))
      for (const a of i) {
        const l = Object.create(e);
        l.__item = a, t += _(s.children, l);
      }
  }
  return t;
}, se = (n) => {
  const e = P(n).nodes;
  return (t) => _(e, t);
}, re = (n) => {
  if (typeof n != "function")
    return !1;
  const e = n;
  return e._isSignal === !0 && typeof e.set == "function" && typeof e.subscribe == "function";
}, ne = (n) => {
  let e = n;
  const t = /* @__PURE__ */ new Set(), s = (() => e);
  return s._isSignal = !0, s.set = (i) => {
    if (!Object.is(e, i)) {
      e = i;
      for (const a of t)
        a(e);
    }
  }, s.update = (i) => {
    s.set(i(e));
  }, s.subscribe = (i) => (t.add(i), () => t.delete(i)), s;
}, ie = /* @__PURE__ */ new Set([
  // Worker/message-channel plumbing the RPC layer itself needs.
  "self",
  "postMessage",
  "addEventListener",
  "removeEventListener",
  "dispatchEvent",
  "onmessage",
  "onmessageerror",
  "onerror",
  "onunhandledrejection",
  "onrejectionhandled",
  "name",
  "close",
  // Timers / scheduling.
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "queueMicrotask",
  // Pure computation / encoding -- no network, no storage, no cross-context reach.
  "crypto",
  "Crypto",
  "CryptoKey",
  "SubtleCrypto",
  "TextEncoder",
  "TextDecoder",
  "structuredClone",
  "atob",
  "btoa",
  "URL",
  "URLSearchParams",
  "AbortController",
  "AbortSignal",
  // Pure string -> detached-tree parsing, no network/storage/rendering side
  // effects (parsed <script> tags are inert) -- safe to keep in a worker.
  "DOMParser",
  "XMLSerializer",
  "console",
  "performance",
  "Performance",
  "PerformanceEntry",
  "PerformanceMark",
  "PerformanceMeasure",
  // Standard ECMAScript built-ins.
  "Object",
  "Array",
  "Function",
  "Boolean",
  "Symbol",
  "Error",
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
  "AggregateError",
  "Number",
  "BigInt",
  "Math",
  "Date",
  "String",
  "RegExp",
  "JSON",
  "Promise",
  "Proxy",
  "Reflect",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "FinalizationRegistry",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
  "globalThis",
  "undefined",
  "NaN",
  "Infinity",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURIComponent",
  "decodeURIComponent",
  "encodeURI",
  "decodeURI"
]), oe = () => {
  const n = self;
  for (const e of Object.getOwnPropertyNames(n))
    if (!ie.has(e))
      try {
        delete n[e];
      } catch {
      }
};
oe();
const ce = (n, e) => {
  const t = [];
  for (const s of Object.keys(n)) {
    const i = n[s];
    re(i) && t.push(i.subscribe(() => e()));
  }
  return () => {
    for (const s of t)
      s();
  };
}, ae = (n, e) => new Proxy(
  { payload: e },
  {
    get(t, s) {
      if (typeof s != "string")
        return;
      if (s in t)
        return t[s];
      const i = n[s];
      return typeof i == "function" ? i.bind(n) : i;
    },
    has(t, s) {
      return typeof s != "string" ? !1 : s in t || s in n;
    }
  }
), T = "{{ASSETS}}", le = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, z = (n, e) => {
  const t = e.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !n || !t ? e : `${n.replace(/\/+$/, "")}/${t}`;
}, V = (n, e) => {
  if (!e)
    return n;
  let t = n;
  return t.includes(T) && (t = t.replaceAll(T, e)), t.replace(le, (s, i) => z(e, i));
};
class de {
  constructor(e, t) {
    this.rpc = e, this.selector = t;
  }
  setText(e) {
    this.rpc.emit("dom.setText", { selector: this.selector, text: e });
  }
  setAttribute(e, t) {
    this.rpc.emit("dom.setAttribute", { selector: this.selector, name: e, value: t });
  }
  removeAttribute(e) {
    this.rpc.emit("dom.removeAttribute", { selector: this.selector, name: e });
  }
  setStyle(e, t) {
    this.rpc.emit("dom.setStyle", { selector: this.selector, property: e, value: t });
  }
  addClass(...e) {
    this.rpc.emit("dom.addClass", { selector: this.selector, names: e });
  }
  removeClass(...e) {
    this.rpc.emit("dom.removeClass", { selector: this.selector, names: e });
  }
  toggleClass(e, t) {
    this.rpc.emit("dom.toggleClass", { selector: this.selector, name: e, on: t });
  }
  async getRect() {
    return this.rpc.call("dom.getRect", { selector: this.selector });
  }
}
let ue = class {
  dom;
  assets;
  network;
  media;
  audio;
  metrics;
  storage;
  permissions;
  app;
  _getConfig;
  _getPayload;
  _onRegister;
  _onResizeRegister;
  get config() {
    return this._getConfig();
  }
  /** The full payload the host mounted this widget with (id, name,
   * directory, configuredWidgetId, config) -- most packs only need
   * `config`, but this is available for cases that need the widget's own
   * identity, e.g. distinguishing which manifest entry a shared bundle is
   * running as. */
  get payload() {
    return this._getPayload();
  }
  on(e, t, s) {
    return this._onRegister(e, t, s);
  }
  /** Pushed by the host's real ResizeObserver on the mount element -- a
   * worker can't do a synchronous getBoundingClientRect() read cheaply
   * (every read would be a round-trip), so this is push, not pull. */
  onResize(e) {
    return this._onResizeRegister(e);
  }
  /** Internal: called once by createWidgetClass() right after construction. */
  _attach(e) {
    this.dom = e.dom, this.assets = e.assets, this.network = e.network, this.media = e.media, this.audio = e.audio, this.metrics = e.metrics, this.storage = e.storage, this.permissions = e.permissions, this.app = e.app, this._getConfig = e.getConfig, this._getPayload = e.getPayload, this._onRegister = e.onRegister, this._onResizeRegister = e.onResizeRegister;
  }
};
const fe = (n, e) => {
  const t = Z();
  let s = null, i = {}, a = {}, l = "", d = [], h = [], g = !1, b = !1, C = () => {
  };
  const w = /* @__PURE__ */ new Map();
  let M = null;
  const q = (r, o, c) => {
    let u = w.get(r);
    u || (u = /* @__PURE__ */ new Map(), w.set(r, u));
    let f = u.get(o);
    return f || (f = /* @__PURE__ */ new Set(), u.set(o, f), t.emit("on.register", { eventName: r, selector: o })), f.add(c), M ??= t.subscribe("dom-event", (A) => {
      const p = A, y = w.get(p.eventName)?.get(p.selector);
      if (y)
        for (const X of [...y])
          X(p);
    }), () => {
      f?.delete(c);
    };
  }, v = /* @__PURE__ */ new Set();
  let x = null;
  const L = (r) => (v.add(r), x ??= t.subscribe("resize", (o) => {
    const c = o;
    for (const u of [...v])
      u(c);
  }), () => {
    v.delete(r);
  }), O = {
    fetch: (r) => t.call("network.fetch", { url: r }),
    fetchAsDataUrl: (r) => t.call("network.fetchAsDataUrl", { url: r }),
    checkIframeEmbeddable: (r) => t.call("app.checkIframeEmbeddable", { url: r }),
    request: (r, o) => t.call("network.request", {
      url: r,
      method: o?.method ?? "GET",
      headers: o?.headers,
      body: o?.body
    })
  }, H = {
    get: (r) => t.call("storage.get", { key: r }),
    set: (r, o) => t.call("storage.set", { key: r, value: o }),
    remove: (r) => t.call("storage.remove", { key: r })
  }, R = /* @__PURE__ */ new Map();
  let U = null;
  const N = {
    playHls: (r) => t.call("media.playHls", { url: r }),
    stop: () => t.call("media.stop"),
    setVolume: (r) => t.call("media.setVolume", { volume: r }),
    setMuted: (r) => t.call("media.setMuted", { muted: r }),
    on: (r, o) => {
      let c = R.get(r);
      return c || (c = /* @__PURE__ */ new Set(), R.set(r, c)), c.add(o), U ??= t.subscribe("media-event", (u) => {
        const { eventName: f, detail: A } = u, p = R.get(f);
        if (p)
          for (const y of [...p])
            y(A);
      }), () => {
        c?.delete(o);
      };
    }
  }, F = {
    listDevices: (r) => t.call("audio.listDevices", { vendor: r }),
    setVolume: (r, o, c) => t.call("audio.setVolume", { vendor: r, deviceId: o, volumePercent: c }),
    setMuted: (r, o, c) => t.call("audio.setMuted", { vendor: r, deviceId: o, muted: c })
  };
  let I = null, m = null;
  const j = {
    subscribe: (r, o) => (m = o, I ??= t.subscribe("metrics-update", (c) => {
      m?.(c);
    }), t.call("metrics.subscribe", { intervalMs: r }), () => {
      m = null, t.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, $ = {
    has: (r) => d.includes(r),
    get requested() {
      return h;
    }
  }, B = {
    setLoading: (r) => t.emit("app.setLoading", { loading: r }),
    focusView: () => t.call("app.focusView"),
    setRequireFocus: (r) => t.call("app.setRequireFocus", { required: r }),
    isViewFocused: () => t.call("app.isViewFocused"),
    switchView: (r) => t.call("app.switchView", { viewNumber: r })
  }, G = {
    query: (r) => new de(t, r)
  }, K = {
    resolve: (r) => z(l, r)
  }, S = () => {
    if (g = !1, !s || b)
      return;
    const r = ae(s, i), o = V(e.template, l), c = V(e.styles, l), f = se(o)(r);
    t.emit("render", { html: f, styles: c }), s.afterRender?.();
  }, J = () => {
    g || b || (g = !0, queueMicrotask(() => {
      !b && g && S();
    }));
  };
  t.subscribe("init", (r) => {
    const o = r;
    i = o.payload ?? {}, a = o.config ?? {}, l = o.assetsBaseUrl ?? "", d = o.grantedPermissions ?? [], h = o.requestedPermissions ?? [], s = new n(), s._attach({
      dom: G,
      assets: K,
      network: O,
      media: N,
      audio: F,
      metrics: j,
      storage: H,
      permissions: $,
      app: B,
      getConfig: () => a,
      getPayload: () => i,
      onRegister: q,
      onResizeRegister: L
    }), C = ce(s, J), s.onInit?.(), S();
  }), t.subscribe("payload-update", (r) => {
    const o = r;
    i = o.payload ?? {}, a = o.config ?? {}, s?.onUpdate?.(i), S();
  }), t.subscribe("destroy", () => {
    b = !0, g = !1, C(), M?.(), x?.(), U?.(), I?.(), m && (m = null, t.call("metrics.unsubscribe").catch(() => {
    })), s?.onDestroy?.();
  }), t.emit("ready");
};
let he = class extends ue {
  constructor() {
    super(...arguments), this.view = ne(1);
  }
  onInit() {
    this.view.set(this.getConfiguredView()), this.on("click", "[data-view-switcher]", () => {
      this.switchView();
    });
  }
  onUpdate() {
    this.view.set(this.getConfiguredView());
  }
  getConfiguredView() {
    const e = Number(this.config.view ?? 1);
    return Number.isFinite(e) && e >= 1 ? Math.floor(e) : 1;
  }
  async switchView() {
    try {
      await this.app.switchView(this.view());
    } catch (e) {
      console.error("[DisplayDuck View Switcher] failed to switch view", e);
    }
  }
};
const pe = `<div class="view" data-view-switcher>
  <div class="label">{{ view() }}</div>
</div>
`, ge = ".view{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;background:#0000002e;cursor:pointer;-webkit-user-select:none;user-select:none}.label{padding:.2em .45em;font-size:clamp(1.5rem,30cqw,4rem);font-weight:700}", W = fe(he, { template: pe, styles: ge }), me = W, we = { DisplayDuckWidget: W, Widget: me };
export {
  W as DisplayDuckWidget,
  me as Widget,
  we as default
};
