"use strict";
/* 芋圓股市大亨 v2：擬真台股模擬 + 可盈利營運架構（前端模擬版）
   正式營運時，帳號、排行榜、付費驗證需改由後端處理，見 GAME_DESIGN.md */
const SAVE_KEY = "taro-stock-tycoon-save-v2";
const OLD_SAVE_KEY = "taro-stock-tycoon-save-v1";
const SEASON_DAYS = 60;
const TIMES = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30"];
const AVATARS = ["🐂", "🐻", "🦊", "🐯", "🐰", "🦉", "🐼", "🚀"];
const STYLES = {
  conservative: { name: "保守型", desc: "起始資金 $1,000,000。手續費與證交稅減半，適合穩穩累積資產。", cash: 1000000, feeRate: 0.0007125, taxRate: 0.0015, marginLimit: 0 },
  balanced: { name: "平衡型", desc: "起始資金 $1,100,000。標準費率，攻守兼備的新手推薦。", cash: 1100000, feeRate: 0.001425, taxRate: 0.003, marginLimit: 0 },
  aggressive: { name: "進取型", desc: "起始資金 $1,000,000。可融資買股（現金最低 -$500,000），負現金每天收 0.05% 利息，維持率不足會被強制賣股。", cash: 1000000, feeRate: 0.001425, taxRate: 0.003, marginLimit: 500000 },
  daytrader: { name: "當沖型", desc: "起始資金 $1,000,000。證交稅減半，適合頻繁進出，但頻繁交易仍會被手續費侵蝕。", cash: 1000000, feeRate: 0.001425, taxRate: 0.0015, marginLimit: 0 }
};
const STOCK_DEFS = [
  { id: "YUAN", name: "芋圓半導體", sector: "AI 晶片", price: 1120, vol: 0.035, beta: 1.4, drift: 0.0012, liq: 400000, div: 0 },
  { id: "CLOUD", name: "雲端軟體", sector: "軟體服務", price: 320, vol: 0.025, beta: 1.1, drift: 0.0008, liq: 300000, div: 0 },
  { id: "BIO", name: "生技醫療", sector: "生技", price: 210, vol: 0.045, beta: 0.9, drift: 0.0004, liq: 180000, div: 0 },
  { id: "SUN", name: "太陽綠能", sector: "綠能", price: 120, vol: 0.028, beta: 1.0, drift: 0.0006, liq: 250000, div: 1.2 },
  { id: "TEA", name: "珍奶科技", sector: "消費", price: 88, vol: 0.02, beta: 0.8, drift: 0.0005, liq: 220000, div: 1.0 },
  { id: "SHIP", name: "航運物流", sector: "航運", price: 65, vol: 0.032, beta: 1.2, drift: 0.0002, liq: 350000, div: 0 },
  { id: "NIGHT", name: "夜市零售", sector: "零售", price: 45, vol: 0.018, beta: 0.7, drift: 0.0004, liq: 200000, div: 0.5 },
  { id: "BANK", name: "安心金融", sector: "金融", price: 38, vol: 0.012, beta: 0.6, drift: 0.0005, liq: 500000, div: 0.8 }
];
const EVENTS = [
  { text: "AI 伺服器需求爆發，晶片供應鏈全面受惠。", sector: "AI 晶片", effect: 0.06 },
  { text: "雲端訂閱成長優於預期，軟體股走強。", sector: "軟體服務", effect: 0.045 },
  { text: "新藥臨床試驗傳出好消息，生技股大漲。", sector: "生技", effect: 0.08 },
  { text: "臨床試驗結果不如預期，生技股重挫。", sector: "生技", effect: -0.075 },
  { text: "政府加碼綠能補助，太陽能族群走揚。", sector: "綠能", effect: 0.05 },
  { text: "國際油價下跌，航運成本降低。", sector: "航運", effect: 0.04 },
  { text: "颱風影響港口作業，航運股承壓。", sector: "航運", effect: -0.05 },
  { text: "連假消費熱絡，零售與餐飲概念股走強。", sector: "零售", effect: 0.035 },
  { text: "央行維持利率不變，金融股平穩上漲。", sector: "金融", effect: 0.02 },
  { text: "市場擔憂升息，成長股全面回檔。", sector: null, effect: -0.03 },
  { text: "外資大舉買超台股，市場氣氛熱絡。", sector: null, effect: 0.025 },
  { text: "財報季來臨，投資人趨於保守。", sector: null, effect: -0.015 }
];
const NPC_DEFS = [
  { name: "阿牛", avatar: "🐂", skill: 0.0018, vol: 0.02 },
  { name: "熊大", avatar: "🐻", skill: -0.0005, vol: 0.012 },
  { name: "狐狸姐", avatar: "🦊", skill: 0.0012, vol: 0.028 },
  { name: "虎哥", avatar: "🐯", skill: 0.0006, vol: 0.035 },
  { name: "貓頭鷹博士", avatar: "🦉", skill: 0.0015, vol: 0.015 }
];
const MISSIONS = [
  { id: "firstTrade", name: "完成第一筆交易", reward: 5000, coins: 20 },
  { id: "diversify", name: "同時持有 3 檔不同股票", reward: 10000, coins: 30 },
  { id: "profit10", name: "總資產報酬率達到 +10%", reward: 20000, coins: 50 },
  { id: "profit30", name: "總資產報酬率達到 +30%", reward: 50000, coins: 100 },
  { id: "survive", name: "撐過第 30 個交易日", reward: 15000, coins: 40 },
  { id: "rank1", name: "登上排行榜第 1 名", reward: 30000, coins: 80 }
];
const TITLES = [
  { min: -1, title: "新手投資人" }, { min: 0.05, title: "市場觀察家" },
  { min: 0.15, title: "操盤手" }, { min: 0.3, title: "交易高手" },
  { min: 0.6, title: "股市大亨" }, { min: 1.0, title: "傳奇股神" }
];
const SHOP_ITEMS = [
  { id: "vip", name: "VIP 月卡", realPrice: "NT$149 / 月", coinPrice: 500, desc: "交易手續費再 5 折、專屬稱號與每日登入芋圓幣。訂閱制是遊戲最穩定的收入來源。" },
  { id: "pass", name: "賽季通行證（進階）", realPrice: "NT$299 / 賽季", coinPrice: 800, desc: "經驗值 2 倍，解鎖進階通行證獎勵（芋圓幣、造型、稱號）。" },
  { id: "analytics", name: "進階分析包", realPrice: "NT$99（一次性）", coinPrice: 300, desc: "解鎖股票強弱分數與籌碼提示，幫助決策但不保證獲利。" },
  { id: "skin", name: "金色頭像框", realPrice: "300 芋圓幣", coinPrice: 300, desc: "純外觀造型，不影響排行榜公平性。" },
  { id: "adfree", name: "移除廣告", realPrice: "NT$79（一次性）", coinPrice: 250, desc: "移除獎勵廣告入口，改為每日直接領取少量芋圓幣。" }
];

