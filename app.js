"use strict";
/* 啾吉股海人生 v3：波段場（6個月日K）/ 當沖場（一整天5分K）/ 對決模式
   原創設計：玩法概念參考市面K線訓練遊戲，程式、美術與文案皆為原創。
   正式營運時帳號、排行榜、付費驗證改由後端處理，見 BACKEND_PLAN.md */
const SAVE_KEY = "taro-stock-tycoon-save-v3";

const AVATARS = ["🐂", "🐻", "🦊", "🐯", "🦉", "🐢", "🚀", "🍠"];
const TIERS = [
  { min: 0, name: "青銅交易員" },
  { min: 300, name: "白銀交易員" },
  { min: 800, name: "黃金交易員" },
  { min: 1600, name: "白金操盤手" },
  { min: 3000, name: "鑽石操盤手" },
  { min: 5500, name: "大師操盤手" },
  { min: 9000, name: "傳奇操盤手" }
];

const STOCKS = [
  { id: "YUAN", name: "啾吉半導體", sector: "AI 晶片", base: 1120, vol: 0.026, drift: 0.0006, tag: "高波動", tagClass: "hot" },
  { id: "CLOUD", name: "雲端軟體", sector: "軟體服務", base: 486, vol: 0.019, drift: 0.0004, tag: "趨勢型", tagClass: "" },
  { id: "BIO", name: "生技醫療", sector: "生技", base: 238, vol: 0.034, drift: 0.0002, tag: "超高波動", tagClass: "hot" },
  { id: "SUN", name: "太陽綠能", sector: "綠能", base: 96, vol: 0.023, drift: 0.0003, tag: "政策敏感", tagClass: "" },
  { id: "TEA", name: "珍奶科技", sector: "食品科技", base: 158, vol: 0.013, drift: 0.0004, tag: "穩健", tagClass: "calm" },
  { id: "SHIP", name: "航運物流", sector: "航運", base: 74, vol: 0.027, drift: 0.0, tag: "景氣循環", tagClass: "" },
  { id: "NIGHT", name: "夜市零售", sector: "零售", base: 63, vol: 0.015, drift: 0.0002, tag: "穩健", tagClass: "calm" },
  { id: "BANK", name: "安心金融", sector: "金融", base: 42, vol: 0.009, drift: 0.0003, tag: "低波動", tagClass: "calm" }
];

/* ---------- 隨機股票產生器（每位玩家專屬市場） ---------- */
const NAME_A = ["星", "雲", "海", "山", "風", "月", "光", "智", "宏", "捷", "安", "樂", "青", "藍", "金", "玉", "晨", "曜", "瀚", "澄", "嶼", "棠", "楓", "穗", "澈", "璟", "晟", "沐", "遙", "桐"];
const NAME_B = ["雲", "峰", "川", "嶺", "洲", "港", "原", "澤", "庭", "坊", "閣", "橋", "塔", "泉", "島", "森", "野", "灣", "堂", "湖"];
const SECTOR_POOL = [
  { sector: "AI 晶片", suffix: "半導體" }, { sector: "軟體服務", suffix: "軟體" },
  { sector: "生技", suffix: "生技" }, { sector: "綠能", suffix: "綠能" },
  { sector: "食品科技", suffix: "食品" }, { sector: "航運", suffix: "航運" },
  { sector: "零售", suffix: "零售" }, { sector: "金融", suffix: "金融" },
  { sector: "機器人", suffix: "機器人" }, { sector: "雲端服務", suffix: "雲端" },
  { sector: "醫療器材", suffix: "醫材" }, { sector: "電動車", suffix: "電車" },
  { sector: "遊戲娛樂", suffix: "遊戲" }, { sector: "餐飲", suffix: "餐飲" }
];

// K線型態庫：每檔股票帶一種型態，決定波段走勢階段與當沖日型傾向
const PATTERNS = [
  { name: "主升段", phases: [[0.3, 0.001, 0.9], [0.8, 0.0042, 1.1], [1, -0.0008, 1.2]], day: { trendUp: 3, gapGo: 2 } },
  { name: "主跌段", phases: [[0.3, -0.001, 0.9], [0.8, -0.0042, 1.1], [1, 0.0008, 1.2]], day: { trendDown: 3, invV: 2 } },
  { name: "拉高出貨", phases: [[0.55, 0.0038, 1.0], [1, -0.0045, 1.4]], day: { invV: 3, trendDown: 2 } },
  { name: "底部翻揚", phases: [[0.4, -0.0022, 1.0], [0.6, 0.0002, 0.7], [1, 0.0038, 1.1]], day: { vReversal: 3, trendUp: 2 } },
  { name: "箱型震盪", phases: [[1, 0, 0.9, 1.0, 0.06]], day: { range: 4, choppy: 2 } },
  { name: "三角收斂突破", phases: [[0.7, 0.0002, 0.55, 1.0, 0.03], [1, 0.0045, 1.5]], day: { gapGo: 3, trendUp: 2 } },
  { name: "假突破", phases: [[0.45, 0.0005, 0.8], [0.6, 0.004, 1.3], [1, -0.0038, 1.3]], day: { invV: 3, choppy: 2 } },
  { name: "V轉反彈", phases: [[0.35, -0.0045, 1.3], [0.7, 0.0045, 1.3], [1, 0.0005, 0.9]], day: { vReversal: 4 } },
  { name: "倒V反轉", phases: [[0.35, 0.0045, 1.3], [0.7, -0.0045, 1.3], [1, -0.0005, 0.9]], day: { invV: 4 } },
  { name: "緩漲慢牛", phases: [[1, 0.0016, 0.75]], day: { trendUp: 3, range: 1 } },
  { name: "緩跌陰跌", phases: [[1, -0.0016, 0.75]], day: { trendDown: 3, range: 1 } },
  { name: "暴漲暴跌", phases: [[0.25, 0.004, 1.8], [0.5, -0.004, 1.8], [0.75, 0.004, 1.8], [1, -0.003, 1.8]], day: { choppy: 4, vReversal: 2, invV: 2 } },
  { name: "跳空缺口", phases: [[1, 0.0018, 1.2]], gap: 2.2, day: { gapGo: 4 } },
  { name: "連續漲停", phases: [[0.5, 0.001, 0.9], [0.75, 0.007, 1.2], [1, -0.001, 1.1]], day: { gapGo: 3, trendUp: 2 } },
  { name: "洗盤震盪", phases: [[1, 0.0003, 1.6, 1.05, 0.045]], day: { choppy: 4, range: 2 } },
  { name: "頭肩頂", phases: [[0.3, 0.003, 1.0], [0.45, -0.0015, 0.9], [0.65, 0.0028, 1.0], [0.8, -0.0012, 0.9], [1, -0.004, 1.3]], day: { invV: 3, trendDown: 2 } },
  { name: "雙底", phases: [[0.3, -0.003, 1.1], [0.5, 0.002, 0.9], [0.7, -0.0022, 0.9], [1, 0.0038, 1.1]], day: { vReversal: 3, trendUp: 2 } },
  { name: "雙頭", phases: [[0.3, 0.003, 1.1], [0.5, -0.002, 0.9], [0.7, 0.0022, 0.9], [1, -0.0038, 1.1]], day: { invV: 3, trendDown: 2 } },
  { name: "平台突破", phases: [[0.6, 0.0001, 0.6, 1.0, 0.04], [1, 0.0042, 1.3]], day: { gapGo: 3, trendUp: 2 } },
  { name: "急殺反彈", phases: [[0.2, 0.0005, 0.9], [0.32, -0.008, 1.6], [0.6, 0.0035, 1.2], [1, 0.0005, 0.9]], day: { vReversal: 4 } },
  { name: "高檔盤整", phases: [[0.3, 0.0035, 1.1], [1, 0.0001, 0.7, 1.35, 0.05]], day: { range: 3, invV: 1 } },
  { name: "低檔盤整", phases: [[0.3, -0.0035, 1.1], [1, -0.0001, 0.7, 0.72, 0.05]], day: { range: 3, vReversal: 1 } },
  { name: "階梯上漲", phases: [[0.25, 0.003, 0.8], [0.4, 0, 0.6, 1.1, 0.04], [0.65, 0.003, 0.8], [0.8, 0, 0.6, 1.25, 0.04], [1, 0.003, 0.8]], day: { trendUp: 3 } },
  { name: "階梯下跌", phases: [[0.25, -0.003, 0.8], [0.4, 0, 0.6, 0.92, 0.04], [0.65, -0.003, 0.8], [0.8, 0, 0.6, 0.8, 0.04], [1, -0.003, 0.8]], day: { trendDown: 3 } }
];
function patternOf(stock) {
  return PATTERNS[stock.pattern ?? 0] || PATTERNS[0];
}
function patternPhase(stock, t) {
  const pat = patternOf(stock);
  for (const ph of pat.phases) {
    if (t <= ph[0]) return { drift: ph[1], vol: ph[2], anchorMult: ph[3] ?? null, anchorK: ph[4] ?? 0 };
  }
  const last = pat.phases[pat.phases.length - 1];
  return { drift: last[1], vol: last[2], anchorMult: last[3] ?? null, anchorK: last[4] ?? 0 };
}

