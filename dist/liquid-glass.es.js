var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const DEFAULTS = {
  ior: 1.5,
  thickness: 44,
  bezel: 30,
  base: 0,
  refr: 1.2,
  profile: 0,
  disp: 0.16,
  dispN: 10,
  frost: 0.5,
  sat: 1.35,
  bright: 1.04,
  tint: "#ffffff",
  tintA: 0,
  lightAngle: -135,
  rimI: 0.8,
  rimW: 1.3,
  rimFar: 0.6,
  glareI: 0.55,
  glareR: 9,
  glareConv: 2.6,
  glareFar: 0.55,
  fresnel: 0.5,
  shadowA: 0.22,
  shadowR: 24,
  shadowY: 8,
  contact: 1.2,
  noInvert: true,
  mergeK: 0,
  cornerN: 3.25,
  adapt: 1,
  veil: 0.035,
  zoom: 1,
  interactive: true,
  maxDpr: 2
};
const PRESETS = {
  default: {},
  regular: { frost: 9, veil: 0.32, sat: 1.45, disp: 0.04, dispN: 5, refr: 0.9, contact: 1.5, shadowA: 0.12 },
  clear: { frost: 3, veil: 0.08, adapt: 0, bright: 1.06, sat: 1.15, disp: 0.1, dispN: 9 },
  thick: { frost: 12, veil: 0.14, sat: 1.5, thickness: 54, bezel: 36, refr: 1.25, disp: 0.06, shadowA: 0.28 },
  prism: { frost: 0, veil: 0.01, disp: 0.36, dispN: 16, refr: 1.6, thickness: 52, bezel: 34, ior: 1.6, glareI: 0.7 },
  subtle: { frost: 5, refr: 0.7, disp: 0.03, dispN: 3, rimI: 0.45, glareI: 0.4, shadowA: 0.14, contact: 0.6 },
  tinted: { frost: 5, tint: "#0a84ff", tintA: 0.3, veil: 0.04 },
  crystal: { frost: 0, veil: 0, sat: 1.1, disp: 0.14, dispN: 16, refr: 1.3, thickness: 90, bezel: 70, profile: 1, noInvert: false, zoom: 1.25, lightAngle: -100, rimI: 0.9, glareI: 0.9, glareR: 18, glareFar: 1.2, fresnel: 0.6 },
  auto: {}
};
const clamp = /* @__PURE__ */ __name((x, a, b) => Math.max(a, Math.min(b, x)), "clamp");
const lerp = /* @__PURE__ */ __name((a, b, t) => a + (b - a) * t, "lerp");
const smoothstep = /* @__PURE__ */ __name((a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}, "smoothstep");
const hexRGB = /* @__PURE__ */ __name((h) => {
  let s = h.replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const n = parseInt(s, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}, "hexRGB");
const lum = /* @__PURE__ */ __name((c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], "lum");
function spectral(P) {
  const N = P.disp <= 1e-4 ? 1 : Math.max(1, Math.min(16, Math.round(P.dispN)));
  const dw = new Float32Array(N * 4);
  if (N <= 1) {
    dw.set([1, 1, 1, 0.5], 0);
    return { dw, N: 1 };
  }
  const g = /* @__PURE__ */ __name((x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2), "g");
  let sr = 0, sg = 0, sb = 0;
  const a = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const r = g(t, 0.1, 0.2) + 0.16 * g(t, 1, 0.12), gg = g(t, 0.5, 0.18), b = g(t, 0.88, 0.18);
    a.push([r, gg, b, t]);
    sr += r;
    sg += gg;
    sb += b;
  }
  a.forEach((v, i) => dw.set([v[0] / sr, v[1] / sg, v[2] / sb, v[3]], i * 4));
  return { dw, N };
}
__name(spectral, "spectral");
class Spring {
  static {
    __name(this, "Spring");
  }
  v;
  t;
  vel;
  k;
  c;
  constructor(v, response = 0.35, damping = 0.8) {
    this.v = v;
    this.t = v;
    this.vel = 0;
    const w = 2 * Math.PI / response;
    this.k = w * w;
    this.c = 2 * damping * w;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = this.k * (this.t - this.v) - this.c * this.vel;
      this.vel += a * h;
      this.v += this.vel * h;
    }
  }
}
function getDisplacementMap({ height, width, radius, depth }) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg height="${height}" width="${width}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="Y" x1="0" x2="0" y1="${Math.ceil(radius / height * 15)}%" y2="${Math.floor(100 - radius / height * 15)}%"><stop offset="0%" stop-color="#0F0"/><stop offset="100%" stop-color="#000"/></linearGradient><linearGradient id="X" x1="${Math.ceil(radius / width * 15)}%" x2="${Math.floor(100 - radius / width * 15)}%" y1="0" y2="0"><stop offset="0%" stop-color="#F00"/><stop offset="100%" stop-color="#000"/></linearGradient></defs><rect x="0" y="0" height="${height}" width="${width}" fill="#808080"/><g filter="blur(2px)"><rect x="0" y="0" height="${height}" width="${width}" fill="#000080"/><rect x="0" y="0" height="${height}" width="${width}" fill="url(#Y)" style="mix-blend-mode:screen"/><rect x="0" y="0" height="${height}" width="${width}" fill="url(#X)" style="mix-blend-mode:screen"/><rect x="${depth}" y="${depth}" height="${height - 2 * depth}" width="${width - 2 * depth}" fill="#808080" rx="${radius}" ry="${radius}" filter="blur(${depth}px)"/></g></svg>`)}`;
}
__name(getDisplacementMap, "getDisplacementMap");
function getDisplacementFilter({ height, width, radius, depth, strength = 100, chromaticAberration = 0 }) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg height="${height}" width="${width}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><defs><filter id="displace" color-interpolation-filters="sRGB"><feImage x="0" y="0" height="${height}" width="${width}" href="${getDisplacementMap({ height, width, radius, depth })}" result="displacementMap"/><feDisplacementMap in="SourceGraphic" in2="displacementMap" scale="${strength + chromaticAberration * 2}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedR"/><feDisplacementMap in="SourceGraphic" in2="displacementMap" scale="${strength + chromaticAberration}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedG"/><feDisplacementMap in="SourceGraphic" in2="displacementMap" scale="${strength}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="displacedB"/><feBlend in="displacedR" in2="displacedG" mode="screen"/><feBlend in2="displacedB" mode="screen"/></filter></defs></svg>`)}#displace`;
}
__name(getDisplacementFilter, "getDisplacementFilter");
function setTone(el, tone) {
  el.dataset.lgTone = tone;
  el.style.setProperty("--lg-fg", tone === "light" ? "#0b0b0f" : "#ffffff");
  el.style.setProperty("--lg-fg-2", tone === "light" ? "rgba(11,11,15,.6)" : "rgba(255,255,255,.7)");
  el.style.setProperty("--lg-pill", tone === "light" ? "rgba(0,0,0,.075)" : "rgba(255,255,255,.16)");
}
__name(setTone, "setTone");
function clearTone(el) {
  delete el.dataset.lgTone;
  el.style.removeProperty("--lg-fg");
  el.style.removeProperty("--lg-fg-2");
  el.style.removeProperty("--lg-pill");
}
__name(clearTone, "clearTone");
function parseRadius(el, w, h) {
  const cs = getComputedStyle(el), v = cs.borderTopLeftRadius || "0";
  let r = parseFloat(v) || 0;
  if (v.includes("%")) r = r / 100 * Math.min(w, h);
  return Math.min(r, Math.min(w, h) / 2);
}
__name(parseRadius, "parseRadius");
class Motion {
  static {
    __name(this, "Motion");
  }
  el;
  ox = new Spring(0, 0.2, 0.74);
  oy = new Spring(0, 0.2, 0.74);
  press = new Spring(0, 0.3, 0.55);
  jelly = { amt: new Spring(0, 0.34, 0.46), ang: 0, scale: 1, vx: 0, vy: 0 };
  dragging = false;
  pid = 0;
  dragStart = { x: 0, y: 0 };
  dragSamples = [];
  dragCurrent;
  bounds;
  draggable;
  saved = { translate: "", scale: "", touchAction: "", cursor: "", userSelect: "", webkitUserSelect: "" };
  pressScale = 0.05;
  pullEnabled = true;
  host = { glow: /* @__PURE__ */ __name(() => {
  }, "glow"), boundsEl: void 0 };
  boundDown;
  boundMove;
  boundUp;
  lastKey = "";
  constructor(el, opts, host) {
    this.el = el;
    this.host = host;
    const d = opts.draggable;
    this.draggable = d ? Object.assign({ bounds: "container", inertia: true, snapBack: false, axis: null, snap: null }, d === true ? {} : d) : null;
    const s = el.style;
    this.saved = { translate: s.translate, scale: s.scale, touchAction: s.touchAction, cursor: s.cursor, userSelect: s.userSelect, webkitUserSelect: s.webkitUserSelect };
    if (this.draggable) {
      s.touchAction = "none";
      s.cursor = "grab";
      s.userSelect = "none";
      s.webkitUserSelect = "none";
    }
    this.ox = new Spring(0, 0.2, 0.74);
    this.oy = new Spring(0, 0.2, 0.74);
    this.press = new Spring(0, 0.3, 0.55);
    this.jelly = { amt: new Spring(0, 0.34, 0.46), ang: 0, scale: opts.jelly ?? 1, vx: 0, vy: 0 };
    this.pressScale = opts.pressScale ?? (this.draggable ? 0.06 : 0.05);
    this.pullEnabled = opts.pull !== false;
    this.boundDown = this.down.bind(this);
    this.boundMove = this.move.bind(this);
    this.boundUp = this.up.bind(this);
    el.addEventListener("pointerdown", this.boundDown);
    el.addEventListener("pointermove", this.boundMove);
    window.addEventListener("pointerup", this.boundUp);
    window.addEventListener("pointercancel", this.boundUp);
  }
  down(e) {
    if (e.button !== 0) return;
    this.pid = e.pointerId;
    this.press.t = 1;
    if (this.host.glow) this.host.glow(e, true);
    if (!this.draggable) {
      if (this.pullEnabled) {
        this.ox.k = (2 * Math.PI / 0.24) ** 2;
        this.ox.c = 2 * 0.5 * (2 * Math.PI / 0.24);
        this.oy.k = (2 * Math.PI / 0.24) ** 2;
        this.oy.c = 2 * 0.5 * (2 * Math.PI / 0.24);
      }
      return;
    }
    e.preventDefault();
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
    }
    this.dragging = true;
    this.dragStart = { x: e.clientX, y: e.clientY };
    this.dragSamples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    this.bounds = this.computeBounds();
    this.ox.k = (2 * Math.PI / 0.18) ** 2;
    this.ox.c = 2 * 0.74 * (2 * Math.PI / 0.18);
    this.oy.k = (2 * Math.PI / 0.18) ** 2;
    this.oy.c = 2 * 0.74 * (2 * Math.PI / 0.18);
    this.el.style.cursor = "grabbing";
    this.el.dispatchEvent(new CustomEvent("lg:dragstart", { detail: { x: this.ox.v, y: this.oy.v }, bubbles: true }));
  }
  move(e) {
    if (e.pointerId !== this.pid) return;
    if (this.host.glow) this.host.glow(e);
    if (!this.dragging) {
      if (!this.draggable && this.pullEnabled && this.dragStart) {
        const [tx2, ty2] = [0, 0];
        this.ox.t = tx2;
        this.oy.t = ty2;
      }
      return;
    }
    const now = performance.now();
    this.dragSamples.push({ x: e.clientX, y: e.clientY, t: now });
    while (this.dragSamples.length > 2 && now - this.dragSamples[0].t > 90) this.dragSamples.shift();
    let tx = this.dragStart.x + e.clientX - this.dragStart.x, ty = this.dragStart.y + e.clientY - this.dragStart.y;
    if (this.draggable?.axis === "x") ty = this.dragStart.y;
    if (this.draggable?.axis === "y") tx = this.dragStart.x;
    if (this.bounds) {
      tx = this.rubber(tx, this.bounds.minX, this.bounds.maxX);
      ty = this.rubber(ty, this.bounds.minY, this.bounds.maxY);
    }
    this.ox.t = tx;
    this.oy.t = ty;
    this.dragCurrent = { x: tx, y: ty };
    this.el.dispatchEvent(new CustomEvent("lg:drag", { detail: { x: tx, y: ty }, bubbles: true }));
  }
  up(e) {
    if (e.pointerId !== this.pid) return;
    this.pid = null;
    this.press.t = 0;
    if (this.host.glow) this.host.glow(e, false);
    if (!this.dragging) {
      if (!this.draggable) {
        this.ox.t = 0;
        this.oy.t = 0;
      }
      return;
    }
    this.dragging = false;
    const s = this.dragSamples, a = s[0], b = s[s.length - 1];
    const dts = Math.max(0.016, (b.t - a.t) / 1e3);
    let vx = (b.x - a.x) / dts, vy = (b.y - a.y) / dts;
    if (performance.now() - b.t > 80) vx = vy = 0;
    if (this.draggable?.axis === "x") vy = 0;
    if (this.draggable?.axis === "y") vx = 0;
    let tx = this.ox.v, ty = this.oy.v;
    if (this.draggable?.snapBack) {
      tx = 0;
      ty = 0;
    } else {
      if (this.draggable?.inertia) {
        tx += vx * 0.16;
        ty += vy * 0.16;
      }
      if (this.bounds) {
        tx = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, tx));
        ty = Math.max(this.bounds.minY, Math.min(this.bounds.maxY, ty));
      }
    }
    this.ox.k = (2 * Math.PI / 0.5) ** 2;
    this.ox.c = 2 * 0.68 * (2 * Math.PI / 0.5);
    this.oy.k = (2 * Math.PI / 0.5) ** 2;
    this.oy.c = 2 * 0.68 * (2 * Math.PI / 0.5);
    this.ox.t = tx;
    this.oy.t = ty;
    this.el.style.cursor = "grab";
    this.el.dispatchEvent(new CustomEvent("lg:dragend", { detail: { x: tx, y: ty, vx, vy }, bubbles: true }));
  }
  // @ts-ignore
  computeBounds() {
    if (!this.draggable?.bounds || this.draggable.bounds === false) return void 0;
    let b = this.draggable.bounds;
    if (typeof b === "string") b = document.querySelector(b);
    else if (b === "parent") b = this.el.parentElement;
    else if (!(b instanceof Element)) b = this.host.boundsEl ?? this.el.offsetParent ?? this.el.parentElement;
    if (!b) return void 0;
    const br = b.getBoundingClientRect(), r = this.el.getBoundingClientRect();
    const lx = r.left - this.ox.v, rx = r.right - this.ox.v, ty = r.top - this.oy.v, by = r.bottom - this.oy.v;
    return { minX: br.left - lx, maxX: Math.max(br.left - lx, br.right - rx), minY: br.top - ty, maxY: Math.max(br.top - ty, br.bottom - by) };
  }
  rubber(v, lo, hi) {
    const f = /* @__PURE__ */ __name((o) => (1 - 1 / (o * 0.5 / 300 + 1)) * 300, "f");
    return v < lo ? lo - f(lo - v) : v > hi ? hi + f(v - hi) : v;
  }
  step(dt, cssJelly = false) {
    this.ox.step(dt);
    this.oy.step(dt);
    this.press.step(dt);
    const j = this.jelly;
    const a = 1 - Math.exp(-dt / 0.06);
    j.vx += (this.ox.vel - j.vx) * a;
    j.vy += (this.oy.vel - j.vy) * a;
    const sp = Math.hypot(j.vx, j.vy);
    let t = Math.max(0, Math.min(0.28, sp / 2800)), dir = sp > 40 ? Math.atan2(j.vy, j.vx) : null;
    if (dir !== null) j.ang = j.ang + (dir - j.ang) * (1 - Math.exp(-dt / 0.045));
    j.amt.t = t * j.scale;
    j.amt.step(dt);
    const p = 1 + this.pressScale * this.press.v;
    let sx = p, sy = p;
    if (cssJelly && j.amt.v > 1e-3) {
      const su = 1 + j.amt.v, sv = 1 / Math.sqrt(su), c = Math.cos(j.ang) ** 2, s = 1 - c;
      sx *= su * c + sv * s;
      sy *= su * s + sv * c;
    }
    const k = this.ox.v.toFixed(2) + "," + this.oy.v.toFixed(2) + "," + sx.toFixed(4) + "," + sy.toFixed(4);
    if (k !== this.lastKey) {
      this.lastKey = k;
      const h = Math.abs(this.ox.v) + Math.abs(this.oy.v) > 0.01;
      this.el.style.translate = h ? this.ox.v + "px " + this.oy.v + "px" : this.saved.translate;
      const hs = Math.abs(sx - 1) + Math.abs(sy - 1) > 5e-4;
      this.el.style.scale = hs ? sx + " " + sy : this.saved.scale;
    }
    return j;
  }
  get busy() {
    return this.dragging || Math.abs(this.ox.vel) + Math.abs(this.oy.vel) > 0.5 || Math.abs(this.ox.t - this.ox.v) + Math.abs(this.oy.t - this.oy.v) > 0.05 || Math.abs(this.press.t - this.press.v) > 2e-3 || Math.abs(this.press.vel) > 0.01 || Math.abs(this.jelly.amt.v) > 2e-3;
  }
  destroy() {
    this.el.removeEventListener("pointerdown", this.boundDown);
    this.el.removeEventListener("pointermove", this.boundMove);
    window.removeEventListener("pointerup", this.boundUp);
    window.removeEventListener("pointercancel", this.boundUp);
    Object.assign(this.el.style, this.saved);
  }
}
class Engine {
  static {
    __name(this, "Engine");
  }
  kind = "dom";
  container;
  bgEl = null;
  items = [];
  groupSeq = 100;
  P;
  auto;
  time = 0;
  _raf = 0;
  _last = performance.now();
  visible = true;
  glow0 = { x: 0, y: 0, a: new Spring(0, 0.22, 1), sx: 0, sy: 0 };
  glow1 = { x: 0, y: 0, a: new Spring(0, 0.22, 1), sx: 0, sy: 0 };
  _ro;
  _io;
  supportsBF = CSS.supports("backdrop-filter", "blur(1px)") || CSS.supports("-webkit-backdrop-filter", "blur(1px)");
  isChromium = /Chrom(?:e|ium)\//.test(navigator.userAgent);
  constructor(opts) {
    this.P = { ...DEFAULTS, ...PRESETS[opts.preset] || {}, ...opts.params || {} };
    this.auto = opts.preset === "auto";
    const bgEl = this.resolveBG(opts.background);
    this.bgEl = bgEl;
    this.container = (typeof opts.container === "string" ? document.querySelector(opts.container) : opts.container) || bgEl && bgEl.parentElement || document.body;
    const cs = getComputedStyle(this.container);
    if (cs.position === "static") this.container.style.position = "relative";
    this.container.style.isolation = "isolate";
    if (bgEl && bgEl !== this.container) {
      bgEl.style.opacity = "0";
    }
    this.setBackground(opts.background);
    this._ro = new ResizeObserver(() => {
    });
    this._ro.observe(this.container);
    if (bgEl) this._ro.observe(bgEl);
    this._io = new IntersectionObserver((e) => this.visible = e[0].isIntersecting);
    this._io.observe(this.container);
    this._last = performance.now();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }
  resolveBG(bg) {
    if (!bg) return null;
    if (bg instanceof HTMLElement) return bg;
    if (typeof bg === "string" && /^(https?:|data:|blob:|\/|\.\/|\.\.\/)/.test(bg)) return null;
    if (typeof bg === "string" && /\.(png|jpe?g|webp|gif|avif|svg)(\?|$)/i.test(bg)) return null;
    if (typeof bg === "string") return document.querySelector(bg);
    if (bg && typeof bg === "object" && "colors" in bg) return null;
    return null;
  }
  setBackground(bg) {
    if (!bg) return;
    if (typeof bg === "string" && (/^(https?:|data:|blob:|\/|\.\/|\.\.\/)/.test(bg) || /\.(png|jpe?g|webp|gif|avif|svg)(\?|$)/i.test(bg))) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => this.bgEl = img;
      img.onerror = () => console.warn("[lg] bg failed:", bg);
      img.src = bg;
      return;
    }
    if (typeof bg === "string" && /^(#[0-9a-f]{3,8}$|rgb|hsl)/i.test(bg)) bg = { colors: [bg, bg] };
    if (typeof bg === "string") {
      const sel = bg;
      bg = document.querySelector(sel);
      if (!bg) {
        console.warn("[lg] selector matched nothing:", sel);
        return;
      }
    }
    if (!bg) return;
    if (bg instanceof HTMLImageElement || bg instanceof HTMLVideoElement || bg instanceof HTMLCanvasElement) {
      this.bgEl = bg;
      return;
    }
    console.warn("[lg] unsupported bg:", bg);
  }
  add(target, o = {}) {
    const els = Array.isArray(target) ? target : target instanceof Element ? [target] : Array.from(document.querySelectorAll(target));
    const out = [];
    for (const el of els) {
      if (!(el instanceof HTMLElement)) continue;
      this.remove(el);
      const it = { el, config: o, group: o.group ?? this.groupSeq++, saved: {}, adapt: 1, light: true, seen: false, motion: void 0 };
      const s = el.style;
      it.saved = { background: s.background, backdropFilter: s.backdropFilter, "webkitBackdropFilter": s.getPropertyValue("webkitBackdropFilter"), boxShadow: s.boxShadow, position: s.position, zIndex: s.zIndex };
      s.background = "transparent";
      s.backdropFilter = "none";
      s.setProperty("webkitBackdropFilter", "none");
      s.boxShadow = "none";
      s.position = s.position || "relative";
      s.zIndex = s.zIndex || "1";
      el.classList.add("lg-glass");
      if (this.P.interactive && o.interactive !== false || o.draggable) {
        it.motion = new Motion(el, { draggable: o.draggable, interactive: this.P.interactive && o.interactive !== false, jelly: o.role === "button" ? 1.1 : 1 }, { glow: /* @__PURE__ */ __name((e, on) => this.glow(e, on), "glow"), boundsEl: this.container });
      }
      this._applyStyle(it);
      this.items.push(it);
      out.push(it);
    }
    this.items.sort((a, b) => a.group - b.group);
    return out;
  }
  remove(target) {
    const els = Array.isArray(target) ? target : target instanceof Element ? [target] : Array.from(document.querySelectorAll(target));
    this.items = this.items.filter((it) => {
      if (!els.includes(it.el)) return true;
      Object.assign(it.el.style, it.saved);
      it.el.classList.remove("lg-glass");
      clearTone(it.el);
      it.el.style.removeProperty("filter");
      it.el.style.removeProperty("webkitFilter");
      if (it.motion) it.motion.destroy();
      return false;
    });
  }
  _applyStyle(it) {
    const o = it.config, s = it.el.style, P = this.P;
    const rad = o.radius ?? parseRadius(it.el, it.el.offsetWidth, it.el.offsetHeight);
    const frost = o.frost ?? P.frost;
    const bez = o.bezel ?? 0;
    const tBase = Math.max(P.thickness, 1e-3);
    (o.thickness ?? P.thickness) / tBase;
    const refr = o.refr ?? P.refr;
    const disp = o.disp ?? P.disp;
    const dispN = o.dispN ?? P.dispN;
    o.profile ?? P.profile;
    o.mergeK ?? P.mergeK;
    o.cornerN ?? P.cornerN;
    const sat = o.sat ?? P.sat;
    const bright = P.bright;
    const veil = o.veil ?? P.veil;
    P.adapt;
    const tint = hexRGB(o.tint ?? P.tint);
    const tintA = o.tintA ?? P.tintA;
    const rimI = o.rimI ?? P.rimI;
    const rimW = o.rimW ?? P.rimW;
    o.rimFar ?? P.rimFar;
    const glareI = o.glareI ?? P.glareI;
    const glareR = o.glareR ?? P.glareR;
    o.glareConv ?? P.glareConv;
    o.glareFar ?? P.glareFar;
    o.fresnel ?? P.fresnel;
    o.contact ?? P.contact;
    const shadowA = o.shadowA ?? P.shadowA;
    const shadowR = o.shadowR ?? P.shadowR;
    const shadowY = o.shadowY ?? P.shadowY;
    o.noInvert ?? P.noInvert;
    o.zoom ?? P.zoom;
    P.lightAngle;
    s.borderRadius = rad + "px";
    s.setProperty("--lg-frost", frost + "px");
    s.setProperty("--lg-tint", `rgb(${Math.round(tint[0] * 255)},${Math.round(tint[1] * 255)},${Math.round(tint[2] * 255)})`);
    s.setProperty("--lg-tint-a", String(tintA));
    s.setProperty("--lg-sat", String(sat));
    s.setProperty("--lg-bright", String(bright));
    s.setProperty("--lg-veil", String(veil));
    s.setProperty("--lg-ior", String(P.ior));
    s.setProperty("--lg-thickness", P.thickness + "px");
    s.setProperty("--lg-bezel", bez + "px");
    s.setProperty("--lg-refr", String(refr));
    s.setProperty("--lg-disp", String(disp));
    s.setProperty("--lg-disp-n", String(dispN));
    s.setProperty("--lg-rim-i", String(rimI));
    s.setProperty("--lg-rim-w", rimW + "px");
    s.setProperty("--lg-glare-i", String(glareI));
    s.setProperty("--lg-glare-r", glareR + "px");
    s.setProperty("--lg-shadow-a", String(shadowA));
    s.setProperty("--lg-shadow-r", shadowR + "px");
    s.setProperty("--lg-shadow-y", shadowY + "px");
    if (this.isChromium && this.supportsBF) {
      const depth = Math.min(it.el.offsetWidth, it.el.offsetHeight) * 0.15;
      const strength = Math.max(1, refr * 100);
      const ca = disp * 200;
      const f = getDisplacementFilter({ height: it.el.offsetHeight, width: it.el.offsetWidth, radius: rad, depth, strength, chromaticAberration: ca });
      s.filter = `url(${f}) saturate(${sat}) brightness(${bright})`;
      if (frost > 0) {
        s.backdropFilter = `blur(${frost}px)`;
        s.setProperty("webkitBackdropFilter", `blur(${frost}px)`);
      }
      const rimC = it.light ? "rgba(255,255,255," : "rgba(0,0,0,";
      s.boxShadow = `inset 0 0 0 0.5px ${rimC}${rimI * 0.3}),inset 0 0 ${rimW}px ${rimC}${rimI * 0.5}),0 ${shadowY}px ${shadowR}px ${rimC}${shadowA * 0.3})`.replace(/\s+/g, " ").trim();
    } else if (this.supportsBF) {
      const f = [];
      if (frost > 0) f.push(`blur(${frost}px)`);
      if (sat !== 1) f.push(`saturate(${sat})`);
      if (bright !== 1) f.push(`brightness(${bright})`);
      if (tintA > 0) s.background = `rgba(${tint.map((c) => Math.round(c * 255)).join(",")},${tintA * 0.1})`;
      s.backdropFilter = f.join(" ");
      s.setProperty("webkitBackdropFilter", f.join(" "));
      const rimC = it.light ? "rgba(255,255,255," : "rgba(0,0,0,";
      s.boxShadow = `inset 0 0 0 0.5px ${rimC}${rimI * 0.3}),inset 0 0 ${rimW}px ${rimC}${rimI * 0.4}),0 ${shadowY}px ${shadowR}px ${rimC}${shadowA * 0.2})`.replace(/\s+/g, " ").trim();
    } else {
      s.background = `rgba(255,255,255,${it.light ? 0.1 : 0.15})`;
      s.boxShadow = `0 ${shadowY}px ${shadowR}px rgba(0,0,0,${shadowA * 0.2})`;
    }
    if (it.light !== void 0) setTone(it.el, it.light ? "light" : "dark");
  }
  glow(e, on, layer = 0) {
    const g = layer ? this.glow1 : this.glow0;
    const r = this.container.getBoundingClientRect();
    g.x = e.clientX - r.left;
    g.y = e.clientY - r.top;
    if (on === true) {
      g.a.t = 1;
      g.sx = g.x;
      g.sy = g.y;
    } else if (on === false) g.a.t = 0;
  }
  tabbar(target, o = {}) {
    const bar = typeof target === "string" ? document.querySelector(target) : target;
    if (!(bar instanceof HTMLElement)) return null;
    const items = o.items ? typeof o.items === "string" ? Array.from(bar.querySelectorAll(o.items)) : Array.from(o.items) : Array.from(bar.children);
    let sel = Math.max(0, Math.min(o.selected || 0, items.length - 1));
    const x = new Spring(0, 0.3, 0.72), lift = new Spring(0, 0.32, 0.6), jelly = { amt: new Spring(0, 0.34, 0.46) };
    const pill = document.createElement("div");
    pill.className = "lg-tab-pill";
    pill.setAttribute("aria-hidden", "true");
    pill.style.cssText = "position:absolute;left:0;top:0;z-index:-1;pointer-events:none;border-radius:999px;background:var(--lg-pill,rgba(127,127,127,.16));";
    bar.prepend(pill);
    items.forEach((it, i) => {
      it.classList.toggle("lg-selected", i === sel);
      it.style.transition = (it.style.transition ? it.style.transition + "," : "") + "scale .35s cubic-bezier(.34,1.56,.64,1)";
    });
    const geo = /* @__PURE__ */ __name(() => {
      const br = bar.getBoundingClientRect();
      return { br, cs: items.map((it) => {
        const r = it.getBoundingClientRect();
        return { cx: r.left - br.left + r.width / 2, w: r.width };
      }) };
    }, "geo");
    const nearest = /* @__PURE__ */ __name((x2) => {
      const cs = geo().cs;
      let bi = 0, bd = Infinity;
      cs.forEach((c, i) => {
        const d = Math.abs(c.cx - x2);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      return bi;
    }, "nearest");
    const down = /* @__PURE__ */ __name((e) => {
      if (e.button) return;
      try {
        bar.setPointerCapture(e.pointerId);
      } catch {
      }
      lift.t = 1;
      x.t = Math.max(geo().cs[0].cx - 8, Math.min(geo().br.width, geo().cs[geo().cs.length - 1].cx + 8));
      if (this.glow) this.glow(e, true, 1);
    }, "down");
    const move = /* @__PURE__ */ __name((e) => {
      if (this.glow) this.glow(e, void 0, 1);
      x.t = Math.max(geo().cs[0].cx - 8, Math.min(geo().br.width, geo().cs[geo().cs.length - 1].cx + 8));
    }, "move");
    const up = /* @__PURE__ */ __name((e) => {
      lift.t = 0;
      const i = nearest(x.v);
      const cx = geo().cs[i]?.cx;
      if (cx !== void 0) {
        x.t = cx;
      } else {
        x.t = x.v;
      }
      if (i !== sel) {
        sel = i;
        items.forEach((it, k) => {
          it.classList.toggle("lg-selected", k === i);
        });
        if (o.onChange) o.onChange(i);
        bar.dispatchEvent(new CustomEvent("lg:change", { detail: { index: i }, bubbles: true }));
      }
      if (this.glow) this.glow(e, false, 1);
    }, "up");
    bar.addEventListener("pointerdown", down);
    bar.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const step = /* @__PURE__ */ __name((dt) => {
      x.step(dt);
      lift.step(dt);
      jelly.amt.step(dt);
      const { br, cs } = geo();
      const iw = cs.length ? cs[Math.min(sel, cs.length - 1)].w : 60;
      const lf = Math.max(0, Math.min(1.25, lift.v));
      const ph = br.height - 8, pw = Math.max(iw, ph);
      lerp(ph, br.height + 16, lf);
      const pa = 1 - smoothstep(0, 0.35, lf);
      pill.style.width = pw + "px";
      pill.style.height = ph + "px";
      pill.style.translate = x.v - pw / 2 + "px " + (br.height - ph) / 2 + "px";
      pill.style.opacity = pa.toFixed(3);
      const under = nearest(x.v);
      items.forEach((it, k) => {
        const s = lf > 0.3 && k === under ? "1.12" : "";
        if (it.style.scale !== s) it.style.scale = s;
      });
    }, "step");
    const destroy = /* @__PURE__ */ __name(() => {
      bar.removeEventListener("pointerdown", down);
      bar.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      pill.remove();
      items.forEach((it, i) => {
        it.classList.remove("lg-selected");
        it.style.scale = "";
      });
    }, "destroy");
    return { step, destroy };
  }
  setParams(p) {
    Object.assign(this.P, p);
    for (const it of this.items) this._applyStyle(it);
  }
  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this._io?.disconnect();
    for (const it of this.items) {
      Object.assign(it.el.style, it.saved);
      it.el.classList.remove("lg-glass");
      clearTone(it.el);
      it.el.style.removeProperty("filter");
      it.el.style.removeProperty("webkitFilter");
      it.el.style.removeProperty("backdropFilter");
      it.el.style.removeProperty("webkitBackdropFilter");
      if (it.motion) it.motion.destroy();
    }
  }
  _loop(now) {
    this._raf = requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, Math.max(1e-3, (now - this._last) / 1e3));
    this._last = now;
    if (!this.visible || document.hidden) return;
    this.time += dt;
    for (const g of [this.glow0, this.glow1]) {
      g.a.step(dt);
      if (g.sx === void 0) {
        g.sx = g.x;
        g.sy = g.y;
      }
      const k = 1 - Math.exp(-dt / 0.05);
      g.sx += (g.x - g.sx) * k;
      g.sy += (g.y - g.sy) * k;
    }
    for (const it of this.items) {
      it.adapt = lerp(it.adapt, it.light ? 1 : 0, 1 - Math.exp(-dt * 2));
      if (it.motion) it.motion.step(dt, true);
    }
  }
}
class LiquidGlass {
  static {
    __name(this, "LiquidGlass");
  }
  engine;
  constructor(opts) {
    this.engine = new Engine(opts);
  }
  add(target, o = {}) {
    return this.engine.add(target, o);
  }
  remove(target) {
    this.engine.remove(target);
  }
  tabbar(target, o = {}) {
    return this.engine.tabbar(target, o);
  }
  setParams(p) {
    this.engine.setParams(p);
  }
  setBackground(bg) {
    this.engine.setBackground(bg);
  }
  destroy() {
    this.engine.destroy();
  }
}
if (typeof window !== "undefined") {
  window.LiquidGlass = LiquidGlass;
}
export {
  DEFAULTS,
  LiquidGlass,
  PRESETS,
  Spring,
  clamp,
  hexRGB,
  lerp,
  lum,
  smoothstep,
  spectral
};
//# sourceMappingURL=liquid-glass.es.js.map