let selectedAvatar = AVATARS[0];
let selectedStyle = "balanced";
let state = null;
let autoTimer = null;
let adTimer = null;

const $ = (id) => document.getElementById(id);
const fmt = (n) => "$" + Math.round(n).toLocaleString("zh-TW");
const fmtPrice = (n) => Number(n).toFixed(2);
const fmtPct = (n) => (n >= 0 ? "+" : "") + (n * 100).toFixed(2) + "%";
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

function tickSize(p) {
  if (p < 10) return 0.01; if (p < 50) return 0.05; if (p < 100) return 0.1;
  if (p < 500) return 0.5; if (p < 1000) return 1; return 5;
}
function roundToTick(p) {
  const t = tickSize(p);
  return Math.max(t, Math.round(p / t) * t);
}
function seedHistory(basePrice, vol) {
  const hist = []; let p = basePrice * (0.82 + Math.random() * 0.2);
  for (let i = 0; i < 30; i++) { p = Math.max(1, p * (1 + randn() * vol)); hist.push(roundToTick(p)); }
  hist.push(basePrice); return hist;
}
function newGame(name, avatar, styleKey) {
  const style = STYLES[styleKey];
  const stocks = STOCK_DEFS.map((d) => ({ ...d, prevPrice: d.price, dayOpen: d.price, volume: 0, attention: false, history: seedHistory(d.price, d.vol) }));
  stocks.forEach((s) => { s.price = s.history[s.history.length - 1]; s.prevPrice = s.history[s.history.length - 2]; s.dayOpen = s.price; });
  return {
    version: 2, player: { name, avatar, styleKey },
    day: 1, tick: 0, cash: style.cash, startCash: style.cash,
    holdings: {}, stocks, selectedId: "YUAN",
    npcs: NPC_DEFS.map((n) => ({ ...n, netWorth: 1000000 })),
    logs: [`第 1 天 09:00：${name} 以${style.name}身分進場，起始資金 ${fmt(style.cash)}。`],
    news: "市場開盤，祝你交易順利。先挑一檔股票小額試單，熟悉操作。",
    missionsDone: {}, trades: 0, endless: false, finished: false,
    netWorthHistory: [style.cash], pendingOrders: [], orderSeq: 1,
    coins: 100, xp: 0, owned: {}, adCountToday: 0, sentiment: 0, passClaimed: {}
  };
}
function migrate(s) {
  if (!s) return null;
  s.pendingOrders = s.pendingOrders || []; s.orderSeq = s.orderSeq || 1;
  s.coins = s.coins ?? 100; s.xp = s.xp ?? 0; s.owned = s.owned || {};
  s.adCountToday = s.adCountToday || 0; s.sentiment = s.sentiment || 0; s.passClaimed = s.passClaimed || {};
  s.tick = s.tick || 0;
  (s.stocks || []).forEach((st) => { const d = STOCK_DEFS.find((x) => x.id === st.id) || {}; st.liq = st.liq || d.liq || 200000; st.div = st.div ?? d.div ?? 0; st.dayOpen = st.dayOpen || st.price; st.volume = st.volume || 0; });
  return s;
}
function stockById(id) { return state.stocks.find((s) => s.id === id); }
function holdingsValue() { return Object.entries(state.holdings).reduce((sum, [id, h]) => sum + h.qty * stockById(id).price, 0); }
function netWorth() { return state.cash + holdingsValue(); }
function returnRate() { return netWorth() / state.startCash - 1; }
function playerRank() {
  const all = [{ name: state.player.name, netWorth: netWorth(), me: true }, ...state.npcs.map((n) => ({ name: n.name, netWorth: n.netWorth, me: false }))];
  all.sort((a, b) => b.netWorth - a.netWorth);
  return { rank: all.findIndex((x) => x.me) + 1, all };
}
function titleFor(rate) { let t = TITLES[0].title; TITLES.forEach((x) => { if (rate >= x.min) t = x.title; }); return t; }
function passLevel() { return Math.floor(state.xp / 100) + 1; }
function addXp(n) { state.xp += state.owned.pass ? n * 2 : n; }
function save() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_SAVE_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch (e) { return null; }
}
function feeRates() {
  const st = STYLES[state.player.styleKey];
  return { feeRate: state.owned.vip ? st.feeRate * 0.5 : st.feeRate, taxRate: st.taxRate, marginLimit: st.marginLimit };
}