function generateStock(rng, usedNames, usedIds) {
  const sec = SECTOR_POOL[Math.floor(rng() * SECTOR_POOL.length)];
  let name = "";
  for (let t = 0; t < 60; t++) {
    name = NAME_A[Math.floor(rng() * NAME_A.length)] + NAME_B[Math.floor(rng() * NAME_B.length)] + sec.suffix;
    if (!usedNames.has(name)) break;
  }
  usedNames.add(name);
  let id = "";
  for (let t = 0; t < 60; t++) {
    const len = rng() < 0.5 ? 3 : 4;
    id = "";
    for (let i = 0; i < len; i++) id += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(rng() * 26)];
    if (!usedIds.has(id)) break;
  }
  usedIds.add(id);
  const base = Math.max(12, Math.round(Math.exp(Math.log(18) + rng() * (Math.log(2400) - Math.log(18))) * 2) / 2);
  const vol = 0.008 + Math.pow(rng(), 1.4) * 0.045;
  const drift = (rng() - 0.42) * 0.0022;
  const bullBias = rng();
  let tag, tagClass;
  if (vol >= 0.036) { tag = "超高波動"; tagClass = "hot"; }
  else if (vol >= 0.026) { tag = "高波動"; tagClass = "hot"; }
  else if (drift >= 0.0008) { tag = "成長型"; tagClass = ""; }
  else if (vol <= 0.014) { tag = "低波動"; tagClass = "calm"; }
  else if (vol <= 0.02) { tag = "穩健"; tagClass = "calm"; }
  else { tag = "景氣循環"; tagClass = ""; }
  const pattern = Math.floor(rng() * PATTERNS.length);
  const trendStrength = Math.round((0.6 + rng() * 0.9) * 100) / 100;
  return { id, name, sector: sec.sector, base, vol: Math.round(vol * 10000) / 10000, drift: Math.round(drift * 100000) / 100000, bullBias: Math.round(bullBias * 100) / 100, pattern, trendStrength, tag, tagClass };
}
function generateMarket(seed) {
  const rng = mulberry32(seed >>> 0);
  const usedNames = new Set(), usedIds = new Set();
  const out = [];
  for (let i = 0; i < 240; i++) out.push(generateStock(rng, usedNames, usedIds));
  return out;
}
function currentStocks() {
  return (typeof save !== "undefined" && save && Array.isArray(save.market) && save.market.length) ? save.market : STOCKS;
}
function ensureMarket() {
  if (save.market && save.market.length && save.market.length < 240 && save.marketSeed) {
    save.market = generateMarket(save.marketSeed);
    persist();
  }
  if (!save.market || !save.market.length) {
    save.marketSeed = (Math.floor(Math.random() * 2147483647) ^ hashSeed((save.profile && save.profile.name) || "guest")) >>> 0;
    save.market = generateMarket(save.marketSeed);
    persist();
  }
  if (!save.market.some(s => s.id === lobbyStockId)) lobbyStockId = save.market[0].id;
}

const OPPONENTS = {
  rookie: { name: "新手阿哲", avatar: "🐢", style: "random", aggression: 0.25, interval: 6, desc: "隨機進出，容易追高殺低" },
  pro: { name: "趨勢獵手 Lina", avatar: "🦊", style: "trend", aggression: 0.55, interval: 3, desc: "均線趨勢跟隨，紀律停損" },
  legend: { name: "傳奇操盤手 K", avatar: "🦉", style: "hybrid", aggression: 0.8, interval: 2, desc: "趨勢加逆勢，進出果斷" }
};

const SHOP_ITEMS = [
  { id: "vip", name: "VIP 月卡（30 天）", priceTwd: 149, coins: 500, desc: "手續費再 5 折、每日登入領 10 啾吉幣、VIP 標示" },
  { id: "pass", name: "對決通行證", priceTwd: 299, coins: 800, desc: "經驗值 2 倍、任務獎勵加倍" },
  { id: "analysis", name: "進階分析包", priceTwd: 99, coins: 300, desc: "K線下方顯示強弱指標與籌碼提示" },
  { id: "frame", name: "金色頭像框", priceTwd: null, coins: 300, desc: "純造型，戰績分享更醒目" },
  { id: "noads", name: "移除廣告", priceTwd: 79, coins: 250, desc: "獎勵改為每日直接領取" }
];

const MISSIONS = [
  { id: "m_swing1", text: "完成 1 場波段場", reward: 30 },
  { id: "m_day1", text: "完成 1 場當沖場", reward: 30 },
  { id: "m_profit10", text: "任一場報酬率達 +10%", reward: 60 },
  { id: "m_stage3", text: "資產滾存到第 3 關", reward: 60 },
  { id: "m_streak3", text: "連續 3 場獲利結算", reward: 100 },
  { id: "m_swing20", text: "波段場單場報酬率達 +20%", reward: 120 }
];

const SWING_WARMUP = 20;
const SWING_DAYS = 120;
const DAY_BARS = 54; // 09:00-13:30 每5分鐘一根

/* ---------- 工具 ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function tickSize(p) {
  if (p < 10) return 0.01;
  if (p < 50) return 0.05;
  if (p < 100) return 0.1;
  if (p < 500) return 0.5;
  if (p < 1000) return 1;
  return 5;
}
function roundTick(p) {
  const t = tickSize(p);
  return Math.round(p / t) * t;
}
function escapeHtml(t) {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function fmt(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}
function fmtWan(n) {
  const a = Math.abs(n);
  if (a >= 10000) return (n < 0 ? "-$" : "$") + (a / 10000).toFixed(1) + "萬";
  return fmt(n).replace("$-", "-$");
}
function fmtPrice(n) {
  return n >= 100 ? n.toFixed(0) : n.toFixed(2);
}
function pct(n) {
  return (n >= 0 ? "+" : "") + (n * 100).toFixed(2) + "%";
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function gauss(rng) {
  let u = 0, v = 0;
  while (!u) u = rng();
  while (!v) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function el(id) { return document.getElementById(id); }

/* ---------- 情境產生 ---------- */
function genSwingBars(stock, seed) {
  const rng = mulberry32(seed);
  const total = SWING_WARMUP + SWING_DAYS;
  const bars = [];
  let price = stock.base * (0.85 + rng() * 0.3);
  const startPrice = price;
  const pat = patternOf(stock);
  let regime = 0; // -1 空頭 0 盤整 1 多頭
  let regimeLeft = 0;
  let volMul = 1;
  const events = {};
  for (let i = 0; i < total; i++) {
    if (regimeLeft <= 0) {
      const r = rng();
      const bullP = clamp(0.36 + ((stock.bullBias ?? 0.5) - 0.5) * 0.26, 0.18, 0.56);
      regime = r < bullP ? 1 : (r < bullP + 0.27 ? 0 : -1);
      regimeLeft = 8 + Math.floor(rng() * 22);
      volMul = 0.7 + rng() * 0.9;
    }
    regimeLeft--;
    const t = i / total;
    const ph = patternPhase(stock, t);
    const drift = stock.drift * 0.4 + regime * 0.0016 + ph.drift * (stock.trendStrength ?? 1);
    let ret = drift + gauss(rng) * stock.vol * volMul * ph.vol;
    if (ph.anchorMult) ret += clamp(Math.log(startPrice * ph.anchorMult / price) * ph.anchorK, -0.02, 0.02);
    // 事件日：財報/消息造成跳空
    let event = null;
    if (i >= SWING_WARMUP && rng() < 0.045) {
      const shock = (rng() < 0.55 ? 1 : -1) * (0.04 + rng() * 0.06);
      ret += shock;
      event = shock > 0 ? "利多消息，股價跳空走高" : "利空消息，股價跳空走低";
    }
    ret = clamp(ret, -0.099, 0.099);
    const prevClose = price;
    const gap = clamp(gauss(rng) * stock.vol * 0.35 * (pat.gap ?? 1) + ret * 0.35, -0.06, 0.06);
    const open = roundTick(prevClose * (1 + gap));
    const close = roundTick(prevClose * (1 + ret));
    const hiBase = Math.max(open, close);
    const loBase = Math.min(open, close);
    const high = roundTick(hiBase * (1 + Math.abs(gauss(rng)) * stock.vol * 0.45));
    const low = roundTick(loBase * (1 - Math.abs(gauss(rng)) * stock.vol * 0.45));
    const volume = Math.round((800 + rng() * 2400) * (1 + Math.abs(ret) * 14) * volMul);
    bars.push({ o: open, h: Math.max(high, hiBase), l: Math.min(low, loBase), c: close, v: volume });
    if (event) events[i] = event;
    price = close;
    if (price < 5) price = 5 + rng() * 5;
  }
  return { bars, events, startIdx: SWING_WARMUP };
}

function genDayBars(stock, seed) {
  const rng = mulberry32(seed);
  const prevClose = roundTick(stock.base * (0.92 + rng() * 0.16));
  const dayTypes = ["trendUp", "trendDown", "range", "vReversal", "invV", "gapGo", "choppy"];
  const bias = stock.bullBias ?? 0.5;
  const patDay = patternOf(stock).day || {};
  const weights = dayTypes.map(t => ((t === "trendUp" || t === "gapGo" || t === "vReversal") ? 0.6 + bias : (t === "trendDown" || t === "invV") ? 1.6 - bias : 1) * (patDay[t] ?? 1));
  let pick = rng() * weights.reduce((a, b) => a + b, 0);
  let type = dayTypes[0];
  for (let i = 0; i < dayTypes.length; i++) { pick -= weights[i]; if (pick <= 0) { type = dayTypes[i]; break; } }
  const bars = [];
  let price = prevClose * (1 + clamp(gauss(rng) * 0.012, -0.04, 0.04)); // 開盤跳空
  const limitUp = prevClose * 1.1, limitDown = prevClose * 0.9;
  const dayDrift = { trendUp: 0.045, trendDown: -0.045, range: 0, vReversal: 0.01, invV: -0.01, gapGo: 0.03, choppy: 0 }[type];
  let momentum = 0;
  for (let i = 0; i < DAY_BARS; i++) {
    const t = i / (DAY_BARS - 1); // 0..1
    const uShape = 0.55 + 1.5 * Math.pow(Math.abs(t - 0.5) * 2, 2); // 開收盤波動大
    let shape = 0;
    if (type === "vReversal") shape = (t < 0.45 ? -0.055 : 0.075) * (0.4 + t);
    else if (type === "invV") shape = (t < 0.45 ? 0.055 : -0.075) * (0.4 + t);
    else if (type === "range") shape = Math.sin(t * Math.PI * 3) * 0.004;
    momentum = momentum * 0.72 + gauss(rng) * stock.vol * 0.16 * uShape;
    let ret = dayDrift / DAY_BARS + shape / DAY_BARS * 3 + momentum + gauss(rng) * stock.vol * 0.1 * uShape;
    if (i === 0) ret += (price / prevClose - 1) * 0.4;
    ret = clamp(ret, -0.035, 0.035);
    const open = roundTick(price);
    let close = roundTick(price * (1 + ret));
    close = clamp(close, roundTick(limitDown), roundTick(limitUp));
    const hiBase = Math.max(open, close), loBase = Math.min(open, close);
    const high = clamp(roundTick(hiBase * (1 + Math.abs(gauss(rng)) * stock.vol * 0.06)), loBase, roundTick(limitUp));
    const low = clamp(roundTick(loBase * (1 - Math.abs(gauss(rng)) * stock.vol * 0.06)), roundTick(limitDown), hiBase);
    const volume = Math.round((300 + rng() * 900) * uShape * (1 + Math.abs(ret) * 30));
    bars.push({ o: open, h: high, l: low, c: close, v: volume });
    price = close;
  }
  return { bars, prevClose, dayType: type, startIdx: 0 };
}

