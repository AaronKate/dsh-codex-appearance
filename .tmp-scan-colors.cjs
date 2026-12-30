const fs = require("fs");
const path = require("path");
const ASAR = "C:\\Users\\79294\\AppData\\Local\\Programs\\DeepSeek Harness\\resources\\app.asar";
const files = [];
const fd = fs.openSync(ASAR, "r");
const head = Buffer.alloc(16);
fs.readSync(fd, head, 0, 16, 0);
const hs = head.readUInt32LE(12);
const hb = Buffer.alloc(hs);
fs.readSync(fd, hb, 0, hs, 16);
const header = JSON.parse(hb.toString("utf8"));
const base = 8 + hs;
(function walk(n, p) {
  if (!n) return;
  if (n.files) { for (const [k, v] of Object.entries(n.files)) walk(v, p ? p + "/" + k : k); return; }
  if (!p || n.unpacked || !n.offset || !/\.(?:js|css|mjs|cjs|tsx?)$/.test(p)) return;
  if (n.size > 12000000) return;
  files.push({ path: p, offset: Number(n.offset), size: n.size });
})(header, "");
const RE = /(?:^|[;{}\s])(?:color|-webkit-text-fill-color|fill|stroke)\s*:\s*var\(\s*--dsw-alias-(?:bg-base|bg-layer-[0-9]|bg-module-platform|bg-overlay|bg-document-selection|bg-mask-[0-9])[^)]*\)/g;
const hits = new Map();
for (const f of files) {
  const b = Buffer.alloc(f.size);
  fs.readSync(fd, b, 0, f.size, base + f.offset);
  const t = b.toString("utf8");
  for (const m of t.matchAll(RE)) {
    const ctx = t.slice(Math.max(0, m.index - 260), m.index + 140).replace(/\s+/g, " ");
    const sel = ctx.split(/[{}]/).pop().trim().slice(-180);
    const key = m[0] + " @ " + sel;
    if (!hits.has(key)) hits.set(key, { file: f.path, text: m[0], ctx: ctx.slice(-290) });
  }
}
fs.closeSync(fd);
console.log("=== app.asar hits:", hits.size);
for (const [k, v] of hits) console.log("\n" + v.file + "\n  " + k + "\n  " + v.ctx);

const roots = ["C:/Users/79294/.dsh/profiles/desktop/node_modules"];
for (const root of roots) {
  const walk2 = (dir, depth) => {
    if (depth > 3) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!e.name.startsWith(".")) walk2(full, depth + 1); continue; }
      if (!/\.(?:js|css|mjs|cjs)$/.test(e.name)) continue;
      let stat;
      try { stat = fs.statSync(full); } catch { continue; }
      if (stat.size > 3000000) continue;
      const t = fs.readFileSync(full, "utf8");
      for (const m of t.matchAll(RE)) {
        const ctx = t.slice(Math.max(0, m.index - 220), m.index + 110).replace(/\s+/g, " ");
        console.log("\n[PLUGIN] " + full + "\n  " + m[0] + "\n  " + ctx.slice(-260));
      }
    }
  };
  walk2(root, 0);
}