function renderCreate() {
  $("avatarGrid").innerHTML = AVATARS.map((a) => `<button type="button" class="avatar-btn ${a === selectedAvatar ? "selected" : ""}" data-avatar="${a}">${a}</button>`).join("");
  document.querySelectorAll("[data-avatar]").forEach((b) => b.addEventListener("click", () => { selectedAvatar = b.dataset.avatar; renderCreate(); }));
  $("styleGrid").innerHTML = Object.entries(STYLES).map(([k, s]) => `<button type="button" class="style-card ${k === selectedStyle ? "selected" : ""}" data-style="${k}"><strong>${s.name}</strong><span>${s.desc}</span></button>`).join("");
  document.querySelectorAll("[data-style]").forEach((b) => b.addEventListener("click", () => { selectedStyle = b.dataset.style; renderCreate(); }));
  const saved = loadSave();
  $("continueBtn").classList.toggle("hidden", !saved);
  if (saved) $("continueBtn").textContent = `繼續上次的遊戲（${saved.player.name} · 第 ${saved.day} 天）`;
}
function showScreen(name) {
  $("createScreen").classList.toggle("hidden", name !== "create");
  $("gameScreen").classList.toggle("hidden", name !== "game");
  $("endScreen").classList.toggle("hidden", name !== "end");
}
function strengthScore(s) {
  const h = s.history.slice(-10);
  const mom = h[h.length - 1] / h[0] - 1;
  return clamp(Math.round(50 + mom * 300), 1, 99);
}
function nextEventDay(step) { const r = state.day % step; return r === 0 ? state.day : state.day + (step - r); }