function barTimeLabel(i) {
  const mins = 9 * 60 + (i + 1) * 5;
  const h = Math.floor(mins / 60), m = mins % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

/* ---------- 存檔與玩家 ---------- */
function defaultSave() {
  return {
    profile: null,
    coins: 100,
    xp: 0,
    entitlements: {},
    missionsClaimed: {},
    stats: { swingPlayed: 0, dayPlayed: 0, bestSwing: null, bestDay: null, duelWin: 0, duelLose: 0, winStreak: 0, profit10: false, swing20: false },
    rating: 1000,
    run: { stage: 0, capital: 1000000, best: 1000000, bestStage: 0, finished: false },
    daily: { date: "", ret: null },
    records: [],
    lastAdDate: "",
    lastVipDate: ""
  };
}
let save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return Object.assign(defaultSave(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return defaultSave();
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}
function tierOf(xp) {
  let t = TIERS[0];
  for (const x of TIERS) if (xp >= x.min) t = x;
  return t;
}
function levelOf(xp) { return 1 + Math.floor(Math.sqrt(xp / 60)); }
function isVip() {
  return save.entitlements.vip && save.entitlements.vip > Date.now();
}
function feeRate() { return isVip() ? 0.0007125 : 0.001425; }
function tradeFee(amount) { return Math.max(20, Math.round(amount * feeRate())); }
function sellTax(amount, mode) { return Math.round(amount * (mode === "day" ? 0.0015 : 0.003)); }

/* ---------- 畫面切換 ---------- */
function show(id) {
  for (const s of ["createScreen", "lobbyScreen", "tradeScreen", "resultScreen"]) {
    el(s).classList.toggle("hidden", s !== id);
  }
  window.scrollTo(0, 0);
}

/* ---------- 創角 ---------- */
let selectedAvatar = AVATARS[0];
function renderAvatars() {
  const g = el("avatarGrid");
  g.innerHTML = "";
  for (const a of AVATARS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = a;
    if (a === selectedAvatar) b.classList.add("selected");
    b.addEventListener("click", () => { selectedAvatar = a; renderAvatars(); });
    g.appendChild(b);
  }
}
function createProfile() {
  const name = el("playerName").value.trim();
  if (!name) { el("createError").textContent = "請先輸入角色名稱。"; return; }
  save.profile = { name, avatar: selectedAvatar };
  persist();
  enterLobby();
}

/* ---------- 大廳 ---------- */
let lobbyMode = "swing";
let lobbyStockId = "YUAN";
let lobbyCash = 1000000;
let lobbyDuel = "off";
let lobbyRun = false;
let pendingDaily = false;

const MILESTONES = [
  { at: 100000000, name: "億萬里程碑" },
  { at: 10000000, name: "千萬里程碑" },
  { at: 5000000, name: "五百萬里程碑" },
  { at: 3000000, name: "三百萬里程碑" },
  { at: 2000000, name: "兩百萬里程碑" },
  { at: 1000000, name: "起步百萬" }
];
function milestoneOf(capital) {
  for (const m of MILESTONES) if (capital >= m.at) return m.name;
  return "起步百萬";
}
function ratingTier(r) {
  if (r >= 1800) return "大師段位";
  if (r >= 1500) return "鑽石段位";
  if (r >= 1300) return "白金段位";
  if (r >= 1150) return "黃金段位";
  if (r >= 1000) return "白銀段位";
  return "青銅段位";
}
function dailyKey() {
  const d = new Date();
  if (d.getHours() < 12) d.setDate(d.getDate() - 1); // 中午12點換題
  return d.toISOString().slice(0, 10);
}
function dailySetup() {
  const key = dailyKey();
  // 每日題由日期種子產生，全體玩家同一天同一檔、同一行情
  const stock = generateMarket(hashSeed("daily-market" + key))[0];
  return { key, stock, seed: hashSeed("daily-seed" + key) };
}

function enterLobby() {
  stopPlay();
  show("lobbyScreen");
  dailyVipBonus();
  renderLobby();
}
function dailyVipBonus() {
  const today = new Date().toISOString().slice(0, 10);
  if (isVip() && save.lastVipDate !== today) {
    save.lastVipDate = today;
    save.coins += 10;
    persist();
  }
}

// ===== 帳號庫與排行榜（本機帳號 + 示範帳號；真人後端上線後改讀伺服器） =====
const ACCOUNTS_KEY = "taro-stock-tycoon-accounts-v1";
const DEMO_ACCOUNTS = [
  { name: "阿哲", avatar: "🦊", capital: 3280000, stage: 14 },
  { name: "小美", avatar: "🐰", capital: 2450000, stage: 11 },
  { name: "老王", avatar: "🐻", capital: 1870000, stage: 9 },
  { name: "阿凱", avatar: "🦁", capital: 1320000, stage: 7 },
  { name: "婷婷", avatar: "🐱", capital: 1080000, stage: 5 },
  { name: "阿豪", avatar: "🐯", capital: 860000, stage: 6 }
];
function loadAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch (e) { return {}; }
}
function syncAccount() {
  if (!save || !save.profile) return;
  const acc = loadAccounts();
  acc[save.profile.name] = {
    avatar: save.profile.avatar,
    capital: save.run.capital,
    stage: save.run.stage,
    best: save.run.best,
    updated: Date.now()
  };
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(acc)); } catch (e) {}
}
function renderLeaderboard() {
  const acc = loadAccounts();
  const rows = Object.keys(acc).map(name => ({ name, avatar: acc[name].avatar, capital: acc[name].capital, stage: acc[name].stage, demo: false, me: save && save.profile && name === save.profile.name }));
  for (const d of DEMO_ACCOUNTS) {
    if (!acc[d.name]) rows.push({ name: d.name, avatar: d.avatar, capital: d.capital, stage: d.stage, demo: true, me: false });
  }
  rows.sort((a, b) => b.capital - a.capital);
  const meIdx = rows.findIndex(r => r.me);
  const shown = rows.slice(0, 5);
  if (meIdx >= 5) shown.push(rows[meIdx]);
  el("leaderboardList").innerHTML = shown.map(r => { const i = rows.indexOf(r); return (
    '<div class="board-row' + (r.me ? " me" : "") + '">' +
    '<span class="board-rank">' + (i + 1) + '</span>' +
    '<span class="board-name">' + r.avatar + " " + escapeHtml(r.name) + (r.me ? ' <span class="board-me">你</span>' : "") + (r.demo ? ' <span class="board-demo">示範</span>' : "") + '</span>' +
    '<span class="board-stage">第 ' + (r.stage + 1) + ' 關</span>' +
    '<span class="board-cap">' + fmt(r.capital) + '</span></div>'); }).join("");
}

