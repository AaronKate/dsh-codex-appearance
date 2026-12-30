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
  const planets = [["#a9a49c",7,83,0.8,"mercury"],["#e8c98a",12,119,1.9,"venus"],["#4b9be8",13,159,3.7,"earth"],["#d96b4a",9,199,5.2,"mars"],["#d8a06a",25,275,2.6,"jupiter"],["#e8d39a",22,336,0.3,"saturn"],["#8ad4d8",14,402,4.4,"uranus"],["#5b85e8",14,465,5.8,"neptune"]];
  const solar = document.createElement("div"); solar.className = "dca-solar"; solar.setAttribute("aria-hidden", "true");
  const plane = document.createElement("div"); plane.className = "dca-plane";
  const sun = document.createElement("div"); sun.className = "dca-sun";
  sun.style.borderRadius = "50%";
  sun.style.cornerShape = "round";
  sun.style.background = "radial-gradient(circle at 47% 46%, #fffef4 0%, #fff7c8 12%, #ffe68c 25%, #ffcf58 40%, #ffac38 55%, #ff8424 70%, #ef5c15 84%, #cc400d 100%)";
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
    const a0 = x[3], px0 = Math.cos(a0) * x[2] / 2, py0 = Math.sin(a0) * x[2] * 0.29;
    planet.style.transform = "translate(" + px0.toFixed(1) + "px, " + py0.toFixed(1) + "px)";
    planet.style.zIndex = (-0.2588 * px0 + 0.9659 * py0) > 0 ? "3" : "1";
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
  updateBootStatus(solar);
  if (spinner && typeof MutationObserver === "function") {
    const watcher = new MutationObserver(() => {
      if (!solar.isConnected) { watcher.disconnect(); return; }
      updateBootStatus(solar);
    });
    watcher.observe(spinner, { attributes: true, attributeFilter: ["style"] });
    solar.__dcaWatch = watcher;
  }
  setTimeout(() => { if (solar.isConnected) updateBootStatus(solar); }, 250);
}