function render() {
  if (!state) return;
  const nw = netWorth(); const rate = returnRate(); const { rank, all } = playerRank();
  $("playerAvatar").textContent = state.player.avatar;
  $("playerAvatar").style.borderColor = state.owned.skin ? "#fbbf24" : "";
  $("playerAvatar").style.borderWidth = state.owned.skin ? "3px" : "";
  $("playerNameLabel").textContent = state.player.name + (state.owned.vip ? " · VIP" : "");
  $("playerTitle").textContent = `${titleFor(rate)} · ${STYLES[state.player.styleKey].name} · 通行證 Lv.${passLevel()}`;
  $("statDay").textContent = state.endless ? `第 ${state.day} 天 ${TIMES[state.tick]}` : `${state.day} / ${SEASON_DAYS} · ${TIMES[state.tick]}`;
  $("statNetWorth").textContent = fmt(nw);
  $("statCash").textContent = fmt(state.cash);
  $("statCoins").textContent = state.coins.toLocaleString();
  const retEl = $("statReturn"); retEl.textContent = fmtPct(rate); retEl.className = rate >= 0 ? "up" : "down";
  $("statRank").textContent = `第 ${rank} 名`;
  $("newsBox").textContent = state.news;
  $("calendarBox").innerHTML = `下一次股息日：第 ${nextEventDay(15)} 天（金融、綠能、消費、零售）<br>下一次財報日：第 ${nextEventDay(20)} 天<br>賽季結算：第 ${SEASON_DAYS} 天${state.endless ? "（已進入無限模式）" : ""}<br>今日獎勵廣告：${state.adCountToday} / 5 次`;
  const lvl = passLevel(); const prog = state.xp % 100;
  $("passBox").innerHTML = `等級 Lv.${lvl}（${state.owned.pass ? "進階通行證" : "免費通行證"}）<div class="progress"><div style="width:${prog}%"></div></div>經驗 ${prog} / 100 · 每升 1 級可領芋圓幣<br><button id="claimPassBtn" class="ghost-btn" type="button">領取通行證獎勵</button>`;
  const claimBtn = $("claimPassBtn"); if (claimBtn) claimBtn.addEventListener("click", claimPass);

  $("stockList").innerHTML = state.stocks.map((s) => {
    const chg = s.price / s.prevPrice - 1;
    const dayChg = s.price / s.dayOpen - 1;
    const held = state.holdings[s.id] ? ` · 持有 ${state.holdings[s.id].qty} 股` : "";
    const warn = s.attention ? " · ⚠注意股" : "";
    const score = state.owned.analytics ? ` · 強弱 ${strengthScore(s)}` : "";
    return `<button type="button" class="stock-item ${s.id === state.selectedId ? "selected" : ""}" data-stock="${s.id}">
      <span><span class="nm">${s.name}</span><br><span class="meta">${s.id} · ${s.sector}${held}${warn}${score}<br>量 ${Math.round(s.volume).toLocaleString()} 股</span></span>
      <span class="pr">${fmtPrice(s.price)}<br><span class="${dayChg >= 0 ? "up" : "down"}">日 ${fmtPct(dayChg)}</span><br><span class="${chg >= 0 ? "up" : "down"}">${fmtPct(chg)}</span></span>
    </button>`;
  }).join("");
  document.querySelectorAll("[data-stock]").forEach((b) => b.addEventListener("click", () => { state.selectedId = b.dataset.stock; $("limitPrice").value = stockById(state.selectedId).price; save(); render(); }));

  const s = stockById(state.selectedId);
  const chg = s.price / s.prevPrice - 1;
  $("selectedName").textContent = s.name;
  $("selectedMeta").textContent = `${s.id} · ${s.sector} · 波動度 ${(s.vol * 100).toFixed(1)}% · 跳動單位 ${tickSize(s.price)}${s.div ? ` · 每 15 天配息 $${s.div}/股` : ""}`;
  $("selectedPrice").textContent = fmtPrice(s.price);
  const chEl = $("selectedChange"); chEl.textContent = fmtPct(chg); chEl.className = "change " + (chg >= 0 ? "up" : "down");
  drawChart(s); updateEstimate(); renderPending();

  const entries = Object.entries(state.holdings).filter(([, h]) => h.qty > 0);
  $("portfolioList").innerHTML = entries.length ? entries.map(([id, h]) => {
    const st = stockById(id); const val = h.qty * st.price;
    const pnl = (st.price - h.avgCost) * h.qty; const pnlRate = st.price / h.avgCost - 1;
    return `<div class="holding"><strong>${st.name}</strong>（${id}）<br>${h.qty.toLocaleString()} 股 · 均價 ${fmtPrice(h.avgCost)} · 現價 ${fmtPrice(st.price)}<br>市值 ${fmt(val)} · <span class="${pnl >= 0 ? "up" : "down"}">${pnl >= 0 ? "+" : ""}${fmt(pnl)}（${fmtPct(pnlRate)}）</span></div>`;
  }).join("") : `<p class="empty">目前沒有持股。從左側選一檔股票，輸入股數後按買進。</p>`;

  $("missionList").innerHTML = MISSIONS.map((m) => `<div class="mission ${state.missionsDone[m.id] ? "done" : ""}">${state.missionsDone[m.id] ? "✅" : "⬜"} ${m.name}<br><span class="muted">獎勵 ${fmt(m.reward)} + ${m.coins} 芋圓幣</span></div>`).join("");
  $("rankList").innerHTML = all.map((r, i) => `<div class="rank-row ${r.me ? "me" : ""}"><strong>第 ${i + 1} 名</strong> ${r.me ? state.player.avatar + " " : ""}${r.name}${r.me ? "（你）" : ""}<br>總資產 ${fmt(r.netWorth)}</div>`).join("");
  $("logList").innerHTML = state.logs.slice(-40).reverse().map((l) => `<div class="log-row">${l}</div>`).join("");
  renderShop();
}
function renderShop() {
  $("shopList").innerHTML = SHOP_ITEMS.map((it) => {
    const owned = state.owned[it.id];
    return `<div class="shop-item"><strong>${it.name}</strong><div class="price">${it.realPrice} · 模擬價 ${it.coinPrice} 芋圓幣</div><p class="muted small">${it.desc}</p><button type="button" class="primary-btn" data-buy="${it.id}" ${owned ? "disabled" : ""}>${owned ? "已擁有" : `用 ${it.coinPrice} 芋圓幣購買（模擬）`}</button></div>`;
  }).join("");
  document.querySelectorAll("[data-buy]").forEach((b) => b.addEventListener("click", () => buyShopItem(b.dataset.buy)));
  const adBtn = $("adRewardBtn");
  if (state.owned.adfree) { adBtn.textContent = "每日領取 20 芋圓幣（已移除廣告）"; }
}
function buyShopItem(id) {
  const it = SHOP_ITEMS.find((x) => x.id === id);
  if (!it || state.owned[id]) return;
  if (state.coins < it.coinPrice) { $("shopMsg").textContent = `芋圓幣不足，需要 ${it.coinPrice}，你有 ${state.coins}。可完成任務或看獎勵廣告取得。`; return; }
  state.coins -= it.coinPrice; state.owned[id] = true;
  state.logs.push(`商店購買：${it.name}（模擬付費，正式版將由金流驗證）。`);
  $("shopMsg").textContent = `購買成功：${it.name} 已開通。`;
  save(); render();
}
function claimPass() {
  const lvl = passLevel(); let gained = 0;
  for (let l = 1; l < lvl; l++) {
    if (!state.passClaimed[l]) { state.passClaimed[l] = true; gained += state.owned.pass ? 50 : 20; }
  }
  if (gained > 0) { state.coins += gained; state.logs.push(`領取賽季通行證獎勵 ${gained} 芋圓幣。`); }
  save(); render();
}
function drawChart(s) {
  const canvas = $("chart"); const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const data = s.history.slice(-40);
  const ma = (n) => data.map((_, i) => { const slice = s.history.slice(Math.max(0, s.history.length - 40 + i - n + 1), s.history.length - 40 + i + 1); return slice.reduce((a, b) => a + b, 0) / slice.length; });
  const ma5 = ma(5), ma20 = ma(20);
  const allVals = [...data, ...ma5, ...ma20];
  const min = Math.min(...allVals), max = Math.max(...allVals);
  const pad = (max - min) * 0.15 || 1;
  const y = (v) => h - 24 - ((v - (min - pad)) / ((max + pad) - (min - pad))) * (h - 48);
  const x = (i) => 16 + (i / (data.length - 1)) * (w - 32);
  ctx.strokeStyle = "#2c3a5c"; ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, (h / 4) * i); ctx.lineTo(w, (h / 4) * i); ctx.stroke(); }
  const line = (arr, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); arr.forEach((v, i) => { i === 0 ? ctx.moveTo(x(i), y(v)) : ctx.lineTo(x(i), y(v)); }); ctx.stroke(); };
  if ($("maToggle").checked) { line(ma5, "#60a5fa", 1.5); line(ma20, "#c084fc", 1.5); }
  line(data, data[data.length - 1] >= data[0] ? "#f87171" : "#34d399", 3);
  const held = state.holdings[s.id];
  if (held && held.qty > 0) {
    ctx.strokeStyle = "#fbbf24"; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, y(held.avgCost)); ctx.lineTo(w, y(held.avgCost)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#fbbf24"; ctx.font = "14px sans-serif"; ctx.fillText("你的成本 " + fmtPrice(held.avgCost), 18, y(held.avgCost) - 8);
  }
  ctx.fillStyle = "#9fb0d0"; ctx.font = "13px sans-serif";
  ctx.fillText("高 " + fmtPrice(max) + ($("maToggle").checked ? " · 藍 MA5 · 紫 MA20" : ""), 16, 20);
  ctx.fillText("低 " + fmtPrice(min), 16, h - 8);
}
function tradeCost(side, qty, price) {
  const { feeRate, taxRate } = feeRates();
  const amount = qty * price;
  const fee = Math.max(20, amount * feeRate);
  const tax = side === "sell" ? amount * taxRate : 0;
  return { amount, fee, tax, total: side === "buy" ? amount + fee : amount - fee - tax };
}
function slippedPrice(side, qty, s) {
  const slip = clamp(qty / s.liq * 0.01 + Math.random() * 0.0008, 0, 0.004);
  return roundToTick(side === "buy" ? s.price * (1 + slip) : s.price * (1 - slip));
}
function updateEstimate() {
  if (!state) return;
  const s = stockById(state.selectedId);
  const qty = Math.max(0, parseInt($("qtyInput").value, 10) || 0);
  const buy = tradeCost("buy", qty, s.price); const sell = tradeCost("sell", qty, s.price);
  const held = state.holdings[s.id] ? state.holdings[s.id].qty : 0;
  const type = $("orderType").value;
  $("tradeEstimate").textContent = qty > 0 ? `${type === "market" ? "市價單將以接近現價成交（含滑價）" : "委託單將在盤中推進觸價時成交"}。買進約需 ${fmt(buy.total)}（含手續費 ${fmt(buy.fee)}）；賣出約得 ${fmt(sell.total)}（含費稅 ${fmt(sell.fee + sell.tax)}）。你目前持有 ${held.toLocaleString()} 股。` : `你目前持有 ${held.toLocaleString()} 股。`;
}
function setTradeMsg(msg) { $("tradeMsg").textContent = msg; }
function pendingSellQty(stockId) { return state.pendingOrders.filter((o) => o.stockId === stockId && o.side === "sell").reduce((a, o) => a + o.qty, 0); }