function renderLobby() {
  ensureMarket();
  const p = save.profile;
  el("playerAvatar").textContent = p.avatar;
  el("playerNameLabel").textContent = p.name;
  el("playerTier").textContent = tierOf(save.xp).name + " · Lv " + levelOf(save.xp) + " · 經驗 " + save.xp;
  el("vipBadge").classList.toggle("hidden", !isVip());
  el("statCoins").textContent = save.coins;
  el("marketSeedLabel").textContent = "#" + (save.marketSeed % 100000);
  syncAccount();
  renderLeaderboard();
  el("statCapital").textContent = fmtWan(save.run.capital);
  el("statStage").textContent = "第 " + (save.run.stage + 1) + " 關";
  const run = save.run;
  el("runInfo").innerHTML = run.finished
    ? "已破產（第 " + run.stage + " 關 · 最高 " + fmt(run.best) + "），點「重置資產」回到 100 萬。"
    : "第 " + (run.stage + 1) + " 關 · 個人資產 <strong>" + fmt(run.capital) + "</strong>（" + milestoneOf(run.capital) + "）· 最高 " + fmt(run.best);
  el("resetCapitalBtn").classList.toggle("reset-alert", run.finished);
  const ds = dailySetup();
  el("dailyInfo").innerHTML = "今日題目：" + ds.key + " · 盲測波段（股票結算揭曉）" +
    (save.daily.date === ds.key && save.daily.ret !== null
      ? " · 今日已記錄成績 <strong class=\"" + (save.daily.ret >= 0 ? "up" : "down") + "\">" + pct(save.daily.ret) + "</strong>，可重玩練習"
      : " · 今日尚未挑戰");
  el("statBestSwing").textContent = save.stats.bestSwing === null ? "-" : pct(save.stats.bestSwing);
  el("statBestDay").textContent = save.stats.bestDay === null ? "-" : pct(save.stats.bestDay);
  el("modeSwingBtn").classList.toggle("active", lobbyMode === "swing");
  el("modeDayBtn").classList.toggle("active", lobbyMode === "day");
  renderMissions();
}
function renderStockGrid() {
  const g = el("stockGrid");
  if (!g) return;
  g.innerHTML = "";
  for (const s of currentStocks()) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "stock-card" + (s.id === lobbyStockId ? " selected" : "");
    card.innerHTML =
      '<div class="s-name">' + s.name + '<span class="tag ' + s.tagClass + '">' + s.tag + "</span></div>" +
      '<div class="s-meta">' + s.id + " · " + s.sector + " · 參考價 " + fmtPrice(s.base) + "</div>";
    const cv = document.createElement("canvas");
    card.appendChild(cv);
    card.addEventListener("click", () => { lobbyStockId = s.id; renderStockGrid(); });
    g.appendChild(card);
    drawSparkline(cv, s);
  }
}
function drawSparkline(cv, stock) {
  const rng = mulberry32(hashSeed(stock.id + lobbyMode));
  const pts = [];
  let v = stock.base;
  for (let i = 0; i < 40; i++) { v *= 1 + gauss(rng) * stock.vol; pts.push(v); }
  const ctx = cv.getContext("2d");
  const W = cv.clientWidth || 220, H = 26;
  cv.width = W * 2; cv.height = H * 2;
  ctx.scale(2, 2);
  const min = Math.min.apply(null, pts), max = Math.max.apply(null, pts);
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = (i / (pts.length - 1)) * (W - 4) + 2;
    const y = H - 4 - ((p - min) / (max - min || 1)) * (H - 8);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = pts[pts.length - 1] >= pts[0] ? "#ff5a5a" : "#2ecc71";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
function missionDone(id) {
  const st = save.stats;
  switch (id) {
    case "m_swing1": return st.swingPlayed >= 1;
    case "m_day1": return st.dayPlayed >= 1;
    case "m_profit10": return st.profit10;
    case "m_stage3": return save.run.stage >= 3;
    case "m_streak3": return st.winStreak >= 3;
    case "m_swing20": return st.swing20;
  }
  return false;
}
function renderMissions() {
  const box = el("missionList");
  box.innerHTML = "";
  for (const m of MISSIONS) {
    const row = document.createElement("div");
    row.className = "mission-row";
    const claimed = save.missionsClaimed[m.id];
    const done = missionDone(m.id);
    row.innerHTML = "<span>" + (claimed ? "✅ " : done ? "🎁 " : "⬜ ") + m.text + "（獎勵 " + m.reward + " 啾吉幣）</span>";
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = claimed ? "已領取" : "領取";
    b.disabled = claimed || !done;
    b.addEventListener("click", () => {
      save.missionsClaimed[m.id] = true;
      save.coins += m.reward;
      persist();
      renderLobby();
    });
    row.appendChild(b);
    box.appendChild(row);
  }
}

/* ---------- 交易場次 ---------- */
let S = null; // session
let playTimer = null;
let playSpeed = 1;
let marginOn = false;

const MARGIN_RATIO = 0.6;      // 融資成數 60%（自備 40%）
const MARGIN_RATE_DAILY = 0.065 / 360; // 融資年息約 6.5%
const SHORT_MARGIN_RATIO = 0.9; // 融券保證金 90%
const BORROW_FEE_DAILY = 0.0003; // 波段融券借券費（每日）
const BORROW_FEE_DAY = 0.001;    // 當沖融券借券費（每場）
const MAINT_CALL = 130;
const MAINT_FORCE = 120;

function newAccount(cash) {
  return {
    cash, qty: 0, avgCost: 0, realized: 0, trades: 0, wins: 0, closedTrades: 0,
    loan: 0, shortMargin: 0, shortProceeds: 0, interestPaid: 0,
    equityCurve: [cash], peak: cash, maxDD: 0
  };
}
function equityOf(acc, price) {
  return acc.cash + acc.qty * price - acc.loan + acc.shortMargin + acc.shortProceeds;
}
function maintenanceOf(acc, price) {
  let m = Infinity;
  if (acc.qty > 0 && acc.loan > 0) m = Math.min(m, acc.qty * price / acc.loan * 100);
  if (acc.qty < 0) m = Math.min(m, (acc.shortMargin + acc.shortProceeds) / (-acc.qty * price) * 100);
  return m;
}

function startSession(mode) {
  ensureMarket();
  if (mode) lobbyMode = mode;
  const list = currentStocks();
  let stock = list[Math.floor(Math.random() * list.length)];
  if (list.length > 1 && stock.id === save.lastStockId) stock = list[(list.indexOf(stock) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];
  save.lastStockId = stock.id;
  persist();
  lobbyStockId = stock.id;
  const seedText = el("seedInput").value.trim();
  let seed = seedText ? hashSeed(seedText + stock.id + lobbyMode) : (Date.now() % 2147483647);
  let blind = el("blindToggle").checked;
  let sessionCash = lobbyCash;
  const isDaily = pendingDaily;
  pendingDaily = false;
  if (isDaily) {
    const ds = dailySetup();
    stock = ds.stock;
    seed = ds.seed;
    blind = true;
    lobbyMode = "swing";
    sessionCash = 1000000;
  } else {
    if (save.run.finished) {
      el("lobbyMsg").textContent = "你已破產，請先點「重置資產」回到 100 萬再開始。";
      return;
    }
    sessionCash = save.run.capital;
  }
  let bars, startIdx, events = {}, prevClose = null;
  if (lobbyMode === "swing") {
    const g = genSwingBars(stock, seed);
    bars = g.bars; events = g.events; startIdx = g.startIdx;
    prevClose = bars[startIdx - 1].c;
  } else {
    const g = genDayBars(stock, seed);
    bars = g.bars; prevClose = g.prevClose; startIdx = 0;
  }
  S = {
    mode: lobbyMode,
    stock,
    seed,
    seedLabel: seedText || String(seed % 100000),
    blind,
    bars,
    events,
    prevClose,
    idx: startIdx,
    startIdx,
    total: bars.length,
    startCash: sessionCash,
    isRun: !isDaily,
    isDaily,
    me: newAccount(sessionCash),
    opp: null,
    oppCfg: null,
    markers: [],
    log: [],
    finished: false,
    duelFeed: []
  };
  if (lobbyDuel !== "off" && !isDaily) {
    S.oppCfg = OPPONENTS[lobbyDuel];
    S.opp = newAccount(sessionCash);
    S.oppRng = mulberry32(seed ^ 0x9e3779b9);
  }
  show("tradeScreen");
  if (el("duelCard")) el("duelCard").classList.toggle("hidden", !S.opp);
  if (el("duelEmpty")) el("duelEmpty").classList.toggle("hidden", !!S.opp);
  if (S.opp) {
    if (el("duelMeName")) el("duelMeName").textContent = save.profile.name;
    if (el("duelOppName")) el("duelOppName").textContent = S.oppCfg.avatar + " " + S.oppCfg.name;
  }
  el("eventBox").textContent = "";
  el("eventBox").classList.add("hidden");
  el("tradeMsg").textContent = "";
  logLine("開場：" + (blind ? "盲測股票" : stock.name) + "，" + (S.mode === "swing" ? "波段場 6 個月日K" : "當沖場 5 分K") + "，情境代碼 " + S.seedLabel);
  renderTrade();
  requestAnimationFrame(() => { if (S && !S.finished) drawChart(); });
}

function curBar() { return S.bars[S.idx]; }
function curPrice() { return curBar().c; }
function visibleBars() { return S.bars.slice(0, S.idx + 1); }

function logLine(text) {
  S.log.unshift(text);
  const box = el("logList");
  if (box) box.innerHTML = S.log.slice(0, 12).map(t => "<div>" + t + "</div>").join("");
}

/* 成交：side = buy/marginBuy/sell/short（融券）/cover；qty 正數 */
function execute(acc, side, qty, price, isMe) {
  qty = Math.floor(qty);
  if (qty <= 0) return { ok: false, msg: "股數要大於 0。" };
  const amount = qty * price;
  const fee = tradeFee(amount);
  if (side === "buy") {
    if (acc.qty < 0) return { ok: false, msg: "你有融券空單，請先回補。" };
    if (amount + fee > acc.cash) return { ok: false, msg: "現金不足，最多可買 " + maxBuyQty(acc, price) + " 股（或改用融資買進）。" };
    acc.avgCost = acc.qty > 0 ? (acc.avgCost * acc.qty + amount) / (acc.qty + qty) : price;
    acc.qty += qty;
    acc.cash -= amount + fee;
  } else if (side === "marginBuy") {
    if (acc.qty < 0) return { ok: false, msg: "你有融券空單，請先回補。" };
    const selfPay = amount * (1 - MARGIN_RATIO) + fee;
    if (selfPay > acc.cash) return { ok: false, msg: "自備款不足，融資最多可買 " + maxMarginQty(acc, price) + " 股。" };
    acc.avgCost = acc.qty > 0 ? (acc.avgCost * acc.qty + amount) / (acc.qty + qty) : price;
    acc.qty += qty;
    acc.cash -= selfPay;
    acc.loan += amount * MARGIN_RATIO;
  } else if (side === "sell") {
    if (acc.qty <= 0) return { ok: false, msg: "沒有多單可賣。" };
    qty = Math.min(qty, acc.qty);
    const amt = qty * price;
    const tax = sellTax(amt, S.mode);
    const repay = acc.loan > 0 ? acc.loan * (qty / acc.qty) : 0;
    acc.realized += (price - acc.avgCost) * qty - tradeFee(amt) - tax;
    if (price > acc.avgCost) acc.wins++;
    acc.closedTrades++;
    acc.qty -= qty;
    acc.loan -= repay;
    acc.cash += amt - tradeFee(amt) - tax - repay;
    if (acc.qty === 0) { acc.avgCost = 0; acc.loan = 0; }
  } else if (side === "short") {
    if (acc.qty > 0) return { ok: false, msg: "你有多單，請先賣出再融券。" };
    const tax = sellTax(amount, S.mode);
    const borrowFee = S.mode === "day" ? Math.round(amount * BORROW_FEE_DAY) : 0;
    const marginNeed = amount * SHORT_MARGIN_RATIO;
    if (marginNeed + fee + tax + borrowFee > acc.cash) {
      return { ok: false, msg: "融券保證金不足，最多可放空 " + maxShortQty(acc, price) + " 股。" };
    }
    acc.avgCost = acc.qty < 0 ? (acc.avgCost * -acc.qty + amount) / (-acc.qty + qty) : price;
    acc.qty -= qty;
    acc.cash -= marginNeed + fee + tax + borrowFee;
    acc.shortMargin += marginNeed;
    acc.shortProceeds += amount;
    acc.interestPaid += borrowFee;
  } else if (side === "cover") {
    if (acc.qty >= 0) return { ok: false, msg: "沒有融券空單可回補。" };
    qty = Math.min(qty, -acc.qty);
    const amt = qty * price;
    const frac = qty / -acc.qty;
    const release = (acc.shortMargin + acc.shortProceeds) * frac;
    acc.realized += (acc.avgCost - price) * qty - tradeFee(amt);
    if (price < acc.avgCost) acc.wins++;
    acc.closedTrades++;
    acc.qty += qty;
    acc.shortMargin *= (1 - frac);
    acc.shortProceeds *= (1 - frac);
    acc.cash += release - amt - tradeFee(amt);
    if (acc.qty === 0) { acc.avgCost = 0; acc.shortMargin = 0; acc.shortProceeds = 0; }
  }
  acc.trades++;
  if (isMe) S.markers.push({ idx: S.idx, side, price });
  return { ok: true, qty };
}
function maxBuyQty(acc, price) {
  let q = Math.floor(acc.cash / price);
  while (q > 0 && q * price + tradeFee(q * price) > acc.cash) q--;
  return Math.max(0, q);
}
function maxMarginQty(acc, price) {
  let q = Math.floor(acc.cash / (price * (1 - MARGIN_RATIO)));
  while (q > 0 && q * price * (1 - MARGIN_RATIO) + tradeFee(q * price) > acc.cash) q--;
  return Math.max(0, q);
}
function maxShortQty(acc, price) {
  let q = Math.floor(acc.cash / (price * SHORT_MARGIN_RATIO));
  while (q > 0) {
    const amt = q * price;
    const need = amt * SHORT_MARGIN_RATIO + tradeFee(amt) + sellTax(amt, S.mode) + (S.mode === "day" ? amt * BORROW_FEE_DAY : 0);
    if (need <= acc.cash) break;
    q--;
  }
  return Math.max(0, q);
}
function repayLoan(acc, amount) {
  const pay = Math.min(acc.cash, acc.loan, amount || acc.loan);
  if (pay <= 0) return { ok: false, msg: acc.loan <= 0 ? "目前沒有融資金額。" : "現金不足，無法償還。" };
  acc.cash -= pay;
  acc.loan -= pay;
  return { ok: true, qty: Math.round(pay) };
}
function flatAll(acc, price, isMe) {
  if (acc.qty > 0) return execute(acc, "sell", acc.qty, price, isMe);
  if (acc.qty < 0) return execute(acc, "cover", -acc.qty, price, isMe);
  return { ok: false, msg: "目前沒有持倉。" };
}

function myTrade(side) {
  if (!S || S.finished) return;
  const qty = parseInt(el("qtyInput").value, 10);
  const r = execute(S.me, side, qty, curPrice(), true);
  el("tradeMsg").textContent = r.ok
    ? sideLabel(side) + " " + r.qty + " 股 @ " + fmtPrice(curPrice()) + " 成交。"
    : r.msg;
  if (r.ok) {
    logLine(progressLabel() + " " + sideLabel(side) + " " + r.qty + " 股 @ " + fmtPrice(curPrice()));
    checkMaintenance(S.me, true);
  }
  renderTrade();
}
function sideLabel(side) {
  return { buy: "現股買進", marginBuy: "融資買進", sell: "賣出", short: "融券放空", cover: "回補" }[side];
}
function progressLabel() {
  if (S.mode === "swing") return "第 " + (S.idx - S.startIdx + 1) + " 日";
  return barTimeLabel(S.idx);
}

/* ---------- AI 對手 ---------- */
function maOf(bars, n, endIdx) {
  if (endIdx < n - 1) return null;
  let s = 0;
  for (let i = endIdx - n + 1; i <= endIdx; i++) s += bars[i].c;
  return s / n;
}
function oppAct() {
  if (!S.opp || S.finished) return;
  const cfg = S.oppCfg;
  const played = S.idx - S.startIdx;
  if (played % cfg.interval !== 0) return;
  const price = curPrice();
  const acc = S.opp;
  const rng = S.oppRng;
  const ma5 = maOf(S.bars, 5, S.idx);
  const ma20 = maOf(S.bars, 20, S.idx);
  const recent = S.idx >= 3 ? (price / S.bars[S.idx - 3].c - 1) : 0;
  let act = null;
  if (cfg.style === "random") {
    const r = rng();
    if (acc.qty === 0 && r < 0.45) act = "buy";
    else if (acc.qty > 0 && r < 0.4) act = "sell";
    else if (S.mode === "day" && acc.qty === 0 && r > 0.85) act = "short";
    else if (acc.qty < 0 && r < 0.5) act = "cover";
  } else {
    const trendUp = ma5 && ma20 && ma5 > ma20 && recent > 0;
    const trendDown = ma5 && ma20 && ma5 < ma20 && recent < 0;
    const dip = ma20 && price < ma20 * 0.97 && recent > -0.02;
    if (acc.qty === 0) {
      if (trendUp) act = "buy";
      else if (cfg.style === "hybrid" && dip) act = "buy";
      else if (S.mode === "day" && trendDown && rng() < 0.6) act = "short";
    } else if (acc.qty > 0) {
      if (trendDown) act = "sell";
      else if (price < acc.avgCost * 0.96) act = "sell";
      else if (price > acc.avgCost * 1.12 && rng() < 0.5) act = "sell";
    } else if (acc.qty < 0) {
      if (trendUp || price > acc.avgCost * 1.04) act = "cover";
    }
  }
  if (!act) return;
  const eq = equityOf(acc, price);
  let qty;
  if (act === "buy") qty = Math.floor(maxBuyQty(acc, price) * cfg.aggression);
  else if (act === "short") qty = Math.floor(maxShortQty(acc, price) * cfg.aggression * 0.7);
  else qty = Math.abs(acc.qty);
  if (qty <= 0) return;
  const r = execute(acc, act, qty, price, false);
  if (r.ok) {
    S.duelFeed.unshift(progressLabel() + " " + cfg.name + " " + sideLabel(act) + " " + r.qty + " 股 @ " + fmtPrice(price));
    S.duelFeed = S.duelFeed.slice(0, 8);
  }
}

/* ---------- 推進與結算 ---------- */
function accrueCosts(acc) {
  if (S.mode !== "swing") return; // 當沖融資當日不計息、融券費已於放空時收取
  const price = curPrice();
  let cost = 0;
  if (acc.loan > 0) cost += acc.loan * MARGIN_RATE_DAILY;
  if (acc.qty < 0) cost += -acc.qty * price * BORROW_FEE_DAILY;
  if (cost > 0) {
    acc.cash -= cost;
    acc.interestPaid += cost;
  }
}
function checkMaintenance(acc, isMe) {
  const price = curPrice();
  const m = maintenanceOf(acc, price);
  if (m === Infinity) return;
  if (m < MAINT_FORCE || equityOf(acc, price) <= 0) {
    flatAll(acc, price, isMe);
    const who = isMe ? "你的" : (S.oppCfg ? S.oppCfg.name + "的" : "對手的");
    logLine(progressLabel() + " ⚠ " + who + "維持率 " + m.toFixed(1) + "% 低於 120%，強制平倉。");
    if (isMe) showEvent("⚠ 維持率 " + m.toFixed(1) + "% 低於 120%，已強制平倉。融資融券請留意維持率。");
  } else if (m < MAINT_CALL && isMe) {
    showEvent("⚠ 追繳警告：維持率 " + m.toFixed(1) + "% 低於 130%，請補保證金、償還融資或減碼，跌破 120% 將強制平倉。");
  }
}
function advance(n) {
  if (!S || S.finished) return;
  for (let k = 0; k < n; k++) {
    if (S.idx >= S.total - 1) { finishSession(); return; }
    S.idx++;
    accrueCosts(S.me);
    if (S.opp) accrueCosts(S.opp);
    oppAct();
    checkMaintenance(S.me, true);
    if (S.opp) checkMaintenance(S.opp, false);
    trackEquity(S.me);
    if (S.opp) trackEquity(S.opp);
    const ev = S.events[S.idx];
    if (ev) showEvent("📰 " + progressLabel() + "：" + ev);
    if (S.idx >= S.total - 1) { finishSession(); return; }
  }
  renderTrade();
}
function trackEquity(acc) {
  const eq = equityOf(acc, curPrice());
  acc.equityCurve.push(eq);
  if (eq > acc.peak) acc.peak = eq;
  const dd = acc.peak > 0 ? (acc.peak - eq) / acc.peak : 0;
  if (dd > acc.maxDD) acc.maxDD = dd;
}
function showEvent(text) {
  const b = el("eventBox");
  b.textContent = text;
  b.classList.remove("hidden");
}

function finishSession() {
  if (S.finished) return;
  stopPlay();
  const price = curPrice();
  flatAll(S.me, price, true);
  if (S.opp) flatAll(S.opp, price, false);
  S.finished = true;
  const meRet = equityOf(S.me, price) / S.startCash - 1;
  const oppRet = S.opp ? equityOf(S.opp, price) / S.startCash - 1 : null;
  // 獎勵
  let coins = 10 + Math.max(0, Math.round(meRet * 200));
  let xp = 20 + Math.max(0, Math.round(meRet * 300));
  let duelWin = null;
  let ratingDelta = 0;
  if (S.opp) {
    duelWin = meRet > oppRet;
    const base = { rookie: 30, pro: 50, legend: 80 }[lobbyDuel] || 30;
    if (duelWin) { coins += 50; xp += 40; save.stats.duelWin++; ratingDelta = base; }
    else { save.stats.duelLose++; ratingDelta = -Math.round(base / 2); }
    save.rating = Math.max(0, save.rating + ratingDelta);
  }
  // 闖關滾存
  let runNote = "";
  if (S.isRun) {
    const finalEq = equityOf(S.me, price);
    save.run.stage++;
    save.run.capital = Math.round(finalEq);
    if (save.run.capital > save.run.best) save.run.best = save.run.capital;
    if (save.run.stage > save.run.bestStage) save.run.bestStage = save.run.stage;
    if (save.run.capital < 10000) {
      save.run.finished = true;
      runNote = "破產：第 " + save.run.stage + " 關結算資產 " + fmt(save.run.capital) + "，低於 1 萬。可重置 100 萬重新開始。歷史最高 " + fmt(save.run.best) + "。";
    } else {
      runNote = "第 " + save.run.stage + " 關完成，個人資產滾存為 " + fmt(save.run.capital) + "（" + milestoneOf(save.run.capital) + "），下一關以此資產開始。";
    }
  }
  // 每日挑戰記錄
  let dailyNote = "";
  if (S.isDaily) {
    const key = dailyKey();
    if (save.daily.date !== key || save.daily.ret === null) {
      save.daily = { date: key, ret: meRet };
      dailyNote = "每日挑戰成績已記錄：" + pct(meRet) + "（" + key + " 題目）。";
    } else {
      dailyNote = "每日挑戰練習完成（今日正式成績 " + pct(save.daily.ret) + " 已記錄，不覆寫）。";
    }
  }
  el("resultResetBtn").classList.toggle("hidden", !(S.isRun && save.run.finished));
  S._extraNotes = [runNote, dailyNote, ratingDelta ? "段位積分 " + (ratingDelta > 0 ? "+" : "") + ratingDelta + "，目前 " + save.rating + "（" + ratingTier(save.rating) + "）" : "", S.me.interestPaid > 0 ? "本場融資利息與借券費合計 " + fmt(S.me.interestPaid) + "。" : ""].filter(Boolean);
  if (save.entitlements.pass) { xp *= 2; if (duelWin) coins += 50; }
  save.coins += coins;
  save.xp += xp;
  if (S.mode === "swing") {
    save.stats.swingPlayed++;
    if (save.stats.bestSwing === null || meRet > save.stats.bestSwing) save.stats.bestSwing = meRet;
    if (meRet >= 0.2) save.stats.swing20 = true;
  } else {
    save.stats.dayPlayed++;
    if (save.stats.bestDay === null || meRet > save.stats.bestDay) save.stats.bestDay = meRet;
  }
  if (meRet >= 0.1) save.stats.profit10 = true;
  save.stats.winStreak = meRet > 0 ? save.stats.winStreak + 1 : 0;
  save.records.unshift({
    date: new Date().toISOString().slice(0, 10),
    mode: S.mode,
    stock: S.stock.name,
    ret: meRet,
    duel: S.opp ? (duelWin ? "勝 " + S.oppCfg.name : "敗 " + S.oppCfg.name) : "單人"
  });
  save.records = save.records.slice(0, 30);
  persist();
  renderResult(meRet, oppRet, duelWin, coins, xp);
}

/* ---------- 圖表 ---------- */
function setupCanvas(cv, h) {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 720;
  cv.width = w * dpr;
  cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function drawChart() {
  const cv = el("chart");
  let ch = cv.clientHeight;
  if (ch < 60 && cv.parentElement) ch = cv.parentElement.clientHeight;
  if (ch < 60) ch = 200;
  const { ctx, w, h } = setupCanvas(cv, ch);
  const bars = visibleBars();
  const showVol = el("volToggle").checked;
  const showMa = el("maToggle").checked;
  const padR = 56, padL = 6, padT = 8;
  const showMacd = el("macdToggle") && el("macdToggle").checked;
  const volH = showVol ? Math.max(14, Math.round(h * 0.12)) : 0;
  const macdH = showMacd ? Math.max(36, Math.round(h * 0.2)) : 0;
  const bottomPad = h < 220 ? 16 : 22;
  const priceH = h - padT - volH - macdH - bottomPad;
  const volTop = padT + priceH + 4;
  const macdTop = volTop + volH + 4;
  let hi = -Infinity, lo = Infinity, vmax = 0;
  for (const b of bars) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); vmax = Math.max(vmax, b.v); }
  if (S.me.qty !== 0 && S.me.avgCost > 0) { hi = Math.max(hi, S.me.avgCost); lo = Math.min(lo, S.me.avgCost); }
  const span = (hi - lo) || 1;
  hi += span * 0.06; lo -= span * 0.06;
  const y = p => padT + (1 - (p - lo) / (hi - lo)) * priceH;
  const plotW = w - padL - padR;
  const step = plotW / Math.max(bars.length, 30);
  const bw = Math.max(2, Math.min(14, step * 0.68));
  const x = i => padL + i * step + step / 2;

  ctx.clearRect(0, 0, w, h);
  // 格線與價格軸
  ctx.strokeStyle = "#1e2a4a";
  ctx.fillStyle = "#8fa0c9";
  ctx.font = "11px sans-serif";
  ctx.lineWidth = 1;
  const gridN = h < 200 ? 2 : 4;
  for (let g = 0; g <= gridN; g++) {
    const p = lo + (hi - lo) * g / gridN;
    const yy = y(p);
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
    ctx.fillText(fmtPrice(p), w - padR + 6, yy + 4);
  }
  // 成本線
  if (S.me.qty !== 0 && S.me.avgCost > 0) {
    ctx.strokeStyle = "#f5c542";
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(padL, y(S.me.avgCost)); ctx.lineTo(w - padR, y(S.me.avgCost)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#f5c542";
    ctx.fillText("成本 " + fmtPrice(S.me.avgCost), padL + 4, y(S.me.avgCost) - 4);
  }
  // VWAP（當沖）
  if (S.mode === "day") {
    let pv = 0, vv = 0;
    ctx.strokeStyle = "#b18cff";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    bars.forEach((b, i) => {
      pv += ((b.h + b.l + b.c) / 3) * b.v; vv += b.v;
      const vw = pv / vv;
      if (i === 0) ctx.moveTo(x(i), y(vw)); else ctx.lineTo(x(i), y(vw));
    });
    ctx.stroke();
    ctx.fillStyle = "#b18cff";
    ctx.fillText("VWAP", padL + 4, padT + 12);
  }
  // 均線
  if (showMa) {
    const mas = S.mode === "swing"
      ? [{ n: 5, c: "#ffd166" }, { n: 10, c: "#6ee7ff" }, { n: 20, c: "#ff8fab" }]
      : [{ n: 5, c: "#ffd166" }, { n: 20, c: "#ff8fab" }];
    for (const m of mas) {
      ctx.strokeStyle = m.c;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < bars.length; i++) {
        const v = maOf(S.bars, m.n, i);
        if (v === null) continue;
        if (!started) { ctx.moveTo(x(i), y(v)); started = true; }
        else ctx.lineTo(x(i), y(v));
      }
      ctx.stroke();
    }
  }
  // K線
  bars.forEach((b, i) => {
    const up = b.c >= b.o;
    ctx.strokeStyle = up ? "#ff5a5a" : "#2ecc71";
    ctx.fillStyle = up ? "#ff5a5a" : "#2ecc71";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x(i), y(b.h)); ctx.lineTo(x(i), y(b.l)); ctx.stroke();
    const top = y(Math.max(b.o, b.c)), bot = y(Math.min(b.o, b.c));
    ctx.fillRect(x(i) - bw / 2, top, bw, Math.max(1.5, bot - top));
    if (showVol) {
      const vh = (b.v / (vmax || 1)) * Math.max(2, volH - 6);
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x(i) - bw / 2, volTop + volH - vh, bw, vh);
      ctx.globalAlpha = 1;
    }
  });
  // MACD 面板
  if (showMacd && macdH > 16) {
    const ema = (n) => {
      const k = 2 / (n + 1);
      const out = [];
      let prev = bars[0].c;
      bars.forEach((b, i) => { prev = i === 0 ? b.c : b.c * k + prev * (1 - k); out.push(prev); });
      return out;
    };
    const e12 = ema(12), e26 = ema(26);
    const dif = bars.map((b, i) => e12[i] - e26[i]);
    const dea = [];
    let prevDea = dif[0];
    dif.forEach((d, i) => { prevDea = i === 0 ? d : d * (2 / 10) + prevDea * (1 - 2 / 10); dea.push(prevDea); });
    const hist = dif.map((d, i) => (d - dea[i]) * 2);
    let mMax = 0;
    hist.forEach(v => { mMax = Math.max(mMax, Math.abs(v)); });
    dif.forEach(v => { mMax = Math.max(mMax, Math.abs(v)); });
    dea.forEach(v => { mMax = Math.max(mMax, Math.abs(v)); });
    mMax = mMax || 1;
    const midY = macdTop + macdH / 2;
    const my2 = v => midY - (v / mMax) * (macdH / 2 - 3);
    ctx.strokeStyle = "#1e2a4a";
    ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(w - padR, midY); ctx.stroke();
    bars.forEach((b, i) => {
      ctx.fillStyle = hist[i] >= 0 ? "#ff5a5a" : "#2ecc71";
      ctx.globalAlpha = 0.75;
      const y0 = my2(0), y1 = my2(hist[i]);
      ctx.fillRect(x(i) - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)));
      ctx.globalAlpha = 1;
    });
    const line = (arr, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
      arr.forEach((v, i) => { if (i === 0) ctx.moveTo(x(i), my2(v)); else ctx.lineTo(x(i), my2(v)); });
      ctx.stroke();
    };
    line(dif, "#ffd166");
    line(dea, "#6ee7ff");
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "rgba(13,20,40,0.85)";
    ctx.fillRect(padL + 2, macdTop + 2, 38, 14);
    ctx.fillStyle = "#8fa0c9";
    ctx.fillText("MACD", padL + 5, macdTop + 13);
  }
  // 買賣標記
  for (const mk of S.markers) {
    if (mk.idx > S.idx) continue;
    const b = S.bars[mk.idx];
    const buySide = mk.side === "buy" || mk.side === "marginBuy" || mk.side === "cover";
    ctx.fillStyle = buySide ? "#ffd166" : "#6ee7ff";
    ctx.beginPath();
    const mx = x(mk.idx);
    const my = buySide ? y(b.l) + 10 : y(b.h) - 10;
    ctx.moveTo(mx, my + (buySide ? -5 : 5));
    ctx.lineTo(mx - 4, my + (buySide ? 3 : -3));
    ctx.lineTo(mx + 4, my + (buySide ? 3 : -3));
    ctx.closePath(); ctx.fill();
  }
  // 進階分析：強弱指標
  if (save.entitlements.analysis) {
    const recent = bars.slice(-14);
    const gains = recent.filter((b, i, a) => i > 0 && b.c > a[i - 1].c).length;
    const strength = Math.round(gains / Math.max(1, recent.length - 1) * 100);
    ctx.fillStyle = "#c9d4ff";
    ctx.font = "12px sans-serif";
    ctx.fillText("進階分析 · 近14根強弱 " + strength + " / 100", padL + 4, h - 6);
  }
  // 儲存幾何供滑鼠查詢
  S._geom = { step, padL, barsLen: bars.length };
}

