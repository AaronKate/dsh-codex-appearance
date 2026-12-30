/**
 * Host side of dsh-eye-comfort.
 *
 * The browser cannot enumerate installed fonts: `queryLocalFonts()` needs a permission the
 * DSH host never grants, and there is no other web API for the local font catalog. The theme
 * therefore used to offer four coarse families plus a hand-maintained candidate list, which
 * meant any font outside that list was invisible in the picker.
 *
 * Here we read the real list from the OS and expose it on a small read-only route under the
 * plugin's own prefix. The client fetches it once and merges it into the picker. Nothing is
 * written, and the payload is only family names.
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

/** Route path, kept under the plugin's namespace so it cannot collide with another plugin. */
const FONTS_PATH = "/api/dsh-eye-comfort/fonts";

/** @type {string[] | null} */
let cache = null;

/**
 * Windows: the system font catalog is exposed through GDI+. Enumerating it is the only
 * reliable API available without native modules, and it is what Win32 itself reports.
 * @returns {string[]}
 */
function windowsFonts() {
  // 输出编码是这个探测的唯一陷阱：powershell.exe 默认按系统 ANSI 代码页（简体中文机器上是
  // GBK）写出，而 Node 按 UTF-8 解码，纯中文字体名（微软雅黑、宋体、华文楷体…）会整条变成
  // 替换字符并被去重合并掉。先把 Console::OutputEncoding 钉成 UTF-8，再输出。
  const script = [
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
    "$OutputEncoding = [System.Text.Encoding]::UTF8",
    "Add-Type -AssemblyName System.Drawing",
    "(New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }",
  ].join("; ");
  const out = execFileSync(
    "powershell",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
    { encoding: "utf8", windowsHide: true, timeout: 15000, maxBuffer: 4 * 1024 * 1024 },
  );
  return out.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
}

/**
 * macOS: `system_profiler` reports the installed families. Linux: fontconfig's `fc-list`
 * is the authority and every desktop ships it. Both are plain text / JSON — no native deps.
 * @returns {string[] | null}
 */
function unixFonts() {
  try {
    if (process.platform === "darwin") {
      const out = execFileSync("system_profiler", ["SPFontsDataType", "-json"], {
        encoding: "utf8",
        timeout: 20000,
        maxBuffer: 16 * 1024 * 1024,
      });
      const families = [];
      const walk = (node) => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (!node || typeof node !== "object") return;
        if (typeof node._name === "string" && node._name) families.push(node._name);
        for (const value of Object.values(node)) walk(value);
      };
      walk(JSON.parse(out));
      return families;
    }
    const out = execFileSync("fc-list", ["-f", "%{family}\n"], {
      encoding: "utf8",
      timeout: 15000,
      maxBuffer: 16 * 1024 * 1024,
    });
    // fc-list prints comma-separated aliases per face ("Noto Sans,Noto Sans CJK SC").
    const families = new Set();
    for (const line of out.split("\n")) {
      for (const alias of line.split(",")) {
        const name = alias.trim();
        if (name) families.add(name);
      }
    }
    return [...families];
  } catch {
    return null;
  }
}

/**
 * Read (and memoise) the installed font families. A failed probe is cached as an empty list:
 * retrying per request would run a subprocess on every settings render, and a machine whose
 * font catalog cannot be read is not going to start reporting it a second later.
 * @returns {string[]}
 */