function executeTrade(side, qty, s, reason) {
  const price = slippedPrice(side, qty, s);
  const { marginLimit } = feeRates();
  if (side === "buy") {
    const c = tradeCost("buy", qty, price);
    const power = state.cash + marginLimit;
    if (c.total > power) { if (!reason) setTradeMsg(`資金不足。需要 ${fmt(c.total)}，可用購買力 ${fmt(power)}。`); return false; }
    const h = state.holdings[s.id] || { qty: 0, avgCost: 0 };
    h.avgCost = (h.avgCost * h.qty + c.total) / (h.qty + qty); h.qty += qty;
    state.holdings[s.id] = h; state.cash -= c.total; state.trades++; addXp(10);
    state.logs.push(`第 ${state.day} 天 ${TIMES[state.tick]}：${reason || ""}買進 ${s.name} ${qty.toLocaleString()} 股 @ ${fmtPrice(price)}，支出 ${fmt(c.total)}。`);
    if (!reason) setTradeMsg(`買進成功：${s.name} ${qty.toLocaleString()} 股 @ ${fmtPrice(price)}。`);
  } else {
    const h = state.holdings[s.id];
    if (!h || h.qty < qty) { if (!reason) setTradeMsg("持股不足，無法賣出這麼多。"); return false; }
    const c = tradeCost("sell", qty, price);
    const pnl = c.total - h.avgCost * qty;
    h.qty -= qty; if (h.qty === 0) delete state.holdings[s.id];
    state.cash += c.total; state.trades++; addXp(pnl > 0 ? 20 : 10);
    state.logs.push(`第 ${state.day} 天 ${TIMES[state.tick]}：${reason || ""}賣出 ${s.name} ${qty.toLocaleString()} 股 @ ${fmtPrice(price)}，收入 ${fmt(c.total)}，損益 ${pnl >= 0 ? "+" : ""}${fmt(pnl)}。`);
    if (!reason) setTradeMsg(`賣出成功，損益 ${pnl >= 0 ? "+" : ""}${fmt(pnl)}。`);
  }
  checkMissions(); return true;
}
function doTrade(side, qtyOverride) {
  const s = stockById(state.selectedId);
  const qty = qtyOverride || parseInt($("qtyInput").value, 10);
  if (!qty || qty <= 0) { setTradeMsg("請輸入正確的股數。"); return; }
  const type = $("orderType").value;
  if (type === "market" || qtyOverride) { executeTrade(side, qty, s, ""); save(); render(); return; }
  const limit = parseFloat($("limitPrice").value);
  if (!limit || limit <= 0) { setTradeMsg("限價/停損單請先填委託價格。"); return; }
  if (side === "sell") {
    const held = state.holdings[s.id] ? state.holdings[s.id].qty : 0;
    if (held - pendingSellQty(s.id) < qty) { setTradeMsg("可用持股不足（含已委託賣出數量）。"); return; }
  }
  state.pendingOrders.push({ id: state.orderSeq++, stockId: s.id, side, qty, type, price: roundToTick(limit), day: state.day });
  state.logs.push(`第 ${state.day} 天 ${TIMES[state.tick]}：委託${side === "buy" ? "買進" : "賣出"} ${s.name} ${qty.toLocaleString()} 股，${type === "limit" ? "限價" : "停損/突破"} ${fmtPrice(limit)}。`);
  setTradeMsg("委託已送出，盤中推進觸價時會自動成交。");
  save(); render();
}
function renderPending() {
  $("pendingList").innerHTML = state.pendingOrders.length ? state.pendingOrders.map((o) => {
    const s = stockById(o.stockId);
    return `<div class="pending-row"><span>${o.side === "buy" ? "買進" : "賣出"} ${s.name} ${o.qty.toLocaleString()} 股<br><span class="muted">${o.type === "limit" ? "限價" : "停損/突破"} ${fmtPrice(o.price)} · 現價 ${fmtPrice(s.price)}</span></span><button type="button" class="ghost-btn" data-cancel="${o.id}">取消</button></div>`;
  }).join("") : `<p class="empty">目前沒有未成交委託。</p>`;
  document.querySelectorAll("[data-cancel]").forEach((b) => b.addEventListener("click", () => {
    state.pendingOrders = state.pendingOrders.filter((o) => o.id !== Number(b.dataset.cancel));
    save(); render();
  }));
}
function checkPending() {
  const remaining = [];
  state.pendingOrders.forEach((o) => {
    const s = stockById(o.stockId);
    let hit = false;
    if (o.type === "limit") hit = o.side === "buy" ? s.price <= o.price : s.price >= o.price;
    if (o.type === "stop") hit = o.side === "buy" ? s.price >= o.price : s.price <= o.price;
    if (hit) {
      const ok = executeTrade(o.side, o.qty, s, `委託觸價（${fmtPrice(o.price)}）`);
      if (!ok) { state.logs.push(`委託未能成交：${s.name} ${o.qty} 股，資金或持股不足，已取消。`); }
    } else remaining.push(o);
  });
  state.pendingOrders = remaining;
}
function checkMissions() {
  const rate = returnRate();
  const checks = {
    firstTrade: state.trades >= 1,
    diversify: Object.keys(state.holdings).length >= 3,
    profit10: rate >= 0.1, profit30: rate >= 0.3,
    survive: state.day >= 30,
    rank1: playerRank().rank === 1 && state.day > 1
  };
  MISSIONS.forEach((m) => {
    if (checks[m.id] && !state.missionsDone[m.id]) {
      state.missionsDone[m.id] = true; state.cash += m.reward; state.coins += m.coins; addXp(50);
      state.logs.push(`任務完成：${m.name}，獎勵 ${fmt(m.reward)} + ${m.coins} 芋圓幣已入帳。`);
    }
  });
}
function moveMarket(scale, event) {
  state.sentiment = clamp(state.sentiment * 0.72 + randn() * 0.008, -0.03, 0.03);
  const sectorShock = {};
  state.stocks.forEach((s) => { if (!(s.sector in sectorShock)) sectorShock[s.sector] = randn() * 0.008 * scale; });
  state.stocks.forEach((s) => {
    s.prevPrice = s.price;
    const volBoost = s.attention ? 1.5 : 1;
    let change = (s.drift + state.sentiment * s.beta + sectorShock[s.sector] + randn() * s.vol * volBoost) * scale;
    if (event && (!event.sector || event.sector === s.sector)) change += event.effect * scale * (0.6 + Math.random() * 0.7);
    change = clamp(change, -0.1, 0.1);
    const limitPrice = roundToTick(s.dayOpen * (change >= 0 ? 1.1 : 0.9));
    let next = roundToTick(Math.max(1, s.price * (1 + change)));
    next = change >= 0 ? Math.min(next, limitPrice) : Math.max(next, limitPrice);
    s.price = next;
    s.volume += Math.round(s.liq * (0.02 + Math.random() * 0.08) * scale * (1 + Math.abs(change) * 8));
    s.history.push(s.price); if (s.history.length > 120) s.history.shift();
  });
}
function marginCheck() {
  const hv = holdingsValue();
  if (state.cash < 0 && hv > 0 && netWorth() < hv * 0.35) {
    const entries = Object.entries(state.holdings).sort((a, b) => b[1].qty * stockById(b[0]).price - a[1].qty * stockById(a[0]).price);
    if (entries.length) {
      const [id, h] = entries[0];
      const sellQty = Math.max(1, Math.floor(h.qty * 0.3));
      state.logs.push(`融資維持率不足！系統強制賣出 ${stockById(id).name} ${sellQty} 股降低風險。`);
      executeTrade("sell", sellQty, stockById(id), "融資追繳：");
      state.news = "融資維持率不足，系統已強制賣出部分持股。融資交易風險很高，請降低槓桿。";
    }
  }
}
function nextTick() {
  if (state.finished) return;
  if (state.tick >= TIMES.length - 1) { closeDay(); return; }
  state.tick++;
  moveMarket(0.32, null);
  checkPending(); marginCheck();
  state.netWorthHistory.push(netWorth());
  save(); render();
}
function closeDay() {
  const event = Math.random() < 0.6 ? EVENTS[Math.floor(Math.random() * EVENTS.length)] : null;
  moveMarket(0.45, event);
  checkPending();
  state.stocks.forEach((s) => {
    const dayChg = s.price / s.dayOpen - 1;
    s.attention = Math.abs(dayChg) > 0.07;
    if (s.attention) state.logs.push(`${s.name} 單日漲跌 ${fmtPct(dayChg)}，列為注意股，隔日波動可能放大。`);
  });
  state.npcs.forEach((n) => { n.netWorth = Math.max(50000, n.netWorth * (1 + n.skill + randn() * n.vol + state.sentiment * 0.5)); });
  if (state.cash < 0) {
    const interest = Math.abs(state.cash) * 0.0005;
    state.cash -= interest; state.logs.push(`融資利息扣除 ${fmt(interest)}。`);
  }
  state.day++; state.tick = 0; state.adCountToday = 0; addXp(5);
  state.stocks.forEach((s) => { s.dayOpen = s.price; s.volume = 0; });
  if (state.owned.vip) { state.coins += 5; state.logs.push("VIP 每日登入獎勵 +5 芋圓幣。"); }
  let notes = [];
  if (state.day % 15 === 0) {
    state.stocks.filter((s) => s.div > 0).forEach((s) => {
      const h = state.holdings[s.id];
      if (h && h.qty > 0) { const pay = h.qty * s.div; state.cash += pay; notes.push(`${s.name} 配息 ${fmt(pay)}`); }
      s.price = roundToTick(Math.max(1, s.price - s.div * 0.9)); s.dayOpen = s.price; s.history.push(s.price);
    });
    if (notes.length) state.logs.push(`股息入帳：${notes.join("、")}。`);
    notes.push("今日為股息發放日，配息股已除息調整");
  }
  if (state.day % 20 === 0) {
    const picks = [...state.stocks].sort(() => Math.random() - 0.5).slice(0, 2);
    picks.forEach((s) => {
      const surprise = (Math.random() < 0.5 ? -1 : 1) * (0.03 + Math.random() * 0.05);
      s.price = roundToTick(Math.max(1, s.price * (1 + surprise))); s.dayOpen = s.price; s.history.push(s.price);
      notes.push(`${s.name} 財報${surprise >= 0 ? "優於" : "不如"}預期 ${fmtPct(surprise)}`);
    });
    state.logs.push(`財報日：${notes.slice(-2).join("；")}。`);
  }
  state.netWorthHistory.push(netWorth());
  state.news = [event ? event.text : (state.sentiment >= 0 ? "市場氣氛偏多，投資人追價意願上升。" : "市場氣氛偏空，投資人逢高調節。"), ...notes].join(" ");
  state.logs.push(`第 ${state.day} 天 09:00 開盤：${state.news}`);
  checkPending(); marginCheck(); checkMissions();
  if (!state.endless && state.day > SEASON_DAYS) { finishSeason(); return; }
  if (netWorth() <= 10000) {
    state.cash += 200000;
    state.logs.push("資產瀕臨破產，遊戲給予 $200,000 緊急救援金。請降低部位、分散風險。");
    state.news = "你差點破產！救援金已入帳，記得分散投資、不要融資硬拗。";
  }
  save(); render();
}
function finishSeason() {
  state.finished = true; stopAuto(); save();
  const rate = returnRate(); const { rank, all } = playerRank();
  $("endAvatar").textContent = state.player.avatar;
  $("endSummary").innerHTML = `${state.player.name} 完成 60 天賽季<br>最終總資產 <strong>${fmt(netWorth())}</strong>，報酬率 <strong>${fmtPct(rate)}</strong><br>最終排名第 ${rank} 名，獲得稱號「${titleFor(rate)}」<br>通行證 Lv.${passLevel()}，持有 ${state.coins} 芋圓幣`;
  $("endRankList").innerHTML = all.map((r, i) => `<div class="rank-row ${r.me ? "me" : ""}">第 ${i + 1} 名 · ${r.name}${r.me ? "（你）" : ""} · ${fmt(r.netWorth)}</div>`).join("");
  showScreen("end");
}
function startAuto() { stopAuto(); autoTimer = setInterval(() => { if (!state.finished) nextTick(); }, 1800); $("autoBtn").textContent = "自動推進：開"; }
function stopAuto() { if (autoTimer) clearInterval(autoTimer); autoTimer = null; const b = $("autoBtn"); if (b) b.textContent = "自動推進：關"; }

