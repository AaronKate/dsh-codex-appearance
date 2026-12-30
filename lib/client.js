window.__ModuleLoader__.load({
  id: "dsh-eye-comfort",
  factory: (require) => {
    const React = require("react");
    const react_dom = require("react-dom");
    const h = React.createElement;
    const KEY = "dsh-codex-appearance/v1";
    const BLUE = "#339CFF";
    // 浅色模式下的链接基色：偏蓝、饱和度足够，用来和暖色正文拉开冷暖对比。
    const LINK_BLUE = "#2F6FD0";
    const DEFAULT = {
      mode: "dark", separate: false, theme: "warm",
      accent: BLUE, background: "#2A313A", foreground: "#DAD6D6",
      light: {accent: BLUE, background: "#F7F8F9", foreground: "#262F3C", uiFont:"system", contentFont:"inherit", codeFont:"system"},
      dark: {accent: BLUE, background: "#2A313A", foreground: "#DAD6D6", uiFont:"system", contentFont:"inherit", codeFont:"system"},
      uiFont: "system", contentFont: "inherit", codeFont: "system",
      uiSize: 14, codeSize: 12, fontStyle: "normal", contentStyle: "normal", codeStyle: "normal",
      contentWidth: 920, contrast: 40, reducedMotion: "system",
      glass: true,
      wallpaper: "", wallpaperDim: 45, wallpaperAccent: null, wallpaperAccentV: 0, wallpaperAccentOff: false,
      darkTheme: "slate", colorblind: false, lightAt: "07:00", darkAt: "19:00",
      sun: false, lat: null, lon: null
    };
    const FONTS = {system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", inherit: "inherit", sans: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", serif: "Georgia, 'Songti SC', serif", mono: "'SFMono-Regular', Consolas, 'Liberation Mono', monospace"};
    // A value in a font setting is either one of the four built-in keys above, or a real
    // font family name picked from the machine. The browser cannot enumerate installed
    // fonts (and this host denies every permission, so `queryLocalFonts()` is unavailable),
    // so the picker offers a curated candidate list filtered by measurement: we render the
    // same text twice, once in the generic fallback and once with the candidate first in
    // the stack; if advance widths differ, the candidate is genuinely installed. Anything
    // outside the list can still be typed in by hand and is used as-is.
    const FONT_CANDIDATES = [
      // Windows 中文
      "Microsoft YaHei", "Microsoft YaHei UI", "微软雅黑", "DengXian", "等线", "SimSun", "宋体",
      "SimHei", "黑体", "KaiTi", "楷体", "FangSong", "仿宋", "NSimSun", "新宋体",
      "Source Han Sans SC", "思源黑体", "Source Han Serif SC", "思源宋体",
      "LXGW WenKai", "霞鹜文楷", "HarmonyOS Sans SC", "MiSans", "OPPO Sans", "Alibaba PuHuiTi",
      // macOS 中文
      "PingFang SC", "苹方", "Hiragino Sans GB", "STHeiti", "Songti SC", "Heiti SC",
      // 英文界面
      "Segoe UI", "Microsoft JhengHei", "Arial", "Helvetica Neue", "Inter", "Roboto",
      "Noto Sans", "Segoe UI Variable", "system-ui",
      // 等宽 / 代码
      "Cascadia Code", "Cascadia Mono", "Consolas", "JetBrains Mono", "Fira Code",
      "Source Code Pro", "IBM Plex Mono", "Roboto Mono", "SF Mono", "Menlo", "Monaco",
      "Courier New", "Lucida Console", "DejaVu Sans Mono", "Victor Mono", "Maple Mono"
    ];
    // Measurement needs a probe span. Two different reference glyph widths (iiii / mmmm)
    // make it far less likely that a candidate merely inherits the fallback's metrics.
    const FONT_PROBE = ["mmmmmmmmmmlli", "iiiiiiiiiiii"];
    const FONT_BASELINES = {
      monospace: "monospace",
      serif: "serif",
      "sans-serif": "sans-serif"
    };
    let detectedFonts = null;
    // 宿主路由返回的真实系统字体清单。启动时拉一次；在它到达之前（或路由不可用时）
    // 仍用下面的实测候选表兜底，下拉永远不会空。
    let hostFonts = [];
    let hostFontsAsked = false;
    const fontSubscribers = new Set();
    function loadHostFonts() {
      if (hostFontsAsked) return;
      hostFontsAsked = true;
      fetch("/api/dsh-eye-comfort/fonts", { credentials: "same-origin", cache: "no-cache" })
        .then((r) => {
          if (!r.ok) { hostFontsAsked = false; return null; }
          return r.json().catch(() => null);
        })
        .then((data) => {
          if (!data || !Array.isArray(data.fonts)) { hostFontsAsked = false; return; }
          hostFonts = data.fonts.filter((f) => typeof f === "string" && f.trim()).map((f) => f.trim());
          for (const notify of fontSubscribers) { try { notify(); } catch {} }
        })
        .catch(() => { hostFontsAsked = false; });
    }
    function installedFontList() {
      if (hostFonts.length) return hostFonts;
      return detectedFonts || [];
    }
    let fontDetectStarted = false;
    // 兜底用的本机字体探测（宿主路由拿不到字体清单时）。
    // 必须异步分帧：一次跑完 60×3×2 次 getBoundingClientRect 会卡住主线程几百毫秒，
    // 打开外观页时就会明显卡一下（宿主字体清单是异步到达的，首帧必然还拿不到）。
    function startFontDetection(done) {
      if (detectedFonts || fontDetectStarted || hostFonts.length) return;
      if (!document.body) { detectedFonts = []; return; }
      fontDetectStarted = true;
      const span = document.createElement("span");
      span.style.cssText = "position:absolute;left:-9999px;top:-9999px;visibility:hidden;font-size:72px;white-space:nowrap;";
      document.body.appendChild(span);
      const widthOf = (family, baseline) => {
        span.style.fontFamily = `"${family}", ${baseline}`;
        return FONT_PROBE.map((t) => { span.textContent = t; return span.getBoundingClientRect().width; }).join("|");
      };
      const base = {};
      for (const [k, v] of Object.entries(FONT_BASELINES)) base[k] = widthOf("__dca_probe__", v);
      const available = [];
      let i = 0;
      const step = () => {
        if (hostFonts.length) { span.remove(); fontDetectStarted = false; return; }
        const end = Math.min(i + 6, FONT_CANDIDATES.length);
        for (; i < end; i++) {
          const family = FONT_CANDIDATES[i];
          if (Object.entries(FONT_BASELINES).some(([k, v]) => widthOf(family, v) !== base[k])) available.push(family);
        }
        if (i < FONT_CANDIDATES.length) setTimeout(step, 0);
        else {
          span.remove(); detectedFonts = available; fontDetectStarted = false;
          for (const n of fontSubscribers) { try { n(); } catch {} }
          if (done) done();
        }
      };
      step();
    }
    // Resolve a stored font setting to a CSS font-family value. Built-in keys keep their
    // curated stacks; a picked/typed family is quoted and keeps the same fallback class so
    // a missing glyph still lands on something sensible.
    function fontCss(value, fallback) {
      if (FONTS[value]) return FONTS[value];
      const name = typeof value === "string" ? value.trim() : "";
      if (!name) return FONTS[fallback];
      // "inherit" 不是字体族，拼成 `"Name", inherit` 是非法 CSS，整条声明会被丢弃。
      // 内容字体默认就是 inherit，这里换成真实字体族兜底。
      const tail = FONTS[fallback] === "inherit" ? FONTS.system : FONTS[fallback];
      return `"${name.replace(/"/g, "")}", ${tail}`;
    }
    // Eye-comfort presets for light mode.
    // `link` 是 token 层的原始链接色；`linkLight` 是"实际画在界面上的链接色"（见
    // linkToneOf）：冷色主题沿用自己的 link，暖纸／绿纸必须换色相——米纸的 link h81 与
    // 正文 h79 只差 2°，豆沙绿 h134 对 132°，直接用就成了"正文的另一档深浅"。 Each one keeps its own accent and link so the whole
    // surface stays in one temperature — a warm paper background with a blue accent reads as
    // two different palettes fighting. Every entry is tuned against the same targets: body text
    // ≥10:1, links (which carry file references — a path and a line number) ≥7:1 so a clickable
    // file never reads as dimmed prose, sidebar one clear step below the transcript, and the New
    // Session button lighter than the column it sits on. Dark mode is deliberately not themed
    // here. `accent` is deliberately NOT used for link text: it is the marker colour and sits at
    // 2.5–4.7:1, which is fine for a dot or an outline and unreadable as a filename.
    const THEMES = {
      warm: {
        label: "暖白",
        // 长期偏亮：原纸面 #F1F1EE 的 L*=95.1（护眼舒适区上限约 92），且与「石墨」
        // 的 ΔE00 只有 1.3 —— 两套几乎是同一个颜色，区别只剩亮度。
        // 本版把纸面压到 L*=92.1，并让它带一点暖调（C*≈3.3），与中性偏冷的「石墨」
        // 拉开到 ΔE00 ≈ 4.7；派生色按同一通道偏移下沉，层次（侧栏<纸面<卡片）不变。
        // 正文对比 11.0:1、次要文字 4.97:1、三级 3.24:1，均达标。
        content: "#EBE8E2", foreground: "#262F3C", accent: BLUE, link: "#244F94", linkLight: "#244F94",
        base: "#ECE9E3", platform: "#EAE7E1", previewBg: "#ECE9E3",
        sidebarGlassFill: "#E2DFD9", sidebarButton: "#ECE8E2", sidebarButtonHover: "#F1EDE7",
        sidebarButtonBorder: "#CFCBC2", sidebarSelected: "#D8D5CE", sidebarRowHover: "#E9E5DF", bubble: "#EDEAE4", inputFill: "#ECE9E3"
      },
      paper: {
        label: "米纸",
        content: "#F2EBDC", foreground: "#3B3226", accent: "#8A6A2A", link: "#624813", linkLight: "#4A3B6B",
        base: "#F6F1E7", platform: "#F4EFE4", previewBg: "#F2EBDC",
        sidebarGlassFill: "#EAE2D4", sidebarButton: "#F3ECDE", sidebarButtonHover: "#FBF6EC",
        sidebarButtonBorder: "#D8CDBA", sidebarSelected: "#DED3C0", sidebarRowHover: "#F2EBDF", bubble: "#F7F2E8", inputFill: "#F6F1E6"
      },
      green: {
        label: "豆沙绿",
        // 用户反馈链：豆沙绿「有点刺眼」→ 改淡后「并不绿」→「五套里只有米纸最柔和」
        // → 按色温一致性改成暖调豆沙 → 又指出「豆沙绿和米纸颜色相差不是很大」。
        // 最后这条是对的，而且能量化：0.3.15 的纸面 #ECEADC（L*92.5 / C*7.2 / h103.8）
        // 与米纸 #F2EBDC 的 ΔE00 只有 2.4，低于刚可察觉阈（约 2.3–3）——两套主题在纸面
        // 这一层几乎是同一个颜色，差别只剩强调色与正文（正文 ΔE00 也只有 5.4）。
        //
        // 根因是 0.3.15 为了「柔和」把色相从 144° 压到 104°：LCh 的 90° 是黄、180° 是绿，
        // 104° 只比米纸的 91° 绿一点点，于是「豆沙绿」落成了「米纸的暗一档版本」。
        // 刺眼其实与彩度无关（米纸 C* 8.1 最高却不刺），只与「高亮度 + 绿色波段」有关。
        //
        // 本版把色相放回 129°：G 通道比 R 高 6、比 B 高 12，缩略尺度上就能读出绿；
        // 同时把明度从 92.5 降到 90.9 —— 浅绿落在人眼最敏感的光谱段（约 555nm），
        // 压低明度比压彩色更能去掉「刺眼」。色温 6382K 与米纸 6137K 同档，冷暖不打架。
        // 实测：纸面 ΔE00 对米纸 6.1、对暖白 6.0（都是一眼不同），对旧豆沙绿 3.7；
        // 层次 侧栏 87.6 < 纸面 90.9 < 气泡 94.2；正文 10.45:1、链接 7.08:1
        // （朝链接蓝混 .7 后 4.76:1）、强调 4.03:1，均达标。
        content: "#E1E7DB", foreground: "#2C3228", accent: "#4A7A3A", link: "#2F5223", linkLight: "#24596B",
        base: "#E8EDE3", platform: "#E5EAE0", previewBg: "#E1E7DB",
        sidebarGlassFill: "#D7DED1", sidebarButton: "#DDE3D7", sidebarButtonHover: "#ECF1E8",
        sidebarButtonBorder: "#CDD4C7", sidebarSelected: "#D2D9CC", sidebarRowHover: "#DDE3D7", bubble: "#EBF0E6", inputFill: "#E4EADF"
      },
      mist: {
        label: "雾蓝",
        // 用户反馈「雾蓝这个主题有点刺眼」。量化看，问题不在"蓝"而在"亮"：雾蓝纸面
        // #ECEFF4 的 L* 94.4 是五套里第二高（暖白 95.1，米纸 93.2、石墨 93.4 都在它下面），
        // 而同一亮度下冷色比暖色更"亮"——蓝色通道主导的近白最容易被读成刺眼。
        //
        // 只动亮度、不动色相：L* 94.4 → 91.0（Y 0.858 → 0.782，纸面亮度约降 9%），
        // 色相 268° → 260°（去掉一点紫味，回到正蓝），彩度 2.8 → 4.2（压暗后不提彩度
        // 会读成"灰"而不是"雾蓝"）。色温 6740K，仍是最冷的一套。
        //
        // 纸面一暗，深色字反而更清楚，但链接和强调要先深一档才不掉档：
        // link #1D5085 → #1B4A7C（对纸面 7.21:1，混蓝后 4.64:1），
        // accent #2F7BC4 → #2C74BB（对纸面 3.87:1，spinner 混前景后 5.01:1）。
        // 顺带拉开与另两套中性主题的重叠：对暖白 ΔE00 4.1 → 5.8、对石墨 3.7 → 5.2。
        // 层次 侧栏 87.8 < 纸面 91.0 < 气泡 94.3；正文 10.49:1。
        content: "#E0E6ED", foreground: "#293139", accent: "#2C74BB", link: "#1B4A7C", linkLight: "#1B4A7C",
        base: "#E8EDF2", platform: "#E5EAF0", previewBg: "#E0E6ED",
        sidebarGlassFill: "#D6DDE5", sidebarButton: "#DCE3EA", sidebarButtonHover: "#ECF1F5",
        sidebarButtonBorder: "#CCD3DB", sidebarSelected: "#D1D8E0", sidebarRowHover: "#DCE3EA", bubble: "#EBEFF4", inputFill: "#E4E9EF"
      },
      stone: {
        label: "石墨",
        // 与「暖白」原本几乎同色（ΔE00 1.3）。本版：纸面 L* 93.4→92.3，并把它定成
        // 「中性偏冷的石灰」（蓝通道略高于红，C*≈0.6），而「暖白」带暖调（C*≈3.3）——
        // 两者拉开到 ΔE00≈4.7，石墨仍是中性的那套，暖白偏暖。
        content: "#E8E9EA", foreground: "#2E2E2C", accent: "#4A6B8A", link: "#354F6A", linkLight: "#354F6A",
        base: "#EEEFF1", platform: "#EBECED", previewBg: "#E8E9EA",
        sidebarGlassFill: "#DFE0E1", sidebarButton: "#E9EAEB", sidebarButtonHover: "#F3F4F6",
        sidebarButtonBorder: "#CCCCCC", sidebarSelected: "#D5D5D5", sidebarRowHover: "#E7E8E9", bubble: "#EEF0F1", inputFill: "#EDEEF0"
      },
    };
    const THEME_IDS = Object.keys(THEMES);
    function themeOf(s) {
      const t = THEMES[s.theme] || THEMES.warm;
      return s.wallpaperAccent && s.wallpaperAccent.light ? {...t, accent: s.wallpaperAccent.light} : t;
    }
    // 深色侧的主题包。之前深色只有一套写死的蓝灰，夜里没有选择。形状与浅色对齐：
    // background 是 DSH 的 --dsw-alias-bg-base，base 是"最深一档"（内容区/侧栏/菜单/
    // 代码块的基准，也就是原先满篇硬编码的 #1B2028），foreground 是正文，accent 是强调色。
    // 其余表面（layer、气泡、输入框、悬停、边框）都从 background 朝 foreground 混出来，
    // 所以只要这三个值定得成体系，整套深色就自洽。
    const DARK_THEMES = {
      slate: {label: "蓝灰", background: "#2A313A", base: "#1B2028", foreground: "#DAD6D6", accent: "#339CFF"},
      black: {label: "纯黑", background: "#121416", base: "#090A0B", foreground: "#D3D6D9", accent: "#5AA9FF"},
      nord: {label: "北境", background: "#2E3440", base: "#21262F", foreground: "#D8DEE9", accent: "#88C0D0"},
      ember: {label: "暖褐", background: "#2B2721", base: "#1C1915", foreground: "#E2D8C7", accent: "#D79B54"},
      pine: {label: "墨绿", background: "#1F2823", base: "#141C18", foreground: "#D0DDD4", accent: "#6FB98F"}
    };
    const DARK_IDS = Object.keys(DARK_THEMES);
    function darkOf(s) { return DARK_THEMES[s.darkTheme] || DARK_THEMES.slate; }
    // Picking a theme seeds the stored light palette with that theme's colours. Everything
    // downstream keeps reading s.light, so a theme switch and a manual colour edit travel the
    // same path — no second source of truth to keep in sync.
    function applyTheme(s, id) {
      const t = THEMES[id] || THEMES.warm;
      return {
        theme: id in THEMES ? id : "warm",
        // 有壁纸时切主题仍保留壁纸取色；无壁纸时清掉 → 回到主题自己的强调色。
        wallpaperAccent: s.wallpaper ? s.wallpaperAccent : null,
        light: {...s.light, accent: t.accent, background: t.content, foreground: t.foreground},
        accent: t.accent, foreground: t.foreground
      };
    }
    // 深色主题同理：写进 s.dark，下游继续读同一份存档，切换与手改走同一条路径。
    // 链接色。浅色：朝链接蓝混 .7，再朝前景压 .12（保证在比纸面暗一档的卡片上也过 AA）。
    // 深色：直接用主题强调色，只在必要时朝白提亮到够对比——旧做法是"朝白混 .62"，
    // 那会把链接洗成正文色：实测北境/暖褐/墨绿对正文的 ΔE00 只剩 7.3 / 5.4 / 5.8，
    // 用户反馈"深色下其它主题色还是区分不清链接"。直接用强调色则有 17–26，色相明确。
    function linkToneOf(s, scheme, palette, theme, ct) {
      // 浅色：每套主题一个专属链接色（linkLight），不再把五套都收敛到同一个蓝。
      // 为什么不直接用 theme.link：米纸 #624813 与正文 #3B3226 色相只差 2°（ΔE00 15）、
      // 豆沙绿 #2F5223 对 #2C3228 只差 2°（ΔE00 17）——那就是"正文的另一档深浅"。
      // 为什么不用两者对半混：棕＋蓝在 Lab 里互相消色，米纸会掉成 C* 15 的灰。
      // 现在的取值：冷色主题沿用自身 link；米纸用深靛 #4A3B6B（对正文色相差 227°）、
      // 豆沙绿用墨青 #24596B（差 102°），卡片对比 5.69–7.72，全部高于 AA。
      if (scheme === "light") return theme.linkLight || mix(mix(theme.link, LINK_BLUE, .7), palette.foreground, .12);
      // 链接会落在正文区/侧栏底色上（不只是卡片），所以按页面底色量 7:1；
      // 卡片比底色更亮，按底色达标后卡片上自然也在 AA 以上。
      return toneTo(palette.accent, "#FFFFFF", palette.background, 7.0);
    }
    function applyDarkTheme(s, id) {
      const t = DARK_THEMES[id] || DARK_THEMES.slate;
      return {
        darkTheme: id in DARK_THEMES ? id : "slate",
        wallpaperAccent: s.wallpaper ? s.wallpaperAccent : null,
        dark: {...s.dark, accent: t.accent, background: t.background, foreground: t.foreground}
      };
    }
    const listeners = new Set();
    // The transcript/composer width belongs to DSH: ConversationWidthControls owns
    // `dsh.conversation.contentWidth` and republishes an inline --dsh-chat-user-width from its
    // ResizeObserver, resolving it against the column width. That value is clamped to
    // [640, columnWidth - 176], so a request larger than the window can hold is reduced, and a
    // stylesheet rule can never win against the inline write. Hence: persist the preference,
    // then set the same inline variable for immediate effect.
    const WIDTH_KEY = "dsh.conversation.contentWidth";
    function applyContentWidth(px) {
      try { localStorage.setItem(WIDTH_KEY, String(px)); } catch {}
      for (const el of document.querySelectorAll('[class*="an3WzG_body"],[class*="an3WzG_root"]')) {
        el.style.setProperty("--dsh-chat-user-width", px + "px");
      }
      // The embedded transcript hard-codes its own min(100% - 32px, 920px), so it needs the
      // resolved width rather than the user-facing variable.
      for (const el of document.querySelectorAll('[class*="an3WzG_embeddedBody"]')) {
        el.style.setProperty("--dsh-chat-content-width", `min(${px}px, calc(100% - 32px))`);
      }
    }
    function hex(value, fallback) { return /^#[0-9a-fA-F]{6}$/.test(value || "") ? value.toUpperCase() : fallback; }
    function clamp(value, min, max, fallback) { const n = Number(value); return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback; }
    // 定时切换用的时间设置（"HH:MM"）与"一天中的第几分钟"。
    function timeValue(value, fallback) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "") ? value : fallback; }
    function minutesOf(value) { const [hh, mm] = timeValue(value, "00:00").split(":").map(Number); return hh * 60 + mm; }
    // 反方向：把"第几分钟"写回 HH:MM（日出日落时间是算出来的，存档里不落盘）。
    function clockText(minutes) {
      const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
      return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    }
    // 经纬度：只收有限数，范围外的值直接退化成"没定位"，不要让脏数据算出一堆 NaN。
    function coord(value, limit) {
      if (value === null || value === undefined || value === "" || typeof value === "boolean") return null;
      const n = Number(value);
      return Number.isFinite(n) && Math.abs(n) <= limit ? Math.round(n * 1e4) / 1e4 : null;
    }
    // 日出/日落：NOAA 简化公式（平黄经 → 赤纬 + 时差方程 → 时角），不联网，精度约 ±1–2 分钟。
    // 返回本机时区下的"一天中的第几分钟"；极昼/极夜（太阳整天不过地平线）返回 null。
    function sunTimes(date, lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
      const RAD = Math.PI / 180;
      // 取"当地正午"那一刻算赤纬：直接用当前时刻会让同一天里算出的日出随时间漂移几秒，
      // 而且跨过午夜时会忽然换到另一天的太阳位置。
      const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
      const n = noon.getTime() / 86400000 + 2440587.5 - 2451545.0;      // 距 J2000 的天数
      const meanLon = ((280.460 + 0.9856474 * n) % 360 + 360) % 360;     // 平黄经
      const meanAnom = ((357.528 + 0.9856003 * n) % 360 + 360) % 360;    // 平近点角
      const eclLon = (meanLon + 1.915 * Math.sin(meanAnom * RAD) + 0.020 * Math.sin(2 * meanAnom * RAD)) * RAD;
      const obliq = (23.439 - 0.0000004 * n) * RAD;                      // 黄赤交角
      const decl = Math.asin(Math.sin(obliq) * Math.sin(eclLon));        // 太阳赤纬
      const ra = Math.atan2(Math.cos(obliq) * Math.sin(eclLon), Math.cos(eclLon));
      let eot = (meanLon * RAD - ra) / RAD;                              // 时差方程（度）
      eot = ((eot + 180) % 360 + 360) % 360 - 180;
      const eotMin = eot * 4;
      // 日出/日落按太阳中心在地平线下 0.833° 算：大气折射约 0.566° + 太阳视半径约 0.267°。
      const cosH = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) / (Math.cos(lat * RAD) * Math.cos(decl));
      if (!(cosH > -1 && cosH < 1)) return null;
      const hourAngle = Math.acos(cosH) / RAD;                           // 时角（度）
      const noonUTC = 720 - 4 * lon - eotMin;                            // 太阳正午（UTC 分钟）
      // 换算成本机时区：以"当地日期"的 UTC 零点为基准加分钟数，Date 会自动处理正负进位。
      const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
      const toLocal = (minUTC) => {
        const t = new Date(base + Math.round(minUTC) * 60000);
        return t.getHours() * 60 + t.getMinutes();
      };
      return { rise: toLocal(noonUTC - 4 * hourAngle), set: toLocal(noonUTC + 4 * hourAngle) };
    }
    // WCAG 相对亮度与对比度。语法高亮必须按"实际代码块底色"逐个校验，不能靠眼估：
    // 同一个颜色落在米纸和雾蓝上，对比度差 0.8 左右，一处过 AA 另一处就不过。
    function luminance(color) {
      const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(color.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    function contrastOf(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    // 把 DSH 那套通用着色器配色拉回主题：先朝主题前景混一档（色温跟着主题走），
    // 没越过目标对比度就继续压／提，最多到 60%——再往上就丢掉色相辨识度了。
    function toneTo(base, fg, bg, target) {
      // 从"几乎不动"开始扫：先满足对比度的那一档保留最多色相。不能假设对比度随混合比例
      // 单调上升——深色下把浅蓝朝浅灰混，中途会先掉下去再上来（实测 4.48 → 4.42 → 4.55），
      // 单向往上找会以为无解。
      let best = base, bestK = contrastOf(base, bg);
      for (let r = 0.04; r <= 1.0001; r += 0.04) {
        const out = mix(base, fg, r), k = contrastOf(out, bg);
        if (k >= target) return out;
        if (k > bestK) { bestK = k; best = out; }
      }
      return best;
    }
    // 给十六进制颜色加 alpha。
    function hexA(color, alpha) {
      const a = Math.max(0, Math.min(1, alpha));
      const v = Math.round(a * 255).toString(16).padStart(2, "0").toUpperCase();
      return hex(color, "#FFFFFF") + v;
    }
    // A font setting is either a built-in key or a family name the user picked/typed.
    // Reject only shapes that cannot be a family or would break out of the CSS string.
    function fontValue(raw, fallback) {
      if (typeof raw !== "string") return fallback;
      if (FONTS[raw]) return raw;
      const name = raw.trim().slice(0, 80);
      if (!name || /[;{}\\<>]/.test(name) || /["']/.test(name)) return fallback;
      return name;
    }
    function sanitize(raw) {
      const x = raw && typeof raw === "object" ? raw : {};
      const palette = (v, base) => ({accent: hex(v?.accent, base.accent), background: hex(v?.background, base.background), foreground: hex(v?.foreground, base.foreground), uiFont:fontValue(v?.uiFont, "system"), contentFont:fontValue(v?.contentFont, "inherit"), codeFont:fontValue(v?.codeFont, "system")});
      return {
        mode: ["system", "light", "dark", "schedule"].includes(x.mode) ? x.mode : DEFAULT.mode,
        separate: !!x.separate,
        theme: THEME_IDS.includes(x.theme) ? x.theme : "warm",
        darkTheme: DARK_IDS.includes(x.darkTheme) ? x.darkTheme : "slate",
        accent: hex(x.accent, BLUE), background: hex(x.background, DEFAULT.background), foreground: hex(x.foreground, DEFAULT.foreground),
        light: palette(x.light, DEFAULT.light), dark: palette(x.dark, DEFAULT.dark),
        uiFont: fontValue(x.uiFont, "system"), contentFont: fontValue(x.contentFont, "inherit"), codeFont: fontValue(x.codeFont, "system"),
        uiSize: clamp(x.uiSize, 11, 20, 14), codeSize: clamp(x.codeSize, 10, 20, 12),
        contentWidth: clamp(x.contentWidth, 680, 1400, 920),
        fontStyle: ["normal", "compact", "comfortable"].includes(x.fontStyle) ? x.fontStyle : "normal",
        contentStyle: ["normal", "compact", "comfortable"].includes(x.contentStyle) ? x.contentStyle : "normal",
        codeStyle: ["normal", "compact", "comfortable"].includes(x.codeStyle) ? x.codeStyle : "normal",
        contrast: clamp(x.contrast, 0, 100, 40),
        reducedMotion: ["system", "on", "off"].includes(x.reducedMotion) ? x.reducedMotion : "system",
        glass: true,
        wallpaper: typeof x.wallpaper === "string" && x.wallpaper.startsWith("data:image/") ? x.wallpaper : "",
        wallpaperDim: clamp(x.wallpaperDim, 0, 100, 45),
        wallpaperAccent: x.wallpaperAccent && typeof x.wallpaperAccent === "object" && /^#[0-9a-fA-F]{6}$/.test(x.wallpaperAccent.light || "") && /^#[0-9a-fA-F]{6}$/.test(x.wallpaperAccent.dark || "") ? { light: x.wallpaperAccent.light.toUpperCase(), dark: x.wallpaperAccent.dark.toUpperCase() } : null,
        wallpaperAccentV: x.wallpaperAccentV === 2 ? 2 : 0, wallpaperAccentOff: !!x.wallpaperAccentOff,
        colorblind: !!x.colorblind,
        lightAt: timeValue(x.lightAt, DEFAULT.lightAt), darkAt: timeValue(x.darkAt, DEFAULT.darkAt),
        sun: !!x.sun, lat: coord(x.lat, 90), lon: coord(x.lon, 180)
      };
    }
    let state, rawState = null;
    try { rawState = JSON.parse(localStorage.getItem(KEY)); state = sanitize(rawState); } catch { state = sanitize(null); }
    // 主题色板是「点选时播种进 s.light」的，之后所有下游都读存档 —— 只改 THEMES 不会让
    // 老存档跟着变。重做豆沙绿后，老存档会继续沿用旧的暖黄纸面与暖褐正文，用户就会看到
    // 「改了但没生效」。这里只在存档与旧豆沙绿三项完全一致（说明没手改过颜色）时重新播种，
    // 任何动过颜色的存档一律不动。
    // 主题色板是「点选时播种进 s.light」的，之后所有下游都读存档 —— 只改 THEMES 不会让
    // 老存档跟着变，用户就会看到「改了但没生效」。这里按主题登记上一版的旧色板：存档与旧值
    // 三项完全一致（说明没手改过颜色）时重新播种，任何动过颜色的存档一律不动。
    const LEGACY_PALETTES = {
      green: {accent: "#4A7A3A", background: "#ECEADC", foreground: "#33301F"},
      mist: {accent: "#2F7BC4", background: "#ECEFF4", foreground: "#2A3138"}
    };
    // 深色主题包是这一版新增的：老存档没有 darkTheme 字段，按深色纸面颜色反查回对应的包，
    // 否则会渲染成"某主题的纸面 + 蓝灰的最深一档"这种混搭（纸面和内容区对不上）。
    if (rawState && typeof rawState === "object" && !("darkTheme" in rawState)) {
      const guess = DARK_IDS.find(id => DARK_THEMES[id].background === state.dark.background);
      if (guess) state.darkTheme = guess;
    }
    const legacy = LEGACY_PALETTES[state.theme];
    if (legacy && Object.keys(legacy).every(k => state.light[k] === legacy[k])) {
      const t = THEMES[state.theme];
      state.light = {...state.light, accent: t.accent, background: t.content, foreground: t.foreground};
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    }
    function setState(next) {
      state = sanitize(next);
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
      listeners.forEach(fn => fn());
    }
    const persistSoon = (function () {
      let timer = null, pending = null;
      const flush = () => { timer = null; if (pending !== null) { try { localStorage.setItem(KEY, JSON.stringify(pending)); } catch {} pending = null; } };
      return next => { pending = sanitize(next); if (!timer) timer = setTimeout(flush, 200); };
    })();
    function useSettings() {
      const [value, update] = React.useState(state);
      React.useEffect(() => { const fn = () => update(state); listeners.add(fn); return () => listeners.delete(fn); }, []);
      const patch = (p, lazy) => {
        const next = {...state, ...p};
        state = sanitize(next);
        if (lazy) persistSoon(next); else { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
        listeners.forEach(fn => fn());
      };
      return [value, patch];
    }
    function mix(a, b, ratio) {
      const q = Math.max(0, Math.min(1, ratio));
      return "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i+2), 16)*(1-q) + parseInt(b.slice(i, i+2), 16)*q).toString(16).padStart(2, "0")).join("").toUpperCase();
    }
    // HSL → 十六进制（壁纸取色用）。
    function hslHex(h, s, l) {
      const k = n => (n + h / 30) % 12;
      const a = s * Math.min(l, 1 - l);
      const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      return "#" + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
    }
    // 主按钮的图标是写死的白色，底色必须自己保证「白 vs 底色 ≥3:1」（WCAG 非文本下限）。
    // 朝纯黑混而不是朝主题前景混：前景带色相，会把蓝强调色拉成紫、把绿拉成墨。
    function withWhiteIcon(color) {
      if (contrastOf(color, "#FFFFFF") >= 3) return color;
      let out = color;
      for (let r = 0.04; r <= 0.4001; r += 0.04) {
        out = mix(color, "#000000", r);
        if (contrastOf(out, "#FFFFFF") >= 3) return out;
      }
      return out;
    }
    function activePalette(s, scheme) {
      // Light and dark each keep their own palette. Selecting a theme seeds s.light and
      // s.dark.dark with that theme's colours (see applyTheme), so everything downstream —
      // the token layer, the user's colour edits, and the paint rules — keeps working on the
      // same two stored palettes. Reading top-level fields directly would hand light mode the
      // dark background, so the split is not optional.
      const pal = s[scheme];
      const wa = s.wallpaperAccent && s.wallpaperAccent[scheme];
      return wa ? {...pal, accent: wa} : pal;
    }
    function themeTokens(s) {
      const theme = themeOf(s);
      // Selecting a theme writes its palette into s.light (see applyTheme), so this reads the
      // theme's colours through the normal path — no special-casing for edited colours, and the
      // background stays the theme's flat base rather than the stored swatch.
      const light = {...activePalette(s, "light"), background: theme.base};
      const dark = activePalette(s, "dark");
      // 深色侧的"最深一档"来自所选深色主题（原来是硬编码的 #1B2028）。
      const dk = darkOf(s).base;
      const pair = fn => ({light: fn(light, "light"), dark: fn(dark, "dark")});
      // The contrast slider used to reach the dark palette only, with coefficients so small the
      // whole 0→100 sweep moved a layer by 1–3% luminance — invisible. Both schemes now derive
      // their surfaces from it: light mixes toward the foreground (surfaces darken), dark mixes
      // toward its foreground while the base itself deepens. Scales are chosen so the extremes
      // stay readable (light keeps ≥8:1 body contrast, dark ≥6:1).
      const t = clamp(s.contrast, 0, 100, 40) / 100;
      // 液态玻璃「应用内」参数。真机透桌面做不到（Windows 主窗口不透明，插件只改 web 层），
      // 但菜单/悬停卡片这类浮层背后就是页面内容，可以做半透明磨砂：DSH 原生给菜单留了
      // --dsw-menu-backdrop-filter 这个钩子（默认未定义=无模糊），配上半透明的
      // --dsw-menu-surface-fill / --dsw-specific-menu 就是一张磨砂玻璃菜单。
      const gOn = true; // 液态玻璃常开，不再提供开关
      const gS = 0.55; // 玻璃强度固定 55（不再可调）
      // 菜单面不透明度：深色 0.72→0.52；浅色更透（0.58→0.46），否则浅底上同样是"白糊白"看不出。
      const gMenuDark = 0.58 - gS * 0.10;
      const gMenuLight = 0.52 - gS * 0.10;
      // 浅色菜单底色比暖纸更白一档：否则和纸面同色，半透明上去几乎分不出（"白糊白"）。
      const menuBaseLight = mix(theme.content, "#EEF3F9", .62);
      const gBlurPx = Math.round((12 + gS * 22) * 0.6);  // 模糊半径：12 → 34px
      const gSatPct = Math.round(150 + gS * 70); // 饱和度：150 → 220%
      const level = (p, scheme, tier) => {
        if (scheme === "light") {
          // Surfaces sit below the transcript colour, so "more contrast" means darker steps.
          const step = [[.015, .075], [.030, .105], [.050, .140], [.045, .130]][tier - 1];
          return mix(theme.content, p.foreground, step[0] + t * step[1]);
        }
        const step = [[.030, .040], [.050, .065], [.085, .085], [.090, .080]][tier - 1];
        return mix(p.background, p.foreground, step[0] + t * step[1]);
      };
      // 关闭液态玻璃时的浮层底色：必须回到主题推导的面色，
      // 否则会沿用玻璃模式那套偏冷近白的 menuBaseLight（看起来像白底）。
      const menuGlassBase = (p2, scheme2) => scheme2 === "light"
        ? menuBaseLight
        : mix(mix(dk, p2.foreground, .12), p2.foreground, .16);
      const menuFill = (p2, scheme2) => gOn
        ? hexA(menuGlassBase(p2, scheme2), scheme2 === "light" ? gMenuLight : gMenuDark)
        : level(p2, scheme2, 1);
      return {
        "--dsw-alias-brand-primary": pair(p => p.accent),
        "--dsw-alias-brand-primary-new-colorprimary-new-color": pair(p => p.accent),
        "--dsw-alias-brand-text": pair(p => p.accent),
        "--dsw-alias-state-business-primary": pair((p, scheme) => toneTo(p.accent, p.foreground, scheme === "light" ? level(p, scheme, 3) : mix(mix(dk, p.foreground, .12), p.foreground, .16), 4.5)),
        "--dsw-alias-state-business-tertiary": pair((p, scheme) => mix(scheme === "light" ? theme.content : mix(dk, p.foreground, .12), p.accent, scheme === "light" ? .10 : .18)),
        // 浅色基色直接取正文纸色 theme.content：对话区本来就是它，第三方整页（如 mnemon）
        // 也用这个基色时就与输入区渐隐层同色，底部不再露一条接缝。深色保持原基色不动。
        "--dsw-alias-bg-base": pair((p, scheme) => scheme === "light" ? theme.content : p.background),
        "--dsw-alias-bg-layer-1": pair((p, scheme) => level(p, scheme, 1)),
        "--dsw-alias-bg-layer-2": pair((p, scheme) => level(p, scheme, 2)),
        "--dsw-alias-bg-layer-3": pair((p, scheme) => level(p, scheme, 3)),
        "--dsw-alias-bg-module-platform": pair((p, scheme) => scheme === "light" ? theme.platform : mix(p.background, p.foreground, .07)),
        // 代码块底色。浅色沿用 layer-4；深色不能再用 layer-4：那里它只比内容区亮
        // ΔL 2.20%、比普通卡片只高 1.15%，代码块看起来就是一块"稍微亮一点的卡片"，
        // 和正文区几乎分不开（用户反馈"深色下代码块颜色不明显"）。
        // 深色基准取内容区实际底色 mix(#1B2028, fg, .12)（与 applyExtras 的 darkContent 同式），
        // 在其上朝前景混 .16 —— 实测 ΔL 4.32%（vs 内容区）、3.27%（vs 卡片），
        // 仍低于控件层（相差 2.12%），层次保持单调递增。
        "--dsw-alias-markdown-code-block": pair((p, scheme) => scheme === "light"
          ? level(p, scheme, 4)
          : mix(mix(dk, p.foreground, .12), p.foreground, .16)),
        "--dsw-alias-markdown-code-block-banner": pair((p, scheme) => scheme === "light"
          ? level(p, scheme, 4)
          : mix(mix(dk, p.foreground, .12), p.foreground, .16)),
        // 链接色。浅色用主题的 link（都是深色，专为浅色纸面挑的）；深色不能用它：
        // 那五个 link 色在深色底上的对比度实测只有 1.42–1.51，文件链接（pFy1Ka_fileLink）
        // 是 13px 带下划线的密集小字，几乎读不出来（用户反馈"文件链接块还是绿色看不清"）。
        // DSH 原生深色用的是 --dsw-static-deepseek-400 (#7AAaff)，说明深色本来就该走亮色。
        // 深色：直接用主题强调色，只在对比不足时朝白提亮到 7.0（按页面底色量）——旧的"朝白混 .62"会把链接
        // 洗成正文色（实测北境/暖褐/墨绿对正文的 ΔE00 只剩 6–7，用户反馈"深色下区分不清"）。
        // 浅色：每套主题一个专属链接色（theme.linkLight）。不能直接用 theme.link ——
        // 米纸 #624813 与正文 #3B3226 色相只差 2°、豆沙绿 #2F5223 对 #2C3228 同样只差 2°，
        // 那等于"正文的另一档深浅"；而把 link 和链接蓝各半混也救不了：棕＋蓝在 Lab 里
        // 互相消色，米纸会掉成 C* 15 的灰。所以暖纸/绿纸换色相（米纸深靛 #4A3B6B，
        // 对正文色相差 227°；豆沙绿墨青 #24596B，差 102°），冷色主题沿用自己的 link。
        // 实测 vs 纸面 6.13–8.31、vs 卡片 5.69–7.72（全部过 AA）、vs 正文 ΔE00 24–39。
        "--dsw-alias-link": pair((p, scheme) => scheme === "light"
          ? theme.linkLight
          : toneTo(p.accent, "#FFFFFF", p.background, 7.0)),
        // 共享 MenuSurface 直接读取 menu-surface-fill，其他浮层读取 specific-menu。
        // 两者及吸顶标题使用同一主题色。正常模式用不透明色（避免原生半透明白色覆盖主题）；
        // 开「液态玻璃」时改成带 alpha 的主题色 + 给 --dsw-menu-backdrop-filter 一个模糊值，
        // 菜单/悬停卡片就变成透出背后内容的磨砂玻璃（模糊与层级由 DSH 的 _material 层负责）。
        "--dsw-specific-menu": pair((p, scheme) => menuFill(p, scheme)),
        "--dsw-menu-surface-fill": pair((p, scheme) => menuFill(p, scheme)),
        "--dsw-alias-menu-group-header-fill": pair((p, scheme) => gOn
          ? hexA(menuGlassBase(p, scheme), Math.min(.95, (scheme === "light" ? gMenuLight : gMenuDark) + .22))
          : level(p, scheme, 2)),
        // 菜单玻璃的模糊钩子：DSH 的 _material 层读取它（`backdrop-filter: var(--dsw-menu-backdrop-filter)`）。
        // 注意 overrideTokens 只接受 {light,dark} 成对字符串，必须包 pair()，裸字符串会抛错。
        "--dsw-menu-backdrop-filter": pair((p, scheme) => gOn
          ? (scheme === "light"
            ? `blur(${gBlurPx}px) saturate(${Math.round(gSatPct * 0.8)}%)`
            : `blur(${gBlurPx}px) saturate(${gSatPct}%)`)
          : "none"),
        // 会话/工作区「悬停卡片」（HoverCard）的底色与文字原本写死成深色
        //（hovercard-bg=neutral-bluish-850、文字近白），在任何浅色主题下都是一块黑卡。
        // 这里改成跟随主题的卡片面色与文字色，浅色走气泡 cream、深色用提亮一档的面，
        // 与菜单/气泡同族；标题用正文色，路径/时间/状态用逐级变淡的副色。
        "--dsw-alias-hovercard-bg": pair((p, scheme) => menuFill(p, scheme)),
        "--dsw-alias-hovercard-label-primary": pair(p => p.foreground),
        "--dsw-alias-hovercard-label-secondary": pair((p, scheme) => scheme === "light" ? mix(p.foreground, theme.bubble, .36) : mix(p.foreground, p.background, .34)),
        "--dsw-alias-hovercard-label-tertiary": pair((p, scheme) => scheme === "light" ? mix(p.foreground, theme.bubble, .50) : mix(p.foreground, p.background, .50)),
        "--dsw-alias-hovercard-state-done": pair(p => p.accent),
        // 滚动条：DSH 默认 thumb 是 neutral-200（浅色下几乎与纸面同色）且只有 5px，基本看不见。
        // 改成按主题前景混出的可见灰阶：静止约 30–36%，悬停更深；l2（侧栏/浮层）再深一档。
        "--dsw-alias-scrollbar-bg-l1": pair((p, scheme) => mix(p.background, p.foreground, scheme === "light" ? .30 : .36)),
        "--dsw-alias-scrollbar-bg-l2": pair((p, scheme) => mix(p.background, p.foreground, scheme === "light" ? .36 : .44)),
        "--dsw-alias-scrollbar-hover-l1": pair((p, scheme) => mix(p.background, p.foreground, scheme === "light" ? .48 : .56)),
        "--dsw-alias-scrollbar-hover-l2": pair((p, scheme) => mix(p.background, p.foreground, scheme === "light" ? .54 : .62)),
        "--dsw-alias-settings-card-fill": pair((p, scheme) => level(p, scheme, 2)),
        "--dsw-alias-label-primary-foreground": pair((p, scheme) => scheme === "light" ? "#FFFFFF" : mix(p.background, p.foreground, .05)),
        "--dsw-alias-interactive-bg-hover": pair((p, scheme) => s.wallpaperAccent ? hexA(p.accent, scheme === "light" ? .16 : .20) : (scheme === "light" ? "#26314808" : "#FFFFFF10")),
        // 上面那个是半透明版，DSH 另有一个不透明的 `-solid` 变体，专门给圆形小按钮/行做
        // hover 底色（输入框的「+」、工具行的 inspect 按钮、折叠行等 8 处）。它默认是
        // neutral-bluish-75（近白），在暖色纸面上 hover 一下就会闪成一块白斑。
        // 这里按主题色温给一个"比控件再深一档"的实色，与 --dsw-specific-selector 同源。
        "--dsw-alias-interactive-bg-hover-solid": pair((p, scheme) => scheme === "light"
          ? mix(theme.inputFill, s.wallpaperAccent ? p.accent : theme.foreground, s.wallpaperAccent ? .20 : .13)
          : (s.wallpaperAccent ? mix(p.background, p.accent, .25) : mix(p.background, p.foreground, .24))),
        // 以下六个别名在主题包里都直接落到 --dsw-static-neutral-*（近白/近黑），
        // 之前只查「规则里直接写 static」时全被漏掉（它们隔了一层别名），
        // 表现为：加载骨架是白条、列表选中项是白块、拖拽遮罩是白雾。
        // 统一按主题推导：骨架/次要填充 = 卡片朝前景一档，选中 = 强调色淡染，
        // 遮罩 = 纸面带透明的实色（拖入时下面内容仍可见）。
        "--dsw-alias-bg-skeleton": pair((p, scheme) => scheme === "light"
          ? mix(theme.content, p.foreground, .055 + t * .045)
          : mix(dk, p.foreground, .10 + t * .05)),
        "--dsw-alias-onboarding-secondary-fill": pair((p, scheme) => scheme === "light"
          ? mix(theme.content, p.foreground, .06 + t * .05)
          : mix(dk, p.foreground, .12 + t * .05)),
        "--dsw-alias-bg-mask-drop": pair((p, scheme) => scheme === "light"
          ? hexA(theme.content, .55)
          : hexA(dk, .60)),
        "--dsw-alias-button-ghost-active-fill": pair((p, scheme) => scheme === "light"
          ? mix(theme.content, theme.accent, .10)
          : mix(dk, p.accent, .18)),
        "--dsw-alias-interactive-bg-active": pair((p, scheme) => scheme === "light"
          ? mix(theme.content, theme.accent, .14)
          : mix(dk, p.accent, .20)),
        "--dsw-alias-button-primary-hover": pair((p, scheme) => scheme === "light"
          ? mix(theme.accent, theme.foreground, .12)
          : mix(p.accent, "#FFFFFF", .14)),
        // 发送/停止主按钮：DSH 把它钉在 --dsw-alias-button-info-fill = static-deepseek-500，
        // 五套主题下都是同一颗蓝，暖纸面上像贴上去的外来件。改由主题强调色推导。
        // 注意图标在原生 CSS 里是写死的 #fff，所以底色必须先满足「白图标 ≥3:1」
        // （WCAG 非文本对比下限）：#339CFF、#88C0D0 这类浅强调色会被压暗到刚好够用，
        // 深色强调色原样保留。hover 沿用本插件其它按钮的方向：浅色加深、深色提亮。
        "--dsw-alias-button-info-fill": pair(p => withWhiteIcon(p.accent)),
        "--dsw-alias-button-info-hover": pair((p, scheme) => scheme === "light"
          ? mix(withWhiteIcon(p.accent), "#0B2350", .14)
          : mix(withWhiteIcon(p.accent), "#FFFFFF", .18)),
        // The Windows caption overlay is tinted from this token via a hidden probe, and the
        // native overlay cannot carry alpha, so this must stay an opaque colour. The sidebar
        // gets its translucency from the column rule below instead.
        "--dsw-specific-sidebar-fill": pair((p, scheme) => scheme === "light"
          ? theme.sidebarGlassFill
          : dk),
        // These three are "specific" tokens, not alias ones: DSH defaults them to fixed static
        // ramps (a pale blue bubble, bluish nav states), so they ignored the theme and stayed
        // blue on a warm paper background. Derived from the theme instead.
        "--dsw-specific-bubble": pair((p, scheme) => scheme === "light" ? mix(theme.bubble, p.accent, .16) : mix(mix(p.background, p.foreground, .10), p.accent, .20)),
        "--dsw-specific-bubble-highlight": pair((p, scheme) => scheme === "light" ? mix(theme.bubble, p.accent, .26) : mix(mix(p.background, p.foreground, .16), p.accent, .28)),
        // 选中态用比侧栏底色深一档的实色，不再依赖半透明叠加：设置页导航块是叠在
        // AnXs9G_panel 上的，而那个面板底色与侧栏只差 2%（ui.card 由 foreground 混 6% 得来），
        // 半透明的选中色叠上去后实测只有 1.03:1 / ΔL 2.2%，肉眼几乎分不出。
        // 0.12 是实测定下的档位：五套主题 ΔL≈20%，清楚可辨但不至于变成一块灰。
        // 深色下不能写死色值：之前固定 #3A4149，而面板底色是 level(p,scheme,2)
        // （随对比度滑块移动，默认档约 #373E46），两者逐通道只差 ≈3，选中块几乎不可见
        // （用户截图确认）。改为「在面板当前底色上朝前景色混固定比例」，面板动选中块跟着动，
        // 差距始终恒定：hover .07（≈9/通道，隐约可辨），active .14（≈20/通道，清楚可辨）。
        // 选中态：浅色改成「侧栏底色 + 主题强调色 14%」，不再用 sidebarSelected 叠前景。
        // 旧的 mix(sidebarSelected, fg, .12) 是两步叠加（sidebarSelected 本身已比侧栏深一档，
        // 再压 12%），实测与侧栏的 ΔL* 达到 9.0–12.1，米纸那块深褐色的板就是它
        // （用户反馈"选中颜色太深"）。改为强调色淡染后五套统一落在 ΔL* 4.5–6.3，
        // 既看得出选中、又带主题色，且不再是统一的褐灰。
        "--dsw-specific-sidebar-nav-item-active": pair((p, scheme) => scheme === "light" ? mix(theme.sidebarGlassFill, theme.accent, .14) : mix(level(p, scheme, 2), p.foreground, .14)),
        "--dsw-specific-sidebar-nav-item-hover": pair((p, scheme) => scheme === "light" ? (s.wallpaperAccent ? mix(theme.sidebarGlassFill, p.accent, .14) : theme.sidebarRowHover) : mix(level(p, scheme, 2), p.foreground, .07)),
        // The composer card, approval/question cards, attachment chips and the image viewer all
        // paint from this one token, and DSH defaults it to static pure white. On a warm theme
        // that white card is the brightest thing on screen. Follows the theme's bubble shade, so
        // the input sits on the same surface family as the transcript behind it.
        "--dsw-specific-input-major": pair((p, scheme) => { const base = scheme === "light" ? theme.inputFill : mix(p.background, p.foreground, .14); return s.wallpaperAccent && scheme === "light" ? mix(base, p.accent, .14) : base; }),
        // 输入框左下角的「+」和圆角小按钮（GRgSLq_add / fD5ZVa_roundButton）用这个 token，
        // DSH 默认是 neutral-bluish-60（接近纯白）。在暖色纸面上它是一块刺眼的白斑，
        // 和输入卡片本身不在一个色系。改成比输入卡片再深一档，读作"卡片上的控件"；
        // 0.07 是渲染对比后定的：能看出是个可点的圆，又不至于变成深色按钮。
        "--dsw-specific-selector": pair((p, scheme) => scheme === "light"
          ? mix(theme.inputFill, theme.foreground, .07)
          : mix(p.background, p.foreground, .18)),
        // Elevated buttons (the sidebar's New Session) sit on the sidebar surface, so their
        // fill has to follow that surface rather than be a free-standing neutral.
        "--dsw-alias-button-elevated-fill": pair((p, scheme) => scheme === "light"
          ? theme.sidebarButton
          : "#262D36"),
        // Hover stays in the same family one step deeper — a jump to pure white reads as a
        // different component sitting on the sidebar.
        // 聊天区右下角「回到最新」浮钮（V4vHZW_toBottom）的底色读 --dsw-alias-button-floating-fill，
        // DSH 默认 neutral-bluish-00（纯白）：在绿色/暖色纸面上是一枚白圆片（用户截图确认）。
        // 与菜单面同源（浅色 theme.bubble，同色温亮一档；深色比内容区亮一档的实色），
        // 保留阴影作为"浮起"的表达，而不是靠纯白。
        "--dsw-alias-button-floating-fill": pair((p, scheme) => scheme === "light"
          ? theme.bubble
          : mix(mix(dk, p.foreground, .12), p.foreground, .16)),
        "--dsw-alias-button-floating-hover": pair((p, scheme) => scheme === "light"
          ? theme.sidebarButtonHover
          : mix(p.background, p.foreground, .20)),
        // Keycap badges (the Ctrl+N hint that fades in on hover) default to a near-white chip,
        // which reads as a stray white block on a tinted surface. Let them inherit the surface.
        "--dsw-alias-tooltip-key-bg": pair(() => "transparent"),
        "--dsw-alias-label-primary": pair(p => p.foreground),
        // 次要/三级文字对比度（长时阅读的关键：时间戳、路径、提示这类小字最费眼）。
        // 实测：原 .34 / .52 时，五套主题的次要文字只有 3.89–4.35:1（低于 AA 4.5）、
        // 三级只有 2.53–2.70（低于 3.0）。收紧到 .28 / .44 后，五套全部 ≥4.51 / ≥3.02。
        // 代价是灰字略深、层次对比稍弱，但小字明显更好认。
        "--dsw-alias-label-secondary": pair(p => mix(p.foreground, p.background, .28)),
        "--dsw-alias-label-tertiary": pair(p => mix(p.foreground, p.background, .44)),
        // caption/dimmed were left to their DSH defaults, which resolve to the static bluish ramp
        // (neutral-bluish-400 = #ADB2B8). The turn-preview body text uses caption, so on a warm
        // theme it stayed blue-grey — and at 1.9:1 against the card it was barely legible, not
        // just off-hue. caption 跟随 secondary 收到 .28，保证 ≥4.5:1。
        "--dsw-alias-label-caption": pair(p => mix(p.foreground, p.background, .28)),
        "--dsw-alias-label-dimmed": pair(p => mix(p.foreground, p.background, .58)),
        // Disabled/placeholder text keeps its quiet relationship to the palette. Not touched:
        // label-primary-inverted and toast-label, which sit on dark surfaces by design and must
        // stay light regardless of the light theme.
        "--dsw-alias-label-primary-dimmed": pair(p => mix(p.foreground, p.background, .58)),
        // The turn-trigger card defaults to --dsw-alias-markdown-code-block, which is derived from
        // the layer scale; pinning it to the theme's bubble keeps the card and its preview panel
        // reading as one surface instead of two slightly different greys.
        "--dsw-alias-turn-trigger-bg": pair((p, scheme) => scheme === "light" ? theme.bubble : mix(p.background, p.foreground, .1)),
        "--dsw-alias-turn-trigger-bg-hover": pair((p, scheme) => scheme === "light" ? (s.wallpaperAccent ? mix(theme.sidebarGlassFill, p.accent, .16) : theme.sidebarRowHover) : mix(p.background, p.foreground, .16)),
        "--dsw-alias-border-l1": pair(p => mix(p.background, p.foreground, .14)),
        "--dsw-alias-border-l2": pair(p => mix(p.background, p.foreground, .12)),
        "--dsw-alias-border-l3": pair((p, scheme) => scheme === "light" ? mix(theme.content, p.foreground, .12) : mix(p.background, p.foreground, .16)),
        // The turn navigator paints its rail marks from border-l4, so this reads as visible chrome
        // rather than a hairline — it has to follow the theme or it stays bluish on warm paper.
        "--dsw-alias-border-l4": pair((p, scheme) => scheme === "light" ? mix(theme.content, p.foreground, .10) : mix(p.background, p.foreground, .1))
      };
    }
    // 判断"当前实际生效的是不是深色"，不能看 prefers-color-scheme。
    // DSH 的 ThemePresenter 会把主题同步给 Electron 的 nativeTheme.themeSource，
    // 于是渲染进程里的 prefers-color-scheme 跟随的是"应用调色板"而非操作系统设置，
    // 两者会不一致（实测：系统深色 + 应用浅色时 matchMedia 仍返回 dark，
    // 插件因此误判成深色，把「护眼主题」一行错误隐藏）。
    // 权威信号是 DSH 写在 body 上的 data-ds-dark-theme（深色时存在、浅色时移除），
    // 它由 snapshot.active.colorScheme 直接决定，正是真正生效的模式。
    function effectiveScheme(s) {
      if (s.mode === "light" || s.mode === "dark") return s.mode;
      // 定时：浅色窗口是 [lightAt, darkAt)，跨零点时窗口折返（例如 22:00 → 06:00）。
      // 打开「跟随日出日落」时，两个端点换成当天的日出/日落（本机时区、本地公式计算）；
      // 没定位或极昼/极夜时退回存档里的固定时间，不会因为拿不到位置就把主题卡死在深色。
      if (s.mode === "schedule") {
        const now = new Date();
        const cur = now.getHours() * 60 + now.getMinutes();
        let from = minutesOf(s.lightAt), to = minutesOf(s.darkAt);
        if (s.sun) {
          const sun = sunTimes(now, s.lat, s.lon);
          if (sun) { from = sun.rise; to = sun.set; }
        }
        if (from === to) return "light";
        const inLight = from < to ? cur >= from && cur < to : cur >= from || cur < to;
        return inLight ? "light" : "dark";
      }
      if (typeof document !== "undefined" && document.body && document.body.hasAttribute("data-ds-dark-theme")) return "dark";
      return "light";
    }
    function applyExtras(s, suppressMotion) {
      const scheme = effectiveScheme(s);
      const fonts = s.separate ? s[scheme] : s;
      const palette = activePalette(s, scheme);
      const theme = themeOf(s);
      // 壁纸：wpA = 主界面各层的不透明度（0.35 最透 ↔ 0.95 最实），随「壁纸遮罩」滑杆变化。
      const wpOn = typeof s.wallpaper === "string" && s.wallpaper.startsWith("data:image/");
      const wpDim = clamp(s.wallpaperDim, 0, 100, 45);
      // 浅色：纸色 veil 叠在本来就亮的壁纸上容易过曝 → 小加 +0.04（+0.10 会把壁纸盖没）；深色不动。
      const wpA = Math.min(0.98, Math.round((0.35 + (wpDim / 100) * 0.60 + (scheme === "light" ? 0.04 : 0)) * 100) / 100);
      const wpSurface = scheme === "light" ? hexA(theme.content, wpA) : hexA(palette.background, wpA);
      const wpSide = scheme === "light" ? hexA(theme.sidebarGlassFill, wpA) : hexA(palette.background, wpA);
      // Inline code sits one tier deeper than a code block, and follows the same slider so the
      // setting feels consistent in both schemes.
      //
      // 浅色的行内代码底色从 ΔL*7.8 收到 3.5（mix .12 → .055），可识别性改由"发丝描边 +
      // 等宽字体 + 字号"承担：14px 正文里一块 ΔL* 7.8 的灰既不够淡（不像点缀）又没有边界
      // （不像控件），长度一长、又折行，就只剩"一块污渍"。收淡后底色与纸面对比从 1.23 降到
      // 1.10，而文字对比反而从 8.5 升到 9.5+。对比度滑块仍然有效（0→.035、100→.085）。
      const ct = clamp(s.contrast, 0, 100, 40) / 100;
      const inlineCodeBg = scheme === "light"
        ? mix(theme.content, palette.foreground, .035 + ct * .050)
        : mix(palette.background, palette.foreground, .095 + ct * .095);
      // 描边：底色朝前景一档。实测边/底 1.41:1 —— 只靠这一条，色块就读成"标签"而不是阴影。
      const inlineCodeBorder = mix(inlineCodeBg, palette.foreground, scheme === "light" ? .20 : .16);
      let style = document.getElementById("dca-theme-extras");
      if (!style) { style = document.createElement("style"); style.id = "dca-theme-extras"; document.head.appendChild(style); }
      const density = s.contentStyle === "compact" ? 1.25 : s.contentStyle === "comfortable" ? 1.65 : 1.45;
      // 代码块的字体样式走 DSH 的变量链，而不是 pre/code 上的 line-height：
      //   --dsw-font-markdown-code-block = <size> / calc(19px + var(--dsh-code-font-delta)) <family>
      //   --dsh-code-font-delta = calc(var(--dsh-code-font-size,11px) - 11px)
      // 组件用 `font:` 简写消费它，简写会重置 line-height，写在 pre/code 上的 line-height
      // 一律被覆盖——之前代码字体样式"不生效"就是这个原因。基准行高 19px：
      // 紧凑 17px、常规 19px、舒适 22px，通过 --dsh-code-font-delta 反推字号增量。
      const codeDelta = s.codeStyle === "compact" ? -2 : s.codeStyle === "comfortable" ? 3 : 0;
      const codeLinePx = 19 + codeDelta;
      // Frosted sidebar without backdrop-filter: blur would turn the sidebar into a
      // containing block and shift absolutely positioned chrome (the collapse handle).
      // The sidebar paints --dsw-specific-sidebar-fill on both the column and its inner
      // root, so only the transparent column is set here (the inner root stays clear) and
      // the tinted frame gradient underneath is what the user actually sees through it.
      // 深色模式下侧栏与内容区必须拉开层次。之前两者都被钉成同一个 #1B2028：
      // 侧栏（frame/sidebarCol）、内容列（centerCol）、会话根（an3WzG_root）全是这个值，
      // 于是整扇窗口是一整块均匀的深色，侧栏和正文区之间没有任何分界（用户反馈）。
      //
      // 侧栏不能改：--dsw-specific-sidebar-fill 被原生标题栏读取且必须不透明，
      // 侧栏要跟它保持同色，否则窗口边缘会露一条缝。所以把内容区提亮一档。
      // 0.12 是实测定下的档位（CDP 取计算样式换算成对比度/ΔL）：
      //   0.04 → ΔL 0.59%（#23272F，几乎看不出，仓库里已有先例：1% 级色差肉眼无感）
      //   0.10 → ΔL 1.74%／0.12 → ΔL 2.23%／0.14 → ΔL 2.66%
      // 取 0.12：侧栏 vs 内容 ΔL≈2.2%（清楚可辨），同时内容 vs 卡片仍有 0.97%，
      // 卡片不会糊进内容区，控件再往上 1.65%，层次单调递增。
      const darkSidebar = darkOf(s).base;
      const darkContent = mix(darkSidebar, palette.foreground, .12);
      const glass = scheme === "light"
        ? `body [class*="mP3x-q_frame"] { background: ${theme.sidebarGlassFill} !important; }
        body [class*="mP3x-q_sidebarCol"] { background: ${theme.sidebarGlassFill} !important; }`
        : `body [class*="mP3x-q_frame"] { background: ${darkSidebar} !important; }
        body [class*="mP3x-q_sidebarCol"] { background: ${darkSidebar} !important; }
        body [class*="centerCol"]:not([class*="mP3x-q_centerCol"]) { background: ${darkSidebar} !important; }`;
      // The transcript area gets its own cool off-white in light mode. Only the column and the
      // conversation root are repainted: --dsw-alias-bg-base stays on the app base because
      // twenty other modules read it, and repainting the token would tint the whole window.
      // The composer's bottom fade is a gradient built from that token, so it is rebuilt from
      // the same colour here; otherwise a pale band shows under the last message.
      // 深色同样要画：不画的话内容列退回 --dsw-alias-bg-base，与侧栏同色（就是这次的 bug）。
      const content = scheme === "light"
        ? `body [class*="mP3x-q_centerCol"] { background: ${theme.content} !important; }
        body [class*="an3WzG_root"] { background: ${theme.content} !important; }`
        : `body [class*="mP3x-q_centerCol"] { background: ${darkContent} !important; }
        body [class*="an3WzG_root"] { background: ${darkContent} !important; }`;
      // 输入区那条「透明 → 底色」的淡出层（composerSeat）用不透明渐变换掉 DSH 的默认实现，
      // 保证它与内容区底色完全一致、不露接缝。
      // 必须完全不透明：这层同时负责遮挡滚动到输入区底下的内容，
      // 半透明会让消息从输入框下方透出来（真实界面里是明显的叠字）。
      const seat = wpOn
      // 注意：seat 原生有 will-change:transform，会让 background-attachment:fixed 相对 seat 定位（不是视口）→ 壁纸裁切不同、和主体有接缝；这里置回 auto。
        ? `body [class*="an3WzG_composerSeat"] { background-image: linear-gradient(${wpSurface}, ${wpSurface}), url("${s.wallpaper}") !important; background-size: cover !important; background-position: center !important; background-repeat: no-repeat !important; background-attachment: fixed !important; will-change: auto !important; }`
        : `body [class*="an3WzG_composerSeat"] { background: linear-gradient(180deg, transparent 0px, ${scheme === "light" ? theme.content : darkContent} 36px) !important; }`;
      // 会话进行时，底部主按钮（发送 ↔ 停止）：不再注入任何光环/呼吸/缩放。
      // 目标是"跟 Codex 一样"——Codex 的停止按钮就是一个静态圆钮：底色跟着主题走，
      // 图标由箭头换成方块，hover 时底色深一档，没有外圈、没有动画。DSH 原生样式
      // （.GRgSLq_primary：34px 圆钮 + button-info-fill + transition background-color .1s）
      // 本来就是这个样子，插件此前那条 box-shadow 动画只是自造效果，已经整条删掉。
      // 主题色仍然通过 --dsw-alias-button-info-fill / -hover 生效（见 token 层），
      // 所以这里"什么都不写"才是对的。
      // Electron paints the Windows caption buttons as a native overlay tinted from
      // --dsw-specific-sidebar-fill, which is now opaque and matches the sidebar. Keep body
      // on that same tint so the window edge stays one colour; the content column keeps its
      // own rounded white surface and must not be tinted, or the radius shows a seam.
      const chrome = scheme === "light"
        ? `html, body { background: ${theme.sidebarGlassFill} !important; }`
        : `html, body { background: ${darkSidebar} !important; }`;
      // ---- Windows 原生标题栏：顶栏左侧一行依次为「品牌 → ⌄ 菜单 → 折叠按钮 → 新建会话」。
      // 展开态侧栏的品牌行（logoRow）原本独占 40px，这里收成 0；再把 .wtg9ga_brand 固定到顶栏最左
      //（12px 起，宽 193px = padding-left 8 + 鱼标 24 + gap 5 + 词标 156，右缘 205px）。
      // 其后依次放：⌄ 菜单（210，宽 22）、折叠按钮（236，28）、新建会话（268，28），均垂直居中于
      // 40px 顶栏；三者与品牌高度一致、按 4px 间隙排开。原生「应用/编辑」菜单条隐藏，收进 ⌄ 菜单。
      // 收起态（data-sidebar-collapsed）保持 DSH 默认：折叠按钮回 12px、新建会话 48px、隐藏 ⌄。
      //
      // 类名 wtg9ga_* 取自 dsh-client-ui-sidebar 构建产物（logoRow/brand/brandIdentity/brandMark/
      // brandName/toggle/newSession/newSessionRow 同属一个 CSS Module）。必须用精确类名：不能用
      // [class*="wtg9ga_brand"]——那会同时命中 brandIdentity / brandMark / brandName 等子元素。
      // 壁纸 CSS：铺满整个窗口；主界面几层改成半透明底色才能透出壁纸。
      const wallpaperPaint = wpOn ? `
        /* 壁纸：整窗铺满，上面罩一层统一的半透明主题色（遮罩）。
           主界面的大面积容器一律透明——多层半透明叠加会叠加不透明度（侧栏 3 层≈95%），
           导致各处深浅不一；统一由这一层遮罩控制透明度。 */
        html, body {
          background-image: linear-gradient(${wpSurface}, ${wpSurface}), url("${s.wallpaper}") !important;
          background-size: cover !important;
          background-position: center !important;
          background-repeat: no-repeat !important;
          background-attachment: fixed !important;
        }
        body [class*="mP3x-q_frame"], body [class*="mP3x-q_sidebarCol"], body [class*="wtg9ga_root"],
        body [class*="mP3x-q_centerCol"], body [class*="an3WzG_root"] { background: transparent !important; }
        body [class*="wtg9ga_scrollFade"] { background: none !important; }
        html[data-windows-titlebar] [class*="mP3x-q_frame"]::before { background: transparent !important; }
        body [class*="wtg9ga_footArea"], body [class*="wtg9ga_settingsArea"], body [class*="wtg9ga_footerActions"] { background: transparent !important; }
        body {
          --dsw-alias-bg-base: transparent !important;
          --dsw-alias-bg-layer-1: transparent !important;
          --dsw-alias-bg-layer-2: transparent !important;
          --dsw-alias-bg-layer-3: transparent !important;
          --dsw-alias-bg-module-platform: transparent !important;
          --dsw-alias-settings-card-fill: transparent !important;
          /* 记忆系统页（dsh-mnemon）的壳用 --mn-surface = 渐变(bg) 叠 渐变(bg-overlay)，
             bg-overlay 是静态 neutral-bluish-150(#E9ECF2)，不跟主题；不透明就整页盖住壁纸。 */
          --dsw-alias-bg-overlay: transparent !important;
          /* 代码块（csharp 等 CodeCard / CodeBlock）的底色 & 顶栏：壁纸模式下也透明，
             不再留一块盖住壁纸的主题纸色。 */
          --dsw-alias-markdown-code-block: transparent !important;
          --dsw-alias-markdown-code-block-banner: transparent !important;
        }

        /* 左侧栏边界感应（方案 A）：不画整条线——指针进入 sidebarCol 右缘 ±6px 的感应带
           （或正在拖宽）时，只在垂直居中显示一个 4×48 的圆角拖柄（胶囊形）。 */
        body [class*="mP3x-q_sidebarCol"] { position: relative !important; border-right: none !important; }
        body [class*="mP3x-q_sidebarCol"]::after {
          content: ""; position: absolute; top: 50%; right: 1px; width: 4px; height: 48px;
          transform: translateY(-50%); border-radius: 99px; pointer-events: none; z-index: 30;
          opacity: 0; transition: opacity .18s ease;
          background: color-mix(in srgb, var(--dsw-alias-border-l3) 55%, var(--dca-accent) 45%);
        }
        body[data-dca-sidebar-edge="1"] [class*="mP3x-q_sidebarCol"]::after { opacity: 1; }
        body[data-dca-sidebar-edge="1"] [class*="mP3x-q_sidebarCol"] { cursor: col-resize; }
        /* Windows 原生标题栏按钮区：DSH 的 preload 用一个隐藏 span 探针读 --dsw-specific-sidebar-fill，
           再经 setTitleBarOverlay 上色。这里只把探针的计算背景改成透明（不动 token 本身），
           按钮区背景就会透明，露出壁纸；head 的 <style> 变化会触发它重新上报。 */
        body span[style*="--dsw-specific-sidebar-fill"] { background-color: transparent !important; }

        /* 壁纸模式：其他还写着主题实色的地方也透明化（改动卡片、行内代码、轨迹页）。
           输入框卡片（--dsw-specific-input-major）不能透明：它常驻在滚动内容之上，
           透明会让消息文字从底下透出来、与草稿叠字（记忆系统页最明显），保持原样。 */
        /* 改动卡片（「已编辑 client.js」等）：壁纸模式下不要纯透明——外层给一层浅色卡片底，
           否则卡片边界看不出来；颜色 = 主题卡片色（ui.card 同式）带透明度。 */
        body [class*="HOHHba_card"] { background: ${hexA(mix(scheme === "light" ? theme.content : darkContent, palette.foreground, .020 + ct * .060), scheme === "light" ? .62 : .58)} !important; }
        /* 深色分支里有更高权重的 body[data-ds-dark-theme] [class*="HOHHba_card"]（ui.card 实色）
           与 --changes-hover: ui.control，会压过上面的壁纸规则 → 用同权重再补一条深色版。 */
        body[data-ds-dark-theme] [class*="HOHHba_card"] {
          background: ${hexA(mix(darkContent, palette.foreground, .020 + ct * .060), .58)} !important;
          --changes-hover: ${mix(palette.background, palette.accent, .22)} !important;
        }
        /* 「交付物」卡（K5rwea，已编辑 client.js · 在侧边栏预览）走 --deliverable-fill / --deliverable-hover，
           之前还是 ui.card / ui.control 中性色 → 壁纸模式下也套上浅色卡片底 + accent hover
           （带 data-ds-dark-theme 的同权重选择器压过深色分支那条）。 */
        body [class*="K5rwea_root"], body[data-ds-dark-theme] [class*="K5rwea_root"] {
          --deliverable-fill: ${hexA(mix(scheme === "light" ? theme.content : darkContent, palette.foreground, .020 + ct * .060), scheme === "light" ? .62 : .58)} !important;
          --deliverable-hover: ${mix(scheme === "light" ? theme.content : palette.background, palette.accent, scheme === "light" ? .16 : .22)} !important;
        }
        /* 壁纸模式把 --dsw-alias-bg-layer-3 设为 transparent 后，凡是用它当「文字色」的组件字会消失
           （Agent 预设卡的「使用中」solid Tag、brokenBadge、保存按钮等）→ 补回对应文字色。 */
        body [class*="FywRda_tag"][data-tone="solid"],
        body [class*="Wsg8iW_brokenBadge"], body [class*="Wsg8iW_brokenTip"], body [class*="Wsg8iW_iconButton"]::after,
        body [class*="BZgYPW_save"],
        /* dsh-ops 的主按钮（检查本次操作 / 关闭预览 等）、dsh-win-pwsh7 保存按钮、时间线主按钮同样把背景 token 当文字色 */
        body .ops-primary, body .ops-settings-primary, body .dw7-save,
        body .dsh-timeline .timeline-primary { color: ${scheme === "light" ? theme.content : darkContent} !important; }
        /* 统计里的失败胶囊是红底，保持白字 */
        body .O9N_wq_failPill { color: #FFFFFF !important; }
        /* SettingsForm 的「保存」按钮（BZgYPW_save）：在壁纸模式 disabled(未 dirty) 时 opacity .4
           叠上浅色 label-primary 底会像一块空白色块 → 直接做成 accent 主按钮（白字）可见。 */
        body button.BZgYPW_save {
          background: ${withWhiteIcon(palette.accent)} !important;
          color: #FFFFFF !important;
        }
        body :not(pre) > code { background: transparent !important; }
        /* 壁纸模式：输入框卡片改成半透明玻璃（透出壁纸）——seat 已恢复不透明遮挡，不会叠字。 */
        body [class*="GRgSLq_card"]:not([class*="GRgSLq_cardWorkspaceTrigger"]) {
          /* 与上方主体完全一致：不再叠一层 wpSurface（会变成双层 veil→发白），也不 blur（会糊掉纹理）——
             直接透明，露出 seat 那层「壁纸+wpSurface」——和上方正文区同一个底。 */
          background-color: transparent !important;
          -webkit-backdrop-filter: none !important;
          backdrop-filter: none !important;
        }
        body [class*="xeixwq_split"], body [class*="xeixwq_table"], body [class*="xeixwq_trajectory"], body [class*="xeixwq_details"], body [class*="eciBTa_root"], body [class*="eciBTa_ledger"], body [class*="Wd4N7W_root"], body [class*="xeixwq_assistantOutput"], body [class*="xeixwq_programPanel"], body [class*="xeixwq_programSource"], body [class*="xeixwq_schema"], body [class*="xeixwq_promptDiff"], body [class*="xeixwq_overviewHeading"], body [class*="xeixwq_overviewPreview"], body [class*="xeixwq_historyLoadButton"], body [class*="xeixwq_historyLoadingBar"] { background: transparent !important; --dsw-alias-bg-layer-1: transparent !important; --dsw-alias-bg-layer-2: transparent !important; --dsw-alias-bg-layer-3: transparent !important; }
        body [class*="xeixwq_turnLabel"], body [class*="xeixwq_systemNeutral"], body [class*="xeixwq_compacted"], body [class*="Wd4N7W_search"], body [class*="xeixwq_table"] th { background: transparent !important; }
        /* 插件页顶部标题带：.V7pFBG_pageBar[data-natural]::before 画 --dsw-alias-bg-base 的实色带。
           不能透明（滚动时正文从下面透出会和「已安装 / 插件市场」叠字）——保持不透明的主题底色，
           像聊天页顶部那样永远挡住下方内容。 */
        /* 注：pageBar 已在上面改成普通流（position:static），不再需要 ::before 的遮挡底；
           保留 wallpaper-composite 会因色差在浅色下显出一块方块。让 ::before 回落到透明的
           --dsw-alias-bg-base 即可（壁纸模式它已被设成 transparent）。 */
        /* dshmarket 在「插件页」的插件市场 tab 里，把 sticky 头往下偏移了 --dshm-host-sticky-top
           （由 JS 写内联 style 的 host 页头高度）；可那段顶部区域是透的 → 滚动内容从上面露出。
           壁纸模式下把它归零，让 sticky 玻璃头从顶部开始整段盖住。 */
        [data-dsh-market-plugins-tab=true] { --dshm-host-sticky-top: 0px !important; }
        /* 聊天页的 header 在滚动容器之外（滚动只发生在下面那个 scrollport）；而 dshmarket 插件页是「同一
           个滚动容器 + sticky 头」→ 正文滚上来必然从 sticky 头底下穿过（压不住）。照着聊天页的结构：
           把 dshmarket 的 sticky 头改成普通流（position:static），让它随内容一起滚走，互不影响。 */
        body [class~="nUhMVa_head"], body [class~="nUhMVa_cats"], body [class~="nUhMVa_stickyHead"] { position: static !important; }
        /* 宿主「插件」页的那条「我的 / 插件市场」tab 栏（V7pFBG_pageBar）也仍是 sticky，
           下方内容滚到它下面会浮出来 → 一并改回普通流，全页一起滚。 */
        body [class*="V7pFBG_pageBar"] { position: static !important; }
        /* 分段标签（插件页「已安装 / 插件市场」等 _095geW_ 组件）：容器 bg-module-platform、
           选中指示条 bg-layer-3 在壁纸模式都透明了 → 补回：轨道淡底 + 指示条 accent 淡染底。 */
        /* 注意：PluginManagerPage 的「我的 / 插件市场」页签也用 SegmentedTabs 组件（_095geW_tabs）
           但被 pageBarWorkspace 的 V7pFBG_pageTabList 样式改成下划线式（background:0 0）→
           不能用我们给普通分段标签的轨道底色，否则会多出一个浅色方块。排除它。 */
        body [class*="_095geW_tabs"]:not([class*="V7pFBG_pageTabList"]) { background: ${hexA(scheme === "light" ? theme.content : darkContent, .32)} !important; }
        body [class*="_095geW_indicator"] { background: ${hexA(mix(scheme === "light" ? theme.content : darkContent, palette.accent, .16), .88)} !important; }
        /* mnemon 弹窗（检查与更新版本等）按原设计是「不透明主题底 + 无模糊」（见 glassPaint 里
           的 mnemon 排除规则）；壁纸模式下它读的 --dsw-alias-bg-layer-2 变透明，整窗看不清字。
           这里给回不透明的主题卡片底。 */
        body [data-mnemon-dialog-portal] [role="dialog"] { background: ${mix(scheme === "light" ? theme.content : darkContent, palette.foreground, .020 + ct * .060)} !important; }
      ` : "";
      const titlebarBrand = `
        html[data-windows-titlebar] .wtg9ga_logoRow {
          height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_logoRow > .wtg9ga_brand {
          position: fixed !important;
          top: calc((var(--dsh-windows-titlebar-height, 40px) - 24px) / 2) !important;
          left: 12px !important;
          z-index: 1100 !important;
          display: inline-flex !important;
          align-items: center !important;
          width: auto !important;
          max-width: none !important;
          height: 24px !important;
          overflow: visible !important;
          padding: 0 0 0 8px !important;
          /* 纯标题：不接收鼠标事件（点不到、也不挡拖拽），整条顶栏仍可拖动窗口。 */
          pointer-events: none !important;
          -webkit-app-region: drag !important;
          cursor: default !important;
          user-select: none !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand > .wtg9ga_brandIdentity {
          transform: none !important; height: 24px !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand .wtg9ga_brandMark {
          transform: none !important;
          /* 鲸鱼图标用 DeepSeek 官网品牌蓝 #4D6BFE（FishLogo 内部 fill:currentColor）。 */
          color: #4D6BFE !important;
        }
        /* 标题「deepseek」文字也用官方品牌蓝；HARNESS 徽标的底色是一个 rect（原本 currentColor），
           这里单独钉回主题墨色，使徽标仍是深色胶囊 + label-primary-inverted 的白字，对比不变。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand .wtg9ga_brandName {
          color: #4D6BFE !important;
        }
        /* 徽标底色保持深色标签；HARNESS 字母用炫彩渐变。rx/ry = 4 为柔和圆角的标签样式（不是胶囊）。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand .wtg9ga_brandName svg rect {
          fill: #232025 !important;
          rx: 4px !important; ry: 4px !important;
        }
        /* 深色模式：这个 HARNESS 徽标的深色底块去掉（透出标题栏底），只留炫彩字。 */
        html[data-windows-titlebar] body[data-ds-dark-theme] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand .wtg9ga_brandName svg rect {
          fill: transparent !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_brand .wtg9ga_brandName svg g[clip-path] path {
          fill: url(#dca-harness-rainbow) !important;
        }
        /* 折叠按钮：展开态移到品牌右侧（⌄ 菜单之后）；收起态保持 DSH 默认左上角 12px。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_toggle {
          position: fixed !important;
          left: 236px !important;
          right: auto !important;
          top: calc((var(--dsh-windows-titlebar-height, 40px) - 28px) / 2) !important;
          transform: none !important;
          z-index: 30 !important;
          -webkit-app-region: no-drag !important;
        }
        /* 新建会话：展开态移到折叠按钮右侧，压成 28px 圆钮、只留图标（和顶栏其它按钮同高）。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSessionRow {
          height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) button.wtg9ga_newSession {
          position: fixed !important;
          left: 268px !important;
          right: auto !important;
          top: calc((var(--dsh-windows-titlebar-height, 40px) - 28px) / 2) !important;
          width: 28px !important; height: 28px !important; min-width: 28px !important;
          padding: 0 !important; margin: 0 !important;
          border: none !important; border-radius: var(--dsw-radius-sm, 6px) !important;
          background: transparent !important; color: var(--dsw-alias-label-secondary) !important;
          z-index: 30 !important; -webkit-app-region: no-drag !important; overflow: visible !important;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSessionLabel,
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSessionShortcut { display: none !important; }
        /* 图标在 .newSessionLabelMask 里，不能把 mask 整个藏掉，只去掉它的渐隐/裁剪，保留图标。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSessionLabelMask {
          flex: none !important; width: auto !important; min-width: 0 !important;
          overflow: visible !important; -webkit-mask-image: none !important; mask-image: none !important; }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSessionContent { width: auto !important; gap: 0 !important; }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession svg { width: 16px !important; height: 16px !important; flex: none !important; }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession:hover {
          background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16)) !important; }
        /* 悬停「新建会话＋」浮出标题：展开态 DSH 自带 tooltip 被 disabled（disabled={wide}），
           这里用 CSS 复刻它原生 tooltip 气泡的样式（同样的 tooltip-bg/label token）。 */
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession::after {
          content: "新建会话";
          position: absolute;
          top: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%);
          padding: 3px 7px;
          border-radius: var(--dsw-radius-sm, 6px);
          background: var(--dsw-alias-tooltip-bg, #2b2b2b);
          color: var(--dsw-alias-tooltip-label, #ffffff);
          font-family: inherit; font-size: 13px; line-height: 20px; white-space: nowrap;
          pointer-events: none;
          opacity: 0; visibility: hidden;
          transition: opacity .12s ease;
          z-index: 1103;
        }
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession:hover::after {
          opacity: 1; visibility: visible; transition-delay: .3s; }

        /* 顶栏两个图标换成更现代的线性图标：隐藏原 svg，用 CSS mask 画（颜色跟随 currentColor）。
           折叠=侧栏面板图标（圆角方框+左侧实心栏）；新建=干净圆圈加号。 */
        html[data-windows-titlebar] .wtg9ga_toggle { color: var(--dsw-alias-label-secondary) !important; }
        html[data-windows-titlebar] .wtg9ga_toggle > svg { display: none !important; }
        html[data-windows-titlebar] .wtg9ga_toggle::before {
          content: ""; display: block; width: 16px; height: 16px; flex: none; background-color: currentColor;
          -webkit-mask-image: url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSI+PHJlY3QgeD0iMi4yNSIgeT0iMy4yNSIgd2lkdGg9IjExLjUiIGhlaWdodD0iOS41IiByeD0iMi4yIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjEuNSIvPjxyZWN0IHg9IjMuNSIgeT0iNC41IiB3aWR0aD0iMi44IiBoZWlnaHQ9IjciIHJ4PSIxLjEiIGZpbGw9IndoaXRlIi8+PC9zdmc+");
          -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; -webkit-mask-size: 16px 16px;
          mask-image: url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSI+PHJlY3QgeD0iMi4yNSIgeT0iMy4yNSIgd2lkdGg9IjExLjUiIGhlaWdodD0iOS41IiByeD0iMi4yIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjEuNSIvPjxyZWN0IHg9IjMuNSIgeT0iNC41IiB3aWR0aD0iMi44IiBoZWlnaHQ9IjciIHJ4PSIxLjEiIGZpbGw9IndoaXRlIi8+PC9zdmc+");
          mask-repeat: no-repeat; mask-position: center; mask-size: 16px 16px;
        }

        /* 收起态的折叠按钮 / 新建会话按钮：统一成 28×28、同一圆角、透明底（只显示图标）。
           DSH 默认把新建会话做成 36×36 带玻璃底方块，导致焦点/悬停框比折叠按钮大且底色发闷。 */
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_newSession,
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_toggle {
          width: 28px !important; height: 28px !important;
          border-radius: var(--dsw-radius-sm, 8px) !important;
          background: transparent !important; border: none !important; box-shadow: none !important;
          color: var(--dsw-alias-label-secondary) !important;
        }
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_newSession:hover,
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_toggle:hover {
          background: var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.16)) !important;
          color: var(--dsw-alias-label-primary) !important;
        }
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_newSession:focus-visible,
        html[data-windows-titlebar] .wtg9ga_root.wtg9ga_collapsed .wtg9ga_toggle:focus-visible {
          outline: 2px solid var(--dsw-alias-state-business-primary, #339CFF) !important;
          outline-offset: -2px !important;
          background: var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.16)) !important;
        }
        /* 展开态顶栏图标按钮（折叠 / ⌄ 菜单 / 新建）的悬停/选中底色：统一用主题派生实色
           （原来用 --dsw-alias-interactive-bg-hover，只有约 3% 透明，太淡）。 */
        html[data-windows-titlebar] .wtg9ga_toggle:hover,
        html[data-windows-titlebar] .wtg9ga_root:not(.wtg9ga_collapsed) .wtg9ga_newSession:hover,
        html[data-windows-titlebar] .dca-tbm-trigger:hover,
        html[data-windows-titlebar] .dca-tbm-trigger[aria-expanded="true"] {
          background: var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.16)) !important;
          color: var(--dsw-alias-label-primary) !important;
        }

        /* 隐藏原生「应用/编辑」菜单条：功能收进品牌右侧的 ⌄ 菜单。保留宿主节点
           （visibility 隐藏、不接收指针），点击下拉项时仍能取到它内部按钮的矩形，从而
           弹出真正的原生菜单（关于/检查更新/开发者工具/退出、撤销重做剪切复制粘贴等）。 */
        [data-windows-menu] { visibility: hidden !important; pointer-events: none !important; }

        /* 品牌右侧的 ⌄ 可展开菜单：含「应用」「编辑」。left 与品牌宽度对齐（品牌 12..205）。 */
        .dca-tbm { position: fixed; top: 0; height: var(--dsh-windows-titlebar-height, 40px);
          left: 210px; display: flex; align-items: center; z-index: 1101; -webkit-app-region: no-drag; }
        html[data-windows-titlebar]:has([data-sidebar-collapsed='true']) .dca-tbm { display: none !important; }
        .dca-tbm-trigger { display: inline-flex; align-items: center; justify-content: center;
          width: 22px; height: 28px; padding: 0; border: none; border-radius: var(--dsw-radius-sm, 6px);
          background: transparent; color: var(--dsw-alias-label-secondary, #8a8f98);
          cursor: pointer; -webkit-app-region: no-drag; }
        .dca-tbm-trigger:hover, .dca-tbm-trigger[aria-expanded="true"] {
          background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16));
          color: var(--dsw-alias-label-primary, #e6e6e6); }
        .dca-tbm-trigger:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #339CFF); outline-offset: -2px; }
        .dca-tbm-list { position: absolute; top: var(--dsh-windows-titlebar-height, 40px); left: 0;
          min-width: 132px; padding: 4px; box-sizing: border-box;
          /* 壁纸会把 layer-1 设为透明；浮层用独立实底，不支持背景模糊时也能遮住下方文字。 */
          background: ${scheme === "light" ? theme.content : darkContent}; color: var(--dsw-alias-label-primary, #111);
          border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.12));
          border-radius: 8px; box-shadow: 0 6px 24px rgba(0,0,0,.18);
          z-index: 1102; -webkit-app-region: no-drag; }
        .dca-tbm-list[hidden] { display: none !important; }
        .dca-tbm-item { display: flex; align-items: center; width: 100%; box-sizing: border-box;
          padding: 7px 10px; border: none; border-radius: 6px; background: transparent;
          color: inherit; font: inherit; font-size: 13px; line-height: 1.3; text-align: left;
          cursor: pointer; }
        .dca-tbm-item:hover, .dca-tbm-item:focus-visible {
          background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.16)); outline: none; }
      `;
      // 会话/工作区悬停卡片（HoverCard，构建产物的卡片类名 KGxpjW_card）：补一道主题描边 + 柔和阴影，
      // 让浅色主题下也像一张浮起的小卡片，而不是贴上去的深色块。类名哈希变化时本规则自然失效，
      // 但上面的 hovercard-* 颜色 token 仍会生效（token 名稳定）。
      const hoverCardCss = `
        [class~="KGxpjW_card"] {
          border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.12)) !important;
          box-shadow: 0 10px 28px rgba(0,0,0,.14) !important;
        }
      `;
      // Light-mode surfaces are painted by these scoped rules with !important, so they — not the
      // token layer — are what the user actually sees. They were pinned to constants, which is
      // why the contrast slider appeared to do nothing in light mode: the tokens moved, the
      // painted pixels did not. Each surface is now derived from the same contrast scale.
      //
      // L 必须按模式取：它是一整组「纸面/卡片/控件」色的基色。之前无条件取
      // theme.content（浅色），深色模式下 ui.card / ui.control 全是浅色，
      // 贴到深色 UI 上就是一块块浅色补丁（用户看到的「深色下看不清」就是它）。
      // 深色基色现在取内容区色（darkContent）而不是侧栏色：内容区已提亮一档，
      // 卡片/控件必须继续压在它之上，否则 ui.card 会与新的内容底色撞成同一个值，
      // 「卡片浮在内容区上」的层次又会消失。
      const L = scheme === "light" ? theme.content : darkContent;
      const toward = (fg, a, b) => mix(L, fg, a + ct * b);
      const ui = {
        panel: L,
        card: toward(palette.foreground, .020, .060),
        control: toward(palette.foreground, .050, .140),
        border: toward(palette.foreground, .080, .090),
        // 开关「关」态轨道：原来的 border 只有 8%+对比度×9%，在豆沙绿纸面（#E1E7DB）
        // 上跟卡片底（#D9DFD3）对比仅 1.15:1，轨道形状读不出来，于是开/关都像「没有颜色」。
        // 提到 10%+对比度×14%（默认对比度 40 时约 16% 前景，对比约 1.3:1），轨道立住，
        // 又明显淡于开态的主题强调色（豆沙绿 #4A7A3A 对卡片 3.73:1）。
        switchOff: toward(palette.foreground, .100, .140),
        rowHover: toward(palette.foreground, .025, .045),
        navActive: toward(palette.foreground, .040, .060),
      };
      // ---- 液态玻璃（应用内）----
      // 只作用于背后确实有内容可模糊的浮层：菜单、悬停卡片由 token 层负责（见 themeTokens 的
      // --dsw-menu-backdrop-filter），这里补弹窗这类没有原生 backdrop 层的表面，并加一层
      // 镜面高光与描边。真机「透桌面」做不到：Windows 主窗口不透明，拿不到桌面像素。
      const gOn = true; // 液态玻璃常开，不再提供开关
      // 菜单面 token：DSH 在 body 上也声明了 --dsw-specific-menu（优先级高于主题层覆盖），
      // 这里按当前模式算好值，稍后用 !important 在 body 上再钉一次。
      const gMenuBase2 = scheme === "light" ? mix(theme.content, "#EEF3F9", .62) : mix(mix(darkContent, palette.foreground, .12), palette.foreground, .16);
      const gMenuAlpha2 = scheme === "light" ? (0.52 - 0.55 * 0.10) : (0.58 - 0.55 * 0.10);
      const gMenuSurface = gOn ? hexA(gMenuBase2, gMenuAlpha2) : mix(L, palette.foreground, .015 + (clamp(s.contrast, 0, 100, 40) / 100) * .075);
      const gMenuHeader = gOn ? hexA(gMenuBase2, Math.min(.95, gMenuAlpha2 + .22)) : mix(L, palette.foreground, .030 + (clamp(s.contrast, 0, 100, 40) / 100) * .105);
      const gMenuBlur2 = gOn ? `blur(${Math.round((12 + 0.55 * 22) * 0.6)}px) saturate(${Math.round((150 + 0.55 * 70) * 0.85)}%)` : "none";
      const gS = 0.55; // 玻璃强度固定 55（不再可调）
      const gBlur = Math.round(12 + gS * 22);
      const gSat = Math.round(150 + gS * 70);
      // 统一玻璃档位：所有浮层（卡片/菜单/浮层/设置弹窗）都用这一档，与设置弹窗一致。
      const glassAlpha = scheme === "light" ? (0.54 - gS * 0.10) : (0.58 - gS * 0.10); // 浅色 0.485，取原 .465 与同档 .525 的中间
      const glassBlur = `blur(${Math.round(gBlur * 0.6)}px) saturate(${Math.round(gSat * 0.85)}%)`;
      // 浅色和深色必须分开调。浅色下玻璃底色近白、背后页面也近白（暖纸/冷白），
      // 半透明糊上去几乎没有对比——这就是"浅色看不出玻璃"的根因；深色暗底反差大，原参数即可。
      const gBackdrop = glassBlur;
      // 浅色：不提亮（提亮正是"刺眼"来源），靠略冷/略沉的色调与模糊区分。深色维持 0.80→0.58。
      const gAlpha = scheme === "light" ? (0.87 - gS * 0.06) : (0.88 - gS * 0.06); // 浅色 0.837，取中
      // 冷调磨砂：底色由纸面往"冷近白"偏，得到干净、不发暖也不刺眼的霜面。
      // 小卡（悬停卡/轮次卡/下拉弹层）底色：用主题纸面而不是偏冷近白，
      // 这样半透明叠上去时后面的色块能透出来，才有磨砂感。
      // 卡片底色不能直接用 theme.content（=页面底色）：同色半透明叠上去与背景一致，
      // 看不出玻璃。这里朝正文深一档，卡片才"立"得起来，透出的背景也能被察觉。
      const gCardTint = scheme === "light" ? mix(theme.content, palette.foreground, .06) : ui.card;
      const gTint = scheme === "light" ? mix(theme.content, "#EEF3F9", .62) : ui.card;
      const gEdge = scheme === "light" ? "rgba(255,255,255,.90)" : hexA("#FFFFFF", 0.28);
      // 卡片专用内高光：比弹窗/菜单的 gEdge 淡很多，避免形成一条白线。
      const gCardEdge = scheme === "light" ? "rgba(255,255,255,.32)" : hexA("#FFFFFF", 0.10);
      const gSheen = scheme === "light" ? "rgba(255,255,255,.14)" : hexA("#FFFFFF", 0.07);      // 浅色：柔和投影"抬起" + 顶部一亮棱边 + 底部一暗内边 = 玻璃厚度感（不是靠发白）。
      const gShadow = scheme === "light"
        ? `0 18px 44px rgba(40,48,60,.16), inset 0 1px 0 ${gCardEdge}, inset 0 -1px 0 rgba(0,0,0,.05)`
        : `0 24px 60px rgba(0,0,0,.42), inset 0 1px 0 ${gCardEdge}`;
      const gCardShadow = scheme === "light"
        ? `0 14px 34px rgba(40,48,60,.14), inset 0 1px 0 ${gCardEdge}, inset 0 -1px 0 rgba(0,0,0,.05)`
        : `0 14px 34px rgba(0,0,0,.40), inset 0 1px 0 ${gCardEdge}`;
      // 小卡（会话悬停卡 / 轮次预览卡）专用：更透 + 更强模糊，让"背后被糊开"看得见；
      // 之前为了可读把不透明度拉到 0.88，反而把玻璃藏没了。
      const gCardBackdrop = glassBlur;
      const gCardAlpha = glassAlpha;
      // 弹窗专用高光：固定 px，避免高弹窗顶部出现一大片渐白。
      const gDialogSheen = scheme === "light"
        ? `linear-gradient(180deg, rgba(255,255,255,.22) 0px, rgba(255,255,255,.05) 10px, transparent 30px)`
        : `linear-gradient(180deg, rgba(255,255,255,.07) 0px, transparent 26px)`;

      const gSheenGrad = scheme === "light"
        ? `linear-gradient(150deg, ${gSheen} 0%, transparent 55%)`
        : `linear-gradient(160deg, ${gSheen} 0%, transparent 46%)`;
      const gRim = scheme === "light" ? "rgba(0,0,0,.045)" : "rgba(255,255,255,.14)";
      const gMenuShadow = scheme === "light"
        ? `0 18px 44px rgba(40,48,60,.16), inset 0 1px 0 ${gCardEdge}, inset 0 -1px 0 rgba(0,0,0,.05)`
        : `0 18px 44px rgba(0,0,0,.40), inset 0 1px 0 ${gCardEdge}`;
      // 发送键光球：常开（不做开关，也不受液态玻璃影响）。三种状态由 CSS 区分。
      const sendOrbPaint = `
        @keyframes dcaOrbBreathe {
          0%, 100% { transform: translateY(-2px) scale(1); }
          50%      { transform: translateY(-2px) scale(1.07); }
        }
        @keyframes dcaOrbSpin { to { transform: rotate(360deg); } }
        @keyframes dcaOrbBeat {
          0%, 100% { transform: translateY(-2px) scale(1); }
          50%      { transform: translateY(-2px) scale(1.12); }
        }
        @keyframes dcaOrbRipple {
          0%   { transform: scale(1);    opacity: .5; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        body [class*="GRgSLq_primary"] {
          position: relative !important;
          /* DSH 全局给 *::before/*::after 设了 corner-shape: superellipse(1.5)，
             会把 50% 圆拉成"圆角方形"。光球必须是正圆，所以显式改回 round。 */
          corner-shape: round !important;
          background-image: radial-gradient(circle at 34% 28%,
            rgba(255,255,255,.62) 0%, rgba(255,255,255,.16) 24%, transparent 52%) !important;
          box-shadow: 0 0 6px 0 var(--dca-orb-glow), inset 0 1px 2px rgba(255,255,255,.65) !important;
        }
        body [class*="GRgSLq_primary"]::before,
        body [class*="GRgSLq_primary"]::after {
          corner-shape: round !important;
        }
        /* 待机：呼吸 */
        ${suppressMotion ? "" : `body [class*="GRgSLq_primary"]:not([data-sending]):not(:has(svg rect)):not(:disabled) {
          animation: dcaOrbBreathe 3.2s ease-in-out infinite !important;
        }`}
        /* 发送中：外圈旋转弧 */
        body [class*="GRgSLq_primary"][data-sending]::before {
          content: ""; position: absolute; inset: -2px; border-radius: 50%;
          border: 1.5px solid transparent; border-top-color: var(--dca-orb-glow2);
          ${suppressMotion ? "" : "animation: dcaOrbSpin .8s linear infinite;"}
        }
        /* 生成中（停止方块）：跳动 + 两圈涟漪 */
        ${suppressMotion ? "" : `body [class*="GRgSLq_primary"]:has(svg rect) {
          animation: dcaOrbBeat .9s ease-in-out infinite !important;
          box-shadow: 0 0 9px 1px var(--dca-orb-glow), inset 0 1px 2px rgba(255,255,255,.65) !important;
        }
        body [class*="GRgSLq_primary"]:has(svg rect)::before,
        body [class*="GRgSLq_primary"]:has(svg rect)::after {
          content: ""; position: absolute; inset: 0; border-radius: 50%;
          border: 1.5px solid var(--dca-orb-glow);
          animation: dcaOrbRipple 1.9s ease-out infinite;
          pointer-events: none;
        }
        body [class*="GRgSLq_primary"]:has(svg rect)::after { animation-delay: .95s; }`}
      `;
      const glassPaint = !gOn ? "" : `
        /* 标题栏「应用 / 编辑」浮在会话标题和标签上，保留少量透色但不透字。 */
        @supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
          body #dca-titlebar-menu .dca-tbm-list {
            background-color: ${hexA(gTint, .94)} !important;
            -webkit-backdrop-filter: ${gBackdrop} !important;
            backdrop-filter: ${gBackdrop} !important;
          }
        }
        /* 设置面板块（AnXs9G_panel）自带不透明底色 ui.panel，会整块盖住弹窗玻璃。
           开玻璃时让它透明，露出弹窗自己的磨砂底；关闭玻璃时不加这条，保持原样。 */
        body [class*="AnXs9G_panel"] { background: transparent !important; }
        body [role="dialog"], body [role="alertdialog"], body [data-shortcut-modal], body [class*="YND1Ca_dialog"] {
          background-color: ${hexA(gTint, gAlpha)} !important;
          background-image: ${gDialogSheen} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
          border: 1px solid transparent !important;
          box-shadow: ${gShadow} !important;
        }
        /* DSH 自己的顶层弹窗（设置弹窗 + Modal 原语：重命名/确认/删除等）走更透的一档；
           第三方插件弹窗（如 mnemon 自绘 modal）仍用上面的近实心值，避免模糊采样失败时透底。 */
        body [data-shortcut-modal], body [class*="YND1Ca_dialog"] {
          background-color: ${hexA(gTint, glassAlpha)} !important;
          /* 模糊减到约 6 成：太强会把背景糊成一片平色，反而像实心。 */
          -webkit-backdrop-filter: ${glassBlur} !important;
          backdrop-filter: ${glassBlur} !important;
        }
        /* mnemon 系列插件（dsh-mnemon / dsh-mnemon-source-*）的自绘弹窗不要液态玻璃：
           它们的外层 portal 带 data-mnemon-dialog-portal，这里把 role=dialog 的玻璃规则压回
           原样——不透明主题底 + 无模糊，避免这些弹窗变成半透明。 */
        body [data-mnemon-dialog-portal] [role="dialog"] {
          background: var(--dsw-alias-bg-layer-2) !important;
          -webkit-backdrop-filter: none !important;
          backdrop-filter: none !important;
          border: 0 !important;
          box-shadow: var(--dsw-elevation-prominent) !important;
        }
        /* 会话/工作区悬停卡（HoverCard）：它原本只有半透明底、没有 backdrop-filter，
           所以以前背后文字原样透出来又糊又难读。这里补上模糊 + 提高不透明度（可读优先），
           再叠玻璃棱边与投影。 */
        body [class~="KGxpjW_card"] {
          background-color: ${hexA(gCardTint, gCardAlpha)} !important;
          -webkit-backdrop-filter: ${gCardBackdrop} !important;
          backdrop-filter: ${gCardBackdrop} !important;
          border: 1px solid transparent !important;
          box-shadow: ${gCardShadow} !important;
        }
        /* 右侧轮次导航的「轮次预览卡」(.SNx2jG_preview)：原生是 --dsw-alias-bg-layer-1 的
           平铺不透明底，没有玻璃层。补同一套玻璃（模糊 + 半透明 + 棱边 + 投影）。
           注意 SNx2jG 是 dsh-client-ui-chat 的 CSS-module 哈希，DSH 升级后可能变化。 */
        body [class*="SNx2jG_preview"]:not([class*="SNx2jG_previewPrompt"]):not([class*="SNx2jG_previewResponse"]) {
          background-color: ${hexA(gCardTint, gCardAlpha)} !important;
          -webkit-backdrop-filter: ${gCardBackdrop} !important;
          backdrop-filter: ${gCardBackdrop} !important;
          border: 1px solid transparent !important;
          box-shadow: ${gCardShadow} !important;
        }
        /* 会话面板（右上「环境」卡片等，SessionPanel 的 _2ImnHa_panel）：原生只有 bg-layer-1 的
           平底、没有玻璃层；补同一套玻璃（模糊 + 半透明 + 棱边 + 投影）。与壁纸无关，常驻。 */
        body [class*="_2ImnHa_panel"] {
          background-color: ${hexA(gCardTint, gCardAlpha)} !important;
          -webkit-backdrop-filter: ${gCardBackdrop} !important;
          backdrop-filter: ${gCardBackdrop} !important;
          border: 1px solid transparent !important;
          box-shadow: ${gCardShadow} !important;
        }
        /* 插件市场（dshmarket）的卡片 / 已安装插件卡 / 最近使用瓦片 / 主题卡：原生是
           settings-card-fill 平底，给它补液态玻璃（半透明 + 模糊）。 */
        body [class~="nUhMVa_card"], body [class~="nUhMVa_irow"], body [class~="nUhMVa_recentTile"], body [class~="nUhMVa_themeCard"] {
          background-color: ${hexA(gTint, gAlpha)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* Agent 预设页的预设卡（Wsg8iW_card / cardActive）：settings-card-fill 平底 → 补液态玻璃 */
        body [class~="Wsg8iW_card"] {
          background-color: ${hexA(gTint, gAlpha)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* dshmarket 的吸顶头（nUhMVa_stickyHead / nUhMVa_head / nUhMVa_cats）原生读 --dshm-sticky-bg
           或 --dsw-alias-bg-base；壁纸模式下 bg-base 透明 → 滚动内容从下面透出、和标题重叠。
           给它们套同一套液态玻璃（半透明 + 模糊）遮住滚动内容。 */
        body [class~="nUhMVa_stickyHead"], body [class~="nUhMVa_head"], body [class~="nUhMVa_cats"] {
          background-color: ${hexA(gTint, gAlpha)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* dsh-builtin-browser 的自绘下拉列表（.dsh-bb-dd-list）：原生 background 读 bg-layer-2，
           壁纸模式下那是 transparent → 下拉变透明。改成液态玻璃。 */
        body .dsh-bb-dd-list {
          background-color: ${hexA(gTint, gAlpha)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* 插件管理页「安装源」下拉（.V7pFBG_registry）：background 读 bg-layer-2 → 壁纸模式 transparent → 液态玻璃 */
        body .V7pFBG_registry {
          background-color: ${hexA(gTint, gAlpha)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* 轮次导航刻度（.SNx2jG_mark）：原生未选中用 --dsw-alias-border-l4、当前用
           --dsw-alias-label-primary（正文墨色），所以看上去只是一串灰/黑，不跟主题强调色。
           改成主题派生：未选中 = 纸面朝前景混一档，当前 = 主题强调色。
           注意 :not(...marks) 是为了避开外层容器 .SNx2jG_marks（前缀相同）。 */
        body [class*="SNx2jG_mark"]:not([class*="SNx2jG_marks"])::before {
          background: ${scheme === "light" ? mix(theme.content, palette.foreground, .26) : mix(palette.background, palette.foreground, .34)} !important;
        }
        body [class*="SNx2jG_markActive"]::before {
          background: ${palette.accent} !important;
        }
        /* 图片查看器（媒体 lightbox）的遮罩：原生 backdrop-filter 读 --dsw-mask-blur（默认 none），
           所以看大图时背景是平的。只给它的遮罩补磨砂，不动全局 --dsw-mask-blur，避免牵连弹窗。 */
        body [class*="Zz70EW_mask"] {
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
        }
        /* 输入框卡片：只做「玻璃质感」，不做真透明。
           它是常驻输入面板且正下方就是消息滚动区，半透明会让滚动的消息透出来与草稿叠字
           （seat 渐隐层就是为挡这个而存在的）；同时它是高频打字区，背景模糊会持续拉低
           文字对比。所以保持不透明底，只叠「顶部高光 + 亮棱边 + 内阴影 + 柔和外投影」，
           观感像一块玻璃，但不透底、不影响输入。
           注意：基础态与 hover 态都要写——本段在文件末尾，会把前面那条 hover 阴影规则覆盖掉。 */
        body [class*="GRgSLq_card"]:not([class*="GRgSLq_cardWorkspaceTrigger"]) {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.26)" : "rgba(255,255,255,.09)"} 0px, ${scheme === "light" ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.02)"} 8px, transparent 24px) !important;
          border: 1px solid transparent !important;
          transition: box-shadow .24s cubic-bezier(.22, .61, .36, 1), background-color .24s ease !important;
          box-shadow: 0 3px 10px ${scheme === "light" ? "rgba(40,48,60,.025)" : "rgba(0,0,0,.16)"},
                      0 8px 20px ${scheme === "light" ? "rgba(40,48,60,.045)" : "rgba(0,0,0,.24)"},
                      0 18px 36px ${scheme === "light" ? "rgba(40,48,60,.04)" : "rgba(0,0,0,.18)"},
                      inset 0 1px 0 ${scheme === "light" ? "rgba(255,255,255,.32)" : "rgba(255,255,255,.10)"},
                      inset 0 -1px 0 ${scheme === "light" ? "rgba(0,0,0,.035)" : "rgba(0,0,0,.22)"} !important;
        }
        body [class*="GRgSLq_root"]:hover [class*="GRgSLq_card"]:not([class*="GRgSLq_cardWorkspaceTrigger"]):not(:has([class*="inputDisabled"])) {
          box-shadow: 0 3px 10px ${scheme === "light" ? "rgba(40,48,60,.04)" : "rgba(0,0,0,.28)"},
                      0 10px 24px ${scheme === "light" ? "rgba(40,48,60,.08)" : "rgba(0,0,0,.40)"},
                      0 20px 40px ${scheme === "light" ? "rgba(40,48,60,.07)" : "rgba(0,0,0,.32)"},
                      inset 0 1px 0 ${scheme === "light" ? "rgba(255,255,255,.40)" : "rgba(255,255,255,.14)"},
                      inset 0 -1px 0 ${scheme === "light" ? "rgba(0,0,0,.04)" : "rgba(0,0,0,.24)"} !important;
        }
        /* 输入框内的「+」附件按钮(28px) 与发送按钮(34px)：只做玻璃质感。
           这两个按钮背后是输入框的不透明底，没有内容可模糊——真透明玻璃在这里不成立，
           强行半透明只会混出卡片色。所以保留原底色（对比度完全不动），仅叠
           顶部高光 + 亮棱边 + 内阴影，做成「玻璃珠」。
           强度按 34px 实际尺寸定：太淡看不出（前几版就是），所以顶部高光给到 .5–.62。
           高光只在按钮上半部、到 56% 已完全透明，按钮中心（箭头所在）几乎不受影响，
           白箭头对比基本不降。
           注意：基础态与 :hover 都要写 —— 原生 :hover 用 background 简写会把
           background-image 重置为 none，必须用更高优先级（!important）把它钉回来。 */
        body [class*="GRgSLq_add"] {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.58)" : "rgba(255,255,255,.42)"} 0%, ${scheme === "light" ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.12)"} 32%, transparent 58%) !important;
          box-shadow: inset 0 1px 2px ${scheme === "light" ? "rgba(255,255,255,.88)" : "rgba(255,255,255,.42)"},
                      inset 0 -3px 6px ${scheme === "light" ? "rgba(0,0,0,.15)" : "rgba(0,0,0,.46)"},
                      0 2px 5px ${scheme === "light" ? "rgba(0,0,0,.16)" : "rgba(0,0,0,.50)"} !important;
        }
        body [class*="GRgSLq_add"]:hover:not(:disabled) {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.66)" : "rgba(255,255,255,.50)"} 0%, ${scheme === "light" ? "rgba(255,255,255,.20)" : "rgba(255,255,255,.16)"} 32%, transparent 58%) !important;
        }
        body [class*="GRgSLq_primary"] {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.62)" : "rgba(255,255,255,.50)"} 0%, ${scheme === "light" ? "rgba(255,255,255,.20)" : "rgba(255,255,255,.16)"} 30%, transparent 56%) !important;
          box-shadow: inset 0 1px 2px ${scheme === "light" ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.55)"},
                      inset 0 -3px 7px ${scheme === "light" ? "rgba(0,0,0,.26)" : "rgba(0,0,0,.50)"},
                      0 2px 6px ${scheme === "light" ? "rgba(0,0,0,.32)" : "rgba(0,0,0,.55)"} !important;
        }
        body [class*="GRgSLq_primary"]:hover:not(:disabled) {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.70)" : "rgba(255,255,255,.58)"} 0%, ${scheme === "light" ? "rgba(255,255,255,.24)" : "rgba(255,255,255,.20)"} 30%, transparent 56%) !important;
        }
        /* 设置页控件（下拉 / 开关 / 滑块）：统一玻璃质感。
           这些 .dca-* 是插件自己的类名（不是 DSH 的哈希），可以放心直接改。
           同样只叠高光/棱边/内阴影，底色仍走主题 token，符合"交互底色用主题派生实色"的约束。 */
        .dca-control {
          background-image: linear-gradient(180deg, ${scheme === "light" ? "rgba(255,255,255,.26)" : "rgba(255,255,255,.08)"} 0px, transparent 22px) !important;
          box-shadow: inset 0 1px 0 ${scheme === "light" ? "rgba(255,255,255,.30)" : "rgba(255,255,255,.08)"},
                      inset 0 -1px 0 ${scheme === "light" ? "rgba(0,0,0,.05)" : "rgba(0,0,0,.30)"} !important;
          border-color: transparent !important;
        }
        .dca-switch {
          box-shadow: inset 0 1px 1px ${scheme === "light" ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.16)"},
                      inset 0 -1px 2px ${scheme === "light" ? "rgba(0,0,0,.12)" : "rgba(0,0,0,.40)"},
                      0 1px 2px ${scheme === "light" ? "rgba(0,0,0,.12)" : "rgba(0,0,0,.40)"} !important;
        }
        .dca-switch::before {
          background: radial-gradient(circle at 35% 30%, #fff 0%, #fff 45%, ${scheme === "light" ? "#E9E9E9" : "#D7D7D7"} 100%) !important;
          box-shadow: 0 1px 2px ${scheme === "light" ? "rgba(0,0,0,.28)" : "rgba(0,0,0,.55)"},
                      inset 0 1px 1px rgba(255,255,255,.9) !important;
        }
        /* 滑块：appearance:none 后原生 accent-color 不再生效，改用 --dca-pct 自己画进度。 */
        .dca-slider {
          -webkit-appearance: none !important; appearance: none !important;
          height: 8px !important; border-radius: 999px !important; cursor: pointer; background: transparent !important;
          background-image: linear-gradient(90deg,
            var(--dca-accent, #339CFF) 0%, var(--dca-accent, #339CFF) var(--dca-pct, 50%),
            ${scheme === "light" ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.16)"} var(--dca-pct, 50%),
            ${scheme === "light" ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.16)"} 100%) !important;
          box-shadow: inset 0 1px 2px ${scheme === "light" ? "rgba(0,0,0,.22)" : "rgba(0,0,0,.60)"} !important;
        }
        .dca-slider::-webkit-slider-thumb {
          -webkit-appearance: none !important; appearance: none !important;
          width: 16px !important; height: 16px !important; border: 0 !important; border-radius: 50% !important;
          corner-shape: round !important;
          background: var(--dca-accent, #339CFF) !important;
          box-shadow: 0 1px 3px ${scheme === "light" ? "rgba(0,0,0,.30)" : "rgba(0,0,0,.60)"} !important;
        }
        .dca-slider::-moz-range-thumb {
          width: 16px; height: 16px; border: 0; border-radius: 50%;
          background: var(--dca-accent, #339CFF);
          box-shadow: 0 1px 3px rgba(0,0,0,.30);
        }
        /* 自定义下拉的弹层：与菜单/悬停卡同一套玻璃。它是 portal 到 body 的，
           所以 backdrop-filter 能真正采样到背后内容。 */
        .dca-pop {
          background-color: ${hexA(gCardTint, gCardAlpha)} !important;
          -webkit-backdrop-filter: ${gCardBackdrop} !important;
          backdrop-filter: ${gCardBackdrop} !important;
          border-color: transparent !important;
          box-shadow: ${gCardShadow} !important;
        }
        /* 所有 MenuSurface 下拉（模型/命令/账号/右键菜单…）：补玻璃棱边 + 镜面 + 投影，
           与弹窗同一套观感。material 层是 DSH 的玻璃底层（背景 + backdrop-filter 都在它上面），
           表面本身不带底色，所以高光要画在 material 上、投影画在表面元素上。 */
        body [data-menu-material] {
          box-shadow: ${gMenuShadow} !important;
        }
        body [data-menu-material] > [class*="_4xPJAW_material"] {
          /* 直接给 material 层写死主题半透明底 + 模糊，不依赖可能被 DSH 覆盖的 token。 */
          background: ${hexA(gMenuBase2, gMenuAlpha2)} !important;
          -webkit-backdrop-filter: ${glassBlur} !important;
          backdrop-filter: ${glassBlur} !important;
          background-image: ${gSheenGrad} !important;
          box-shadow: inset 0 1px 0 ${gCardEdge} !important;
        }
        /* 使用 --dsw-specific-menu 作底色的浮层（上下文已用、统计、日程选择等）：
           它们不在 data-menu-material 结构里，拿不到 backdrop-filter，且 DSH 在 body 上
           声明了同名 token 会盖过主题层。这里直接给这些类名统一上玻璃：
           半透明主题色 + 模糊 + 高光 + 投影。类名来自 app.asar 实测。 */
        body [class*="xXe6ja_panel"],
        body [class*="A6Bq1a_panel"],
        body [class*="Luqt-a_menu"],
        body [class*="Z17U9a_panel"],
        body [class*="js5r2G_list"] {
          background: ${hexA(gMenuBase2, gMenuAlpha2)} !important;
          -webkit-backdrop-filter: ${gBackdrop} !important;
          backdrop-filter: ${gBackdrop} !important;
          background-image: ${gSheenGrad} !important;
          box-shadow: ${gMenuShadow} !important;
        }
      `;
      // 「已编辑 N 个文件」这类改动卡片：头部（HOHHba_header）不读卡片底色，而是读
      // --changes-fill / --changes-hover 两个局部变量，DSH 把它们写死成 neutral-50/100
      // （中性近白／深灰）。暖色或豆沙绿纸面上，卡头因此是一块冷色块，与周围色温不搭
      // （实测豆沙绿浅色：卡片 #F5F5F5 vs 纸面 #E9EFE4，差 (12,6,17) 且偏冷）。
      // 把填充设为 transparent：卡头让出位置，露出卡片自己的底色 ——
      // 60px 高的实色卡头会把卡片底色整块盖住，读起来像贴上去的一条。
      // hover 时才叠一档同族实色，这正是"移入反馈"该有的样子。
      // 两种模式都套用，否则深色模式下同样是一块盖住卡片的实色。
      // hover 色必须分模式取：toward() 基于 L=theme.content（浅色纸面）计算，
      // 深色模式下会得出 #EFEEEC 这种浅色，贴在深色卡上就是一块亮斑。
      // 有壁纸 accent 时：改动卡片的 hover / focus 底色也改成 accent 淡染（否则还是前景中性色）。
      const changesHover = s.wallpaperAccent
        ? mix(scheme === "light" ? theme.content : palette.background, palette.accent, scheme === "light" ? .16 : .22)
        : (scheme === "light" ? toward(palette.foreground, .050, .110) : mix(palette.background, palette.foreground, .16));
      const changesCard = `body [class*="HOHHba_card"] {
          --changes-fill: transparent;
          --changes-hover: ${changesHover}; }
        body [class*="HOHHba_header"] { background: var(--changes-fill) !important; }
        body [class*="HOHHba_header"]:hover:not(:disabled), body [class*="HOHHba_header"]:focus-visible { background: var(--changes-hover) !important; }
        /* 卡片左侧的图标方块：DSH 用 neutral-00（纯白）混 50% 透明，在暖色卡面上是一块
           冷色小窗。改用前景色淡淡铺一层，跟着主题走；边框走主题 token，深色模式才不会
           留一道浅色描边。 */
        body [class*="HOHHba_tile"] { background: color-mix(in srgb, ${palette.foreground} 6%, transparent) !important; border-color: var(--dsw-alias-border-l2) !important; }`;

      // ---- 代码语义色：着色器与 diff ---------------------------------------------
      // DSH 把着色器颜色暴露成 body 上的 --shiki-token-*（从 app.asar 确认的九个：
      // constant / string / comment / keyword / parameter / function / string-expression /
      // punctuation / link），默认是一套通用冷色（VS Code 系）。它落在暖纸面上就是一排
      // "外地色"，在白纸上又偏艳。这里逐个朝主题前景调一档，并按"实际代码块底色"校验
      // 对比度——正文级 token 4.5:1、注释 3.6:1（注释在原生里也明显更浅）。
      // 代码块底色与 themeTokens 的 level(4) 同式，保证校验的就是真正显示的那块面。
      const codeBg = scheme === "light"
        ? mix(theme.content, palette.foreground, .045 + ct * .130)
        : mix(darkContent, palette.foreground, .16);
      const syntaxVars = [
        ["constant", "#1C7ED6", "#4DABF7", 4.5],
        ["string", "#2F9E44", "#69DB7C", 4.5],
        ["comment", "#868E96", "#ADB5BD", 3.6],
        ["keyword", "#D6336C", "#FAA2C1", 4.5],
        ["parameter", "#E8590C", "#FFA94D", 4.5],
        ["function", "#6741D9", "#B197FC", 4.5],
        ["string-expression", "#2B8A3E", "#8CE99A", 4.5],
        ["punctuation", "#495057", "#CED4DA", 4.5],
        ["link", "#1971C2", "#74C0FC", 4.5]
      ].map(([name, lightBase, darkBase, target]) =>
        `--shiki-token-${name}: ${toneTo(scheme === "light" ? lightBase : darkBase, palette.foreground, codeBg, target)} !important;`
      ).join(" ");

      // diff：DSH 把"整行底色/行号槽/标记色"与"代码块内的叠加色"都做成了 token
      // （app.asar 确认：file-diff-added-bg/gutter/marker、file-diff-deleted-*、
      // code-diff-added/deleted）。原生是纯绿纯红，落在暖纸面上就是两块"外地色"。
      // 这里按主题纸面调制；色盲友好档把绿/红换成蓝/橙——红绿色觉缺陷在男性里约占 8%，
      // 而 diff 恰好是"必须一眼分清增删"的地方（其它语义色靠图标和文字也能读懂）。
      // 标记色保持饱和（不朝前景混）：原生 #01a241 / #ba2723 本身也只有 3:1 上下，
      // 它是行边上的装饰色条，不是正文。
      const diffAdd = scheme === "light"
        ? (s.colorblind ? "#2F6FD0" : "#2E8B57")
        : (s.colorblind ? "#5AA9FF" : "#3FA96B");
      const diffDel = scheme === "light"
        ? (s.colorblind ? "#C2661A" : "#C0392B")
        : (s.colorblind ? "#FF9F4A" : "#FF6B5E");
      const diffSurface = scheme === "light" ? theme.content : darkContent;
      const diffVars = (scheme === "light"
        ? [["added-bg", mix(diffSurface, diffAdd, .16)], ["added-gutter", mix(diffSurface, diffAdd, .09)],
           ["added-marker", diffAdd],
           ["deleted-bg", mix(diffSurface, diffDel, .14)], ["deleted-gutter", mix(diffSurface, diffDel, .08)],
           ["deleted-marker", diffDel]]
        : [["added-bg", mix(diffSurface, diffAdd, .22)], ["added-gutter", mix(diffSurface, diffAdd, .14)],
           ["added-marker", diffAdd],
           ["deleted-bg", mix(diffSurface, diffDel, .20)], ["deleted-gutter", mix(diffSurface, diffDel, .12)],
           ["deleted-marker", diffDel]]
      ).map(([name, color]) => `--dsw-alias-file-diff-${name}: ${color} !important;`).join(" ")
        + ` --dsw-alias-code-diff-added: ${hexA(diffAdd, scheme === "light" ? .10 : .16)} !important;`
        + ` --dsw-alias-code-diff-deleted: ${hexA(diffDel, scheme === "light" ? .10 : .14)} !important;`;

      // 行内代码 / 标签 / 引用块的底色在 DSH 里是"蓝灰中性"静态色阶，在暖纸面或暖褐深色上
      // 都是一块冷色补丁。改成按主题前景混出来的同族底色；标签与引用比行内代码更淡一档。
      const mdVars = [
        ["inline-code", inlineCodeBg],
        ["tag", mix(diffSurface, palette.foreground, .07)],
        ["citation", mix(diffSurface, palette.foreground, .05)],
        ["code-segment-selected", codeBg],
        ["code-segment-unselected", mix(codeBg, palette.foreground, .06)]
      ].map(([name, color]) => `--dsw-alias-markdown-${name}: ${color} !important;`).join(" ");

      // 链接统一色：正文链接、文件链接、改动卡片里的路径共用同一个"朝链接蓝混过"的颜色。
      const linkTone = linkToneOf(s, scheme, palette, theme, ct);
      // 悬停加深：浅色朝前景压（更深），深色朝白提亮（更亮）——两个方向都是"更醒目"。
      const linkToneDeep = scheme === "light" ? mix(linkTone, palette.foreground, .3) : mix(linkTone, "#FFFFFF", .28);

      style.textContent = `
        /* 菜单/浮层底色 token：DSH 在 body 上也有同名声明（优先级更高），
           这里用 !important 再固定成主题派生值，保证面板/菜单随主题且随玻璃开关变化。 */
        html body {
          /* DSH 在 body 上声明了这些菜单/浮层 token（近白 70% 等），会盖过主题层覆盖。
             这里统一用 !important 钉成主题派生值，菜单/悬停卡/浮层才会随主题且随玻璃开关。 */
          --dsw-menu-surface-fill: ${gMenuSurface} !important;
          --dsw-specific-menu: ${gMenuSurface} !important;
          --dsw-alias-menu-group-header-fill: ${gMenuHeader} !important;
          --dsw-alias-hovercard-bg: ${gMenuSurface} !important;
          --dsw-menu-backdrop-filter: ${gMenuBlur2} !important;
        }
        /* DSH 的字体不靠继承：ui-theme 的 base.css 留了两个覆盖入口
           （--dsh-font-family-text / --dsh-font-family-code），各组件自己写
           font-family: var(--dsw-font-family)。因此在 body 上直接写 font-family 会被
           子元素自己的变量声明覆盖，看起来毫无变化——必须设这两个变量。 */
        body { --dsh-font-family-text: ${fontCss(fonts.uiFont, "system")} !important; --dsh-font-family-code: ${fontCss(fonts.codeFont, "system")} !important; --dsh-content-font-size: ${s.uiSize}px !important; --dsh-code-font-size: ${s.codeSize}px !important; --dsh-code-font-delta: ${codeDelta}px !important; font-size: ${s.uiSize}px; line-height: ${s.fontStyle === "compact" ? 1.3 : s.fontStyle === "comfortable" ? 1.65 : 1.45}; --dca-accent: ${palette.accent}; --dca-fg: ${palette.foreground}; --dca-switch-off: ${ui.switchOff}; --dca-orb-glow: ${hexA(palette.accent, .55)}; --dca-orb-glow2: ${hexA(palette.accent, .95)}; ${syntaxVars} ${diffVars} ${mdVars} }
        body [class*="markdown"], body [class*="messageContent"] { font-family: ${fontCss(fonts.contentFont, "inherit")}; line-height: ${density}; }
        /* 兜底：组件若没用 font 简写，这两条也把字号/行高钉住。 */
        body pre, body code, body [class*="codeBlock"] { font-size: ${s.codeSize}px !important; line-height: ${codeLinePx}px !important; }
        body :not(pre) > code {
          background: ${inlineCodeBg} !important;
          color: ${palette.foreground} !important;
          border: 1px solid ${inlineCodeBorder} !important;
          border-radius: 4px;
          padding: 0.12em 0.35em;
          /* 行内代码不该跟代码块同字号：全局规则把 code 钉成 codeSize(12px)，夹在 14px 正文里
             会矮一截、行高不齐。这里按正文的 0.92em 走，pre/codeBlock 仍是 codeSize。 */
          font-size: 0.92em !important;
          line-height: inherit !important;
          /* 长路径折行时，默认 slice 会把底色连成一大块；clone 让每一行各自圆角收边。 */
          box-decoration-break: clone;
          -webkit-box-decoration-break: clone;
          overflow-wrap: break-word;
        }
        /* 普通正文链接与文件链接统一色系：都用"朝 LINK_BLUE 混"的结果，
           否则同一段文字里两种链接会是两种蓝色，且暖色主题下 brand-primary 对背景
           只有 2.5 左右（暖白 #339CFF vs #F1F1EE = 2.53），低于 AA。 */
        body [class*="markdown"] a:not([class*="fileLink"]) { color: ${linkTone} !important; }
        /* 宽表（≥4 列时 DSH 会加 .md-table-wide）默认是 overflow-x:hidden，
           另外再用 padding-bottom:var(--dsh-scrollbar-width) 给"悬停后才出现的滚动条"占位，
           只有 :hover/:focus-visible 才切成 overflow-x:scroll。结果就是：内容横向超出了，
           但不去摸它就没有任何滚动条，看不出右边还有内容。
           这里改成常驻可滚（auto），去掉那 5px 占位，并把横向滚动条按主题前景色淡染、
           加高到 8px，保证在暖纸/绿纸这类浅底上也一眼能看见。
           选择器只用 DSH 的语义类名 .md-table-wide（不是哈希类），范围仅限宽表。 */
        body .md-table-wide {
          overflow-x: auto !important;
          padding-bottom: 0 !important;
        }
        body .md-table-wide::-webkit-scrollbar { height: 8px !important; }
        body .md-table-wide::-webkit-scrollbar-thumb {
          background-color: color-mix(in srgb, ${palette.foreground} 26%, transparent) !important;
          border-radius: 999px !important;
        }
        body .md-table-wide::-webkit-scrollbar-thumb:hover {
          background-color: color-mix(in srgb, ${palette.foreground} 44%, transparent) !important;
        }
        /* 文件链接必须"看得出是链接"。DSH 给正文文件引用的是"链接色 + 500 字重、无下划线"，
           给改动卡片里的是"继承行色 + 1px 灰色点线"——后者落在我们压暗的行色上就是一段灰字，
           12px 的灰字配灰点线，在暖纸面上与正文完全无异（用户反馈「完全看不出来，以为只是字而已」）。
           统一改成：链接色 + 常驻点线，悬停/聚焦转实线并加深；改动卡片整行的 hover 底色
           作为第二重提示。 */
        /* 注意两件事：(1) DSH 给 ._fileLink_ 与 ._fileMention_ 都写了 text-decoration:none，
           而它们的类选择器权重比我们高，所以下划线必须 !important，否则只剩颜色、没有下划线
           ——上一版就是这样，"链接"看起来仍是字；(2) 正文里带 </> 图标的文件引用是
           fileMention，不是 fileLink，两族都要覆盖。 */
        body [class*="fileLink"], body [class*="fileMention"] {
          color: ${linkTone} !important;
          text-decoration: underline 1px dotted !important;
          text-decoration-color: color-mix(in srgb, ${linkTone} 70%, transparent) !important;
          text-underline-offset: 2px; }
        body [class*="fileLink"] *, body [class*="fileMention"] * { color: inherit !important; }
        body [class*="HOHHba_path"] { color: ${linkTone} !important; text-decoration: underline 1px dotted !important; text-decoration-color: color-mix(in srgb, ${linkTone} 70%, transparent) !important; text-underline-offset: 2px; }
        body [class*="fileLink"]:hover, body [class*="fileLink"]:focus-visible,
        body [class*="fileMention"]:hover, body [class*="fileMention"]:focus-visible,
        body [class*="HOHHba_row"]:hover [class*="HOHHba_path"], body [class*="HOHHba_row"]:focus-visible [class*="HOHHba_path"] { color: ${linkToneDeep} !important; text-decoration-style: solid !important; text-decoration-color: ${linkToneDeep} !important; }
        /* 「交付物」卡片（K5rwea）里的文件名同样是可点的，原生只有 hover 底色，
           静息态是一行 13px 的正文色字。跟上面同一套处理。 */
        body [class*="K5rwea_fileName"] { color: ${linkTone} !important; text-decoration: underline 1px dotted !important; text-decoration-color: color-mix(in srgb, ${linkTone} 70%, transparent) !important; text-underline-offset: 2px; }
        body [class*="K5rwea_file"]:hover [class*="K5rwea_fileName"], body [class*="K5rwea_file"]:focus-visible [class*="K5rwea_fileName"] { color: ${linkToneDeep} !important; text-decoration-style: solid !important; text-decoration-color: ${linkToneDeep} !important; }
        /* 文件链接常驻下划线：静止态就是实线，不依赖 hover；长路径折行时下划线不断开。 */
        body .hKdVjq_fileLink, body .HOHHba_path, body .K5rwea_fileName { text-decoration: underline 1px solid !important; text-decoration-thickness: 1px !important; text-underline-offset: 3px !important; text-decoration-skip-ink: none !important; text-decoration-color: color-mix(in srgb, ${linkTone} 85%, transparent) !important; }
        /* 「交付物」卡片（K5rwea）：DSH 把底色写死在 --deliverable-fill（浅色 neutral-50 近白、
           深色 neutral-850），在暖纸/绿纸上就是一块小白板，和周围卡片不是一个面色。
           改成与内容卡片同档（ui.card），hover 走 control；图标底那层 50%/5% 的白染
           也换成同族淡染，免得纸面上再冒一块白。 */
        body [class*="K5rwea_root"] { --deliverable-fill: ${ui.card}; --deliverable-hover: ${ui.control}; }
        body [class*="K5rwea_fileIcon"] { background: color-mix(in srgb, ${palette.foreground} 6%, transparent) !important; border-color: ${ui.border} !important; }
        /* 同一毛病的另外三张卡：计划卡（lLdGaq）与定时卡（oT5lKa）各自把底色写死在
           --plan-card-fill / --card-fill（浅色 neutral-50 = #FAFAFA，深色 neutral-850），
           图标块又是 50% 白染。全部改成主题卡片色 + 前景 6% 淡染，和交付物卡一致。 */
        body [class*="lLdGaq_card"] { --plan-card-fill: ${ui.card}; --plan-card-hover: ${ui.control}; }
        body [class*="oT5lKa_card"] { --card-fill: ${ui.card}; --card-hover: ${ui.control}; }
        body [class*="lLdGaq_cardIcon"], body [class*="oT5lKa_leading"], body [class*="HOHHba_tile"] { background: color-mix(in srgb, ${palette.foreground} 6%, transparent) !important; border-color: ${ui.border} !important; }
        /* 轨迹视图的「当前轮」标签：DSH 用 static-blue-500 (#3B82F6) 硬编码混色，
           暖纸/绿纸上是一条冷蓝，跟主题强调色不搭。换成强调色。 */
        body [class*="xeixwq_table"] { --trajectory-turn-accent: color-mix(in srgb, ${palette.accent} 22%, var(--dsw-alias-bg-layer-1)); }
        body [class*="xeixwq_turnLabelActive"] { color: color-mix(in srgb, ${palette.accent} 62%, var(--dsw-alias-label-tertiary)) !important; }
        /* 设置里「选中」卡片的描边：DSH 用 static-bluish-400 (#ADB2B8)，五套主题共用一条冷灰蓝。 */
        body [class*="Iwzhua_selected"], body [class*="Wsg8iW_cardActive"] { border-color: ${palette.accent} !important; }
        /* 右侧栏空状态插画：static neutral-200/700 的冷灰，换成主题内同明度的中性色。 */
        body [class*="p2k40q_hero"] { color: ${mix(palette.background, palette.foreground, scheme === "light" ? .18 : .30)} !important; }
        /* 插件管理页吸顶页头默认使用基础色，与内容区纸面不一致。 */
        body .V7pFBG_pageBar[data-natural]::before { background: ${ui.panel} !important; }
        ${scheme === "light" ? `body [class*="AnXs9G_panel"] { background: ${ui.panel} !important; --dsw-alias-bg-layer-2: ${ui.card}; --dsw-alias-bg-layer-3: ${ui.control}; --dsw-alias-settings-card-fill: ${ui.card}; --dsw-alias-border-l2: ${ui.border}; --dsw-alias-border-l3: ${ui.border}; }
        body [class*="AnXs9G_panel"] [class*="dca-card"] { background: ${ui.card} !important; border-color: ${ui.border} !important; }
        body [class*="AnXs9G_panel"] [class*="dca-control"] { background: ${ui.control} !important; border-color: ${ui.border} !important; }
        body [class*="AnXs9G_panel"] [class*="dca-mode"] button { background: ${ui.control} !important; }
        body [class*="AnXs9G_panel"] [class*="dca-button"] { background: ${ui.control} !important; border-color: ${ui.border} !important; }
        body [class*="AnXs9G_panel"] [class*="dca-switch"] { background: ${ui.switchOff} !important; }
        /* 开态必须压过上面这条（同带 !important，用属性多一级的选择器赢），
           否则整块面板里的开关永远停在关态底色上——这就是「开启后没有颜色区分」的根因。 */
        body [class*="AnXs9G_panel"] [class*="dca-switch"][aria-checked="true"] { background: ${palette.accent} !important; }
        body [class*="AnXs9G_navCell"]:hover { background: var(--dsw-alias-interactive-bg-hover-solid) !important; }
        body [class*="xeixwq_split"], body [class*="xeixwq_details"], body [class*="eciBTa_root"], body [class*="eciBTa_ledger"], body [class*="Wd4N7W_root"], body [class*="xeixwq_trajectory"], body [class*="xeixwq_table"], body [class*="xeixwq_assistantOutput"], body [class*="xeixwq_programPanel"], body [class*="xeixwq_programSource"], body [class*="xeixwq_schema"], body [class*="xeixwq_promptDiff"], body [class*="xeixwq_overviewHeading"], body [class*="xeixwq_overviewPreview"], body [class*="xeixwq_historyLoadButton"], body [class*="xeixwq_historyLoadingBar"] { background: ${ui.panel} !important; --dsw-alias-bg-layer-1: ${ui.panel}; --dsw-alias-bg-layer-2: ${ui.card}; --dsw-alias-bg-layer-3: ${ui.control}; --dsw-alias-border-l2: ${ui.border}; --dsw-alias-border-l3: ${ui.border}; --dsw-alias-border-l4: ${ui.border}; }
        body [class*="xeixwq_turnLabel"], body [class*="xeixwq_systemNeutral"], body [class*="xeixwq_compacted"], body [class*="Wd4N7W_search"], body [class*="xeixwq_table"] th { background: ${ui.control} !important; border-color: ${ui.border} !important; }
        body [class*="Wd4N7W_search"]:focus-within { background: ${ui.card} !important; }
        body [class*="HOHHba_card"] { background: ${ui.card} !important; }
        body [class*="HOHHba_row"], body [class*="HOHHba_counts"] { color: ${mix(theme.foreground, theme.content, .34)} !important; }
        body [class*="HOHHba_list"] { border-top-color: var(--dsw-alias-border-l2); }
        body button[class*="_newSession"] { background: ${theme.sidebarButton} !important; border-color: ${theme.sidebarButtonBorder} !important; color: ${theme.foreground} !important; }
        body button[class*="_newSession"]:hover { background: ${theme.sidebarButtonHover} !important; }
        body button[class*="_newSession"] * { background: transparent !important; border-color: transparent !important; }
        body button[class*="_newSession"] :is(kbd, [class*="_key_"]) { background: transparent !important; color: ${mix(theme.foreground, theme.content, .22)} !important; }
        /* DSH 更新后整个 UI 包重新构建，类名哈希从 hIlkoa_* 换成 wnFoaW_*（从 app.asar
           导出的完整清单确认：sessionRow/selected/searchResultRow 同属 wnFoaW 模块），
           旧选择器全部失配，选中行回落到原生 var(--dsw-alias-interactive-bg-hover)
           （浅色 3% alpha），肉眼几乎不可见。选中色同时加深：sidebarSelected 与侧栏
           底色每通道只差 ≈10，改为朝前景混 .12 —— 与设置页导航选中态同一档位（ΔL≈20%）。 */
        body [class*="wnFoaW_sessionRow"][class*="wnFoaW_selected"] { background: ${mix(theme.sidebarGlassFill, theme.accent, s.wallpaperAccent ? .26 : .14)} !important; }
        body [class*="wnFoaW_sessionRow"]:hover:not([class*="wnFoaW_selected"]) { background: ${s.wallpaperAccent ? mix(theme.sidebarGlassFill, palette.accent, .18) : theme.sidebarRowHover} !important; }
        body [class*="wnFoaW_searchResultRow"][class*="wnFoaW_selected"] { background: ${mix(theme.sidebarGlassFill, theme.accent, s.wallpaperAccent ? .26 : .14)} !important; }` : `/* 深色分支：上面那一整组覆盖原本只在浅色下生成，深色下这些表面全部退回 DSH 的
             静态 token。其中「修改文件」卡片（HOHHba_card）底色是 --dsw-alias-bg-layer-1，
             深色默认 #232324（近纯黑），而内容区是 ${darkContent} —— 卡片在明亮的正文区上
             就是一块黑斑（用户反馈"修改文件代码块是黑色的"）。这里按同样的语义补一套
             深色值：面板=内容区色，卡片/控件逐级提亮，与 ui.card / ui.control 同源。 */
        body[data-ds-dark-theme] [class*="HOHHba_card"] { background: ${ui.card} !important; border-color: ${ui.border} !important; }
        /* 同样要带 body[data-ds-dark-theme]：DSH 有一条
           body[data-ds-dark-theme] .HOHHba_card{--changes-fill:neutral-850}（0-2-1），
           裸选择器压不过它，卡头会退回近黑。 */
        body[data-ds-dark-theme] [class*="HOHHba_card"] { --changes-fill: transparent; --changes-hover: ${ui.control}; }
        body[data-ds-dark-theme] [class*="HOHHba_tile"] { background: color-mix(in srgb, ${palette.foreground} 6%, transparent) !important; border-color: ${ui.border} !important; }
        /* 「已编辑 client.js」这类单文件卡片（K5rwea_file）走另一套局部变量
           --deliverable-fill：深色下 DSH 把它硬编码成 --dsw-static-neutral-850 (#212123)，
           比内容区 ${darkContent} 暗得多，在正文里就是一块黑斑（用户截图确认）。

           这里必须带 body[data-ds-dark-theme] 限定：DSH 自己的深色规则写的是
           body[data-ds-dark-theme] .K5rwea_root（权重 0-2-1），而裸的
           body [class*="K5rwea_root"] 只有 0-1-1 —— 上一版就是被它压过去，
           变量改了但计算值没变，卡片依旧发黑。加上同一前缀后权重 0-3-1，稳定生效。
           卡片底色与 HOHHba 卡片同取 ui.card，hover 用 ui.control。 */
        body[data-ds-dark-theme] [class*="K5rwea_root"] { --deliverable-fill: ${ui.card}; --deliverable-hover: ${ui.control}; }
        body[data-ds-dark-theme] [class*="K5rwea_file"] { border-color: ${ui.border} !important; }
        body[data-ds-dark-theme] [class*="K5rwea_fileIcon"] { background: color-mix(in srgb, ${palette.foreground} 6%, transparent) !important; border-color: ${ui.border} !important; }
        body [class*="HOHHba_row"], body [class*="HOHHba_counts"] { color: ${mix(palette.foreground, darkContent, .34)} !important; }
        body [class*="HOHHba_list"] { border-top-color: ${ui.border}; }
        body [class*="xeixwq_split"], body [class*="xeixwq_details"], body [class*="eciBTa_root"], body [class*="eciBTa_ledger"], body [class*="Wd4N7W_root"], body [class*="xeixwq_trajectory"], body [class*="xeixwq_table"], body [class*="xeixwq_assistantOutput"], body [class*="xeixwq_programPanel"], body [class*="xeixwq_programSource"], body [class*="xeixwq_schema"], body [class*="xeixwq_promptDiff"], body [class*="xeixwq_overviewHeading"], body [class*="xeixwq_overviewPreview"], body [class*="xeixwq_historyLoadButton"], body [class*="xeixwq_historyLoadingBar"] { background: ${ui.panel} !important; --dsw-alias-bg-layer-1: ${ui.panel}; --dsw-alias-bg-layer-2: ${ui.card}; --dsw-alias-bg-layer-3: ${ui.control}; --dsw-alias-border-l2: ${ui.border}; --dsw-alias-border-l3: ${ui.border}; --dsw-alias-border-l4: ${ui.border}; }
        body [class*="xeixwq_turnLabel"], body [class*="xeixwq_systemNeutral"], body [class*="xeixwq_compacted"], body [class*="Wd4N7W_search"], body [class*="xeixwq_table"] th { background: ${ui.control} !important; border-color: ${ui.border} !important; }
        body [class*="Wd4N7W_search"]:focus-within { background: ${ui.card} !important; }`}
        html { background: ${scheme === "light" ? theme.sidebarGlassFill : darkSidebar}; }
        body { color: ${scheme === "light" ? theme.foreground : palette.foreground}; }
        /* 侧栏层级：DSH 给「项目名」和「会话名」用的是同一个 .wnFoaW_title
           （14px / label-primary / 同字重），项目名和它下面的第一条会话完全同款，
           扫读时糊成一片（用户截图：「有时候根本区分不清楚」）。
           这里拉开三个维度，让「组」和「条目」一眼可分：
             · 项目名：14px、常规字重（不加粗），展开时用正文色（明显）—— 是当前在看的那一组；
             · 项目名（折叠）：同一档灰，退到背景里，一眼看出"这组收着"；
             · 会话名：13px + 比正文低一档的灰 —— 是条目；
             · 悬停 / 选中时回到正文色，当前会话仍然最醒目。
           会话色按「正文朝侧栏底混 18%」现算而不是直接用 --dsw-alias-label-secondary
           （它混的是 34%，在浅纸上 13px 字只有 ~3.7:1，读起来发虚）；
           归档会话（archived）有 DSH 自己的 caption 色，交给它，不覆盖。 */
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_title"] {
          color: ${scheme === "light" ? mix(palette.foreground, theme.sidebarGlassFill, .26) : mix(palette.foreground, darkSidebar, .34)};
        }
        /* 展开态只能从 chevron 里的箭头反查：DSH 把 .wnFoaW_arrowOpen 写在
           <svg class="arrow arrowOpen"> 上（chevron 默认 display:none，但类还在 DOM 里，
           :has() 照样命中）。
           加粗只给"展开的那一组"，折叠保持原生常规字重——整列加粗会回到上一轮
           被否掉的效果；悬停只提亮不提字重，避免鼠标扫过时标题宽度跳动。 */
        body [class*="wnFoaW_projectRow"]:has([class*="wnFoaW_arrowOpen"]) [class*="wnFoaW_title"] {
          color: ${palette.foreground};
          font-weight: 600;
        }
        body [class*="wnFoaW_projectRow"]:hover [class*="wnFoaW_title"] { color: ${palette.foreground}; }
        body [class*="wnFoaW_sessionRow"]:not([class*="wnFoaW_archived"]) [class*="wnFoaW_title"] {
          font-size: 13px;
          color: ${scheme === "light" ? mix(palette.foreground, theme.sidebarGlassFill, .18) : mix(palette.foreground, darkSidebar, .24)};
        }
        body [class*="wnFoaW_sessionRow"]:hover [class*="wnFoaW_title"],
        body [class*="wnFoaW_sessionRow"][class*="wnFoaW_selected"] [class*="wnFoaW_title"] {
          color: ${palette.foreground};
        }
        /* ---- 侧边栏工作区行：折叠/展开图标样式优化（仅样式，交互不变） ----
           原：文件夹图标(默认) + 悬停时换成一个实心三角箭头。
           现：文件夹图标颜色由很淡的 label-tertiary 提到 label-secondary（悬停/展开更亮）；
               悬停箭头由实心三角改为描边 chevron（用 border 画，不改 DOM），展开时平滑旋转到向下。 */
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_folder"] { color: var(--dsw-alias-label-secondary) !important; }
        body [class*="wnFoaW_projectRow"]:hover [class*="wnFoaW_folder"] { color: var(--dsw-alias-label-primary) !important; }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_folder"][class*="wnFoaW_folderActive"] { color: var(--dsw-alias-state-business-primary) !important; }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_slot"] svg { width: 16px; height: 16px; }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_chevron"] > svg { display: none !important; }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_chevron"] { color: var(--dsw-alias-label-secondary) !important; }
        body [class*="wnFoaW_projectRow"]:hover [class*="wnFoaW_chevron"] { color: var(--dsw-alias-label-primary) !important; }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_chevron"]::before {
          content: "";
          width: 7px; height: 7px; box-sizing: border-box;
          border-right: 1.6px solid currentColor;
          border-bottom: 1.6px solid currentColor;
          border-radius: 1px;
          transform: rotate(-45deg);
          transition: transform .16s var(--ds-ease-in-out, ease), border-color .16s ease;
        }
        body [class*="wnFoaW_projectRow"] [class*="wnFoaW_chevron"]:has([class*="wnFoaW_arrowOpen"])::before {
          transform: rotate(45deg);
        }
        /* 悬停项目/工作区行时不再显示展开箭头（chevron），保留文件夹图标。 */
        body [class*="wnFoaW_projectRow"]:hover [class*="wnFoaW_chevron"] { display: none !important; }
        body [class*="wnFoaW_projectRow"]:hover [class*="wnFoaW_folder"] { display: inline-flex !important; }
        ${chrome}
        ${titlebarBrand}
        ${hoverCardCss}
        /* 滚动条加宽一点（DSH 默认 5px 太细），配合上面的 thumb 颜色一起提升可辨识度。 */
        body { --dsh-scrollbar-width: 8px !important; }
        /* 设置页左侧导航：选中态更明显（强调色浅底 + 加粗）。
           背景走 --dsw-specific-sidebar-nav-item-active（已在 token 层设为强调色 14% 混色），
           hover 走对应的 -hover token；active 规则放后面，悬停选中项时仍保持选中底色。 */
        body [class*="AnXs9G_navCell"]:hover { background: var(--dsw-alias-interactive-bg-hover-solid) !important; }
        body [class*="AnXs9G_navCell"][class*="AnXs9G_active"] {
          background: var(--dsw-specific-sidebar-nav-item-active) !important;
          font-weight: 600 !important;
        }
        /* 左下角账号按钮（头像+名字）：悬停 / 菜单打开时底色更明显。
           原来用 --dsw-alias-interactive-bg-hover（插件设为约 3% 透明，太淡），这里给一档实色。 */
        body button[class*="_5Qcc8a_trigger"]:hover,
        body button[class*="_5Qcc8a_trigger"][aria-expanded="true"] {
          background-color: ${scheme === "light" ? mix(theme.sidebarGlassFill, palette.foreground, .12) : mix(darkSidebar, palette.foreground, .18)} !important;
        }
        ${content}
        ${seat}
        ${changesCard}
        ${glass}
        /* 输入框悬浮反馈：只改阴影，绝不做几何位移。

           位移（translateY）在这套界面里反复引发"卡片上下跳"：卡片一移动，指针与卡片的
           相对位置就变，:hover 随之翻转，于是 上浮→失效→落回→再上浮 循环。之前试过把
           判定挂到父容器 GRgSLq_root 上（合成环境实测翻转 29→3），但在真实界面里仍会复现——
           真实 DOM 里还有 tooltip、容器查询、seat 渐隐层等合成环境没有的因素参与，无法在
           离线复现中可靠排除。既然几何位移是唯一能造成"跳动"的东西，直接不移动它：
           反馈只靠阴影深浅表达，命中区域恒定，物理上不可能再抖。

           深色阴影用前景色低透明度而不是纯黑：暗底上 rgba(0,0,0,.42) 实测会把卡片下沿
           压成黑晕（比背景暗 2.29%），读作"脏"；前景色 .14 实测比背景亮 2.64%，
           是"浮起"的正确表达（.28 会亮 6.64%，像一圈光晕）。 */
        body [class*="GRgSLq_card"]:not([class*="GRgSLq_cardWorkspaceTrigger"]) {
          transition: box-shadow .18s cubic-bezier(.4, 0, .2, 1) !important;
          transform: none !important; }
        body [class*="GRgSLq_root"]:hover [class*="GRgSLq_card"]:not([class*="GRgSLq_cardWorkspaceTrigger"]):not(:has([class*="inputDisabled"])) {
          box-shadow: 0 6px 18px ${scheme === "light" ? "rgba(40, 48, 60, .13)" : "rgba(218, 214, 214, .14)"}, var(--dsw-elevation-soft) !important; }
        /* 侧栏「进行中」转圈（DSH 新版是纯 CSS spinner：描边只有 edge/12≈1.17px、
           颜色取三级灰，在侧栏底色上几乎看不见，用户反馈“像没了”）。
           这里恢复成主题强调色 + 加粗描边 + 更实的底环；旋转与呼吸仍用 DSH 原生动画。
           新类名是 _2Bcuda_spinner / _2Bcuda_spinnerTrack，必须用 [class~=] 精确匹配整个
           类名，否则 _2Bcuda_spinner 会连带命中 spinnerTrack/spinnerArc/spinnerRotor/spinnerClip。 */
        body [class~="_2Bcuda_spinner"] {
          color: ${scheme === "light" ? mix(theme.accent, theme.foreground, .35) : "var(--dca-accent, #339CFF)"} !important;
          --dsh-state-dot-stroke: 1.6px !important;
        }
        body [class~="_2Bcuda_spinnerTrack"] { opacity: .5 !important; }
        /* 弹出菜单选项的高亮态（悬停 + 键盘高亮）。这类高亮原生走
           --dsw-alias-interactive-bg-hover（浅色约 3–6%、深色约 8–14% 的透明色），
           压在近白半透明的菜单面上几乎看不出当前指在哪一项（用户截图确认，
           浅色/深色都一样；账号菜单实测合成值 #E8ECE7 vs 菜单面 #EEF2EC）。
           三个模块共用该 token：下拉菜单原语 i9XceG（i9XceG_item，账号菜单等
           带 icon+shortcut 的菜单）、命令菜单 MenuView（pc3rQa_item/pc3rQa_active）、
           模型菜单 ModelSelect（9r0rkG，旧 wq12jW 哈希已失效）。全部换成不透明的
           同族实色：浅色在主题气泡色上朝前景混 .18（比原先 .12 更深、选中更明显），
           深色混到 .22（暗部感知弱，必须放大系数）。
           :not(optionCopy) 防误伤：optionCopy 是选项内文字子元素，前缀与 option 相同；
           i9XceG_item 与 itemWrap/itemIcon/itemLabel 同前缀，故用 [class~=] 精确匹配整个类名。 */
        body [class~="i9XceG_item"]:hover:not(:disabled),
        body [class~="i9XceG_item"]:focus-visible:not(:disabled),
        body [class~="i9XceG_selectedFill"],
        body [class*="pc3rQa_item"][class*="pc3rQa_active"],
        body [class*="9r0rkG_option"]:hover:not([class*="9r0rkG_optionCopy"]):not(:disabled),
        body [class*="9r0rkG_option"]:focus-visible:not([class*="9r0rkG_optionCopy"]),
        body [class*="9r0rkG_optionActive"]:not(:disabled) {
          background: ${scheme === "light"
            ? mix(theme.bubble, theme.foreground, .18)
            : mix(mix(mix(darkSidebar, palette.foreground, .12), palette.foreground, .16), palette.foreground, .22)} !important; }
        /* 模型菜单里的「提供商名」是 MenuGroup 的分组标题（ui-primitives 的
           NnxF4a_heading），原生 11px / 三级文字色 / 字重 500 —— 比模型名（13px）
           小两档，读起来像注脚。用户要求放大：13px / 行高 18px，与模型名同级；
           颜色保持三级文字色，避免标题抢过模型名的层级。
           选择器限定在模型菜单的滚动容器内，不影响其它菜单的分组标题。
           注意 NnxF4a_heading 是 primitives 的 CSS-module 哈希，DSH 升级后可能变化。 */
        body [class*="9r0rkG_groups"] [class*="NnxF4a_heading"] {
          font-size: 13px !important; line-height: 18px !important; }
        ${sendOrbPaint}
        ${glassPaint}
        ${wallpaperPaint}
        ${s.wallpaperAccent && scheme === "dark" ? `body [class*="wnFoaW_sessionRow"][class*="wnFoaW_selected"], body [class*="wnFoaW_searchResultRow"][class*="wnFoaW_selected"] { background: ${mix(darkSidebar, palette.accent, .22)} !important; }` : ""}
        /* 非聊天视图（轨迹 / 记忆系统 …）：隐藏 composer 输入区，避免输入框盖在非聊天内容上。 */
        body:not([data-dca-view-chat="1"]) [data-composer-seat] { display: none !important; }
        body:not([data-dca-view-chat="1"]) [data-conversation-region="composer"] { display: none !important; }
        /* 拖动输出区宽度的竖柄只在「对话」视图显示：轨迹 / 记忆系统 / 内置配置页隐藏 */
        body:not([data-dca-view-chat="1"]) [class~="an3WzG_widthHandle"] { display: none !important; }
        ${suppressMotion ? 'body *, body *::before, body *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }' : ''}
      `;
    }
    const css = `
      /* 只有手动预览才创建浮层，真实启动由 Host 启动页负责。 */
      #dca-launch {position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;
        pointer-events:none;user-select:none;overflow:hidden;color:var(--launch-ink);
        background:radial-gradient(ellipse at center,var(--launch-paper) 0%,var(--launch-veil) 80%);
        animation:dcaLaunch 5.2s ease-out both;}
      @keyframes dcaLaunch {0%,86% {opacity:1} 100% {opacity:0}}
      .dca { color:var(--dsw-alias-label-primary); font-family:inherit; padding:0 0 20px; }
      .dca * { box-sizing:border-box; }
      .dca-head { display:flex;align-items:baseline;justify-content:space-between;margin-bottom:18px; }
      .dca h2 {font-size:20px;font-weight:600;margin:0;}
      .dca-muted {color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5;}
      .dca-card {border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-2);margin:0 0 16px;padding:8px 18px;}
      .dca-row {min-height:53px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid var(--dsw-alias-border-l2);padding:10px 0;}
      .dca-row:last-child {border-bottom:0;}
      .dca-row:has(.dca-mode) {display:block;} .dca-row:has(.dca-mode) .dca-row-copy {margin-bottom:12px;}
      .dca-row-copy {flex:1;} .dca-row-copy strong {display:block;font-size:14px;font-weight:500;}
      .dca-row-copy span {display:block;color:var(--dsw-alias-label-secondary);font-size:12px;margin-top:3px;}
      .dca-control {background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;min-height:34px;padding:5px 9px;font:inherit;font-size:13px;}
      .dca-control:focus-visible, .dca button:focus-visible {outline:2px solid var(--dca-accent,#339CFF);outline-offset:2px;}
      .dca-time {width:104px;}
      .dca-select {min-width:140px;max-width:200px;} .dca-number {width:67px;text-align:right;}
      /* 自定义下拉（替换原生 select：系统弹层无法样式化） */
      .dca-select-wrap {display:inline-block;}
      .dca-select-btn {display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:140px;max-width:240px;cursor:pointer;text-align:left;}
      .dca-sel-label {flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .dca-caret {flex:none;font-size:11px;opacity:.6;}
      .dca-pop {position:fixed;z-index:2147483000;overflow:auto;padding:6px;border-radius:12px;
        background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);
        border:1px solid var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);}
      .dca-pop-item {padding:7px 10px;border-radius:8px;cursor:pointer;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:10px;}
      .dca-pop-item:hover,.dca-pop-item[data-active="true"] {background:var(--dsw-alias-interactive-bg-hover-solid);}
      .dca-pop-item[aria-selected="true"] {font-weight:600;}
      .dca-pop-item[aria-selected="true"]::after {content:"✓";font-size:12px;opacity:.85;}
      .dca-pop-group {padding:8px 10px 4px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-tertiary);}
      .dca-mode {display:flex;gap:10px;align-items:center;}
      .dca-mode button {flex:1;min-width:0;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-secondary);border:2px solid transparent;border-radius:12px;padding:8px;cursor:pointer;}
      .dca-mode button[aria-pressed="true"] {border-color:var(--dca-accent,#339CFF);color:var(--dsw-alias-label-primary);}
      .dca-mini {height:61px;border-radius:8px;border:1px solid #6664;margin-bottom:7px;display:flex;overflow:hidden;box-shadow:0 2px 6px #0002;}
      .dca-mini i {display:block;width:25%;opacity:.7;} .dca-mini b {flex:1;align-self:center;height:4px;margin:0 15px;border-radius:3px;box-shadow:0 10px currentColor,0 -10px currentColor;opacity:.4;}
      .dca-color {display:flex;align-items:center;gap:8px;} .dca-color input[type=color] {width:30px;height:30px;padding:2px;background:transparent;border:0;cursor:pointer;}
      .dca-hex {width:94px;text-transform:uppercase;} .dca-section {font-size:13px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:24px 0 10px;}
      .dca-switch {width:42px;height:25px;border-radius:99px;border:0;corner-shape:round;background:var(--dca-switch-off,var(--dsw-alias-border-l1));padding:3px;cursor:pointer;transition:background .18s;}
      .dca-switch[aria-checked="true"] {background:var(--dca-accent,#339CFF);} .dca-switch::before {content:"";display:block;width:19px;height:19px;border-radius:50%;corner-shape:round;background:white;box-shadow:0 1px 2px #00000038;transition:transform .18s;}
      .dca-switch[aria-checked="true"]::before {transform:translateX(17px);}
      .dca-actions {display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;} .dca-button {border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border-radius:9px;padding:7px 12px;cursor:pointer;}
      .dca-slider {width:150px;accent-color:var(--dca-accent,#339CFF);} @media(max-width:680px){.dca-row{flex-wrap:wrap}.dca-mode{gap:5px}.dca-select{min-width:120px}}
      button[data-dca-appearance-nav="true"] svg {display:none;}
      button[data-dca-appearance-nav="true"] > span:first-child::before {content:"";display:inline-block;flex:none;width:16px;height:16px;background:currentColor;mask:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='4' fill='none' stroke='black' stroke-width='1.8'/%3E%3Cpath d='M12 1.5v2.3M12 20.2v2.3M1.5 12h2.3M20.2 12h2.3M4.57 4.57 6.2 6.2m11.6 11.6 1.63 1.63m0-14.86L17.8 6.2M6.2 17.8l-1.63 1.63' stroke='black' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E");}
    `;
    function injectCss() { if (document.getElementById("dca-settings-css")) return; const el=document.createElement("style");el.id="dca-settings-css";el.textContent=css;document.head.appendChild(el); }
    // 自定义下拉：原生 <select> 的展开列表由系统绘制（Windows 是系统蓝底白字），
    // CSS 无法改到它——所以必须换成自绘弹层。弹层用 createPortal 挂到 document.body，
    // 否则会被设置面板的 backdrop-filter（玻璃）建立成 containing block 而定位错乱。
    function DcaSelect({ value, options, onChange, label }) {
      const [open, setOpen] = React.useState(false);
      const [pos, setPos] = React.useState(null);
      const [active, setActive] = React.useState(0);
      const btnRef = React.useRef(null);
      const popRef = React.useRef(null);
      const openGuard = React.useRef(0);
      // 展开成「分组标题 + 选项」的有序行
      const rows = [];
      let lastGroup = null;
      for (const [v, l, g] of options) {
        if ((g || null) !== lastGroup) { rows.push({ group: g || null, key: "g" + rows.length }); lastGroup = g || null; }
        rows.push({ value: v, label: l, key: "v" + rows.length + "_" + v });
      }
      const items = rows.filter((r) => r.value !== undefined);
      const cur = options.find(([v]) => v === value);
      const currentLabel = cur ? cur[1] : String(value);
      const openPop = () => {
        const r = btnRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - r.bottom - 12;
        const spaceAbove = r.top - 12;
        let maxH = Math.min(320, Math.max(120, spaceBelow));
        let top = r.bottom + 4;
        if (spaceBelow < 160 && spaceAbove > spaceBelow) { maxH = Math.min(320, spaceAbove); top = r.top - 4 - maxH; }
        setPos({ left: r.left, top, width: Math.max(r.width, 168), maxHeight: maxH });
        setActive(Math.max(0, items.findIndex((it) => it.value === value)));
        openGuard.current = Date.now() + 250;
        setOpen(true);
      };
      React.useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
          if (Date.now() < openGuard.current) return;
          if (popRef.current && popRef.current.contains(e.target)) return;
          if (btnRef.current && btnRef.current.contains(e.target)) return;
          setOpen(false);
        };
        const onKey = (e) => {
          if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); if (btnRef.current) btnRef.current.focus(); }
          else if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); setActive((a) => Math.min(items.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); setActive((a) => Math.max(0, a - 1)); }
          else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); const it = items[active]; if (it) { onChange(it.value); setOpen(false); } }
        };
        const close = () => setOpen(false);
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        // 注意：这里不要再监听 scroll —— 弹层打开时 scrollIntoView 会滚动到选中项，
        // 产生 scroll 事件（capture 也会收到），会把刚打开的弹层立刻关掉（"一闪而过"）。
        // 只在窗口 resize 时关闭即可。
        window.addEventListener("resize", close);
        return () => {
          document.removeEventListener("mousedown", onDown, true);
          document.removeEventListener("keydown", onKey, true);
          window.removeEventListener("resize", close);
        };
      }, [open, active, items.length]);
      React.useEffect(() => {
        if (!open || !popRef.current) return;
        const el = popRef.current.querySelector('[data-active="true"]');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
      }, [open, active]);
      const popup = open && pos ? react_dom.createPortal(
        h("div", { className: "dca-pop", role: "listbox", ref: popRef, style: { left: pos.left + "px", top: pos.top + "px", width: pos.width + "px", maxHeight: pos.maxHeight + "px" } },
          rows.map((r) => {
            if (r.value === undefined) return r.group === null ? null : h("div", { className: "dca-pop-group", key: r.key }, r.group);
            const isActive = items[active] && items[active].value === r.value;
            return h("div", {
              key: r.key, className: "dca-pop-item", role: "option",
              "aria-selected": r.value === value,
              "data-active": isActive ? "true" : "false",
              onMouseEnter: () => setActive(items.findIndex((it) => it.value === r.value)),
              onClick: () => { onChange(r.value); setOpen(false); }
            }, r.label);
          })
        ), document.body) : null;
      return h("div", { className: "dca-select-wrap" },
        h("button", {
          ref: btnRef, type: "button", className: "dca-control dca-select-btn",
          "aria-label": label, "aria-haspopup": "listbox", "aria-expanded": open,
          onClick: () => (open ? setOpen(false) : openPop())
        }, h("span", { className: "dca-sel-label" }, currentLabel), h("span", { className: "dca-caret", "aria-hidden": "true" }, "▾")),
        popup);
    }
    function choice(value, onChange, options, label) {
      // options 项为 [value,label] 或 [value,label,group]；选中值不在选项里时补一条「当前」，
      // 否则（如手输的字体名）下拉会显示空白。
      const list = options.slice();
      if (value && !list.some(([v]) => v === value)) list.push([value, value, "当前"]);
      return h(DcaSelect, { value, options: list, onChange, label });
    }
    function row(label, control, hint) { return h("div",{className:"dca-row",key:label},h("div",{className:"dca-row-copy"},h("strong",null,label),hint&&h("span",null,hint)),control); }
    function switcher(value, change, label) { return h("button",{type:"button",className:"dca-switch",role:"switch","aria-label":label,"aria-checked":value,onClick:()=>change(!value)}); }
    function colorRow(label, value, change) {
      return row(label,h("div",{className:"dca-color"},h("input",{type:"color",value,"aria-label":label+"色板",onChange:e=>change(e.target.value.toUpperCase())}),h("input",{className:"dca-control dca-hex",value,"aria-label":label+"色值",maxLength:7,onChange:e=>{if(/^#[0-9a-fA-F]{6}$/.test(e.target.value))change(e.target.value.toUpperCase());}})));
    }
    function preview(selected, onClick, bg, fg, accent, label) {
      return h("button",{type:"button","aria-pressed":selected,onClick},h("div",{className:"dca-mini",style:{background:bg,color:fg}},h("i",{style:{background:mix(bg,fg,.11)}}),h("b",{style:{borderTop:"3px solid "+accent}})),label);
    }
    function Slider({value, onChange, label, min = 0, max = 100}) {
      // --dca-pct 供玻璃化的自定义滑块绘制"已填充"那段（原生 accent-color 在 appearance:none 后会失效）。
      const pct = max > min ? Math.round(((value - min) / (max - min)) * 100) : 0;
      return h("input",{className:"dca-slider",type:"range",min,max,value,"aria-label":label,
        style:{"--dca-pct": pct + "%"},
        onChange:e=>onChange(Number(e.target.value))});
    }
    function numberRowWrap(field, label, hint, min, max) {
      return h("div",null,h(DraftNumber,{field,min,max,"aria-label":label})," px");
    }
    function DraftNumber({field, min, max, "aria-label": ariaLabel}) {
      const [s, patch] = useSettings();
      const [draft, setDraft] = React.useState(String(s[field]));
      React.useEffect(() => { setDraft(String(s[field])); }, [s[field]]);
      return h("input", {className:"dca-control dca-number", type:"number", min, max, value: draft, "aria-label": ariaLabel,
        onChange:e => { setDraft(e.target.value); const n = Number(e.target.value); if (Number.isFinite(n) && n >= min && n <= max) patch({[field]: n}, true); },
        onBlur:() => { const n = Number(draft); setDraft(String(Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : s[field])); }});
    }
    // 手动经纬度输入：只在提交（失焦/回车）时写回设置，避免输入 "3" 的中间态就被当成纬度 3°。
    function GeoField({value, onCommit, label, placeholder}) {
      const [draft, setDraft] = React.useState(value === null || value === undefined ? "" : String(value));
      React.useEffect(() => { setDraft(value === null || value === undefined ? "" : String(value)); }, [value]);
      const commit = () => { const t = draft.trim(); onCommit(t === "" ? null : Number(t)); };
      return h("input",{className:"dca-control",type:"text",inputMode:"decimal",style:{width:92},value:draft,"aria-label":label,placeholder,
        onChange:e=>setDraft(e.target.value),
        onBlur:commit,
        onKeyDown:e=>{ if (e.key === "Enter") { e.preventDefault(); commit(); } }});
    }
    function SettingsPage() {
      const [s, patch] = useSettings();
      // 字体清单来自宿主路由（真实系统字体，可能异步到达），到达后触发一次重渲染。
      const [, bumpFonts] = React.useState(0);
      React.useEffect(() => {
        loadHostFonts();
        const notify = () => bumpFonts((n) => n + 1);
        fontSubscribers.add(notify);
        startFontDetection(notify);
        return () => { fontSubscribers.delete(notify); };
      }, []);
      // 「跟随系统」时，真正生效的深浅色由 DSH 写在 body 上的属性决定（见 effectiveScheme）。
      // 系统主题切换后该属性会变，但 React 不会因此重渲染，设置页就会停在旧状态
      // （表现为"护眼主题"该出现时不出现、该隐藏时不隐藏）。监听属性变化强制重算一次。
      React.useEffect(() => {
        if (s.mode !== "system" || !document.body) return;
        const mo = new MutationObserver(() => bumpFonts((n) => n + 1));
        mo.observe(document.body, { attributes: true, attributeFilter: ["data-ds-dark-theme"] });
        return () => mo.disconnect();
      }, [s.mode]);
      const scheme = effectiveScheme(s);
      const theme = themeOf(s);
      const hasWallpaper = typeof s.wallpaper === "string" && s.wallpaper.startsWith("data:image/");
      // 日出日落：位置只存经纬度，太阳时间每次现算（不落盘，换天自然更新）。
      // 定位走系统定位服务（Electron 会转交给 Windows 定位），被拒绝时退回手动经纬度。
      const [geo, setGeo] = React.useState({ status: "idle", error: "" });
      const locate = () => {
        const geolocation = typeof navigator !== "undefined" ? navigator.geolocation : null;
        if (!geolocation) { setGeo({ status: "error", error: "此环境没有系统定位接口" }); return; }
        setGeo({ status: "locating", error: "" });
        geolocation.getCurrentPosition(
          (pos) => {
            patch({ lat: coord(pos.coords.latitude, 90), lon: coord(pos.coords.longitude, 180) });
            setGeo({ status: "ok", error: "" });
          },
          (err) => setGeo({ status: "error", error: err && err.code === 1 ? "定位权限被拒绝（Windows 设置 › 隐私和安全性 › 位置）" : err && err.code === 3 ? "定位超时，请重试" : "系统定位不可用" }),
          { timeout: 15000, maximumAge: 3600000 }
        );
      };
      const sunToday = s.sun ? sunTimes(new Date(), s.lat, s.lon) : null;
      const editable = activePalette(s, scheme);
      const fontValue = field => s.separate ? s[scheme][field] : s[field];
      const changeFont = (field, value) => s.separate ? patch({[scheme]:{...s[scheme],[field]:value}}) : patch({[field]:value});
      const changeColor = (field, value) => patch({[scheme]:{...s[scheme],[field]:value}, ...(field === "accent" ? {wallpaperAccent:null, wallpaperAccentOff:true} : {})});
      // 内置四类 + 本机全部字体（宿主清单优先，拿不到时退化为宽度实测的候选表）。
      const fontOpts = [["system","系统"],["sans","无衬线"],["serif","衬线"],["mono","等宽"]]
        .concat(installedFontList().map((f) => [f, f, "本机字体"]));
      // 导入 / 导出：设置本来就是纯数据（颜色 + 字体 + 尺寸 + 模式），一个 JSON 就能带走。
      // 之前它只躺在 localStorage 里——换 profile、重装一次就归零，也没法把调好的色板发给别人。
      // 导入走 sanitize：非法值一律回落到默认，不会把界面写成不可用状态。
      // 壁纸：读文件 → 缩到 ≤2560px 的 JPEG dataURL（原图太大 localStorage 存不下）。
      // 从壁纸取「主题色」：缩到 64×64 采样，按量化色相投票（饱和度加权），跳过近灰/极暗/极亮，
      // 取权重最高的色簇均值；再按浅/深主题底色用 toneTo 校到可用的对比度，返回两套 accent。
      function pickWallpaper(file) {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const k = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight));
            const w = Math.max(1, Math.round(img.naturalWidth * k));
            const hh = Math.max(1, Math.round(img.naturalHeight * k));
            const cv = document.createElement("canvas"); cv.width = w; cv.height = hh;
            const cx = cv.getContext("2d");
            cx.drawImage(img, 0, 0, w, hh);
            // 已经在深色模式（当前生效 scheme 是 dark）→ 不改当前深色主题；否则切到深色并使用第一个深色主题
            const darkDefault = scheme === "dark" ? {} : applyDarkTheme(s, DARK_IDS[0]);
            patch({mode: "dark", ...darkDefault, wallpaper: cv.toDataURL("image/jpeg", .82), wallpaperAccent: computeWallpaperAccent(cv), wallpaperAccentV: 2, wallpaperAccentOff: false});
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      }
      function exportSettings() {
        const stamp = new Date().toISOString().slice(0, 10);
        const payload = {app: "dsh-eye-comfort", version: 1, settings: state};
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type: "application/json"}));
        const a = document.createElement("a");
        a.href = url; a.download = `dsh-eye-comfort-${stamp}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      function importSettings() {
        const picker = document.createElement("input");
        picker.type = "file"; picker.accept = ".json,application/json";
        picker.onchange = () => {
          const file = picker.files && picker.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const raw = JSON.parse(String(reader.result));
              // 两种形状都收：完整导出（{settings:{...}}）与裸设置对象。
              setState(raw && typeof raw.settings === "object" ? raw.settings : raw);
            } catch { /* 解析失败保持原样，不做部分写入 */ }
          };
          reader.readAsText(file);
        };
        picker.click();
      }
      return h("div",{className:"dca"},
        h("div",{className:"dca-head"},h("h2",null,"外观"),h("span",{className:"dca-muted"},"实时预览 · 自动保存")),
        h("div",{className:"dca-card"},
          // 用户要求「护眼主题」与「模式」上下互换：先定深浅色，再在浅色下挑纸面配色，
          // 顺序与真实决策链一致。
          hasWallpaper
            ? row("模式",h("div",{className:"dca-mode",style:{width:"25%",minWidth:"160px"}},
                preview(true,()=>{},"#2A313A","#DAD6D6",BLUE,"深色")),
              "已添加壁纸：固定深色模式（浅色模式及相关切换已屏蔽）")
            : row("模式",h("div",{className:"dca-mode",style:{width:"100%"}},
          preview(s.mode==="system",()=>patch({mode:"system"}),"#2A313A","#DAD6D6",BLUE,"跟随系统"),
          preview(s.mode==="light",()=>patch({mode:"light"}),theme.previewBg,theme.foreground,theme.accent,"浅色"),
          preview(s.mode==="dark",()=>patch({mode:"dark"}),"#2A313A","#DAD6D6",BLUE,"深色"),
          preview(s.mode==="schedule",()=>patch({mode:"schedule"}),theme.previewBg,"#2A313A",BLUE,"定时")),
            "跟随系统 / 手动 / 按时间表自动切换深浅色"),
          s.mode === "schedule" ? row("日出日落",h("div",{style:{display:"flex",alignItems:"center",gap:10}},
            switcher(!!s.sun,(v)=>{ patch({sun:v}); if (v) locate(); },"跟随日出日落"),
            h("span",{className:"dca-muted"}, s.sun
              ? (geo.status === "locating" ? "定位中…" : s.lat === null ? "尚未取得位置" : s.lat.toFixed(2) + ", " + s.lon.toFixed(2))
              : "关闭时用下面的固定时间")),
            "打开后按系统定位取经纬度：日出转浅色、日落转深色，每天自动重算") : null,
          s.mode === "schedule" && s.sun ? row("今日日出日落",h("div",{style:{display:"flex",alignItems:"center",gap:10}},
            h("span",null, s.lat === null ? "尚未取得位置，暂时沿用固定时间" : sunToday ? "日出 " + clockText(sunToday.rise) + " · 日落 " + clockText(sunToday.set) : "极昼/极夜，沿用固定时间"),
            h("button",{type:"button",className:"dca-button",onClick:locate,disabled:geo.status==="locating"}, geo.status==="locating" ? "定位中…" : "重新定位")),
            geo.status === "error" ? geo.error : "本地公式计算，不联网；只保存经纬度") : null,
          s.mode === "schedule" && s.sun && s.lat === null ? row("手动经纬度",h("div",{style:{display:"flex",alignItems:"center",gap:6}},
            h(GeoField,{value:s.lat,onCommit:(v)=>patch({lat:coord(v,90)}),label:"纬度",placeholder:"纬度"}),
            h(GeoField,{value:s.lon,onCommit:(v)=>patch({lon:coord(v,180)}),label:"经度",placeholder:"经度"})),
            "系统定位不可用时可手填：北纬 / 东经为正，例如 31.23 / 121.47") : null,
          s.mode === "schedule" && !s.sun ? row("定时切换",h("div",{style:{display:"flex",alignItems:"center",gap:6}},
            h("input",{className:"dca-control dca-time",type:"time",value:s.lightAt,"aria-label":"浅色开始时间",onChange:e=>patch({lightAt:timeValue(e.target.value,s.lightAt)})}),
            h("span",{className:"dca-muted"},"浅色起"),
            h("input",{className:"dca-control dca-time",type:"time",value:s.darkAt,"aria-label":"深色开始时间",onChange:e=>patch({darkAt:timeValue(e.target.value,s.darkAt)})}),
            h("span",{className:"dca-muted"},"深色起")),
            "浅色时段 = 浅色起 → 深色起；跨零点（如 22:00 → 06:00）自动折返") : null,
          // 护眼主题只作用于浅色模式（themeTokens 的全部主题色都取 light 分支，深色下
          // 切换色卡没有任何效果）。当前生效模式是深色时（含「跟随系统」解析为深色）
          // 直接隐藏这一行，避免用户在一个无效设置上反复点击却看不到变化。
          scheme === "dark" || hasWallpaper ? null :
          row("护眼主题",h("div",{className:"dca-mode",style:{width:"100%"}},
            THEME_IDS.map(id => preview(s.theme===id,()=>patch(applyTheme(s,id)),THEMES[id].content,THEMES[id].foreground,THEMES[id].accent,THEMES[id].label))),
            "浅色模式使用的配色；切换后会重置浅色的强调色与前景色"),
          scheme === "dark" ? row("深色主题",h("div",{className:"dca-mode",style:{width:"100%"}},
            DARK_IDS.map(id => preview(s.darkTheme===id,()=>patch(applyDarkTheme(s,id)),DARK_THEMES[id].background,DARK_THEMES[id].foreground,DARK_THEMES[id].accent,DARK_THEMES[id].label))),
            "深色模式使用的配色；切换后会重置深色的强调色与前景色") : null,
          colorRow("强调色",editable.accent,v=>changeColor("accent",v)),
          colorRow("背景",editable.background,v=>changeColor("background",v)),
          colorRow("前景",editable.foreground,v=>changeColor("foreground",v)),
          row("界面字体",choice(fontValue("uiFont"),v=>changeFont("uiFont",v),fontOpts,"界面字体"))),
        h("div",{className:"dca-section"},"高级"),
        h("div",{className:"dca-card"},
          row("界面字号",numberRowWrap("uiSize","界面字号","调整软件界面的基础字号",11,20)),
          row("代码字体大小",numberRowWrap("codeSize","代码字体大小","调整聊天和差异视图中的代码字号",10,20)),
          row("内容宽度",h("div",{style:{display:"flex",alignItems:"center",gap:8}},
            h("input",{className:"dca-slider",type:"range",min:680,max:1400,step:20,value:s.contentWidth,"aria-label":"内容宽度",style:{"--dca-pct": Math.round(((s.contentWidth - 680) / (1400 - 680)) * 100) + "%"},onChange:e=>{
              // DSH owns this width: it writes --dsh-chat-user-width inline on every resize from
              // its own localStorage preference, and deletes that inline variable whenever the
              // preference is absent. Fighting that with CSS never worked, so the slider updates
              // DSH's own preference key and dispatches resize so its ResizeObserver republishes.
              const px = Number(e.target.value);
              applyContentWidth(px);
              patch({contentWidth:px},true);
            }}),
            h("span",{className:"dca-muted",style:{minWidth:"52px",textAlign:"right"}},s.contentWidth+" px")),"输入框与正文的最大宽度；拖拽正文两侧边缘可临时覆盖")),
        h("div",{className:"dca-card"},
          row("启动动画",h("button",{type:"button",className:"dca-button",disabled:suppressAnimation(s),onClick:playLaunch},"预览"),
            suppressAnimation(s) ? "已按「减少动态效果」暂停播放" : "星轨 · 随插件加载进度点亮，点击或按键退出预览"),
          row("减少动态效果",choice(s.reducedMotion,v=>patch({reducedMotion:v}),[["system","系统"],["on","开启"],["off","关闭"]],"减少动态效果"),"减少动画效果或匹配系统设置"),
          row("色盲友好 diff",switcher(s.colorblind,v=>patch({colorblind:v}),"色盲友好 diff"),"把增删行的红绿换成蓝橙（红绿色觉缺陷在男性中约占 8%，diff 是最需要分清红绿的地方）"),
          row("分别设置浅色和深色模式",switcher(s.separate,v=>patch({separate:v}),"分别设置浅色和深色模式"),"分别选择各自的颜色和字体")),
        h("div",{className:"dca-card"},
          row("界面字体样式",choice(s.fontStyle,v=>patch({fontStyle:v}),[["normal","常规"],["compact","紧凑"],["comfortable","舒适"]],"界面字体样式")),
          row("内容字体",choice(fontValue("contentFont"),v=>changeFont("contentFont",v),fontOpts,"内容字体")),
          row("内容字体样式",choice(s.contentStyle,v=>patch({contentStyle:v}),[["normal","常规"],["compact","紧凑"],["comfortable","舒适"]],"内容字体样式")),
          row("代码字体",choice(fontValue("codeFont"),v=>changeFont("codeFont",v),fontOpts,"代码字体")),
          row("代码字体样式",choice(s.codeStyle,v=>patch({codeStyle:v}),[["normal","常规"],["compact","紧凑"],["comfortable","舒适"]],"代码字体样式")),
          row("对比度",h("div",{style:{display:"flex",alignItems:"center",gap:8}},h(Slider,{value:s.contrast,onChange:v=>patch({contrast:v},true),label:"对比度"}),h("span",null,s.contrast)))) ,
        h("div",{className:"dca-card"},
          row("壁纸",h("div",{style:{display:"flex",alignItems:"center",gap:8}},
            h("label",{className:"dca-button",style:{cursor:"pointer"}},"选择图片",
              h("input",{type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{const f=e.target.files&&e.target.files[0];if(f)pickWallpaper(f);e.currentTarget.value="";}})),
            s.wallpaper ? h("button",{className:"dca-button",type:"button",onClick:()=>patch({wallpaper:""})},"移除壁纸") : null),
            "壁纸铺满整个界面，主界面半透明透出壁纸；自动取壁纸主色为主题色"),
          s.wallpaper ? row("壁纸遮罩",h("div",{style:{display:"flex",alignItems:"center",gap:8}},
            h(Slider,{value:s.wallpaperDim,onChange:v=>patch({wallpaperDim:v},true),label:"壁纸遮罩"}),
            h("span",{className:"dca-muted",style:{minWidth:"36px",textAlign:"right"}},String(s.wallpaperDim))),"数值越大壁纸越淡、界面越清晰") : null),
        h("div",{className:"dca-actions"},
          h("button",{className:"dca-button",type:"button",onClick:exportSettings},"导出设置"),
          h("button",{className:"dca-button",type:"button",onClick:importSettings},"导入设置"),
          h("button",{className:"dca-button",type:"button",onClick:()=>setState(DEFAULT)},"重置为默认设置")));
    }
    // ---- 壁纸取色（Material You / Monet 风格）：sRGB → CIELAB LCh ----
    function rgbToLch(r, g, b) {
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const R = lin(r), G = lin(g), B = lin(b);
      const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
      const Y = 0.2126729 * R + 0.7151522 * G + 0.0721750 * B;
      const Z = (0.0193339 * R + 0.1191920 * G + 0.9503041 * B) / 1.08883;
      const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
      const fx = f(X), fy = f(Y), fz = f(Z);
      const L = 116 * fy - 16, aa = 500 * (fx - fy), bb = 200 * (fy - fz);
      return [L, Math.hypot(aa, bb), (Math.atan2(bb, aa) * 180 / Math.PI + 360) % 360];
    }
    function lchToHex(L, C, h) {
      const hr = h * Math.PI / 180, aa = C * Math.cos(hr), bb = C * Math.sin(hr);
      const fy = (L + 16) / 116, fx = fy + aa / 500, fz = fy - bb / 200;
      const inv = t => { const t3 = t * t * t; return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787; };
      const X = inv(fx) * 0.95047, Y = inv(fy), Z = inv(fz) * 1.08883;
      const r = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
      const g = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
      const b = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
      const gam = v => { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
      return "#" + [gam(r), gam(g), gam(b)].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    }
    function computeWallpaperAccent(srcCanvas) {
      try {
        const sw = 96, sh = 96;
        const c2 = document.createElement("canvas"); c2.width = sw; c2.height = sh;
        const x2 = c2.getContext("2d", { willReadFrequently: true });
        x2.drawImage(srcCanvas, 0, 0, sw, sh);
        const d = x2.getImageData(0, 0, sw, sh).data;
        // —— Material You 风格取色 ——
        // 1) 逐像素转 CIELAB(LCh)：丢掉近黑/近白/近灰（L*<18 或 >90、C*<10）；
        // 2) 按色相 24 桶计分：权重 = (C*/18)^1.6 —— chroma 加权，偏好「有表情」的颜色，
        //    不会被大片低饱和天空带偏（Material 的 Score 也是 popularity×chroma）；
        // 3) 最高分桶的加权平均色相 = seed hue，chroma 取该桶加权平均；
        // 4) 仿 Material TonalSpot：浅色 primary 取 tone≈44（L*），深色 tone≈78；
        //    chroma 约 seed 的 0.9 倍并封顶 → 彩色但克制，不是荧光色；
        // 5) 最后 toneTo 校对比度（浅色对纸面、深色对暗底）。
        const bins = new Array(24).fill(0), csum = new Array(24).fill(0), hsum = new Array(24).fill(0);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const lch = rgbToLch(d[i], d[i + 1], d[i + 2]);
          const L = lch[0], C = lch[1], h = lch[2];
          if (L < 18 || L > 90 || C < 10) continue;
          const bin = Math.floor(h / 15) % 24;
          const w = Math.pow(C / 18, 1.6);
          bins[bin] += w; csum[bin] += C * w; hsum[bin] += h * w;
        }
        let best = 0;
        for (let k = 1; k < 24; k++) if (bins[k] > bins[best]) best = k;
        if (!(bins[best] > 0)) return null;
        const seedHue = hsum[best] / bins[best];
        const seedChroma = csum[best] / bins[best];
        const light = lchToHex(44, Math.min(46, Math.max(18, seedChroma * 0.92)), seedHue);
        const dark = lchToHex(78, Math.min(44, Math.max(16, seedChroma * 0.82)), seedHue);
        const th = THEMES[state.theme] || THEMES.warm;
        const dbg = state.dark.background || state.background || "#1B2028";
        const dfg = state.dark.foreground || "#DAD6D6";
        return { light: toneTo(light, th.foreground, th.content, 3.2), dark: toneTo(dark, dfg, dbg, 3.2) };
      } catch { return null; }
    }

    // 旧存档里已有壁纸但没有 wallpaperAccent（旧版取色失败/未实现）：加载时按壁纸补算一次。
    let wallpaperAccentBusy = "";
    function backfillWallpaperAccent() {
      if (!state.wallpaper || wallpaperAccentBusy === state.wallpaper || state.wallpaperAccentOff) return;
      if (state.wallpaperAccent && state.wallpaperAccentV === 2) return;
      wallpaperAccentBusy = state.wallpaper;
      const img = new Image();
      img.onload = () => {
        try {
          const acc = computeWallpaperAccent(img);
          if (acc) setState({ ...state, wallpaperAccent: acc, wallpaperAccentV: 2 });
        } catch {}
      };
      img.src = state.wallpaper;
    }
    // 设置页手动预览，不作为启动时的第二段动画。
    function suppressAnimation(s) {
      return s.reducedMotion === "on" || (s.reducedMotion === "system" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
    // 真实太阳系：[颜色, 直径, 轨道直径, 初始相位(弧度), 附加类]
    const SOLAR_PLANETS = [
      ["#a9a49c", 7, 83, 0.8, "mercury"],
      ["#e8c98a", 12, 119, 1.9, "venus"],
      ["#4b9be8", 13, 159, 3.7, "earth"],
      ["#d96b4a", 9, 199, 5.2, "mars"],
      ["#d8a06a", 25, 275, 2.6, "jupiter"],
      ["#e8d39a", 22, 336, 0.3, "saturn"],
      ["#8ad4d8", 14, 402, 4.4, "uranus"],
      ["#5b85e8", 14, 465, 5.8, "neptune"]
    ];
    // 开普勒公转：最内层约 6 秒一圈，越远越慢；内圈明显运行、外圈沉稳。
    // 外观页预览用的加载状态（不显示插件名）
    function buildPreviewStatus(card) {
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
      box.append(row, track);
      return box;
    }
    function updatePreviewStatus(solar, p) {
      const card = solar && solar.parentElement;
      if (!card) return;
      const status = card.querySelector(".dca-status");
      if (!status) return;
      p = Math.max(0, Math.min(1, Number.isFinite(p) ? p : 0));
      let total = 0;
      try { total = (window.__DSH_BOOT__ && window.__DSH_BOOT__.entries && window.__DSH_BOOT__.entries.length) || 0; } catch (e) {}
      const cache = status.__dca || (status.__dca = { p: -1, total: -1, count: "" });
      if (Math.abs(p - cache.p) < 0.004 && total === cache.total) return;
      cache.p = p;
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
    function startSolarOrbits(solar) {
      const plane = solar?.querySelector(".dca-plane");
      if (!plane || suppressAnimation(state)) return () => {};
      const items = [...plane.querySelectorAll(".dca-planet")].map((el) => {
        const size = Number(el.dataset.size), angle = Number(el.dataset.angle);
        const a0 = angle, x0 = Math.cos(a0) * size * 0.5, y0 = Math.sin(a0) * size * 0.29;
        const light = Math.round(Math.atan2(-y0, -x0) * 180 / Math.PI + 135);
        el.style.setProperty("--light", light + "deg");
        return { el, size, angle, w: (Math.PI * 2 / 6) * Math.pow(83 / size, 1.5), light };
      });
      const base = performance.now();
      let raf = 0, lastStatus = -1000;
      const tick = (now) => {
        if (!solar.isConnected) return;
        const t = (now - base) / 1000;
        if (now - lastStatus >= 200) { lastStatus = now; updatePreviewStatus(solar, t / 2.4); }
        for (const it of items) {
          const a = it.angle + t * it.w;
          const x = Math.cos(a) * it.size * 0.5, y = Math.sin(a) * it.size * 0.29;
          it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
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
    function buildSolar(card) {
      if (!card || card.querySelector(".dca-solar")) return;
      const solar = document.createElement("div"); solar.className = "dca-solar"; solar.setAttribute("aria-hidden", "true");
      const plane = document.createElement("div"); plane.className = "dca-plane";
      const sun = document.createElement("div"); sun.className = "dca-sun";
      sun.style.borderRadius = "50%";
      sun.style.cornerShape = "round";
      const belt = document.createElement("div"); belt.className = "dca-belt";
      plane.appendChild(belt);
      for (const [color, p, size, angle, cls] of SOLAR_PLANETS) {
        const orbit = document.createElement("div"); orbit.className = "dca-orbit";
        orbit.style.setProperty("--size", size + "px");
        orbit.style.borderRadius = "50%";
        orbit.style.cornerShape = "round";
        plane.appendChild(orbit);
        const planet = document.createElement("div"); planet.className = "dca-planet " + cls;
        planet.style.setProperty("--p", p + "px");
        planet.style.setProperty("--color", color);
        planet.dataset.size = size; planet.dataset.angle = angle;

        planet.style.borderRadius = "50%";
        planet.style.cornerShape = "round";
        planet.style.width = p + "px"; planet.style.height = p + "px";
        planet.style.backgroundColor = color;
        const a0 = angle, px0 = Math.cos(a0) * size / 2, py0 = Math.sin(a0) * size * 0.29;
        planet.style.transform = `translate(${px0.toFixed(1)}px, ${py0.toFixed(1)}px)`;
        planet.style.zIndex = (-0.2588 * px0 + 0.9659 * py0) > 0 ? "3" : "1";
        const surface = document.createElement("div"); surface.className = "dca-surface"; surface.setAttribute("aria-hidden", "true"); planet.appendChild(surface);
        plane.appendChild(planet);
      }
      plane.append(sun);
      solar.append(plane);
      const spinner = card.querySelector("[data-dca-preview-spinner],[data-dsh-boot-spinner]");
      const status = buildPreviewStatus(card);
      card.insertBefore(solar, spinner);
      if (status) card.insertBefore(status, solar);
      const stopOrbits = startSolarOrbits(solar);
      updatePreviewStatus(solar);
      return stopOrbits;
    }
    let stopLaunch = null;
    function playLaunch() {
      stopLaunch?.();
      if (!document.body || document.hidden || suppressAnimation(state)) return;
      const scheme = effectiveScheme(state), p = activePalette(state, scheme);
      const paper = scheme === "light" ? themeOf(state).content : p.background;
      const accent = toneTo(p.accent, p.foreground, paper, 4.5);
      const layer = document.createElement("div");
      layer.id = "dca-launch";
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;
      layer.style.setProperty("--launch-paper", paper);
      layer.style.setProperty("--launch-veil", hexA(paper, .82));
      layer.style.setProperty("--launch-ink", p.foreground);
      layer.style.setProperty("--launch-color", accent);
      const card = document.createElement("div");
      const title = document.createElement("div"), spinner = document.createElement("div"), hint = document.createElement("div");
      title.textContent = "HARNESS";
      spinner.setAttribute("data-dca-preview-spinner", "");
      hint.textContent = "Loading plugins…";
      card.append(title, spinner, hint);
      const stopOrbits = buildSolar(card);
      layer.appendChild(card);
      const controller = new AbortController();
      const stop = () => {
        controller.abort();
        clearTimeout(timer);
        stopOrbits?.();
        layer.remove();
        stopLaunch = null;
      };
      // 预览进度由 updatePreviewStatus 按时间驱动（顶部状态区），不再画外圈进度弧。
      const timer = setTimeout(stop, 5150); // 样式未加载或动画被禁用时也不残留
      stopLaunch = stop;
      const options = {capture:true, passive:true, signal:controller.signal};
      for (const event of ["pointerdown", "keydown", "wheel", "pagehide"]) window.addEventListener(event, stop, options);
      document.addEventListener("visibilitychange", stop, options);
      layer.addEventListener("animationend", e => { if (e.target === layer) stop(); });
      document.body.appendChild(layer);
    }
    function apply(ctx) {
      injectCss();
      // 启动即拉取一次系统字体，用户打开设置页时列表已经就绪。
      loadHostFonts();
      const markNav = () => { for (const button of document.querySelectorAll('[data-shortcut-modal="settings"] nav button')) if (button.textContent.trim() === "外观" && button.dataset.dcaAppearanceNav !== "true") button.dataset.dcaAppearanceNav = "true"; };
      // 非聊天视图（轨迹 / 记忆系统 等 conversation.view）时隐藏输入区：这些视图与聊天共用
      // 同一套会话骨架（composer seat 一直在），靠聊天视图独有的 [data-chat-flow] 判断是不是对话。
      const markView = () => {
        // 空白的新会话还没有消息：DSH 根本不渲染 conversation.view（也没有 [data-conversation-tabs]）→
        // 仍当作对话视图（否则把新会话的输入框也藏了）。有 tab 时按有没有 [data-chat-flow] 判断。
        const tabs = document.querySelector("[data-conversation-tabs]");
        const isChat = !tabs || !!document.querySelector("[data-chat-flow]");
        if (isChat) document.body.dataset.dcaViewChat = "1";
        else delete document.body.dataset.dcaViewChat;
      };
      // 左侧栏分隔线的「边界感应」：指针进入 sidebarCol 右缘 ±6px 的感应带、或正在拖宽时，
      // 给 body 挂 data-dca-sidebar-edge="1"（CSS 只在此时显示渐隐细线）。
      let edgeRaf = 0, edgeX = 0, edgeY = 0;
      const markSidebarEdge = () => {
        const col = document.querySelector('[class*="mP3x-q_sidebarCol"]');
        if (!col) { delete document.body.dataset.dcaSidebarEdge; return; }
        const r = col.getBoundingClientRect();
        const dragging = !!document.querySelector('[class*="mP3x-q_frame"][data-dragging]');
        const near = edgeX >= r.right - 6 && edgeX <= r.right + 6 && edgeY >= r.top && edgeY <= r.bottom;
        if (dragging || near) document.body.dataset.dcaSidebarEdge = "1";
        else delete document.body.dataset.dcaSidebarEdge;
      };
      const onEdgeMove = (e) => {
        edgeX = e.clientX; edgeY = e.clientY;
        if (!edgeRaf) edgeRaf = requestAnimationFrame(() => { edgeRaf = 0; markSidebarEdge(); });
      };
      const onEdgeLeave = () => { delete document.body.dataset.dcaSidebarEdge; };
      document.addEventListener("pointermove", onEdgeMove, true);
      document.addEventListener("pointerleave", onEdgeLeave, true);
      ctx.effect(() => () => { document.removeEventListener("pointermove", onEdgeMove, true); document.removeEventListener("pointerleave", onEdgeLeave, true); cancelAnimationFrame(edgeRaf); }, "dsh-eye-comfort: sidebar divider edge");
      let navQueued = false;
      const navObserver = new MutationObserver(() => { if (!navQueued) { navQueued = true; setTimeout(() => { navQueued = false; markNav(); markView(); }, 100); } });
      navObserver.observe(document.body, {childList:true, subtree:true});
      markNav();
      markView();
      ctx.effect(() => () => navObserver.disconnect(), "dsh-eye-comfort: settings icon");
      let removeTheme = null;
      ctx.inject(["theme"], scope => {
        function sync() {
          removeTheme?.();
          // 定时模式下不能把 "schedule" 交给宿主（它只认 system/light/dark），
          // 直接传解析后的深浅色。
          try { scope.theme.setTheme(state.mode === "schedule" ? effectiveScheme(state) : state.mode); } catch {}
          removeTheme = scope.theme.overrideTokens("dsh-eye-comfort", themeTokens(state));
          const reduced = suppressAnimation(state);
          if (reduced) stopLaunch?.();
          // 只缓存启动需要的颜色和动态偏好，不在启动阶段重新解析大幅壁纸。
          const scheme = effectiveScheme(state), p = activePalette(state, scheme);
          const paper = scheme === "light" ? themeOf(state).content : p.background;
          try { localStorage.setItem("dca-boot-v1", JSON.stringify([p.accent, state.reducedMotion, paper, p.foreground])); } catch {}
          applyExtras(state, reduced);
          backfillWallpaperAccent();
        }
        // 「跟随系统」时的重算信号：不能只监听 prefers-color-scheme。
        // DSH 把主题写进 body 的 data-ds-dark-theme，系统深浅色变化会先反映到这个属性上；
        // 而媒体查询会被 Electron 的 nativeTheme.themeSource 改写，两者会不一致。
        // 因此同时监听属性变化（MutationObserver）与媒体查询（保留作为兜底）。
        const media = matchMedia("(prefers-color-scheme: dark)");
        const motionMedia = matchMedia("(prefers-reduced-motion: reduce)");
        let pending = false;
        const schemeObserver = new MutationObserver(() => {
          if (pending || state.mode !== "system") return;
          pending = true;
          requestAnimationFrame(() => { pending = false; sync(); });
        });
        if (document.body) schemeObserver.observe(document.body, { attributes: true, attributeFilter: ["data-ds-dark-theme"] });
        sync();
        // 启动屏由宿主自行移除；插件挂载时不再启动第二层动画。
        scope.effect(() => () => stopLaunch?.(), "dsh-eye-comfort: launch preview");
        const syncEnvironment = () => { if (state.mode === "system" || state.reducedMotion === "system") sync(); };
        media.addEventListener("change", syncEnvironment);
        motionMedia.addEventListener("change", syncEnvironment);
        listeners.add(sync);
        // 定时切换的心跳：每 30 秒看一次表，只有"该切了"才重算，不做无谓重绘。
        // 不用精确闹钟——深浅色晚 30 秒切换，人感觉不到。
        let lastScheme = effectiveScheme(state);
        const ticker = setInterval(() => {
          if (state.mode !== "schedule") { lastScheme = effectiveScheme(state); return; }
          const want = effectiveScheme(state);
          if (want !== lastScheme) { lastScheme = want; sync(); }
        }, 30000);
        scope.effect(() => () => { clearInterval(ticker); listeners.delete(sync); schemeObserver.disconnect(); media.removeEventListener("change", syncEnvironment); motionMedia.removeEventListener("change", syncEnvironment); removeTheme?.(); document.getElementById("dca-theme-extras")?.remove(); }, "dsh-eye-comfort: theme controls");
      });
      // ---- Windows 标题栏左侧「⌄ 菜单」按钮：把原生「应用」「编辑」收进一个可展开的下拉 ----
      // 原生两个菜单由 desktop preload 以 open shadow DOM 渲染（[data-windows-menu]），点击时通过
      // ipcRenderer.invoke 弹出真正的原生菜单。页面拿不到该 IPC，但可以对 shadow 里的按钮派发
      // click（DOM 事件跨隔离世界仍会触发其监听器）来弹出原生菜单；点击前把隐藏的宿主临时移到
      // 触发按钮下方，让原生弹窗贴着点击处出现。
      const openNativeCaptionMenu = (name, trigger) => {
        const host = document.querySelector("[data-windows-menu]");
        const shadow = host && host.shadowRoot;
        if (!host || !shadow) return;
        const buttons = shadow.querySelectorAll("button");
        const target = name === "edit" ? buttons[1] : buttons[0];
        if (!target) return;
        try {
          const rect = trigger.getBoundingClientRect();
          host.style.left = Math.round(rect.left) + "px";
          host.style.top = "0px";
        } catch {}
        target.click();
      };
      const installTitlebarMenu = () => {
        if (typeof document === "undefined" || !document.body) return undefined;
        if (!document.documentElement.hasAttribute("data-windows-titlebar")) return undefined;
        if (document.getElementById("dca-titlebar-menu")) return undefined;
        const box = document.createElement("div");
        box.id = "dca-titlebar-menu";
        box.className = "dca-tbm";
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "dca-tbm-trigger";
        trigger.setAttribute("aria-haspopup", "menu");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-label", "菜单");
        trigger.title = "菜单";
        trigger.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none">'
          + '<path d="M4 6.2 8 10.2 12 6.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const list = document.createElement("div");
        list.className = "dca-tbm-list";
        list.setAttribute("role", "menu");
        list.hidden = true;
        const close = () => { list.hidden = true; trigger.setAttribute("aria-expanded", "false"); };
        const setOpen = (open) => { list.hidden = !open; trigger.setAttribute("aria-expanded", open ? "true" : "false"); };
        const item = (label, name) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "dca-tbm-item"; b.setAttribute("role", "menuitem"); b.textContent = label;
          b.addEventListener("click", () => { close(); openNativeCaptionMenu(name, trigger); });
          return b;
        };
        list.append(item("应用", "application"), item("编辑", "edit"));
        box.append(trigger, list);
        document.body.append(box);
        trigger.addEventListener("mousedown", (e) => e.preventDefault());
        trigger.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setOpen(list.hidden); });
        const onPointer = (e) => { if (!box.contains(e.target)) close(); };
        const onKey = (e) => { if (e.key === "Escape" && !list.hidden) { close(); trigger.focus(); } };
        document.addEventListener("pointerdown", onPointer, true);
        document.addEventListener("keydown", onKey, true);
        return () => {
          document.removeEventListener("pointerdown", onPointer, true);
          document.removeEventListener("keydown", onKey, true);
          box.remove();
        };
      };
      let disposeTitlebarMenu = installTitlebarMenu();
      ctx.effect(() => () => { try { disposeTitlebarMenu && disposeTitlebarMenu(); } catch {} }, "dsh-eye-comfort: titlebar menu");
      // 极端时序下 data-windows-titlebar 可能晚于插件出现：等它出现再安装。
      if (disposeTitlebarMenu === undefined && typeof document !== "undefined" && !document.documentElement.hasAttribute("data-windows-titlebar")) {
        const menuWait = new MutationObserver(() => {
          if (!document.documentElement.hasAttribute("data-windows-titlebar")) return;
          menuWait.disconnect();
          disposeTitlebarMenu = installTitlebarMenu();
        });
        menuWait.observe(document.documentElement, { attributes: true, attributeFilter: ["data-windows-titlebar"] });
        ctx.effect(() => () => menuWait.disconnect(), "dsh-eye-comfort: titlebar menu wait");
      }
      // ---- HARNESS 徽标炫彩：SVG 的 fill 只能引用 SVG 渐变，注入一个隐藏 <svg><defs> 提供彩虹渐变，
      // 由词标里的 rect 通过 fill:url(#dca-harness-rainbow) 引用；只保留静态彩虹渐变，不做流动动画。
      const ensureHarnessGradient = () => {
        if (typeof document === "undefined" || !document.body) return;
        const ID = "dca-harness-rainbow";
        if (document.getElementById("dca-harness-gradient-defs")) return;
        const NS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("id", "dca-harness-gradient-defs");
        svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
        svg.setAttribute("aria-hidden", "true");
        svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
        const defs = document.createElementNS(NS, "defs");
        const grad = document.createElementNS(NS, "linearGradient");
        grad.setAttribute("id", ID);
        /* userSpaceOnUse：坐标用品牌词标 viewBox 的用户单位（徽标 rect 约 x 129–181、y 0–24），
           这样整行 HARNESS 字母共享同一道连续彩虹，而不是每个字母各一圈。 */
        grad.setAttribute("gradientUnits", "userSpaceOnUse");
        grad.setAttribute("spreadMethod", "repeat");
        grad.setAttribute("x1", "129"); grad.setAttribute("y1", "0");
        grad.setAttribute("x2", "181"); grad.setAttribute("y2", "0");
        const stops = [["0%", "#ff3d81"], ["20%", "#ff8a00"], ["40%", "#3ddc97"], ["60%", "#2f9bff"], ["80%", "#8a5cff"], ["100%", "#ff3d81"]];
        for (const [offset, color] of stops) {
          const st = document.createElementNS(NS, "stop");
          st.setAttribute("offset", offset); st.setAttribute("stop-color", color);
          grad.appendChild(st);
        }
        // 静态彩虹：不做跑马灯动画（几乎看不出来，却让 GPU 进程持续重绘）；只保留彩虹渐变本身。
        defs.appendChild(grad); svg.appendChild(defs); document.body.appendChild(svg);
      };
      ensureHarnessGradient();
      ctx.effect(() => () => { try { document.getElementById("dca-harness-gradient-defs")?.remove(); } catch {} }, "dsh-eye-comfort: harness gradient");
      // ---- 自动隐藏滚动条：平时隐身，滚动或指针靠近滚动条时缓慢淡入，停止后缓慢淡出 ----
      // WebKit 的滚动条伪元素（::-webkit-scrollbar-thumb）本身不支持 transition，
      // 所以在根节点维护一个 0..1 的 --dca-scroll-alpha，用 requestAnimationFrame 逐帧插值，
      // 再由 thumb 的 color-mix 按该 alpha 淡入/淡出。宽度保持 8px 不变，显隐不引起内容重排。
      const ensureAutoHideScrollbars = () => {
        if (typeof document === "undefined" || !document.body) return () => {};
        if (document.getElementById("dca-scroll-autohide")) return () => {};
        const reduceMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
        const style = document.createElement("style");
        style.id = "dca-scroll-autohide";
        style.textContent = `
          :root { --dca-scroll-alpha: 0; }
          ::-webkit-scrollbar-thumb {
            background: color-mix(in srgb, var(--dsw-alias-scrollbar-bg-l2, #b9b9b9) calc(var(--dca-scroll-alpha, 0) * 100%), transparent) !important;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: color-mix(in srgb, var(--dsw-alias-scrollbar-hover-l2, #9a9a9a) calc(var(--dca-scroll-alpha, 0) * 100%), transparent) !important;
          }
        `;
        document.head.appendChild(style);
        const root = document.documentElement;
        const FADE_MS = reduceMotion ? 0 : 300;
        let alpha = 0, goal = 0, animId = 0, lastTs = 0;
        const writeVar = () => root.style.setProperty("--dca-scroll-alpha", alpha.toFixed(3));
        const tick = (ts) => {
          const dt = lastTs ? Math.min(80, ts - lastTs) : 16;
          lastTs = ts;
          if (FADE_MS <= 0) alpha = goal;
          else {
            const step = dt / FADE_MS;
            alpha = alpha < goal ? Math.min(goal, alpha + step) : Math.max(goal, alpha - step);
          }
          writeVar();
          if (Math.abs(alpha - goal) < 0.001) { alpha = goal; writeVar(); animId = 0; lastTs = 0; return; }
          animId = requestAnimationFrame(tick);
        };
        const animateTo = (value) => {
          goal = value;
          if (FADE_MS <= 0) { alpha = value; writeVar(); return; }
          if (!animId) { lastTs = 0; animId = requestAnimationFrame(tick); }
        };
        let scrollHide = 0;   // 滚动结束后继续保持可见的计时
        let hotHide = 0;      // 指针离开滚动条区域后保持可见的计时
        let nearEdge = false; // 指针是否停在可滚动容器的滚动条边（竖：右缘；横：下缘）
        const sync = () => animateTo((nearEdge || scrollHide || hotHide) ? 1 : 0);
        // 会话恢复会主动滚到底部，不能让它启动 900ms 的滚动条显示计时。
        let starting = true;
        const inStartup = () => {
          if (starting) starting = !!document.querySelector("[data-dsh-boot-spinner], [data-dca-tail]");
          return starting;
        };
        const onScroll = () => {
          if (inStartup()) return;
          if (scrollHide) clearTimeout(scrollHide);
          scrollHide = setTimeout(() => { scrollHide = 0; sync(); }, 900);
          sync();
        };
        document.addEventListener("scroll", onScroll, true);
        const isScrollableY = (el) => {
          if (!(el instanceof HTMLElement)) return false;
          const oy = getComputedStyle(el).overflowY;
          return (oy === "auto" || oy === "scroll" || oy === "overlay") && el.scrollHeight > el.clientHeight + 1;
        };
        const isScrollableX = (el) => {
          if (!(el instanceof HTMLElement)) return false;
          const ox = getComputedStyle(el).overflowX;
          return (ox === "auto" || ox === "scroll" || ox === "overlay") && el.scrollWidth > el.clientWidth + 1;
        };
        const setNearEdge = (value) => {
          if (value === nearEdge) return;
          nearEdge = value;
          if (hotHide) { clearTimeout(hotHide); hotHide = 0; }
          if (!value && !scrollHide) hotHide = setTimeout(() => { hotHide = 0; sync(); }, 220);
          sync();
        };
        let raf = 0, lastX = 0, lastY = 0;
        const pick = () => {
          raf = 0;
          if (inStartup()) return;
          let el = document.elementFromPoint(lastX, lastY);
          let target = null;
          while (el && el !== document.documentElement) {
            const r = el.getBoundingClientRect();
            if (isScrollableY(el) && lastX >= r.right - 18) { target = el; break; }
            if (isScrollableX(el) && lastY >= r.bottom - 18) { target = el; break; }
            el = el.parentElement;
          }
          setNearEdge(target !== null);
        };
        const onMove = (e) => {
          lastX = e.clientX; lastY = e.clientY;
          if (!raf) raf = requestAnimationFrame(pick);
        };
        document.addEventListener("pointermove", onMove, true);
        const onBlur = () => {
          if (hotHide) { clearTimeout(hotHide); hotHide = 0; }
          nearEdge = false;
          sync();
        };
        window.addEventListener("blur", onBlur);
        return () => {
          document.removeEventListener("scroll", onScroll, true);
          document.removeEventListener("pointermove", onMove, true);
          window.removeEventListener("blur", onBlur);
          if (scrollHide) clearTimeout(scrollHide);
          if (hotHide) clearTimeout(hotHide);
          if (raf) cancelAnimationFrame(raf);
          if (animId) cancelAnimationFrame(animId);
          style.remove();
          root.style.removeProperty("--dca-scroll-alpha");
        };
      };
      const disposeScrollbars = ensureAutoHideScrollbars();
      ctx.effect(() => () => { try { disposeScrollbars && disposeScrollbars(); } catch {} }, "dsh-eye-comfort: auto-hide scrollbars");
      ctx.slots.inject("settings.section", () => ctx.slots.register({name:"settings.section",id:"codex-appearance",order:5,label:"外观"},SettingsPage));
    }
    return {apply, inject:["slots"]};
  }
});