export function installedFonts() {
  if (cache !== null) return cache;
  let families = null;
  try {
    families = process.platform === "win32" ? windowsFonts() : unixFonts();
  } catch {
    families = null;
  }
  cache = [...new Set((families ?? []).map((name) => String(name).trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
  return cache;
}

/**
 * Register the read-only route. Returns a disposer, matching the Cordis effect contract.
 *
 * The route is admitted through Connection's fence when that service is present (Host/Origin
 * check plus the browser session cookie), so another site open in the same browser cannot read
 * the machine's font catalog — the list is fingerprinting-grade data. `connection` is optional
 * only so an older host still serves the route; when it is present the fence always applies.
 * @param {any} ctx
 */
export function registerFontsRoute(ctx) {
  return ctx.webServer.register({
    kind: "exact",
    path: FONTS_PATH,
    auth: "required",
    handler: async (request, response, peer) => {
      // DSH 的 WebRoute auth:'required' 已做来源校验 + 鉴权，通过时才给 peer。
      if (peer === undefined) {
        response.writeHead(403, { "content-type": "application/json; charset=utf-8" });
        response.end(JSON.stringify({ error: "unauthorized" }));
        return;
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { allow: "GET, HEAD" });
        response.end();
        return;
      }
      const fonts = installedFonts();
      const body = JSON.stringify({ platform: process.platform, fonts });
      response.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-cache",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    },
  });
}

// 只在宿主提前移除启动屏时补足尾段。不要延迟宿主 dispose，也不复制报错信息。
function buildSolar(card) {
  if (!card || card.querySelector(".dca-solar")) return;
  const planets = [["#a9a49c",8,100,0.8,"mercury"],["#e8c98a",14,143,1.9,"venus"],["#4b9be8",16,191,3.7,"earth"],["#d96b4a",11,239,5.2,"mars"],["#d8a06a",30,330,2.6,"jupiter"],["#e8d39a",26,403,0.3,"saturn"],["#8ad4d8",17,482,4.4,"uranus"],["#5b85e8",17,558,5.8,"neptune"]];
  const solar = document.createElement("div"); solar.className = "dca-solar"; solar.setAttribute("aria-hidden", "true");
  const plane = document.createElement("div"); plane.className = "dca-plane";
  const sun = document.createElement("div"); sun.className = "dca-sun";
  sun.style.borderRadius = "50%";
  sun.style.cornerShape = "round";
  const belt = document.createElement("div"); belt.className = "dca-belt";
  plane.appendChild(belt);
  for (const x of planets) {
    const orbit = document.createElement("div"); orbit.className = "dca-orbit";
    orbit.style.setProperty("--size", x[2] + "px");
    orbit.style.borderRadius = "50%";
    orbit.style.cornerShape = "round";
    plane.appendChild(orbit);
    const planet = document.createElement("div"); planet.className = "dca-planet " + x[4];
    planet.style.setProperty("--p", x[1] + "px");
    planet.style.setProperty("--color", x[0]);
    planet.dataset.size = x[2]; planet.dataset.angle = x[3];

    planet.style.borderRadius = "50%";
    planet.style.cornerShape = "round";
    planet.style.width = x[1] + "px"; planet.style.height = x[1] + "px";
    planet.style.backgroundColor = x[0];
    const surface = document.createElement("div"); surface.className = "dca-surface"; surface.setAttribute("aria-hidden", "true"); planet.appendChild(surface);
    plane.appendChild(planet);
  }
  plane.append(sun);
  solar.append(plane);
  const spinner = card.querySelector("[data-dsh-boot-spinner],[data-dca-preview-spinner]");
  const status = buildBootStatus(card);
  card.insertBefore(solar, spinner);
  if (status) card.insertBefore(status, solar);
  solar.__dcaStop = startSolarOrbits(solar);
}

// 只读观察模块加载器：记录已注册的插件模块 id，用于启动页显示。
function installBootLoaderHook() {
  if (window.__dcaLoaderHooked) return;
  window.__dcaLoaderHooked = true;
  window.__dcaBootLoaded = window.__dcaBootLoaded || [];
  const record = (id) => {
    if (window.__dcaBootDone) return;
    if (typeof id !== "string" || !id) return;
    const list = window.__dcaBootLoaded;
    if (list.indexOf(id) < 0) list.push(id);
  };
  const hook = (m) => {
    if (!m || typeof m !== "object" || m.__dcaHooked) return;
    try {
      m.__dcaHooked = true;
      const origLoad = m.load;
      if (typeof origLoad === "function") {
        m.load = function (reg) {
          try { record(reg && reg.id); } catch (e) {}
          return origLoad.apply(this, arguments);
        };
      }
      const origCreate = m.create;
      if (typeof origCreate === "function") {
        m.create = function () {
          const sys = origCreate.apply(this, arguments);
          try {
            const live = this.load;
            if (typeof live === "function") {
              this.load = function (reg) {
                try { record(reg && reg.id); } catch (e) {}
                return live.apply(this, arguments);
              };
            }
          } catch (e) {}
          return sys;
        };
      }
    } catch (e) {}
  };
  let current;
  try {
    Object.defineProperty(window, "__ModuleLoader__", {
      configurable: true,
      get() { return current; },
      set(v) { current = v; window.__dcaLoaderRef = v; try { hook(v); } catch (e) {} }
    });
    window.__dcaLoaderTrap = true;
  } catch (e) {}
}
// 进入主界面/动画结束后释放启动阶段资源：全局缓存、注入脚本节点、全局属性劫持。
function cleanupBootAssets() {
  try { window.__dcaBootDone = true; } catch (e) {}
  try { window.__dcaBootStyle = null; } catch (e) {}
  try { window.__dcaBootLoaded = []; } catch (e) {}
  try {
    const el = window.__dcaBootScript;
    if (el && el.parentNode) el.parentNode.removeChild(el);
    window.__dcaBootScript = null;
  } catch (e) {}
  try {
    if (window.__dcaLoaderTrap) {
      const m = window.__dcaLoaderRef;
      delete window.__ModuleLoader__;
      if (m) window.__ModuleLoader__ = m;
      window.__dcaLoaderTrap = false;
    }
  } catch (e) {}
}
// 启动页上方状态：仅显示“程序启动中”和旋转小圆环，不再读取插件加载进度。
function buildBootStatus(card) {
  if (!card || card.querySelector(".dca-status")) return null;
  const box = document.createElement("div");
  box.className = "dca-status";
  box.setAttribute("aria-hidden", "true");
  const spinner = document.createElement("span");
  spinner.className = "dca-status-spinner";
  const title = document.createElement("span");
  title.className = "dca-status-title";
  title.textContent = "程序启动中";
  box.append(spinner, title);
  return box;
}
// 只依赖传入的画布，启动线程和独立 Worker 共用相同的球面投影。
function dcaSunProjection(canvas) {
  const n = 146, width = 512; // 73 CSS px，按两倍采样；经度循环纹理宽度为 2 的幂。
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(n, n), pixels = image.data;
  const map = new Float32Array(width * n);
  // 低频活动区叠加细颗粒，固定种子让预览和启动日面一致。
  let seed = 1729;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (const step of [16, 6, 2, 1]) {
    const cols = Math.round(width / step);
    const grid = Float32Array.from({length: cols * (Math.ceil(n / step) + 1)}, () => random() - .5);
    for (let y = 0; y < n; y++) {
      const row = Math.floor(y / step) * cols, v = y % step / step;
      for (let x = 0; x < width; x++) {
        const u = x * cols / width, i = Math.floor(u), f = u - i;
        const a = row + i, b = row + (i + 1) % cols;
        map[y * width + x] += ((1 - v) * (grid[a] * (1 - f) + grid[b] * f)
          + v * (grid[a + cols] * (1 - f) + grid[b + cols] * f)) * (step < 4 ? .42 : .23);
      }
    }
  }
  // 黑子群：经度、纬向位置及半径，分布在不同半球。
  for (const [cx, cy, radius] of [[53, 46, 5], [61, 48, 2], [114, 78, 4], [120, 80, 2],
    [208, 38, 4], [217, 41, 3], [305, 75, 4], [390, 45, 5], [479, 70, 3]]) {
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius * 2; dx <= radius * 2; dx++) {
      const d = (dx * dx * .48 + dy * dy) / (radius * radius);
      map[(cy + dy) * width + cx + dx] -= 1.22 * Math.exp(-4 * d);
    }
  }
  // 每条纬线预先求出可见经度与临边昏暗系数。赤道周期压缩至 18 秒，高纬较慢。
  const longitude = new Float32Array(n * n), limb = new Float32Array(n * n), rows = [];
  for (let y = 0; y < n; y++) {
    const lat = (2 * y + 1) / n - 1, r = Math.sqrt(1 - lat * lat);
    const left = Math.ceil((1 - r) * n / 2 - .5);
    rows.push({left, speed: width / 18 * (1 - .19 * lat * lat)});
    for (let x = left; x < n - left; x++) {
      const i = y * n + x, u = (2 * x + 1) / n - 1;
      longitude[i] = width * (1 + Math.asin(u / r) / (2 * Math.PI));
      limb[i] = .12 + .65 * Math.pow(Math.max(0, r * r - u * u), .38);
      pixels[i * 4 + 3] = 255;
    }
  }
  let last = -1;
  return (seconds) => {
    if (seconds - last < 1 / 32) return;
    last = seconds;
    for (let y = 0; y < n; y++) {
      const {left, speed} = rows[y], shift = seconds * speed;
      for (let x = left; x < n - left; x++) {
        const i = y * n + x, u = longitude[i] + shift, k = Math.floor(u), t = u - k;
        const base = y * width, a = map[base + (k & (width - 1))], b = map[base + ((k + 1) & (width - 1))];
        const heat = limb[i] + a + t * (b - a);
        pixels[4 * i] = 232 + 130 * heat;
        pixels[4 * i + 1] = 88 + 174 * heat;
        pixels[4 * i + 2] = Math.max(0, 275 * heat - 103);
      }
    }
    ctx.putImageData(image, 0, 0);
  };
}

// 预览和不支持 OffscreenCanvas 的环境沿用原先的主线程绘制。
function dcaCreateSunRenderer(solar) {
  const sun = solar.querySelector('.dca-sun');
  if (!sun) return;
  const canvas = document.createElement('canvas');
  const draw = dcaSunProjection(canvas);
  if (draw) sun.appendChild(canvas);
  return draw;
}

function dcaSunWorker() {
  self.onmessage = ({data: {canvas, epoch}}) => {
    const draw = dcaSunProjection(canvas);
    if (!draw) throw Error('Sun canvas unavailable');
    const tick = () => {
      draw((performance.timeOrigin + performance.now() - epoch) / 1000);
      self.requestAnimationFrame(tick);
    };
    tick();
  };
}

function dcaStartBootSun(solar, base) {
  const canvas = document.createElement('canvas');
  let worker, draw, stopped = false;
  const terminate = () => {
    if (!worker) return;
    worker.onerror = null;
    worker.terminate();
    worker = null;
  };
  const fallback = () => {
    terminate();
    canvas.remove();
    if (!stopped && !draw) draw = dcaCreateSunRenderer(solar);
  };
  if (canvas.transferControlToOffscreen && typeof Worker === 'function') {
    let url;
    try {
      const source = `${dcaSunProjection.toString()}\n(${dcaSunWorker.toString()})();`;
      url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      worker = new Worker(url, {name: 'dca-photosphere'});
      worker.onerror = fallback;
      canvas.width = canvas.height = 146;
      const offscreen = canvas.transferControlToOffscreen();
      solar.querySelector('.dca-sun').appendChild(canvas);
      worker.postMessage({canvas: offscreen, epoch: performance.timeOrigin + base}, [offscreen]);
    } catch { fallback(); }
    finally { if (url) URL.revokeObjectURL(url); }
  } else fallback();
  return {
    paint(t) { draw?.(t); },
    stop() { stopped = true; terminate(); draw = null; }
  };
}

// 用独立的 transform 动画交给浏览器插值，避免插件加载时主线程长任务冻结公转。
function startSolarOrbits(solar) {
  const plane = solar?.querySelector(".dca-plane");
  if (!plane) return () => {};
  const still = document.body.hasAttribute('data-dca-boot-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = performance.now();
  const sun = still ? null : dcaStartBootSun(solar, base);
  const items = [...plane.querySelectorAll(".dca-planet")].map((el) => {
    const size = Number(el.dataset.size), angle = Number(el.dataset.angle);
    const w = (Math.PI * 2 / 6) * Math.pow(100 / size, 1.5);
    const position = a => `translate3d(${(Math.cos(a) * size * .5).toFixed(2)}px,${(Math.sin(a) * size * .29).toFixed(2)}px,0)`;
    el.style.transform = position(angle);
    let orbit;
    if (!still && el.animate) {
      // 即使海王星轨道也只需 96 段，弦与弧的最大偏差不足 0.13px。
      const transform = Array.from({length: 97}, (_, i) => position(angle + 2 * Math.PI * i / 96));
      try {
        orbit = el.animate({transform}, {duration: 2000 * Math.PI / w, iterations: Infinity});
        orbit.startTime = base;
      } catch {
        orbit?.cancel();
        orbit = null; // 浏览器不支持时回退到逐帧位移。
      }
    }
    return { el, size, angle, w, orbit, position };
  });
  const draw = (t) => {
    sun?.paint(t);
    for (const it of items) {
      const a = it.angle + t * it.w, depth = Math.sin(a);
      const x = Math.cos(a) * it.size * 0.5, y = depth * it.size * 0.29;
      if (!it.orbit && !still) it.el.style.transform = it.position(a);
      const z = depth > 0 ? "3" : "1";
      if (it.el.style.zIndex !== z) it.el.style.zIndex = z;
      const light = Math.round(Math.atan2(-y, -x) * 180 / Math.PI);
      if (it.light !== light) { it.light = light; it.el.style.setProperty("--light", light + "deg"); }
      const shade = Math.round((depth + 1) * 16);
      if (it.shade !== shade) { it.shade = shade; it.el.style.setProperty("--shade", shade * 100 / 32 + "%"); }
    }
  };
  draw(0);
  if (still) return () => {};
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    for (const it of items) {
      if (it.orbit && solar.isConnected) {
        // 还在加载时点击跳过，不让行星瞬移回初始位置。
        it.el.style.transform = it.position(it.angle + (performance.now() - base) * it.w / 1000);
      }
      it.orbit?.cancel();
    }
    sun.stop();
  };
  const tick = (now) => {
    if (!solar.isConnected) return stop();
    draw((now - base) / 1000);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return stop;
}
function watchSolar() {
  const card = document.querySelector('[data-dsh-boot-spinner]')?.parentElement;
  if (card) { buildSolar(card); return; }
  const observer = new MutationObserver(() => {
    const c = document.querySelector('[data-dsh-boot-spinner]')?.parentElement;
    if (!c) return;
    buildSolar(c); observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 30000);
}
function finishBoot() {
  const locate = () => {
    const root = document.querySelector("[data-dsh-boot]");
    const spinner = root && root.querySelector("[data-dsh-boot-spinner]");
    return spinner ? { root, spinner } : null;
  };
  const begin = (root, spinner) => {
    if (!root.isConnected || !spinner.isConnected) return;
    if (document.hidden) {
      const onShow = () => {
        if (document.hidden) return;
        window.removeEventListener("visibilitychange", onShow);
        begin(root, spinner);
      };
      window.addEventListener("visibilitychange", onShow);
      return;
    }
    if (document.body.hasAttribute("data-dca-boot-still") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        const idle = new MutationObserver(() => {
          if (root.isConnected) return;
          idle.disconnect();
          cleanupBootAssets();
        });
        idle.observe(root.parentElement, { childList: true });
      } catch (e) {}
      return;
    }
    const card = spinner.parentElement;
    // 宿主的主题变量在启动途中会重新赋值；只采样一次，不把透明色或默认白底交给尾层。
    let paper = getComputedStyle(root).backgroundColor;
    if (!paper || paper === "transparent" || /^rgba\(0, 0, 0, 0\)$/.test(paper)) {
      const custom = getComputedStyle(document.body).getPropertyValue("--dca-boot-paper").trim();
      paper = /^#[0-9a-f]{6}$/i.test(custom) ? custom : (document.body.hasAttribute("data-ds-dark-theme") ? "#151517" : "#ffffff");
    }
    let ink = getComputedStyle(card).color;
    if (!ink || ink === "transparent" || /^rgba\(0, 0, 0, 0\)$/.test(ink)) {
      const custom = getComputedStyle(document.body).getPropertyValue("--dca-boot-ink").trim();
      ink = /^#[0-9a-f]{6}$/i.test(custom) ? custom : (document.body.hasAttribute("data-ds-dark-theme") ? "#f9fafb" : "#111827");
    }
    root.style.setProperty("--dca-paper", paper);
    root.style.setProperty("--launch-ink", ink);
    // 计时从启动页真正出现开始，保证可见时长稳定。
    const started = performance.now(), duration = 7000, fade = 700;
    const controller = new AbortController();
    let layer, timer, frame, solar;
    const stop = () => {
      observer.disconnect();
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      const scene = solar || card.querySelector('.dca-solar');
      scene?.__dcaStop?.();
      layer?.remove();
      cleanupBootAssets();
    };
    const observer = new MutationObserver(() => {
      if (root.isConnected && spinner.isConnected) return;
      observer.disconnect();
      const elapsed = performance.now() - started;
      // 失败时原生 spinner 会被替换，必须立即交还错误界面。
      if (root.isConnected || !card.contains(spinner) || document.hidden ||
          document.querySelector('[role="alertdialog"], [data-dsh-boot]')) return stop();

      layer = document.createElement("div");
      layer.setAttribute("data-dca-tail", "");
      layer.inert = true;
      layer.setAttribute("aria-hidden", "true");
      layer.style.backgroundColor = paper;
      layer.style.setProperty("--launch-ink", ink);
      layer.style.setProperty("--dca-elapsed", -elapsed + "ms");
      buildSolar(card);
      // 原卡片已脱离文档。移交同一个场景，保留 Web Animations 的时间线、画布和 Worker。
      solar = card.querySelector('.dca-solar');
      const copy = card.cloneNode(false);
      for (const child of [...card.childNodes]) copy.appendChild(child === solar ? solar : child.cloneNode(true));
      const ring = copy.querySelector("[data-dsh-boot-spinner]");
      ring.removeAttribute("data-dsh-boot-spinner");
      ring.setAttribute("data-dca-preview-spinner", "");
      ring.style.setProperty("--dsh-boot-arc", "288deg");
      copy.lastElementChild.style.visibility = "hidden";
      const style = window.__dcaBootStyle;
      if (style && !style.isConnected) layer.appendChild(style);
      layer.appendChild(copy);
      document.body.appendChild(layer);
      // 加载已超过目标时长时仍留一段完整可见的收尾，不会一瞬间消失。
      const endAt = Math.max(started + duration, performance.now() + 1500);
      // 先让主界面绘制一帧再开始淡出，避免把宿主挂载前的空白帧透出来。
      clearTimeout(timer);
      timer = setTimeout(stop, endAt - performance.now() + 140);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (document.hidden) return stop();
          // 把等待绘制的时间计入总时长；若首帧很慢，仍给淡出留足时间。
          const fadeAt = Math.max(performance.now(), endAt - fade);
          clearTimeout(timer);
          timer = setTimeout(stop, fadeAt + fade - performance.now() + 140);
          const animation = layer.animate([{opacity: 1}, {opacity: 0}], {duration: fade, fill: "both"});
          animation.startTime = fadeAt; // 使用文档时间线，不把合成层就绪的延迟叠加到等待时间。
          animation.onfinish = stop;
        });
      });
    });
    observer.observe(root.parentElement, { childList: true });
    observer.observe(card, { childList: true });
    const options = { capture: true, passive: true, signal: controller.signal };
    for (const type of ["pointerdown", "keydown", "wheel", "pagehide"]) window.addEventListener(type, stop, options);
    // 只有窗口真正隐藏时才停；窗口显示/获得焦点触发的 visibilitychange 不能误杀收尾层。
    window.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, options);
    // 超过目标时长仍在加载时继续转，交给 observer 在加载完成时收尾。
    timer = setTimeout(() => {
      if (root.isConnected && spinner.isConnected) return;
      stop();
    }, duration);
  };
  const found = locate();
  if (found) return begin(found.root, found.spinner);
  // 启动页由前端 JS 插入时，等它出现再开始计时与观察。
  const wait = new MutationObserver(() => {
    const f = locate();
    if (!f) return;
    wait.disconnect();
    begin(f.root, f.spinner);
  });
  wait.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => {
    wait.disconnect();
    if (!document.querySelector("[data-dsh-boot]")) cleanupBootAssets();
  }, 30000);
}