function drawEquity() {
  const cv = el("equityChart");
  const { ctx, w, h } = setupCanvas(cv, 180);
  const curve = S.me.equityCurve;
  const min = Math.min.apply(null, curve.concat([S.startCash]));
  const max = Math.max.apply(null, curve.concat([S.startCash]));
  const span = (max - min) || 1;
  const x = i => 8 + (i / (curve.length - 1 || 1)) * (w - 16);
  const y = v => h - 14 - ((v - min) / span) * (h - 28);
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#3d4f8a";
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(8, y(S.startCash)); ctx.lineTo(w - 8, y(S.startCash)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = curve[curve.length - 1] >= S.startCash ? "#ff5a5a" : "#2ecc71";
  ctx.lineWidth = 2;
  ctx.beginPath();
  curve.forEach((v, i) => { if (i === 0) ctx.moveTo(x(i), y(v)); else ctx.lineTo(x(i), y(v)); });
  ctx.stroke();
  ctx.fillStyle = "#8fa0c9";
  ctx.font = "11px sans-serif";
  ctx.fillText("資產曲線（虛線為起始資金）", 10, 14);
}

/* ---------- 交易畫面渲染 ---------- */
function renderTrade() {
  if (!S) return;
  const price = curPrice();
  const baseRef = S.mode === "swing" ? S.bars[S.idx - 1].c : S.prevClose;
  const chg = price / baseRef - 1;
  el("tradeTitle").textContent = S.blind ? "盲測股票（結算揭曉）" : S.stock.name + " " + S.stock.id;
  el("tradeMeta").textContent = (S.mode === "swing" ? "波段場 · 6個月日K" : "當沖場 · 5分K") +
    " · " + progressLabel() + " · 情境 " + S.seedLabel;
  el("tradePrice").textContent = fmtPrice(price);
  const chEl = el("tradeChange");
  chEl.textContent = pct(chg) + (S.mode === "swing" ? "（較昨收）" : "（較昨收）");
  chEl.className = "change " + (chg >= 0 ? "up" : "down");
  const totalPlayable = S.total - S.startIdx;
  const done = S.idx - S.startIdx + 1;
  el("progressFill").style.width = (done / totalPlayable * 100) + "%";
  el("progressLabel").textContent = "進度 " + done + " / " + totalPlayable + " 根";

  const eq = equityOf(S.me, price);
  el("accEquity").textContent = fmt(eq);
  el("accCash").textContent = fmt(S.me.cash);
  const ret = eq / S.startCash - 1;
  const retEl = el("accReturn");
  retEl.textContent = pct(ret);
  retEl.className = ret >= 0 ? "up" : "down";
  if (S.me.qty > 0) el("accPos").textContent = "多單 " + S.me.qty + " 股";
  else if (S.me.qty < 0) el("accPos").textContent = "空單 " + (-S.me.qty) + " 股";
  else el("accPos").textContent = "無持倉";
  el("accCost").textContent = S.me.qty !== 0 ? fmtPrice(S.me.avgCost) : "-";
  if (S.me.qty !== 0) {
    const pnl = (price - S.me.avgCost) * S.me.qty;
    const pnlEl = el("accPnl");
    pnlEl.textContent = (pnl >= 0 ? "+" : "") + fmt(pnl).replace("$-", "-$");
    pnlEl.className = pnl >= 0 ? "up" : "down";
  } else el("accPnl").textContent = "-";
  el("accLoan").textContent = fmt(S.me.loan);
  el("accShortMargin").textContent = fmt(S.me.shortMargin);
  el("accInterest").textContent = fmt(S.me.interestPaid);
  const maint = maintenanceOf(S.me, price);
  const maintText = maint === Infinity ? "-" : maint.toFixed(1) + "%";
  const maintCls = maint === Infinity ? "" : maint < MAINT_FORCE ? "down" : maint < MAINT_CALL ? "warn-text" : "up";
  el("accMaint").textContent = maintText;
  el("accMaint").className = maintCls;
  el("pnlEquity").textContent = fmtWan(eq);
  const pnlRet = el("pnlReturn");
  pnlRet.textContent = pct(ret);
  pnlRet.className = "pnl-return " + (ret >= 0 ? "up" : "down");
  const unreal = S.me.qty !== 0 ? (price - S.me.avgCost) * S.me.qty : 0;
  const unrealEl = el("pnlUnreal");
  unrealEl.textContent = (unreal > 0 ? "+" : "") + fmtWan(unreal);
  unrealEl.className = unreal >= 0 ? "up" : "down";
  el("pnlPos").textContent = S.me.qty !== 0
    ? (S.me.qty > 0 ? "多 " : "空 ") + (Math.abs(S.me.qty) >= 10000 ? (Math.abs(S.me.qty) / 10000).toFixed(1) + "萬" : Math.abs(S.me.qty).toLocaleString() + "股")
    : "空手";
  el("pnlCash").textContent = fmtWan(S.me.cash);
  el("pnlMaint").textContent = maintText;
  el("pnlMaint").className = maintCls;
  el("repayBtn").classList.toggle("hidden", S.me.loan <= 0);
  renderTrendInfo();

  updateEstimate();
  if (S.opp) {
    const oppRet = equityOf(S.opp, price) / S.startCash - 1;
    el("duelMeRet").textContent = pct(ret);
    el("duelMeRet").className = "duel-ret " + (ret >= 0 ? "up" : "down");
    el("duelOppRet").textContent = pct(oppRet);
    el("duelOppRet").className = "duel-ret " + (oppRet >= 0 ? "up" : "down");
    const share = clamp(0.5 + (ret - oppRet) * 2.5, 0.04, 0.96);
    el("duelBarMe").style.width = (share * 100) + "%";
    el("duelFeed").innerHTML = S.duelFeed.map(t => "<div>" + t + "</div>").join("") || "<div>對手觀望中…</div>";
  }
  drawChart();
}
function renderTrendInfo() {
  if (!S) return;
  const bars = visibleBars();
  const unit = S.mode === "swing" ? "日" : "根";
  const maNow = maOf(bars, 20, bars.length - 1);
  let text;
  if (maNow === null) {
    text = "趨勢線資料累積中…";
  } else {
    const price = curPrice();
    const above = price >= maNow;
    let streak = 0;
    for (let i = bars.length - 1; i >= 0; i--) {
      const m = maOf(bars, 20, i);
      if (m === null) break;
      if ((bars[i].c >= m) === above) streak++; else break;
    }
    const dist = (price / maNow - 1) * 100;
    const maPrev = maOf(bars, 20, bars.length - 6);
    let slope = "走平";
    if (maPrev !== null) {
      const d = (maNow / maPrev - 1) * 100;
      if (d > 0.15) slope = "上揚"; else if (d < -0.15) slope = "下彎";
    }
    text = "趨勢線" + (above ? "上方" : "下方") + "第" + streak + unit + " · " + (dist >= 0 ? "+" : "") + dist.toFixed(1) + "% · " + slope;
  }
  if (save.stats.winStreak >= 2) text = "🔥 " + save.stats.winStreak + " 連勝中 · " + text;
  el("trendInfo").textContent = text;
}
function updateEstimate() {
  if (!S) return;
  const qty = parseInt(el("qtyInput").value, 10) || 0;
  const price = curPrice();
  const amt = qty * price;
  el("tradeEstimate").textContent = qty > 0
    ? "約 " + fmt(amt) + " · 費 " + fmt(tradeFee(amt)) +
      (marginOn && S.me.qty >= 0 ? " · 自備 " + fmt(amt * 0.4) : "") +
      " · 買上限 " + (marginOn ? maxMarginQty(S.me, price) : maxBuyQty(S.me, price)) + " 股 · 券上限 " + maxShortQty(S.me, price) + " 股"
    : "輸入股數後顯示估算。";
}

/* ---------- 結算 ---------- */
function gradeOf(ret) {
  if (ret >= 0.3) return "S";
  if (ret >= 0.15) return "A";
  if (ret >= 0.05) return "B";
  if (ret >= 0) return "C";
  if (ret >= -0.1) return "D";
  return "E";
}
function renderResult(meRet, oppRet, duelWin, coins, xp) {
  show("resultScreen");
  const eq = equityOf(S.me, curPrice());
  el("resultTitle").textContent = (S.mode === "swing" ? "波段場" : "當沖場") + "結算 · " + S.stock.name;
  el("resultGrade").textContent = gradeOf(meRet);
  const winRate = S.me.closedTrades ? Math.round(S.me.wins / S.me.closedTrades * 100) : 0;
  el("resultSummary").innerHTML =
    "<p>最終資產 <strong>" + fmt(eq) + "</strong>，報酬率 <strong class=\"" + (meRet >= 0 ? "up" : "down") + "\">" + pct(meRet) + "</strong></p>" +
    "<p class=\"muted\">交易 " + S.me.trades + " 筆 · 勝率 " + winRate + "% · 最大回撤 " + (S.me.maxDD * 100).toFixed(1) + "% · 情境代碼 " + S.seedLabel + "</p>" +
    (S.blind ? "<p class=\"muted\">盲測揭曉：你操作的股票是 " + S.stock.name + "（" + S.stock.sector + "）</p>" : "");
  el("resultDuel").innerHTML = S.opp
    ? "<p>對決 " + S.oppCfg.avatar + " " + S.oppCfg.name + "：" + (duelWin ? "🏆 你贏了！" : "對手獲勝") +
      "（你 " + pct(meRet) + " vs 對手 " + pct(oppRet) + "）</p>"
    : "";
  el("resultRewards").innerHTML = "獎勵：+" + coins + " 啾吉幣 · +" + xp + " 經驗值（目前 " + tierOf(save.xp).name + " Lv " + levelOf(save.xp) + "）" +
    (S._extraNotes && S._extraNotes.length ? "<br>" + S._extraNotes.join("<br>") : "");
  el("resultMsg").textContent = "";
  drawEquity();
}

/* ---------- 播放控制 ---------- */
function stopPlay() {
  if (playTimer) { clearInterval(playTimer); playTimer = null; }
  const b = el("playBtn");
  if (b) b.textContent = "▶ 播放";
}
function togglePlay() {
  if (playTimer) { stopPlay(); return; }
  el("playBtn").textContent = "⏸ 暫停";
  const interval = S && S.mode === "day" ? 650 : 900;
  playTimer = setInterval(() => {
    advance(1);
    if (!S || S.finished) stopPlay();
  }, interval / playSpeed);
}

/* ---------- 商店與戰績 ---------- */
function renderShop() {
  const box = el("shopList");
  box.innerHTML = "";
  for (const item of SHOP_ITEMS) {
    const owned = item.id === "vip" ? isVip() : !!save.entitlements[item.id];
    const row = document.createElement("div");
    row.className = "shop-row";
    row.innerHTML = "<span><strong>" + item.name + "</strong><br><span class=\"muted small\">" + item.desc +
      (item.priceTwd ? " · 正式價 NT$" + item.priceTwd : "") + "</span></span>";
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = owned ? "已開通" : item.coins + " 啾吉幣";
    b.disabled = owned;
    b.addEventListener("click", () => buyItem(item));
    row.appendChild(b);
    box.appendChild(row);
  }
}
function buyItem(item) {
  if (save.coins < item.coins) {
    el("shopMsg").textContent = "啾吉幣不足，先完成任務賺幣吧。";
    return;
  }
  save.coins -= item.coins;
  if (item.id === "vip") save.entitlements.vip = Date.now() + 30 * 24 * 3600 * 1000;
  else save.entitlements[item.id] = true;
  persist();
  el("shopMsg").textContent = "已開通：" + item.name;
  renderShop();
  renderLobby();
}
function renderRecords() {
  const box = el("recordsList");
  if (!save.records.length) { box.innerHTML = "<p class=\"muted\">尚無戰績，完成一場交易後會記錄在這裡。</p>"; return; }
  box.innerHTML = save.records.map(r =>
    "<div class=\"record-row\"><span>" + r.date + " · " + (r.mode === "swing" ? "波段" : "當沖") + " · " + r.stock + " · " + r.duel + "</span><strong class=\"" + (r.ret >= 0 ? "up" : "down") + "\">" + pct(r.ret) + "</strong></div>"
  ).join("");
}

/* ---------- 事件綁定 ---------- */
function segBind(id, attr, cb) {
  const root = el(id);
  if (!root) return;
  root.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of el(id).querySelectorAll("button")) x.classList.remove("active");
    b.classList.add("active");
    cb(b.dataset[attr]);
  });
}
function bindEvents() {
  el("startGameBtn").addEventListener("click", createProfile);
  el("continueBtn").addEventListener("click", enterLobby);
  el("playerName").addEventListener("keydown", e => { if (e.key === "Enter") createProfile(); });
  el("resetBtn").addEventListener("click", () => {
    if (confirm("確定要刪除角色與所有進度，重新創建嗎？")) {
      save = defaultSave();
      persist();
      show("createScreen");
      el("continueBtn").classList.add("hidden");
    }
  });
  el("helpBtn").addEventListener("click", () => el("helpModal").classList.remove("hidden"));
  el("closeHelpBtn").addEventListener("click", () => el("helpModal").classList.add("hidden"));
  document.querySelectorAll("#bottomNav button").forEach(b => {
    b.addEventListener("click", () => {
      const nav = b.dataset.nav;
      if (nav === "shop") { renderShop(); el("shopModal").classList.remove("hidden"); return; }
      if (nav === "records") { renderRecords(); el("recordsModal").classList.remove("hidden"); return; }
      document.querySelectorAll("#bottomNav button").forEach(x => x.classList.toggle("active", x === b));
      el("lobbyBoardPage").classList.toggle("hidden", nav !== "board");
      el("lobbyChallengePage").classList.toggle("hidden", nav !== "challenge");
    });
  });
  el("closeShopBtn").addEventListener("click", () => el("shopModal").classList.add("hidden"));
  el("closeRecordsBtn").addEventListener("click", () => el("recordsModal").classList.add("hidden"));
  el("adRewardBtn").addEventListener("click", () => {
    const today = new Date().toISOString().slice(0, 10);
    if (save.lastAdDate === today) { el("shopMsg").textContent = "今天的獎勵已領過了，明天再來。"; return; }
    save.lastAdDate = today;
    save.coins += 20;
    persist();
    el("shopMsg").textContent = "已領取 20 啾吉幣（模擬廣告）。";
    renderLobby();
  });

  el("modeSwingBtn").addEventListener("click", () => startSession("swing"));
  el("modeDayBtn").addEventListener("click", () => startSession("day"));
  lobbyCash = 1000000; // 起始資金固定 100 萬

  document.querySelectorAll("#tradeTabs .tab").forEach(t => {
    t.addEventListener("click", () => {
      document.querySelectorAll("#tradeTabs .tab").forEach(x => x.classList.toggle("active", x === t));
      ["orderTab", "accountTab", "logTab"].forEach(id => el(id).classList.toggle("hidden", id !== t.dataset.ttab));
    });
  });
  lobbyDuel = "off";
  let resetArmed = false;
  function resetCapital() {
    save.run = { stage: 0, capital: 1000000, best: save.run.best, bestStage: save.run.bestStage, finished: false };
    persist();
    resetArmed = false;
    el("resetCapitalBtn").textContent = "重置資產";
    renderLobby();
    el("lobbyMsg").textContent = "資產已重置為 100 萬，從第 1 關重新開始。";
  }
  el("resetCapitalBtn").addEventListener("click", () => {
    if (save.run.finished || resetArmed) { resetCapital(); return; }
    resetArmed = true;
    el("resetCapitalBtn").textContent = "確定重置？再按一次";
    setTimeout(() => { resetArmed = false; el("resetCapitalBtn").textContent = "重置資產"; }, 3000);
  });
  el("resultResetBtn").addEventListener("click", () => { resetCapital(); enterLobby(); });
  el("dailyBtn").addEventListener("click", () => { pendingDaily = true; startSession("swing"); });
  el("regenMarketBtn").addEventListener("click", () => {
    save.marketSeed = Math.floor(Math.random() * 2147483647) >>> 0;
    save.market = generateMarket(save.marketSeed);
    lobbyStockId = save.market[0].id;
    persist();
    renderLobby();
    el("lobbyMsg").textContent = "已重新產生你的專屬市場（8 檔新股票），下一場隨機指派。";
  });
  segBind("speedSeg", "speed", v => {
    playSpeed = parseInt(v, 10);
    if (playTimer) { stopPlay(); togglePlay(); }
  });
  el("playBtn").addEventListener("click", togglePlay);
  el("stepBtn").addEventListener("click", () => advance(1));
  el("step10Btn").addEventListener("click", () => advance(10));
  el("finishBtn").addEventListener("click", () => { if (S) finishSession(); });
  el("maToggle").addEventListener("change", drawChart);
  el("volToggle").addEventListener("change", drawChart);
  el("macdToggle").addEventListener("change", drawChart);

  el("marginToggleBtn").addEventListener("click", () => {
    marginOn = !marginOn;
    el("marginToggleBtn").textContent = marginOn ? "融資：開" : "融資：關";
    el("marginToggleBtn").classList.toggle("on", marginOn);
    updateEstimate();
  });
  el("qtyMinus").addEventListener("click", () => {
    const q = parseInt(el("qtyInput").value, 10) || 1000;
    el("qtyInput").value = Math.max(100, q - 100);
    updateEstimate();
  });
  el("qtyPlus").addEventListener("click", () => {
    const q = parseInt(el("qtyInput").value, 10) || 1000;
    el("qtyInput").value = q + 100;
    updateEstimate();
  });
  el("buyBtn").addEventListener("click", () => {
    if (!S) return;
    if (S.me.qty < 0) myTrade("cover");
    else myTrade(marginOn ? "marginBuy" : "buy");
  });
  el("repayBtn").addEventListener("click", () => {
    if (!S || S.finished) return;
    const r = repayLoan(S.me);
    if (!r.ok) { el("tradeMsg").textContent = r.msg; return; }
    el("tradeMsg").textContent = "";
    logLine(progressLabel() + " 償還融資 " + fmt(r.qty) + "，融資金額剩 " + fmt(S.me.loan) + "。");
    renderTrade();
  });
  el("shortBtn").addEventListener("click", () => {
    if (!S) return;
    if (S.me.qty > 0) myTrade("sell");
    else myTrade("short");
  });
  el("flatBtn").addEventListener("click", () => {
    if (!S || S.finished) return;
    const r = flatAll(S.me, curPrice(), true);
    el("tradeMsg").textContent = r.ok ? "已全部平倉。" : r.msg;
    if (r.ok) logLine(progressLabel() + " 全部平倉 @ " + fmtPrice(curPrice()));
    renderTrade();
  });
  el("qtyInput").addEventListener("input", updateEstimate);
  document.querySelectorAll("[data-qty]").forEach(b => {
    b.addEventListener("click", () => { el("qtyInput").value = b.dataset.qty; updateEstimate(); });
  });
  el("pct25Btn").addEventListener("click", () => setQtyByCash(0.25));
  el("pct50Btn").addEventListener("click", () => setQtyByCash(0.5));
  el("maxBtn").addEventListener("click", () => setQtyByCash(1));

  el("chart").addEventListener("mousemove", e => {
    if (!S || !S._geom) return;
    const rect = el("chart").getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const i = Math.floor((mx - S._geom.padL) / S._geom.step);
    if (i < 0 || i >= S._geom.barsLen) return;
    const b = S.bars[i];
    const label = S.mode === "swing" ? "第 " + (i - S.startIdx + 1) + " 日" : barTimeLabel(i);
    el("barInfo").textContent = label + "　開 " + fmtPrice(b.o) + "　高 " + fmtPrice(b.h) + "　低 " + fmtPrice(b.l) + "　收 " + fmtPrice(b.c) + "　量 " + b.v.toLocaleString() + " 張";
  });

  el("againBtn").addEventListener("click", () => { el("seedInput").value = ""; startSession(); });
  el("backLobbyBtn").addEventListener("click", enterLobby);
  el("shareBtn").addEventListener("click", () => {
    const meRet = equityOf(S.me, curPrice()) / S.startCash - 1;
    const text = "我在《啾吉股海人生》" + (S.mode === "swing" ? "波段場" : "當沖場") + "操作 " + S.stock.name +
      "，報酬率 " + pct(meRet) + "，評級 " + gradeOf(meRet) +
      (S.opp ? "，對決 " + S.oppCfg.name + (meRet > equityOf(S.opp, curPrice()) / S.startCash - 1 ? " 獲勝！" : " 惜敗") : "") +
      "。情境代碼 " + S.seedLabel + "，來挑戰同一段行情：https://yuum1bb.github.io/stock-trading-game/";
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => { el("resultMsg").textContent = "戰績已複製，貼到 LINE 或社群就能分享。"; });
    } else el("resultMsg").textContent = text;
  });
  window.addEventListener("resize", () => { if (S && !el("tradeScreen").classList.contains("hidden")) drawChart(); });
}
function setQtyByCash(frac) {
  if (!S) return;
  const price = curPrice();
  let q;
  if (S.me.qty < 0) q = Math.floor(-S.me.qty * frac);
  else if (S.me.qty > 0) q = Math.floor(S.me.qty * frac);
  else q = Math.floor((marginOn ? maxMarginQty(S.me, price) : maxBuyQty(S.me, price)) * frac);
  if (q < 1) q = 1;
  el("qtyInput").value = q;
  updateEstimate();
}

/* ---------- 初始化 ---------- */
function init() {
  renderAvatars();
  bindEvents();
  if (save.profile) {
    el("continueBtn").classList.remove("hidden");
    selectedAvatar = save.profile.avatar || AVATARS[0];
    el("playerName").value = save.profile.name;
    renderAvatars();
  }
  show("createScreen");
}
/* 以實際可視高度為準，避免手機瀏覽器工具列遮住底部按鈕 */
function fitAppHeight() {
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  document.documentElement.style.setProperty("--app-h", h + "px");
  if (S && !el("tradeScreen").classList.contains("hidden")) requestAnimationFrame(drawChart);
}
window.addEventListener("resize", fitAppHeight);
window.addEventListener("orientationchange", () => setTimeout(fitAppHeight, 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", fitAppHeight);
  window.visualViewport.addEventListener("scroll", fitAppHeight);
}
fitAppHeight();

document.addEventListener("DOMContentLoaded", init);