function bindEvents() {
  $("startGameBtn").addEventListener("click", () => {
    const name = $("playerName").value.trim();
    if (!name) { $("createError").textContent = "請先輸入角色名稱。"; return; }
    $("createError").textContent = "";
    state = newGame(name, selectedAvatar, selectedStyle);
    $("limitPrice").value = stockById(state.selectedId).price;
    save(); showScreen("game"); render();
  });
  $("continueBtn").addEventListener("click", () => {
    const saved = loadSave(); if (!saved) return;
    state = saved; $("limitPrice").value = stockById(state.selectedId).price;
    if (state.finished) finishSeason(); else { showScreen("game"); render(); }
  });
  $("resetBtn").addEventListener("click", () => {
    if (!confirm("確定要刪除目前進度，重新創建角色嗎？")) return;
    localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_SAVE_KEY);
    state = null; stopAuto(); renderCreate(); showScreen("create");
  });
  $("buyBtn").addEventListener("click", () => doTrade("buy"));
  $("sellBtn").addEventListener("click", () => doTrade("sell"));
  $("sellAllBtn").addEventListener("click", () => { const h = state.holdings[state.selectedId]; doTrade("sell", h ? h.qty : 0); });
  $("qtyInput").addEventListener("input", updateEstimate);
  $("orderType").addEventListener("change", updateEstimate);
  $("maToggle").addEventListener("change", () => render());
  document.querySelectorAll("[data-qty]").forEach((b) => b.addEventListener("click", () => { $("qtyInput").value = b.dataset.qty; updateEstimate(); }));
  $("maxBuyBtn").addEventListener("click", () => {
    const s = stockById(state.selectedId); const { feeRate, marginLimit } = feeRates();
    const power = state.cash + marginLimit;
    let qty = Math.floor(power / (s.price * (1 + feeRate)));
    while (qty > 0 && tradeCost("buy", qty, s.price).total > power) qty--;
    $("qtyInput").value = Math.max(0, qty); updateEstimate();
  });
  $("nextTickBtn").addEventListener("click", nextTick);
  $("nextDayBtn").addEventListener("click", closeDay);
  $("autoBtn").addEventListener("click", () => { autoTimer ? stopAuto() : startAuto(); });
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    ["portfolioTab", "rankTab", "shopTab", "logTab"].forEach((id) => $(id).classList.toggle("hidden", id !== t.dataset.tab));
  }));
  $("helpBtn").addEventListener("click", () => $("helpModal").classList.remove("hidden"));
  $("closeHelpBtn").addEventListener("click", () => $("helpModal").classList.add("hidden"));
  $("helpModal").addEventListener("click", (e) => { if (e.target === $("helpModal")) $("helpModal").classList.add("hidden"); });
  $("continueEndlessBtn").addEventListener("click", () => { state.endless = true; state.finished = false; save(); showScreen("game"); render(); });
  $("newSeasonBtn").addEventListener("click", () => {
    const p = state.player; const keep = { coins: state.coins, owned: state.owned };
    state = newGame(p.name, p.avatar, p.styleKey);
    state.coins = keep.coins; state.owned = keep.owned;
    save(); showScreen("game"); render();
  });
  $("adRewardBtn").addEventListener("click", () => {
    if (state.adCountToday >= 5) { $("shopMsg").textContent = "今日獎勵廣告次數已用完，明天再來。"; return; }
    const btn = $("adRewardBtn"); btn.disabled = true;
    if (state.owned.adfree) {
      state.coins += 20; state.adCountToday++; btn.disabled = false;
      $("shopMsg").textContent = "已領取每日 20 芋圓幣。"; save(); render(); return;
    }
    let sec = 5; btn.textContent = `廣告播放中（模擬）… ${sec} 秒`;
    adTimer = setInterval(() => {
      sec--;
      if (sec <= 0) {
        clearInterval(adTimer); btn.disabled = false; btn.textContent = "看獎勵廣告領 20 芋圓幣（模擬）";
        state.coins += 20; state.adCountToday++; addXp(5);
        $("shopMsg").textContent = "廣告獎勵入帳：+20 芋圓幣。正式版將串接獎勵廣告 SDK。";
        save(); render();
      } else btn.textContent = `廣告播放中（模擬）… ${sec} 秒`;
    }, 1000);
  });
}

renderCreate();
bindEvents();
const existing = loadSave();
if (existing && !existing.finished) {
  state = existing;
  $("limitPrice").value = stockById(state.selectedId).price;
  showScreen("game"); render();
} else showScreen("create");