export const inject = ["webServer"];

/** @param {any} ctx */
export async function apply(ctx) {
  // 宿主在客户端插件挂载前收集启动页样式。缺少资源时保留原生加载界面。
  try {
    // 启动阶段不能依赖资源路由。只在插件加载时嵌入本地贴图，预览复用此样式。
    const text = readFileSync(new URL("./boot.css", import.meta.url), "utf8")
      .replace(/url\("(solar-[a-z]+\.webp)"\)/g, (_, name) => {
        const bytes = readFileSync(new URL(name, import.meta.url));
        return `url("data:image/webp;base64,${bytes.toString("base64")}")`;
      });
    ctx.on("webserver/index-inject", table => {
      table.push({ kind: "style", text: "/* dca-solar-style */" + text }, { kind: "script", placement: "body", text: `try { window.__dcaBootScript = document.currentScript; } catch (e) {}\n(() => {
        // 留存样式引用供收尾克隆使用，不在注入脚本里再传一遍贴图。
        window.__dcaBootStyle = Array.from(document.head.querySelectorAll("style"))
          .find(el => el.textContent.startsWith("/* dca-solar-style */"));
        try {
          const [accent, motion, paper, ink] = JSON.parse(localStorage.getItem("dca-boot-v1") || "[]");
          if (/^#[0-9a-f]{6}$/i.test(accent)) document.body.style.setProperty("--dca-boot-accent", accent);
          if (/^#[0-9a-f]{6}$/i.test(paper) && /^#[0-9a-f]{6}$/i.test(ink)) {
            document.body.style.setProperty("--dca-boot-paper", paper);
            document.body.style.setProperty("--dca-boot-ink", ink);
          }
          if (motion === "on") document.body.setAttribute("data-dca-boot-still", "");
        } catch {}
      })();
      ${installBootLoaderHook.toString()}
      ${buildBootStatus.toString()}
      ${cleanupBootAssets.toString()}
      ${finishBoot.toString()}
      ${buildSolar.toString()}
      ${dcaSunProjection.toString()}
      ${dcaCreateSunRenderer.toString()}
      ${dcaSunWorker.toString()}
      ${dcaStartBootSun.toString()}
      ${startSolarOrbits.toString()}
      ${watchSolar.toString()}
      installBootLoaderHook();
      finishBoot();
      watchSolar();` });
    }, { prepend: true });
  } catch (error) { console.warn("[dsh-eye-comfort] Boot style unavailable", error); }
  const dispose = registerFontsRoute(ctx);
  return () => dispose();
}