// 开普勒公转：最内层约 6 秒一圈，越远越慢；内圈明显运行、外圈沉稳。
// offsetMs 让收尾层从宿主启动时的相位接着走，不会跳位或静止。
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
  try { window.__dcaBootCss = ""; } catch (e) {}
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
// 启动页上方的加载状态：标题（沿用宿主 hint 文案）、已加载/总数、进度条、最近载入的插件名。
function buildBootStatus(card) {
  if (!card || card.querySelector(".dca-status")) return null;
  const hint = card.lastElementChild;
  const titleText = ((hint && hint.textContent) || "").trim() || "Loading plugins…";
  const box = document.createElement("div");
  box.className = "dca-status";
  box.setAttribute("aria-hidden", "true");
  const row = document.createElement("div");
  row.className = "dca-status-row";
  const title = document.createElement("span");
  title.className = "dca-status-title";
  title.textContent = titleText;
  const count = document.createElement("span");
  count.className = "dca-status-count";
  count.textContent = "0%";
  row.append(title, count);
  const track = document.createElement("div");
  track.className = "dca-status-track";
  const fill = document.createElement("i");
  fill.className = "dca-status-fill";
  track.append(fill);
  const names = document.createElement("div");
  names.className = "dca-status-names";
  box.append(row, track, names);
  return box;
}
function updateBootStatus(solar) {
  const card = solar && solar.parentElement;
  if (!card) return;
  const status = card.querySelector(".dca-status");
  if (!status) return;
  const spinner = card.querySelector("[data-dsh-boot-spinner],[data-dca-preview-spinner]");
  // 只读内联变量，避免 getComputedStyle 触发强制样式重算
  const raw = spinner ? spinner.style.getPropertyValue("--dsh-boot-arc") : "";
  const deg = parseFloat(raw);
  if (!Number.isFinite(deg)) return;
  let p = (deg - 72) / 216;
  p = Math.max(0, Math.min(1, p));
  let total = 0;
  try { total = (window.__DSH_BOOT__ && window.__DSH_BOOT__.entries && window.__DSH_BOOT__.entries.length) || 0; } catch (e) {}
  const cache = status.__dca || (status.__dca = { p: -1, total: -1, count: "", names: "", knownLen: -1, known: null });
  const pRounded = Math.round(p * 1000) / 1000;
  if (pRounded !== cache.p || total !== cache.total) {
    cache.p = pRounded;
    cache.total = total;
    const text = total ? Math.round(p * total) + " / " + total : Math.round(p * 100) + "%";
    if (text !== cache.count) {
      const count = status.querySelector(".dca-status-count");
      if (count) count.textContent = text;
      cache.count = text;
    }
    const fill = status.querySelector(".dca-status-fill");
    if (fill) fill.style.transform = "scaleX(" + p.toFixed(3) + ")";
  }
  const namesEl = status.querySelector(".dca-status-names");
  if (namesEl) {
    if (total !== cache.knownLen) {
      cache.knownLen = total;
      cache.known = null;
      try {
        const entries = window.__DSH_BOOT__ && window.__DSH_BOOT__.entries;
        if (Array.isArray(entries) && entries.length) cache.known = new Set(entries.map((e) => e && e.id));
      } catch (e) {}
    }
    let list = window.__dcaBootLoaded || [];
    if (cache.known) list = list.filter((id) => cache.known.has(id));
    let text = "";
    if (list.length) {
      const short = list.slice(-3).map((id) => String(id).replace(/^@[^/]+\//, "").replace(/^dsh-/, ""));
      text = short.join(" · ") + (list.length > 3 ? " · …" : "");
    }
    if (text !== cache.names) {
      namesEl.textContent = text;
      cache.names = text;
    }
  }
}
function startSolarOrbits(solar, offsetMs) {
  const plane = solar?.querySelector(".dca-plane");
  if (!plane) return () => {};
  // 预计算每个行星的角速度，rAF 内不再重复 Math.pow
  const items = [...plane.querySelectorAll(".dca-planet")].map((el) => {
    const size = Number(el.dataset.size), angle = Number(el.dataset.angle);
    const a0 = angle, x0 = Math.cos(a0) * size * 0.5, y0 = Math.sin(a0) * size * 0.29;
    const light = Math.round(Math.atan2(-y0, -x0) * 180 / Math.PI + 135);
    el.style.setProperty("--light", light + "deg");
    return { el, size, angle, w: (Math.PI * 2 / 6) * Math.pow(83 / size, 1.5), light };
  });
  if (document.body.hasAttribute('data-dca-boot-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const base = performance.now() - (offsetMs || 0);
  let raf = 0, lastStatus = -1000;
  const tick = (now) => {
    if (!solar.isConnected) {
      try { solar.__dcaWatch && solar.__dcaWatch.disconnect(); } catch (e) {}
      return;
    }
    if (now - lastStatus >= 200) { lastStatus = now; updateBootStatus(solar); }
    const t = (now - base) / 1000;
    for (const it of items) {
      const a = it.angle + t * it.w;
      const x = Math.cos(a) * it.size * 0.5, y = Math.sin(a) * it.size * 0.29;
      it.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      const z = (-0.2588 * x + 0.9659 * y) > 0 ? "3" : "1";
      if (it.el.style.zIndex !== z) it.el.style.zIndex = z;
      const light = Math.round(Math.atan2(-y, -x) * 180 / Math.PI + 135);
      if (it.light !== light) { it.light = light; it.el.style.setProperty("--light", light + "deg"); }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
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
    const started = performance.now(), duration = 5200, fade = 700;
    const controller = new AbortController();
    let layer, timer, frame, stopOrbits;
    const stop = () => {
      observer.disconnect();
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stopOrbits?.();
      try { card.querySelector(".dca-solar")?.__dcaStop?.(); } catch (e) {}
      try { card.querySelector(".dca-solar")?.__dcaWatch?.disconnect(); } catch (e) {}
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
      const copy = card.cloneNode(true);
      const ring = copy.querySelector("[data-dsh-boot-spinner]");
      ring.removeAttribute("data-dsh-boot-spinner");
      ring.setAttribute("data-dca-preview-spinner", "");
      ring.style.setProperty("--dsh-boot-arc", "288deg");
      copy.lastElementChild.style.visibility = "hidden";
      if (window.__dcaBootCss) {
        const st = document.createElement("style");
        st.textContent = window.__dcaBootCss;
        layer.appendChild(st);
      }
      layer.appendChild(copy);
      document.body.appendChild(layer);
      // 收尾层从宿主启动时的相位继续公转，避免行星在尾段突然停住。
      stopOrbits = startSolarOrbits(copy.querySelector(".dca-solar"), elapsed);
    updateBootStatus(copy.querySelector(".dca-solar"));
      // 加载已超过目标时长时仍留一段完整可见的收尾，不会一瞬间消失。
      const remaining = Math.max(1500, duration - (performance.now() - started));
      // 先让主界面绘制一帧再开始淡出，避免把宿主挂载前的空白帧透出来。
      clearTimeout(timer);
      timer = setTimeout(stop, remaining + 140);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (document.hidden) return stop();
          const ms = Math.min(fade, remaining);
          layer.animate([{opacity: 1}, {opacity: 0}], {duration: ms, delay: remaining - ms, fill: "forwards"}).onfinish = stop;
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
    const text = readFileSync(new URL("./boot.css", import.meta.url), "utf8");
    ctx.on("webserver/index-inject", table => {
      table.push({ kind: "style", text }, { kind: "script", placement: "body", text: `try { window.__dcaBootScript = document.currentScript; } catch (e) {}\nwindow.__dcaBootCss = ${JSON.stringify(text)};(() => {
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
      ${updateBootStatus.toString()}
      ${cleanupBootAssets.toString()}
      ${finishBoot.toString()}
      ${buildSolar.toString()}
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
