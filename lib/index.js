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
  const planets = [["#a9a49c",5,60,3.5,0.4,""],["#e8c98a",8,86,5,2.1,""],["#4b9be8",9,114,7,4.6," earth"],["#d96b4a",7,143,9.5,1.3,""],["#d8a06a",18,198,15,6.2,""],["#e8d39a",16,242,20,3.4," saturn"],["#8ad4d8",10,289,26,8.1,""],["#5b85e8",10,335,33,0.9,""]];
  const el = document.createElement("div"); el.className = "dca-solar"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<div class="dca-sun"></div><div class="dca-belt"></div>' + planets.map(function(x) {
    return '<div class="dca-orbit" style="--size:'+x[2]+'px;--period:'+x[3]+'s;--start:'+x[4]+'s"><i class="dca-planet'+x[5]+'" style="--p:'+x[1]+'px;--color:'+x[0]+'"></i></div>';
  }).join("");
  card.insertBefore(el, card.querySelector("[data-dsh-boot-spinner],[data-dca-preview-spinner]"));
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
  const root = document.querySelector("[data-dsh-boot]");
  const spinner = root?.querySelector("[data-dsh-boot-spinner]");
  if (!spinner || document.hidden || document.body.hasAttribute("data-dca-boot-still") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = spinner.parentElement;
  // 宿主的主题变量在启动途中会重新赋值；只采样一次，不把透明色或默认白底交给尾层。
  const paper = getComputedStyle(root).backgroundColor;
  const ink = getComputedStyle(card).color;
  root.style.setProperty("--dca-paper", paper);
  root.style.setProperty("--launch-ink", ink);
  const started = performance.now(), duration = 1800, fade = 360;
  const controller = new AbortController();
  let layer, timer, frame;
  const stop = () => {
    observer.disconnect();
    controller.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    layer?.remove();
  };
  const observer = new MutationObserver(() => {
    if (root.isConnected && spinner.isConnected) return;
    observer.disconnect();
    const elapsed = performance.now() - started;
    // 失败时原生 spinner 会被替换，必须立即交还错误界面。
    if (root.isConnected || !card.contains(spinner) || document.hidden || elapsed >= duration ||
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
    layer.appendChild(copy);
    document.body.appendChild(layer);
    // 先让主界面绘制一帧再开始淡出，避免把宿主挂载前的空白帧透出来。
    clearTimeout(timer);
    timer = setTimeout(stop, duration - elapsed + 200);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const remaining = duration - (performance.now() - started);
        if (remaining <= 0 || document.hidden) return stop();
        const ms = Math.min(fade, remaining);
        layer.animate([{opacity: 1}, {opacity: 0}], {duration: ms, delay: remaining - ms, fill: "forwards"}).onfinish = stop;
      });
    });
  });
  observer.observe(root.parentElement, { childList: true });
  observer.observe(card, { childList: true });
  const options = { capture: true, passive: true, signal: controller.signal };
  for (const type of ["pointerdown", "keydown", "wheel", "pagehide", "visibilitychange"]) window.addEventListener(type, stop, options);
  timer = setTimeout(stop, duration);
}

export const inject = ["webServer"];

/** @param {any} ctx */
export async function apply(ctx) {
  // 宿主在客户端插件挂载前收集启动页样式。缺少资源时保留原生加载界面。
  try {
    const text = readFileSync(new URL("./boot.css", import.meta.url), "utf8");
    ctx.on("webserver/index-inject", table => {
      table.push({ kind: "style", text }, { kind: "script", placement: "body", text: `(() => {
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
      ${finishBoot.toString()}
      ${buildSolar.toString()}
      ${watchSolar.toString()}
      watchSolar();` });
    }, { prepend: true });
  } catch (error) { console.warn("[dsh-eye-comfort] Boot style unavailable", error); }
  const dispose = registerFontsRoute(ctx);
  return () => dispose();
}
