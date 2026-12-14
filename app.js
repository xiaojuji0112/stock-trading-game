"use strict";
/* 韭菜的逆襲：波段場（6個月日K）/ 當沖場（一整天5分K）
   原創設計：程式、美術與文案皆為原創；帳號與排行榜由 Supabase 雲端處理。 */
const SAVE_KEY = "taro-stock-tycoon-save-v3";

const AVATARS = ["f1","f2","f3","f4","f5","f6","f7","f8","f9","f10","m1","m2","m3","m4","m5","m6","m7","m8","m9","m10", "🐰", "🐂", "🐻", "🦊", "🐯", "🦁", "🐱", "🐶", "🐼", "🐨", "🐷", "🐸", "🐵", "🐔", "🦉", "🐢", "🐍", "🦓", "🐙", "🦈", "🐳", "🦅", "🐺", "🦌", "🐘", "🦒", "🦩", "🐝", "🦋", "🦛", "🦏", "🐊"];
/* ---------- 可愛人物頭像（SVG） ---------- */
function avatarHtml(v, framed) {
  const inner = avatarInner(v);
  return framed ? '<span class="avatar-wrap">' + inner + '<img class="dragon-frame" src="' + DRAGON_FRAME + '" alt=""></span>' : inner;
}
function avatarInner(v) {
  if (typeof v === "string" && v.startsWith("data:image")) return '<img class="avatar-img" src="' + v + '" alt="">';
  if (typeof AVATAR_IMGS !== "undefined" && AVATAR_IMGS[v]) return '<img class="avatar-img" src="' + AVATAR_IMGS[v] + '" alt="">';
  return '<span class="avatar-emoji">' + (v && String(v).length <= 4 ? v : "🦊") + '</span>';
}
function setAvatarEl(elm, v) { if (!elm) return; elm.innerHTML = avatarHtml(v); }

const TIERS = [
  { min: 0, name: "青銅交易員" },
  { min: 300, name: "白銀交易員" },
  { min: 800, name: "黃金交易員" },
  { min: 1600, name: "白金操盤手" },
  { min: 3000, name: "鑽石操盤手" },
  { min: 5500, name: "大師操盤手" },
  { min: 9000, name: "傳奇操盤手" }
];


/* ---------- 台股股票庫 ---------- */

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

const TW_STOCKS = [
{ id: "1101", name: "台泥", sector: "水泥", base: 24.4 },
{ id: "1102", name: "亞泥", sector: "水泥", base: 32.0 },
{ id: "1103", name: "嘉泥", sector: "水泥", base: 12.2 },
{ id: "1104", name: "環泥", sector: "水泥", base: 26.1 },
{ id: "1108", name: "幸福", sector: "水泥", base: 9.91 },
{ id: "1109", name: "信大", sector: "水泥", base: 11.9 },
{ id: "1110", name: "東泥", sector: "水泥", base: 14.1 },
{ id: "1201", name: "味全", sector: "食品", base: 10.95 },
{ id: "1203", name: "味王", sector: "食品", base: 40.8 },
{ id: "1210", name: "大成", sector: "食品", base: 52.5 },
{ id: "1213", name: "大飲", sector: "食品", base: 6.88 },
{ id: "1215", name: "卜蜂", sector: "食品", base: 103.5 },
{ id: "1216", name: "統一", sector: "食品", base: 78.7 },
{ id: "1217", name: "愛之味", sector: "食品", base: 9.09 },
{ id: "1218", name: "泰山", sector: "食品", base: 11.35 },
{ id: "1219", name: "福壽", sector: "食品", base: 11.2 },
{ id: "1220", name: "台榮", sector: "食品", base: 9.23 },
{ id: "1225", name: "福懋油", sector: "食品", base: 23.5 },
{ id: "1227", name: "佳格", sector: "食品", base: 23.25 },
{ id: "1229", name: "聯華", sector: "食品", base: 42.25 },
{ id: "1231", name: "聯華食", sector: "食品", base: 72.2 },
{ id: "1232", name: "大統益", sector: "食品", base: 172.0 },
{ id: "1233", name: "天仁", sector: "食品", base: 27.0 },
{ id: "1234", name: "黑松", sector: "食品", base: 31.05 },
{ id: "1235", name: "興泰", sector: "食品", base: 31.05 },
{ id: "1236", name: "宏亞", sector: "食品", base: 26.8 },
{ id: "1240", name: "茂生農經", sector: "農業科技", base: 52.1 },
{ id: "1256", name: "鮮活果汁-KY", sector: "食品", base: 160.0 },
{ id: "1259", name: "安心", sector: "觀光餐旅", base: 73.7 },
{ id: "1264", name: "德麥", sector: "食品", base: 242.5 },
{ id: "1268", name: "漢來美食", sector: "觀光餐旅", base: 167.0 },
{ id: "1294", name: "漢田生技", sector: "食品", base: 50.6 },
{ id: "1295", name: "生合", sector: "食品", base: 39.35 },
{ id: "1301", name: "台塑", sector: "塑膠", base: 59.7 },
{ id: "1303", name: "南亞", sector: "塑膠", base: 247.0 },
{ id: "1304", name: "台聚", sector: "塑膠", base: 10.35 },
{ id: "1305", name: "華夏", sector: "塑膠", base: 9.99 },
{ id: "1307", name: "三芳", sector: "塑膠", base: 25.8 },
{ id: "1308", name: "亞聚", sector: "塑膠", base: 11.85 },
{ id: "1309", name: "台達化", sector: "塑膠", base: 10.35 },
{ id: "1310", name: "台苯", sector: "塑膠", base: 7.25 },
{ id: "1312", name: "國喬", sector: "塑膠", base: 10.6 },
{ id: "1313", name: "聯成", sector: "塑膠", base: 10.6 },
{ id: "1314", name: "中石化", sector: "塑膠", base: 7.12 },
{ id: "1315", name: "達新", sector: "塑膠", base: 67.9 },
{ id: "1316", name: "上曜", sector: "建材營造", base: 8.78 },
{ id: "1319", name: "東陽", sector: "汽車", base: 70.4 },
{ id: "1321", name: "大洋", sector: "塑膠", base: 33.5 },
{ id: "1323", name: "永裕", sector: "塑膠", base: 22.6 },
{ id: "1324", name: "地球", sector: "塑膠", base: 8.71 },
{ id: "1325", name: "恆大", sector: "塑膠", base: 25.2 },
{ id: "1326", name: "台化", sector: "塑膠", base: 62.6 },
{ id: "1336", name: "台翰", sector: "電子零組件", base: 15.1 },
{ id: "1337", name: "再生-KY", sector: "塑膠", base: 3.49 },
{ id: "1338", name: "廣華-KY", sector: "汽車", base: 13.6 },
{ id: "1339", name: "昭輝", sector: "汽車", base: 37.05 },
{ id: "1340", name: "勝悅-KY", sector: "塑膠", base: 4.08 },
{ id: "1341", name: "富林-KY", sector: "塑膠", base: 62.8 },
{ id: "1342", name: "八貫", sector: "其他", base: 94.0 },
{ id: "1402", name: "遠東新", sector: "紡織", base: 25.8 },
{ id: "1409", name: "新纖", sector: "紡織", base: 22.35 },
{ id: "1410", name: "南染", sector: "紡織", base: 21.5 },
{ id: "1413", name: "宏洲", sector: "紡織", base: 8.88 },
{ id: "1414", name: "東和", sector: "紡織", base: 17.4 },
{ id: "1416", name: "廣豐", sector: "其他", base: 15.95 },
{ id: "1417", name: "嘉裕", sector: "紡織", base: 7.22 },
{ id: "1418", name: "東華", sector: "紡織", base: 50 },
{ id: "1419", name: "新紡", sector: "紡織", base: 57.2 },
{ id: "1423", name: "利華", sector: "紡織", base: 50 },
{ id: "1432", name: "大魯閣", sector: "運動休閒", base: 13.65 },
{ id: "1434", name: "福懋", sector: "紡織", base: 15.85 },
{ id: "1435", name: "中福", sector: "其他", base: 16.9 },
{ id: "1436", name: "華友聯", sector: "建材營造", base: 35.75 },
{ id: "1437", name: "勤益控", sector: "其他", base: 29.5 },
{ id: "1438", name: "三地開發", sector: "建材營造", base: 19.95 },
{ id: "1439", name: "雋揚", sector: "建材營造", base: 27.95 },
{ id: "1440", name: "南紡", sector: "紡織", base: 11.0 },
{ id: "1441", name: "大東", sector: "紡織", base: 8.02 },
{ id: "1442", name: "名軒", sector: "建材營造", base: 25.4 },
{ id: "1443", name: "立益物流", sector: "其他", base: 22.5 },
{ id: "1444", name: "力麗", sector: "紡織", base: 6.19 },
{ id: "1445", name: "大宇", sector: "紡織", base: 9.11 },
{ id: "1446", name: "宏和", sector: "紡織", base: 12.5 },
{ id: "1447", name: "力鵬", sector: "紡織", base: 5.95 },
{ id: "1449", name: "佳和", sector: "紡織", base: 10.05 },
{ id: "1451", name: "年興", sector: "紡織", base: 16.75 },
{ id: "1452", name: "宏益", sector: "紡織", base: 10.0 },
{ id: "1453", name: "大將", sector: "建材營造", base: 9.87 },
{ id: "1454", name: "台富", sector: "紡織", base: 12.1 },
{ id: "1455", name: "集盛", sector: "紡織", base: 7.99 },
{ id: "1456", name: "怡華", sector: "建材營造", base: 13.85 },
{ id: "1457", name: "宜進", sector: "紡織", base: 12.85 },
{ id: "1459", name: "聯發", sector: "紡織", base: 16.5 },
{ id: "1460", name: "宏遠", sector: "紡織", base: 6.13 },
{ id: "1463", name: "強盛新", sector: "紡織", base: 16.25 },
{ id: "1464", name: "得力", sector: "紡織", base: 9.83 },
{ id: "1465", name: "偉全", sector: "紡織", base: 10.05 },
{ id: "1466", name: "聚隆", sector: "紡織", base: 13.85 },
{ id: "1467", name: "南緯", sector: "紡織", base: 7.56 },
{ id: "1468", name: "昶和", sector: "紡織", base: 13.65 },
{ id: "1470", name: "大統新創", sector: "紡織", base: 50 },
{ id: "1471", name: "首利", sector: "電子零組件", base: 7.37 },
{ id: "1472", name: "三洋實業", sector: "建材營造", base: 89.2 },
{ id: "1473", name: "台南", sector: "紡織", base: 14.75 },
{ id: "1474", name: "弘裕", sector: "紡織", base: 9.7 },
{ id: "1475", name: "業旺", sector: "紡織", base: 23.4 },
{ id: "1476", name: "儒鴻", sector: "紡織", base: 389.0 },
{ id: "1477", name: "聚陽", sector: "紡織", base: 272.0 },
{ id: "1503", name: "士電", sector: "電機", base: 162.0 },
{ id: "1504", name: "東元", sector: "電機", base: 58.9 },
{ id: "1506", name: "正道", sector: "電機", base: 8.48 },
{ id: "1512", name: "瑞利", sector: "汽車", base: 5.18 },
{ id: "1513", name: "中興電", sector: "電機", base: 137.5 },
{ id: "1514", name: "亞力", sector: "電機", base: 74.8 },
{ id: "1515", name: "力山", sector: "電機", base: 24.2 },
{ id: "1516", name: "川飛", sector: "其他", base: 18.05 },
{ id: "1517", name: "利奇", sector: "電機", base: 10.0 },
{ id: "1519", name: "華城", sector: "電機", base: 494.5 },
{ id: "1521", name: "大億", sector: "汽車", base: 24.05 },
{ id: "1522", name: "堤維西", sector: "汽車", base: 21.45 },
{ id: "1524", name: "耿鼎", sector: "汽車", base: 24.5 },
{ id: "1525", name: "江申", sector: "汽車", base: 62.0 },
{ id: "1526", name: "日馳", sector: "電機", base: 13.85 },
{ id: "1527", name: "鑽全", sector: "電機", base: 26.8 },
{ id: "1528", name: "恩德", sector: "電機", base: 20.85 },
{ id: "1529", name: "樂事綠能", sector: "電機", base: 11.1 },
{ id: "1530", name: "亞崴", sector: "電機", base: 25.2 },
{ id: "1531", name: "高林股", sector: "電機", base: 10.1 },
{ id: "1532", name: "勤美", sector: "電機", base: 21.45 },
{ id: "1533", name: "車王電", sector: "汽車", base: 23.1 },
{ id: "1535", name: "中宇", sector: "電機", base: 42.1 },
{ id: "1536", name: "和大", sector: "汽車", base: 36.5 },
{ id: "1537", name: "廣隆", sector: "電機", base: 112.0 },
{ id: "1538", name: "正峰", sector: "電機", base: 50 },
{ id: "1539", name: "巨庭", sector: "電機", base: 13.35 },
{ id: "1540", name: "喬福", sector: "電機", base: 17.75 },
{ id: "1541", name: "錩泰", sector: "電機", base: 18.25 },
{ id: "1558", name: "伸興", sector: "電機", base: 105.0 },
{ id: "1560", name: "中砂", sector: "電機", base: 702.0 },
{ id: "1563", name: "巧新", sector: "汽車", base: 52.1 },
{ id: "1565", name: "精華", sector: "生技醫療", base: 82.4 },
{ id: "1568", name: "倉佑", sector: "汽車", base: 25.15 },
{ id: "1569", name: "濱川", sector: "電腦周邊", base: 74.5 },
{ id: "1570", name: "力肯", sector: "電機", base: 30.1 },
{ id: "1580", name: "新麥", sector: "電機", base: 93.7 },
{ id: "1582", name: "信錦", sector: "電子零組件", base: 60.1 },
{ id: "1583", name: "程泰", sector: "電機", base: 44.7 },
{ id: "1584", name: "精剛", sector: "其他", base: 16.95 },
{ id: "1586", name: "和勤", sector: "電機", base: 16.8 },
{ id: "1587", name: "吉茂", sector: "汽車", base: 18.0 },
{ id: "1590", name: "亞德客-KY", sector: "電機", base: 981.0 },
{ id: "1591", name: "駿吉-KY", sector: "電機", base: 43.65 },
{ id: "1593", name: "祺驊", sector: "運動休閒", base: 30.35 },
{ id: "1595", name: "川寶", sector: "半導體", base: 56.7 },
{ id: "1597", name: "直得", sector: "電機", base: 116.5 },
{ id: "1598", name: "岱宇", sector: "運動休閒", base: 18.55 },
{ id: "1599", name: "宏佳騰", sector: "電機", base: 21.25 },
{ id: "1603", name: "華電", sector: "電器電纜", base: 30.5 },
{ id: "1604", name: "聲寶", sector: "電器電纜", base: 20.95 },
{ id: "1605", name: "華新", sector: "電器電纜", base: 29.1 },
{ id: "1608", name: "華榮", sector: "電器電纜", base: 26.5 },
{ id: "1609", name: "大亞", sector: "電器電纜", base: 26.8 },
{ id: "1611", name: "中電", sector: "電器電纜", base: 9.62 },
{ id: "1612", name: "宏泰", sector: "電器電纜", base: 28.6 },
{ id: "1614", name: "三洋電", sector: "電器電纜", base: 30.85 },
{ id: "1615", name: "大山", sector: "電器電纜", base: 41.25 },
{ id: "1616", name: "億泰", sector: "電器電纜", base: 15.05 },
{ id: "1617", name: "榮星", sector: "電器電纜", base: 16.6 },
{ id: "1618", name: "合機", sector: "電器電纜", base: 30.45 },
{ id: "1623", name: "大東電", sector: "電器電纜", base: 168.5 },
{ id: "1626", name: "艾美特-KY", sector: "電器電纜", base: 9.24 },
{ id: "1702", name: "南僑", sector: "食品", base: 26.95 },
{ id: "1707", name: "葡萄王", sector: "生技醫療", base: 76.4 },
{ id: "1708", name: "東鹼", sector: "化學", base: 45.35 },
{ id: "1709", name: "和益", sector: "化學", base: 39.7 },
{ id: "1710", name: "東聯", sector: "化學", base: 15.45 },
{ id: "1711", name: "永光", sector: "化學", base: 33.5 },
{ id: "1712", name: "興農", sector: "化學", base: 39.75 },
{ id: "1713", name: "國化", sector: "化學", base: 40.8 },
{ id: "1714", name: "和桐", sector: "化學", base: 13.0 },
{ id: "1717", name: "長興", sector: "化學", base: 52.3 },
{ id: "1718", name: "中纖", sector: "化學", base: 8.06 },
{ id: "1720", name: "生達", sector: "生技醫療", base: 54.0 },
{ id: "1721", name: "國慶科技", sector: "化學", base: 15.2 },
{ id: "1722", name: "台肥", sector: "化學", base: 36.55 },
{ id: "1723", name: "中碳", sector: "化學", base: 71.7 },
{ id: "1725", name: "元禎", sector: "化學", base: 27.6 },
{ id: "1726", name: "永記", sector: "化學", base: 73.8 },
{ id: "1727", name: "中華化", sector: "化學", base: 68.3 },
{ id: "1730", name: "花仙子", sector: "化學", base: 50.3 },
{ id: "1731", name: "美吾華", sector: "生技醫療", base: 21.5 },
{ id: "1732", name: "毛寶", sector: "化學", base: 22.8 },
{ id: "1733", name: "五鼎", sector: "生技醫療", base: 29.75 },
{ id: "1734", name: "杏輝", sector: "生技醫療", base: 27.8 },
{ id: "1735", name: "日勝化", sector: "化學", base: 17.5 },
{ id: "1736", name: "喬山", sector: "運動休閒", base: 102.0 },
{ id: "1737", name: "臺鹽", sector: "食品", base: 29.6 },
{ id: "1742", name: "台蠟", sector: "化學", base: 18.4 },
{ id: "1752", name: "南光", sector: "生技醫療", base: 28.55 },
{ id: "1760", name: "寶齡富錦", sector: "生技醫療", base: 52.3 },
{ id: "1762", name: "中化生", sector: "生技醫療", base: 28.3 },
{ id: "1773", name: "勝一", sector: "化學", base: 139.0 },
{ id: "1776", name: "展宇", sector: "化學", base: 15.0 },
{ id: "1777", name: "生泰", sector: "生技醫療", base: 71.9 },
{ id: "1780", name: "立弘", sector: "食品", base: 24.0 },
{ id: "1781", name: "合世", sector: "生技醫療", base: 7.47 },
{ id: "1783", name: "和康生", sector: "生技醫療", base: 34.0 },
{ id: "1784", name: "訊聯", sector: "生技醫療", base: 46.05 },
{ id: "1785", name: "光洋科", sector: "其他電子", base: 82.5 },
{ id: "1786", name: "科妍", sector: "生技醫療", base: 42.1 },
{ id: "1788", name: "杏昌", sector: "生技醫療", base: 124.0 },
{ id: "1789", name: "神隆", sector: "生技醫療", base: 18.6 },
{ id: "1795", name: "美時", sector: "生技醫療", base: 123.5 },
{ id: "1796", name: "金穎生技", sector: "食品", base: 23.0 },
{ id: "1799", name: "易威", sector: "生技醫療", base: 29.2 },
{ id: "1802", name: "台玻", sector: "玻璃陶瓷", base: 64.6 },
{ id: "1805", name: "寶徠", sector: "建材營造", base: 9.71 },
{ id: "1806", name: "冠軍", sector: "玻璃陶瓷", base: 6.31 },
{ id: "1808", name: "潤隆", sector: "建材營造", base: 44.9 },
{ id: "1809", name: "中釉", sector: "玻璃陶瓷", base: 32.45 },
{ id: "1810", name: "和成", sector: "玻璃陶瓷", base: 18.8 },
{ id: "1813", name: "寶利徠", sector: "生技醫療", base: 10.0 },
{ id: "1815", name: "富喬", sector: "電子零組件", base: 113.0 },
{ id: "1817", name: "凱撒衛", sector: "玻璃陶瓷", base: 39.5 },
{ id: "1903", name: "士紙", sector: "造紙", base: 41.5 },
{ id: "1904", name: "正隆", sector: "造紙", base: 19.6 },
{ id: "1905", name: "華紙", sector: "造紙", base: 9.97 },
{ id: "1906", name: "寶隆", sector: "造紙", base: 9.09 },
{ id: "1907", name: "永豐餘", sector: "造紙", base: 24.55 },
{ id: "1909", name: "榮成", sector: "造紙", base: 8.23 },
{ id: "2002", name: "中鋼", sector: "鋼鐵", base: 17.7 },
{ id: "2006", name: "東和鋼鐵", sector: "鋼鐵", base: 90.1 },
{ id: "2007", name: "燁興", sector: "鋼鐵", base: 5.46 },
{ id: "2008", name: "高興昌", sector: "鋼鐵", base: 30.0 },
{ id: "2009", name: "第一銅", sector: "鋼鐵", base: 29.2 },
{ id: "2010", name: "春源", sector: "鋼鐵", base: 21.95 },
{ id: "2012", name: "春雨", sector: "鋼鐵", base: 13.6 },
{ id: "2013", name: "中鋼構", sector: "鋼鐵", base: 39.2 },
{ id: "2014", name: "中鴻", sector: "鋼鐵", base: 13.45 },
{ id: "2015", name: "豐興", sector: "鋼鐵", base: 62.2 },
{ id: "2017", name: "官田鋼", sector: "鋼鐵", base: 7.15 },
{ id: "2020", name: "美亞", sector: "鋼鐵", base: 21.8 },
{ id: "2022", name: "聚亨", sector: "鋼鐵", base: 5.58 },
{ id: "2023", name: "燁輝", sector: "鋼鐵", base: 13.85 },
{ id: "2024", name: "志聯", sector: "鋼鐵", base: 12.75 },
{ id: "2025", name: "千興", sector: "鋼鐵", base: 9.5 },
{ id: "2027", name: "大成鋼", sector: "鋼鐵", base: 46.15 },
{ id: "2028", name: "威致", sector: "鋼鐵", base: 13.2 },
{ id: "2029", name: "盛餘", sector: "鋼鐵", base: 21.0 },
{ id: "2030", name: "彰源", sector: "鋼鐵", base: 25.95 },
{ id: "2031", name: "新光鋼", sector: "鋼鐵", base: 43.25 },
{ id: "2032", name: "新鋼", sector: "鋼鐵", base: 14.85 },
{ id: "2033", name: "佳大", sector: "鋼鐵", base: 69.5 },
{ id: "2034", name: "允強", sector: "鋼鐵", base: 20.5 },
{ id: "2035", name: "唐榮公司", sector: "鋼鐵", base: 26.9 },
{ id: "2038", name: "海光", sector: "鋼鐵", base: 9.84 },
{ id: "2049", name: "上銀", sector: "電機", base: 319.0 },
{ id: "2059", name: "川湖", sector: "電子零組件", base: 6525.0 },
{ id: "2061", name: "風青", sector: "電器電纜", base: 49.9 },
{ id: "2062", name: "橋椿", sector: "居家生活", base: 16.05 },
{ id: "2063", name: "世鎧精密", sector: "鋼鐵", base: 21.5 },
{ id: "2064", name: "晉椿", sector: "鋼鐵", base: 10.65 },
{ id: "2065", name: "世豐", sector: "鋼鐵", base: 32.65 },
{ id: "2066", name: "世德", sector: "電機", base: 40.8 },
{ id: "2067", name: "嘉鋼", sector: "電機", base: 3.18 },
{ id: "2069", name: "運錩", sector: "鋼鐵", base: 23.65 },
{ id: "2070", name: "精湛", sector: "電機", base: 46.7 },
{ id: "2072", name: "世紀能源", sector: "綠能環保", base: 78.0 },
{ id: "2073", name: "雄順", sector: "鋼鐵", base: 26.8 },
{ id: "2101", name: "南港", sector: "橡膠", base: 26.35 },
{ id: "2102", name: "泰豐", sector: "橡膠", base: 13.45 },
{ id: "2103", name: "台橡", sector: "橡膠", base: 20.35 },
{ id: "2104", name: "國際中橡", sector: "橡膠", base: 8.9 },
{ id: "2105", name: "正新", sector: "橡膠", base: 29.3 },
{ id: "2106", name: "建大", sector: "橡膠", base: 13.8 },
{ id: "2107", name: "厚生", sector: "橡膠", base: 27.7 },
{ id: "2108", name: "南帝", sector: "橡膠", base: 24.7 },
{ id: "2109", name: "華豐", sector: "橡膠", base: 14.0 },
{ id: "2114", name: "鑫永銓", sector: "橡膠", base: 86.4 },
{ id: "2115", name: "六暉-KY", sector: "汽車", base: 23.0 },
{ id: "2201", name: "裕隆", sector: "汽車", base: 24.55 },
{ id: "2204", name: "中華", sector: "汽車", base: 48.4 },
{ id: "2206", name: "三陽工業", sector: "汽車", base: 61.7 },
{ id: "2207", name: "和泰車", sector: "汽車", base: 530.0 },
{ id: "2208", name: "台船", sector: "航運", base: 16.0 },
{ id: "2211", name: "長榮鋼", sector: "鋼鐵", base: 74.6 },
{ id: "2221", name: "大甲", sector: "其他", base: 123.5 },
{ id: "2227", name: "裕日車", sector: "汽車", base: 35.0 },
{ id: "2228", name: "劍麟", sector: "汽車", base: 65.3 },
{ id: "2230", name: "泰茂", sector: "居家生活", base: 14.75 },
{ id: "2231", name: "為升", sector: "汽車", base: 78.6 },
{ id: "2233", name: "宇隆", sector: "汽車", base: 99.8 },
{ id: "2235", name: "謚源", sector: "電機", base: 50 },
{ id: "2236", name: "百達-KY", sector: "汽車", base: 89.9 },
{ id: "2237", name: "華德動能-創", sector: "汽車", base: 18.7 },
{ id: "2239", name: "英利-KY", sector: "汽車", base: 13.6 },
{ id: "2241", name: "艾姆勒", sector: "汽車", base: 28.25 },
{ id: "2243", name: "宏旭-KY", sector: "汽車", base: 30.95 },
{ id: "2247", name: "汎德永業", sector: "汽車", base: 207.5 },
{ id: "2248", name: "華勝-KY", sector: "汽車", base: 56.6 },
{ id: "2249", name: "湧盛", sector: "電機", base: 59.9 },
{ id: "2250", name: "IKKA-KY", sector: "汽車", base: 43.05 },
{ id: "2254", name: "巨鎧精密-創", sector: "汽車", base: 124.5 },
{ id: "2258", name: "鴻華先進-創", sector: "汽車", base: 27.6 },
{ id: "2301", name: "光寶科", sector: "電腦周邊", base: 211.0 },
{ id: "2302", name: "麗正", sector: "半導體", base: 30.6 },
{ id: "2303", name: "聯電", sector: "半導體", base: 88.1 },
{ id: "2305", name: "全友", sector: "電腦周邊", base: 33.7 },
{ id: "2308", name: "台達電", sector: "電子零組件", base: 1045.0 },
{ id: "2312", name: "金寶", sector: "其他電子", base: 24.6 },
{ id: "2313", name: "華通", sector: "電子零組件", base: 226.0 },
{ id: "2314", name: "台揚", sector: "通信網路", base: 1.82 },
{ id: "2316", name: "楠梓電", sector: "電子零組件", base: 135.0 },
{ id: "2317", name: "鴻海", sector: "其他電子", base: 213.0 },
{ id: "2321", name: "東訊", sector: "通信網路", base: 32.3 },
{ id: "2323", name: "中環", sector: "光電", base: 10.65 },
{ id: "2324", name: "仁寶", sector: "電腦周邊", base: 25.15 },
{ id: "2327", name: "國巨*", sector: "電子零組件", base: 367.5 },
{ id: "2328", name: "廣宇", sector: "電子零組件", base: 41.7 },
{ id: "2329", name: "華泰", sector: "半導體", base: 31.3 },
{ id: "2330", name: "台積電", sector: "半導體", base: 2110.0 },
{ id: "2331", name: "精英", sector: "電腦周邊", base: 14.65 },
{ id: "2332", name: "友訊", sector: "通信網路", base: 18.15 },
{ id: "2337", name: "旺宏", sector: "半導體", base: 66.4 },
{ id: "2338", name: "光罩", sector: "半導體", base: 34.2 },
{ id: "2340", name: "台亞", sector: "半導體", base: 30.9 },
{ id: "2342", name: "茂矽", sector: "半導體", base: 30.5 },
{ id: "2344", name: "華邦電", sector: "半導體", base: 109.0 },
{ id: "2345", name: "智邦", sector: "通信網路", base: 1685.0 },
{ id: "2347", name: "聯強", sector: "電子通路", base: 71.3 },
{ id: "2348", name: "海悅", sector: "其他", base: 55.3 },
{ id: "2349", name: "錸德", sector: "光電", base: 8.91 },
{ id: "2351", name: "順德", sector: "半導體", base: 119.0 },
{ id: "2352", name: "佳世達", sector: "電腦周邊", base: 26.7 },
{ id: "2353", name: "宏碁", sector: "電腦周邊", base: 28.25 },
{ id: "2354", name: "鴻準", sector: "其他電子", base: 46.95 },
{ id: "2355", name: "敬鵬", sector: "電子零組件", base: 66.3 },
{ id: "2356", name: "英業達", sector: "電腦周邊", base: 41.2 },
{ id: "2357", name: "華碩", sector: "電腦周邊", base: 768.0 },
{ id: "2359", name: "所羅門", sector: "其他電子", base: 100.0 },
{ id: "2360", name: "致茂", sector: "其他電子", base: 1120.0 },
{ id: "2362", name: "藍天", sector: "電腦周邊", base: 37.55 },
{ id: "2363", name: "矽統", sector: "半導體", base: 41.6 },
{ id: "2364", name: "倫飛", sector: "電腦周邊", base: 48.85 },
{ id: "2365", name: "昆盈", sector: "電腦周邊", base: 22.05 },
{ id: "2367", name: "燿華", sector: "電子零組件", base: 39.85 },
{ id: "2368", name: "金像電", sector: "電子零組件", base: 719.0 },
{ id: "2369", name: "菱生", sector: "半導體", base: 22.25 },
{ id: "2371", name: "大同", sector: "電機", base: 25.05 },
{ id: "2373", name: "震旦行", sector: "其他電子", base: 50.6 },
{ id: "2374", name: "佳能", sector: "光電", base: 56.3 },
{ id: "2375", name: "凱美", sector: "電子零組件", base: 85.8 },
{ id: "2376", name: "技嘉", sector: "電腦周邊", base: 234.0 },
{ id: "2377", name: "微星", sector: "電腦周邊", base: 124.5 },
{ id: "2379", name: "瑞昱", sector: "半導體", base: 694.0 },
{ id: "2380", name: "虹光", sector: "電腦周邊", base: 10.75 },
{ id: "2382", name: "廣達", sector: "電腦周邊", base: 268.0 },
{ id: "2383", name: "台光電", sector: "電子零組件", base: 3970.0 },
{ id: "2385", name: "群光", sector: "電子零組件", base: 95.0 },
{ id: "2387", name: "精元", sector: "電腦周邊", base: 26.7 },
{ id: "2388", name: "威盛", sector: "半導體", base: 49.85 },
{ id: "2390", name: "云辰", sector: "其他電子", base: 8.85 },
{ id: "2392", name: "正崴", sector: "電子零組件", base: 29.1 },
{ id: "2393", name: "億光", sector: "光電", base: 62.2 },
{ id: "2395", name: "研華", sector: "電腦周邊", base: 674.0 },
{ id: "2397", name: "友通", sector: "電腦周邊", base: 61.1 },
{ id: "2399", name: "映泰", sector: "電腦周邊", base: 30.7 },
{ id: "2401", name: "凌陽", sector: "半導體", base: 20.5 },
{ id: "2402", name: "毅嘉", sector: "電子零組件", base: 42.1 },
{ id: "2404", name: "漢唐", sector: "其他電子", base: 966.0 },
{ id: "2405", name: "輔信", sector: "電腦周邊", base: 13.1 },
{ id: "2406", name: "國碩", sector: "光電", base: 24.4 },
{ id: "2408", name: "南亞科", sector: "半導體", base: 325.0 },
{ id: "2409", name: "友達", sector: "光電", base: 24.05 },
{ id: "2412", name: "中華電", sector: "通信網路", base: 169.0 },
{ id: "2413", name: "環科", sector: "電子零組件", base: 57.3 },
{ id: "2414", name: "精技", sector: "電子通路", base: 45.7 },
{ id: "2415", name: "錩新", sector: "電子零組件", base: 21.65 },
{ id: "2417", name: "圓剛", sector: "電腦周邊", base: 31.5 },
{ id: "2419", name: "仲琦", sector: "通信網路", base: 23.5 },
{ id: "2420", name: "新巨", sector: "電子零組件", base: 49.05 },
{ id: "2421", name: "建準", sector: "電子零組件", base: 124.0 },
{ id: "2423", name: "固緯", sector: "其他電子", base: 60.8 },
{ id: "2424", name: "隴華", sector: "通信網路", base: 9.85 },
{ id: "2425", name: "承啟", sector: "電腦周邊", base: 24.25 },
{ id: "2426", name: "鼎元", sector: "光電", base: 65.6 },
{ id: "2427", name: "三商電", sector: "資訊服務", base: 18.95 },
{ id: "2428", name: "興勤", sector: "電子零組件", base: 159.0 },
{ id: "2429", name: "銘旺科", sector: "光電", base: 24.95 },
{ id: "2430", name: "燦坤", sector: "電子通路", base: 16.3 },
{ id: "2431", name: "聯昌", sector: "電子零組件", base: 50 },
{ id: "2432", name: "倚天酷碁-創", sector: "電腦周邊", base: 28.1 },
{ id: "2433", name: "互盛電", sector: "其他電子", base: 38.2 },
{ id: "2434", name: "統懋", sector: "半導體", base: 34.2 },
{ id: "2436", name: "偉詮電", sector: "半導體", base: 47.0 },
{ id: "2438", name: "翔耀", sector: "光電", base: 14.55 },
{ id: "2439", name: "美律", sector: "通信網路", base: 56.7 },
{ id: "2440", name: "太空梭", sector: "電子零組件", base: 12.35 },
{ id: "2441", name: "超豐", sector: "半導體", base: 96.5 },
{ id: "2442", name: "新美齊", sector: "建材營造", base: 11.9 },
{ id: "2444", name: "兆勁", sector: "通信網路", base: 11.4 },
{ id: "2449", name: "京元電子", sector: "半導體", base: 180.0 },
{ id: "2450", name: "神腦", sector: "通信網路", base: 27.0 },
{ id: "2451", name: "創見", sector: "半導體", base: 231.5 },
{ id: "2453", name: "凌群", sector: "資訊服務", base: 65.1 },
{ id: "2454", name: "聯發科", sector: "半導體", base: 3795.0 },
{ id: "2455", name: "全新", sector: "通信網路", base: 332.0 },
{ id: "2457", name: "飛宏", sector: "電子零組件", base: 15.55 },
{ id: "2458", name: "義隆", sector: "半導體", base: 103.5 },
{ id: "2459", name: "敦吉", sector: "其他電子", base: 57.7 },
{ id: "2460", name: "建通", sector: "電子零組件", base: 25.45 },
{ id: "2461", name: "光群雷", sector: "其他電子", base: 16.85 },
{ id: "2462", name: "良得電", sector: "電子零組件", base: 16.5 },
{ id: "2464", name: "盟立", sector: "其他電子", base: 184.5 },
{ id: "2465", name: "麗臺", sector: "電腦周邊", base: 106.0 },
{ id: "2466", name: "冠西電", sector: "光電", base: 397.5 },
{ id: "2467", name: "志聖", sector: "電子零組件", base: 290.5 },
{ id: "2468", name: "華經", sector: "資訊服務", base: 73.5 },
{ id: "2471", name: "資通", sector: "資訊服務", base: 80.0 },
{ id: "2472", name: "立隆電", sector: "電子零組件", base: 142.5 },
{ id: "2474", name: "可成", sector: "其他電子", base: 203.0 },
{ id: "2476", name: "鉅祥", sector: "電子零組件", base: 87.1 },
{ id: "2477", name: "美隆電", sector: "其他電子", base: 20.05 },
{ id: "2478", name: "大毅", sector: "電子零組件", base: 87.5 },
{ id: "2480", name: "敦陽科", sector: "資訊服務", base: 193.0 },
{ id: "2481", name: "強茂", sector: "半導體", base: 94.5 },
{ id: "2482", name: "連宇", sector: "其他電子", base: 13.65 },
{ id: "2483", name: "百容", sector: "電子零組件", base: 24.8 },
{ id: "2484", name: "希華", sector: "電子零組件", base: 53.9 },
{ id: "2485", name: "兆赫", sector: "通信網路", base: 35.3 },
{ id: "2486", name: "一詮", sector: "光電", base: 140.0 },
{ id: "2488", name: "漢平", sector: "其他電子", base: 47.05 },
{ id: "2489", name: "瑞軒", sector: "光電", base: 29.7 },
{ id: "2491", name: "吉祥全", sector: "光電", base: 28.35 },
{ id: "2492", name: "華新科", sector: "電子零組件", base: 236.5 },
{ id: "2493", name: "揚博", sector: "電子零組件", base: 135.0 },
{ id: "2495", name: "普安", sector: "電腦周邊", base: 28.7 },
{ id: "2496", name: "卓越", sector: "其他", base: 49.85 },
{ id: "2497", name: "怡利電", sector: "汽車", base: 33.65 },
{ id: "2498", name: "宏達電", sector: "通信網路", base: 33.2 },
{ id: "2501", name: "國建", sector: "建材營造", base: 22.85 },
{ id: "2504", name: "國產", sector: "建材營造", base: 32.7 },
{ id: "2505", name: "國揚", sector: "建材營造", base: 16.35 },
{ id: "2506", name: "太設", sector: "建材營造", base: 8.23 },
{ id: "2509", name: "全坤建", sector: "建材營造", base: 12.6 },
{ id: "2511", name: "太子", sector: "建材營造", base: 7.81 },
{ id: "2514", name: "龍邦", sector: "其他", base: 9.73 },
{ id: "2515", name: "中工", sector: "建材營造", base: 9.82 },
{ id: "2516", name: "新建", sector: "建材營造", base: 16.2 },
{ id: "2520", name: "冠德", sector: "建材營造", base: 32.6 },
{ id: "2524", name: "京城", sector: "建材營造", base: 31.2 },
{ id: "2527", name: "宏璟", sector: "建材營造", base: 37.65 },
{ id: "2528", name: "皇普", sector: "建材營造", base: 17.75 },
{ id: "2530", name: "華建", sector: "建材營造", base: 18.75 },
{ id: "2534", name: "宏盛", sector: "建材營造", base: 14.75 },
{ id: "2535", name: "達欣工", sector: "建材營造", base: 86.3 },
{ id: "2536", name: "宏普", sector: "建材營造", base: 18.1 },
{ id: "2537", name: "聯上發", sector: "建材營造", base: 10.05 },
{ id: "2538", name: "基泰", sector: "建材營造", base: 7.02 },
{ id: "2539", name: "櫻花建", sector: "建材營造", base: 28.6 },
{ id: "2540", name: "愛山林", sector: "建材營造", base: 46.5 },
{ id: "2542", name: "興富發", sector: "建材營造", base: 39.3 },
{ id: "2543", name: "皇昌", sector: "建材營造", base: 27.3 },
{ id: "2545", name: "皇翔", sector: "建材營造", base: 30.3 },
{ id: "2546", name: "根基", sector: "建材營造", base: 90.9 },
{ id: "2547", name: "日勝生", sector: "建材營造", base: 9.21 },
{ id: "2548", name: "華固", sector: "建材營造", base: 101.0 },
{ id: "2596", name: "綠意", sector: "建材營造", base: 30.95 },
{ id: "2597", name: "潤弘", sector: "建材營造", base: 207.5 },
{ id: "2601", name: "益航", sector: "航運", base: 4.99 },
{ id: "2603", name: "長榮", sector: "航運", base: 259.5 },
{ id: "2605", name: "新興", sector: "航運", base: 31.3 },
{ id: "2606", name: "裕民", sector: "航運", base: 68.5 },
{ id: "2607", name: "榮運", sector: "航運", base: 55.6 },
{ id: "2608", name: "嘉里大榮", sector: "航運", base: 26.75 },
{ id: "2609", name: "陽明", sector: "航運", base: 57.3 },
{ id: "2610", name: "華航", sector: "航運", base: 21.25 },
{ id: "2611", name: "志信", sector: "航運", base: 13.9 },
{ id: "2612", name: "中航", sector: "航運", base: 53.6 },
{ id: "2613", name: "中櫃", sector: "航運", base: 19.9 },
{ id: "2614", name: "東森", sector: "其他", base: 11.3 },
{ id: "2615", name: "萬海", sector: "航運", base: 102.0 },
{ id: "2616", name: "山隆", sector: "油電燃氣", base: 10.85 },
{ id: "2617", name: "台航", sector: "航運", base: 27.6 },
{ id: "2618", name: "長榮航", sector: "航運", base: 43.95 },
{ id: "2630", name: "亞航", sector: "航運", base: 30.95 },
{ id: "2633", name: "台灣高鐵", sector: "航運", base: 25.45 },
{ id: "2634", name: "漢翔", sector: "航運", base: 52.7 },
{ id: "2636", name: "台驊控股", sector: "航運", base: 71.1 },
{ id: "2637", name: "慧洋-KY", sector: "航運", base: 91.3 },
{ id: "2640", name: "大車隊", sector: "數位雲端", base: 141.0 },
{ id: "2641", name: "正德", sector: "航運", base: 15.45 },
{ id: "2642", name: "宅配通", sector: "航運", base: 17.0 },
{ id: "2643", name: "捷迅", sector: "航運", base: 67.1 },
{ id: "2645", name: "長榮航太", sector: "航運", base: 162.0 },
{ id: "2646", name: "星宇航空", sector: "航運", base: 17.8 },
{ id: "2701", name: "萬企", sector: "觀光餐旅", base: 9.99 },
{ id: "2702", name: "華園", sector: "觀光餐旅", base: 11.2 },
{ id: "2704", name: "國賓", sector: "觀光餐旅", base: 40.25 },
{ id: "2705", name: "六福", sector: "觀光餐旅", base: 14.45 },
{ id: "2706", name: "第一店", sector: "觀光餐旅", base: 11.7 },
{ id: "2707", name: "晶華", sector: "觀光餐旅", base: 169.0 },
{ id: "2712", name: "遠雄來", sector: "觀光餐旅", base: 12.2 },
{ id: "2718", name: "全心投控", sector: "建材營造", base: 32.4 },
{ id: "2719", name: "燦星旅", sector: "觀光餐旅", base: 18.0 },
{ id: "2722", name: "夏都", sector: "觀光餐旅", base: 18.45 },
{ id: "2723", name: "美食-KY", sector: "觀光餐旅", base: 64.3 },
{ id: "2724", name: "藝舍-KY", sector: "其他", base: 10.25 },
{ id: "2726", name: "雅茗-KY", sector: "觀光餐旅", base: 3.86 },
{ id: "2727", name: "王品", sector: "觀光餐旅", base: 225.5 },
{ id: "2729", name: "瓦城", sector: "觀光餐旅", base: 139.0 },
{ id: "2731", name: "雄獅", sector: "觀光餐旅", base: 133.0 },
{ id: "2732", name: "六角", sector: "觀光餐旅", base: 61.0 },
{ id: "2734", name: "易飛網", sector: "觀光餐旅", base: 13.45 },
{ id: "2736", name: "富野", sector: "觀光餐旅", base: 8.86 },
{ id: "2739", name: "寒舍", sector: "觀光餐旅", base: 30.85 },
{ id: "2740", name: "華軒", sector: "觀光餐旅", base: 30.15 },
{ id: "2743", name: "山富", sector: "觀光餐旅", base: 42.0 },
{ id: "2745", name: "五福", sector: "觀光餐旅", base: 78.3 },
{ id: "2748", name: "雲品", sector: "觀光餐旅", base: 31.6 },
{ id: "2751", name: "王座", sector: "觀光餐旅", base: 52.6 },
{ id: "2752", name: "豆府", sector: "觀光餐旅", base: 174.5 },
{ id: "2753", name: "八方雲集", sector: "觀光餐旅", base: 176.5 },
{ id: "2754", name: "亞洲藏壽司", sector: "觀光餐旅", base: 54.3 },
{ id: "2755", name: "揚秦", sector: "觀光餐旅", base: 78.3 },
{ id: "2756", name: "聯發國際", sector: "觀光餐旅", base: 63.2 },
{ id: "2762", name: "世界健身-KY", sector: "運動休閒", base: 73.5 },
{ id: "2801", name: "彰銀", sector: "金融保險", base: 25.45 },
{ id: "2812", name: "台中銀", sector: "金融保險", base: 15.8 },
{ id: "2816", name: "旺旺保", sector: "金融保險", base: 38.35 },
{ id: "2820", name: "華票", sector: "金融保險", base: 15.8 },
{ id: "2832", name: "台產", sector: "金融保險", base: 51.7 },
{ id: "2834", name: "臺企銀", sector: "金融保險", base: 16.25 },
{ id: "2836", name: "高雄銀", sector: "金融保險", base: 11.3 },
{ id: "2838", name: "聯邦銀", sector: "金融保險", base: 18.25 },
{ id: "2845", name: "遠東銀", sector: "金融保險", base: 11.9 },
{ id: "2849", name: "安泰銀", sector: "金融保險", base: 17.0 },
{ id: "2850", name: "新產", sector: "金融保險", base: 150.0 },
{ id: "2851", name: "中再保", sector: "金融保險", base: 44.4 },
{ id: "2852", name: "第一保", sector: "金融保險", base: 28.15 },
{ id: "2855", name: "統一證", sector: "金融保險", base: 48.35 },
{ id: "2880", name: "華南金", sector: "金融保險", base: 41.45 },
{ id: "2881", name: "富邦金", sector: "金融保險", base: 123.0 },
{ id: "2882", name: "國泰金", sector: "金融保險", base: 95.6 },
{ id: "2883", name: "凱基金", sector: "金融保險", base: 28.9 },
{ id: "2884", name: "玉山金", sector: "金融保險", base: 39.7 },
{ id: "2885", name: "元大金", sector: "金融保險", base: 62.2 },
{ id: "2886", name: "兆豐金", sector: "金融保險", base: 46.45 },
{ id: "2887", name: "台新新光金", sector: "金融保險", base: 32.1 },
{ id: "2889", name: "國票金", sector: "金融保險", base: 14.05 },
{ id: "2890", name: "永豐金", sector: "金融保險", base: 36.5 },
{ id: "2891", name: "中信金", sector: "金融保險", base: 60.3 },
{ id: "2892", name: "第一金", sector: "金融保險", base: 36.25 },
{ id: "2897", name: "王道銀行", sector: "金融保險", base: 10.15 },
{ id: "2901", name: "欣欣", sector: "貿易百貨", base: 24.45 },
{ id: "2903", name: "遠百", sector: "貿易百貨", base: 19.8 },
{ id: "2904", name: "匯僑", sector: "其他", base: 10.95 },
{ id: "2905", name: "三商", sector: "貿易百貨", base: 13.0 },
{ id: "2906", name: "高林", sector: "貿易百貨", base: 13.25 },
{ id: "2908", name: "特力", sector: "貿易百貨", base: 21.9 },
{ id: "2910", name: "統領", sector: "貿易百貨", base: 22.95 },
{ id: "2911", name: "麗嬰房", sector: "貿易百貨", base: 4.9 },
{ id: "2912", name: "統一超", sector: "貿易百貨", base: 206.5 },
{ id: "2913", name: "農林", sector: "貿易百貨", base: 9.2 },
{ id: "2915", name: "潤泰全", sector: "貿易百貨", base: 51.1 },
{ id: "2916", name: "滿心", sector: "居家生活", base: 35.85 },
{ id: "2923", name: "鼎固-KY", sector: "建材營造", base: 29.15 },
{ id: "2924", name: "宏太-KY", sector: "居家生活", base: 16.8 },
{ id: "2926", name: "誠品生活", sector: "文化創意", base: 27.9 },
{ id: "2929", name: "淘帝-KY", sector: "貿易百貨", base: 5.55 },
{ id: "2937", name: "集雅社", sector: "居家生活", base: 50 },
{ id: "2938", name: "床的世界", sector: "居家生活", base: 15.3 },
{ id: "2939", name: "永邑-KY", sector: "貿易百貨", base: 24.5 },
{ id: "2941", name: "米斯特", sector: "居家生活", base: 21.75 },
{ id: "2945", name: "三商家購", sector: "貿易百貨", base: 35.25 },
{ id: "2947", name: "振宇五金", sector: "居家生活", base: 59.2 },
{ id: "2948", name: "寶陞", sector: "居家生活", base: 35.0 },
{ id: "2949", name: "欣新網", sector: "數位雲端", base: 51.0 },
{ id: "3002", name: "歐格", sector: "電腦周邊", base: 14.9 },
{ id: "3003", name: "健和興", sector: "電子零組件", base: 46.95 },
{ id: "3004", name: "豐達科", sector: "鋼鐵", base: 112.5 },
{ id: "3005", name: "神基", sector: "電腦周邊", base: 104.0 },
{ id: "3006", name: "晶豪科", sector: "半導體", base: 197.5 },
{ id: "3008", name: "大立光", sector: "光電", base: 4275.0 },
{ id: "3010", name: "華立", sector: "電子通路", base: 108.5 },
{ id: "3011", name: "今皓", sector: "電子零組件", base: 7.95 },
{ id: "3013", name: "晟銘電", sector: "電腦周邊", base: 65.6 },
{ id: "3014", name: "聯陽", sector: "半導體", base: 120.0 },
{ id: "3015", name: "全漢", sector: "電子零組件", base: 40.35 },
{ id: "3016", name: "嘉晶", sector: "半導體", base: 87.7 },
{ id: "3017", name: "奇鋐", sector: "電腦周邊", base: 2535.0 },
{ id: "3018", name: "隆銘綠能", sector: "其他電子", base: 7.44 },
{ id: "3019", name: "亞光", sector: "光電", base: 119.0 },
{ id: "3021", name: "鴻名", sector: "電子零組件", base: 17.3 },
{ id: "3022", name: "威強電", sector: "電腦周邊", base: 78.7 },
{ id: "3023", name: "信邦", sector: "電子零組件", base: 296.5 },
{ id: "3024", name: "憶聲", sector: "光電", base: 10.65 },
{ id: "3025", name: "星通", sector: "通信網路", base: 48.35 },
{ id: "3026", name: "禾伸堂", sector: "電子零組件", base: 392.0 },
{ id: "3027", name: "盛達", sector: "通信網路", base: 12.65 },
{ id: "3028", name: "增你強", sector: "電子通路", base: 52.8 },
{ id: "3029", name: "零壹", sector: "資訊服務", base: 150.0 },
{ id: "3030", name: "德律", sector: "其他電子", base: 217.5 },
{ id: "3031", name: "佰鴻", sector: "光電", base: 22.3 },
{ id: "3032", name: "偉訓", sector: "電子零組件", base: 58.2 },
{ id: "3033", name: "威健", sector: "電子通路", base: 35.1 },
{ id: "3034", name: "聯詠", sector: "半導體", base: 444.0 },
{ id: "3035", name: "智原", sector: "半導體", base: 185.0 },
{ id: "3036", name: "文曄", sector: "電子通路", base: 167.5 },
{ id: "3037", name: "欣興", sector: "電子零組件", base: 671.0 },
{ id: "3038", name: "全台", sector: "光電", base: 17.3 },
{ id: "3040", name: "遠見", sector: "其他", base: 22.3 },
{ id: "3041", name: "揚智", sector: "半導體", base: 17.5 },
{ id: "3042", name: "晶技", sector: "電子零組件", base: 124.0 },
{ id: "3043", name: "科風", sector: "其他電子", base: 16.0 },
{ id: "3044", name: "健鼎", sector: "電子零組件", base: 518.0 },
{ id: "3045", name: "台灣大", sector: "通信網路", base: 126.5 },
{ id: "3046", name: "建碁", sector: "電腦周邊", base: 45.6 },
{ id: "3047", name: "訊舟", sector: "通信網路", base: 13.3 },
{ id: "3048", name: "益登", sector: "電子通路", base: 38.7 },
{ id: "3049", name: "精金", sector: "光電", base: 10.2 },
{ id: "3050", name: "鈺德", sector: "光電", base: 9.14 },
{ id: "3051", name: "力特", sector: "光電", base: 24.6 },
{ id: "3052", name: "夆典", sector: "建材營造", base: 9.97 },
{ id: "3054", name: "立萬利", sector: "電子通路", base: 59.0 },
{ id: "3055", name: "蔚華科", sector: "電子通路", base: 127.5 },
{ id: "3056", name: "富華新", sector: "建材營造", base: 13.0 },
{ id: "3057", name: "喬鼎", sector: "電腦周邊", base: 10.55 },
{ id: "3058", name: "立德", sector: "電子零組件", base: 6.07 },
{ id: "3059", name: "華晶科", sector: "光電", base: 34.55 },
{ id: "3060", name: "銘異", sector: "電腦周邊", base: 23.5 },
{ id: "3062", name: "建漢", sector: "通信網路", base: 17.15 },
{ id: "3064", name: "泰偉", sector: "文化創意", base: 50 },
{ id: "3066", name: "李洲", sector: "光電", base: 17.75 },
{ id: "3067", name: "全域", sector: "居家生活", base: 50 },
{ id: "3071", name: "協禧", sector: "電腦周邊", base: 17.9 },
{ id: "3073", name: "天方能源", sector: "綠能環保", base: 14.05 },
{ id: "3078", name: "僑威", sector: "電子零組件", base: 34.05 },
{ id: "3081", name: "聯亞", sector: "通信網路", base: 1690.0 },
{ id: "3083", name: "網龍", sector: "文化創意", base: 19.65 },
{ id: "3085", name: "新零售", sector: "數位雲端", base: 50 },
{ id: "3086", name: "華義*", sector: "文化創意", base: 17.1 },
{ id: "3088", name: "艾訊", sector: "電腦周邊", base: 104.0 },
{ id: "3090", name: "日電貿", sector: "電子零組件", base: 117.5 },
{ id: "3092", name: "鴻碩", sector: "電子零組件", base: 14.05 },
{ id: "3093", name: "港建*", sector: "其他電子", base: 34.5 },
{ id: "3094", name: "聯傑", sector: "半導體", base: 35.05 },
{ id: "3095", name: "及成", sector: "通信網路", base: 23.95 },
{ id: "3105", name: "穩懋", sector: "半導體", base: 565.0 },
{ id: "3114", name: "好德", sector: "電子零組件", base: 29.45 },
{ id: "3115", name: "富榮綱", sector: "電子零組件", base: 50 },
{ id: "3118", name: "進階", sector: "生技醫療", base: 28.85 },
{ id: "3122", name: "笙泉", sector: "半導體", base: 18.3 },
{ id: "3128", name: "昇銳", sector: "光電", base: 15.7 },
{ id: "3130", name: "一零四", sector: "數位雲端", base: 210.5 },
{ id: "3131", name: "弘塑", sector: "半導體", base: 1465.0 },
{ id: "3135", name: "凌航", sector: "半導體", base: 105.0 },
{ id: "3138", name: "耀登", sector: "通信網路", base: 77.8 },
{ id: "3141", name: "晶宏", sector: "半導體", base: 64.0 },
{ id: "3147", name: "大綜", sector: "資訊服務", base: 298.0 },
{ id: "3149", name: "正達", sector: "光電", base: 57.0 },
{ id: "3150", name: "鈺寶-創", sector: "半導體", base: 11.5 },
{ id: "3152", name: "璟德", sector: "通信網路", base: 185.0 },
{ id: "3158", name: "嘉實", sector: "資訊服務", base: 84.1 },
{ id: "3162", name: "精確", sector: "電機", base: 59.5 },
{ id: "3163", name: "波若威", sector: "通信網路", base: 421.5 },
{ id: "3164", name: "景岳", sector: "生技醫療", base: 16.8 },
{ id: "3167", name: "大量", sector: "電機", base: 619.0 },
{ id: "3168", name: "眾福科", sector: "光電", base: 40.7 },
{ id: "3169", name: "亞信", sector: "半導體", base: 93.1 },
{ id: "3171", name: "炎洲流通", sector: "居家生活", base: 50 },
{ id: "3176", name: "基亞", sector: "生技醫療", base: 29.7 },
{ id: "3178", name: "公準", sector: "半導體", base: 64.4 },
{ id: "3188", name: "鑫龍騰", sector: "建材營造", base: 21.9 },
{ id: "3189", name: "景碩", sector: "半導體", base: 475.0 },
{ id: "3191", name: "雲嘉南", sector: "電子零組件", base: 50 },
{ id: "3205", name: "佰研", sector: "生技醫療", base: 41.15 },
{ id: "3206", name: "志豐", sector: "電子零組件", base: 28.35 },
{ id: "3207", name: "耀勝", sector: "電子零組件", base: 33.7 },
{ id: "3209", name: "全科", sector: "電子通路", base: 46.9 },
{ id: "3211", name: "順達", sector: "電腦周邊", base: 185.0 },
{ id: "3213", name: "茂訊", sector: "電腦周邊", base: 104.0 },
{ id: "3217", name: "優群", sector: "電子零組件", base: 100.5 },
{ id: "3218", name: "大學光", sector: "生技醫療", base: 129.0 },
{ id: "3219", name: "倚強科", sector: "其他電子", base: 82.1 },
{ id: "3221", name: "台嘉碩", sector: "通信網路", base: 39.0 },
{ id: "3224", name: "三顧", sector: "電子通路", base: 29.8 },
{ id: "3226", name: "龍鋒", sector: "電機", base: 48.75 },
{ id: "3227", name: "原相", sector: "半導體", base: 191.5 },
{ id: "3228", name: "金麗科", sector: "半導體", base: 103.5 },
{ id: "3229", name: "晟鈦", sector: "電子零組件", base: 34.0 },
{ id: "3230", name: "錦明", sector: "光電", base: 18.25 },
{ id: "3231", name: "緯創", sector: "電腦周邊", base: 156.5 },
{ id: "3232", name: "昱捷", sector: "電子通路", base: 16.9 },
{ id: "3234", name: "光環", sector: "通信網路", base: 128.0 },
{ id: "3236", name: "千如", sector: "電子零組件", base: 36.15 },
{ id: "3252", name: "海灣", sector: "觀光餐旅", base: 13.9 },
{ id: "3257", name: "虹冠電", sector: "半導體", base: 35.5 },
{ id: "3259", name: "鑫創", sector: "半導體", base: 6.41 },
{ id: "3260", name: "威剛", sector: "半導體", base: 276.0 },
{ id: "3264", name: "欣銓", sector: "半導體", base: 161.0 },
{ id: "3265", name: "台星科", sector: "半導體", base: 122.0 },
{ id: "3266", name: "昇陽", sector: "建材營造", base: 13.3 },
{ id: "3268", name: "海德威", sector: "半導體", base: 18.3 },
{ id: "3272", name: "東碩", sector: "電腦周邊", base: 9.65 },
{ id: "3276", name: "宇環", sector: "電子零組件", base: 11.55 },
{ id: "3284", name: "太普高", sector: "其他", base: 14.75 },
{ id: "3285", name: "微端", sector: "其他電子", base: 59.6 },
{ id: "3287", name: "廣寰科", sector: "電腦周邊", base: 41.15 },
{ id: "3288", name: "點晶", sector: "電子零組件", base: 16.1 },
{ id: "3289", name: "宜特", sector: "其他電子", base: 111.0 },
{ id: "3290", name: "東浦", sector: "電子零組件", base: 43.6 },
{ id: "3293", name: "鈊象", sector: "文化創意", base: 818.0 },
{ id: "3294", name: "英濟", sector: "電子零組件", base: 23.8 },
{ id: "3296", name: "勝德", sector: "電子零組件", base: 16.35 },
{ id: "3297", name: "杭特", sector: "光電", base: 25.55 },
{ id: "3303", name: "岱稜", sector: "其他電子", base: 48.85 },
{ id: "3305", name: "昇貿", sector: "其他電子", base: 109.0 },
{ id: "3306", name: "鼎天", sector: "通信網路", base: 41.1 },
{ id: "3308", name: "聯德", sector: "電子零組件", base: 17.15 },
{ id: "3310", name: "佳穎", sector: "電子零組件", base: 70.8 },
{ id: "3311", name: "閎暉", sector: "通信網路", base: 36.85 },
{ id: "3312", name: "弘憶股", sector: "電子通路", base: 34.55 },
{ id: "3313", name: "斐成", sector: "建材營造", base: 8.04 },
{ id: "3317", name: "尼克森", sector: "半導體", base: 41.85 },
{ id: "3321", name: "同泰", sector: "電子零組件", base: 14.1 },
{ id: "3322", name: "建舜電", sector: "電子零組件", base: 7.09 },
{ id: "3323", name: "加百裕", sector: "電腦周邊", base: 22.5 },
{ id: "3324", name: "雙鴻", sector: "其他電子", base: 906.0 },
{ id: "3325", name: "旭品", sector: "電腦周邊", base: 10.0 },
{ id: "3332", name: "幸康", sector: "電子零組件", base: 65.5 },
{ id: "3338", name: "泰碩", sector: "電子零組件", base: 39.95 },
{ id: "3339", name: "泰谷", sector: "光電", base: 26.1 },
{ id: "3346", name: "麗清", sector: "汽車", base: 15.85 },
{ id: "3349", name: "寶德", sector: "電腦周邊", base: 19.15 },
{ id: "3354", name: "律勝", sector: "電子零組件", base: 26.95 },
{ id: "3356", name: "奇偶", sector: "光電", base: 61.2 },
{ id: "3357", name: "臺慶科", sector: "電子零組件", base: 163.0 },
{ id: "3360", name: "尚立", sector: "電子通路", base: 11.2 },
{ id: "3362", name: "先進光", sector: "光電", base: 91.3 },
{ id: "3363", name: "上詮", sector: "通信網路", base: 270.5 },
{ id: "3372", name: "典範", sector: "半導體", base: 11.65 },
{ id: "3373", name: "熱映", sector: "其他電子", base: 15.95 },
{ id: "3374", name: "精材", sector: "半導體", base: 324.5 },
{ id: "3376", name: "新日興", sector: "電子零組件", base: 79.9 },
{ id: "3379", name: "彬台", sector: "電機", base: 33.8 },
{ id: "3380", name: "明泰", sector: "通信網路", base: 29.5 },
{ id: "3388", name: "崇越電", sector: "電子零組件", base: 67.7 },
{ id: "3390", name: "旭軟", sector: "電子零組件", base: 16.7 },
{ id: "3402", name: "漢科", sector: "其他電子", base: 111.0 },
{ id: "3406", name: "玉晶光", sector: "光電", base: 696.0 },
{ id: "3413", name: "京鼎", sector: "半導體", base: 244.0 },
{ id: "3416", name: "融程電", sector: "電腦周邊", base: 140.0 },
{ id: "3419", name: "譁裕", sector: "通信網路", base: 9.94 },
{ id: "3430", name: "奇鈦科", sector: "化學", base: 74.6 },
{ id: "3432", name: "台端", sector: "電子零組件", base: 12.3 },
{ id: "3434", name: "哲固", sector: "光電", base: 26.45 },
{ id: "3437", name: "榮創", sector: "光電", base: 14.4 },
{ id: "3438", name: "類比科", sector: "半導體", base: 46.8 },
{ id: "3441", name: "聯一光電", sector: "光電", base: 147.5 },
{ id: "3443", name: "創意", sector: "半導體", base: 6570.0 },
{ id: "3444", name: "利機", sector: "電子通路", base: 60.2 },
{ id: "3447", name: "展達", sector: "通信網路", base: 19.6 },
{ id: "3450", name: "聯鈞", sector: "半導體", base: 291.0 },
{ id: "3455", name: "由田", sector: "光電", base: 143.5 },
{ id: "3465", name: "進泰電子", sector: "其他電子", base: 23.55 },
{ id: "3466", name: "德晉", sector: "通信網路", base: 26.8 },
{ id: "3467", name: "台灣精材", sector: "半導體", base: 51.2 },
{ id: "3479", name: "安勤", sector: "電腦周邊", base: 106.5 },
{ id: "3481", name: "群創", sector: "光電", base: 33.75 },
{ id: "3483", name: "力致", sector: "電腦周邊", base: 50.2 },
{ id: "3484", name: "崧騰", sector: "電子零組件", base: 38.55 },
{ id: "3485", name: "敘豐", sector: "電子零組件", base: 173.0 },
{ id: "3489", name: "長耀地產", sector: "建材營造", base: 22.4 },
{ id: "3490", name: "單井", sector: "光電", base: 29.3 },
{ id: "3491", name: "昇達科", sector: "通信網路", base: 1555.0 },
{ id: "3492", name: "長盛", sector: "電子零組件", base: 16.5 },
{ id: "3494", name: "誠研", sector: "電腦周邊", base: 7.14 },
{ id: "3498", name: "陽程", sector: "其他電子", base: 174.0 },
{ id: "3499", name: "環天科", sector: "通信網路", base: 10.25 },
{ id: "3501", name: "維熹", sector: "電子零組件", base: 36.25 },
{ id: "3504", name: "揚明光", sector: "光電", base: 45.0 },
{ id: "3508", name: "位速", sector: "其他電子", base: 19.05 },
{ id: "3511", name: "矽瑪", sector: "電子零組件", base: 15.0 },
{ id: "3512", name: "皇龍", sector: "建材營造", base: 17.05 },
{ id: "3515", name: "華擎", sector: "電腦周邊", base: 180.0 },
{ id: "3516", name: "亞帝歐", sector: "光電", base: 19.4 },
{ id: "3518", name: "柏騰", sector: "其他電子", base: 30.45 },
{ id: "3520", name: "華盈", sector: "電子零組件", base: 15.0 },
{ id: "3521", name: "台鋼建設", sector: "建材營造", base: 10.2 },
{ id: "3522", name: "御嵿", sector: "觀光餐旅", base: 9.68 },
{ id: "3523", name: "迎輝", sector: "光電", base: 11.8 },
{ id: "3526", name: "凡甲", sector: "電子零組件", base: 209.5 },
{ id: "3527", name: "聚積", sector: "半導體", base: 37.3 },
{ id: "3528", name: "安馳", sector: "電子通路", base: 63.0 },
{ id: "3529", name: "力旺", sector: "半導體", base: 3220.0 },
{ id: "3530", name: "晶相光", sector: "半導體", base: 41.55 },
{ id: "3531", name: "先益", sector: "光電", base: 17.0 },
{ id: "3532", name: "台勝科", sector: "半導體", base: 189.5 },
{ id: "3533", name: "嘉澤", sector: "電子零組件", base: 1555.0 },
{ id: "3535", name: "晶彩科", sector: "光電", base: 50.7 },
{ id: "3537", name: "堡達", sector: "電子零組件", base: 46.15 },
{ id: "3540", name: "曜越", sector: "電腦周邊", base: 20.0 },
{ id: "3541", name: "西柏", sector: "其他電子", base: 20.4 },
{ id: "3543", name: "州巧", sector: "光電", base: 43.0 },
{ id: "3545", name: "敦泰", sector: "半導體", base: 37.6 },
{ id: "3546", name: "宇峻", sector: "文化創意", base: 70.0 },
{ id: "3548", name: "兆利", sector: "電子零組件", base: 49.6 },
{ id: "3550", name: "聯穎", sector: "電子零組件", base: 16.5 },
{ id: "3551", name: "世禾", sector: "綠能環保", base: 162.0 },
{ id: "3552", name: "同致", sector: "其他電子", base: 28.55 },
{ id: "3555", name: "博士旺", sector: "半導體", base: 141.0 },
{ id: "3556", name: "禾瑞亞", sector: "半導體", base: 53.4 },
{ id: "3557", name: "嘉威", sector: "居家生活", base: 20.15 },
{ id: "3558", name: "神準", sector: "通信網路", base: 96.7 },
{ id: "3563", name: "牧德", sector: "光電", base: 547.0 },
{ id: "3564", name: "其陽", sector: "通信網路", base: 54.7 },
{ id: "3567", name: "逸昌", sector: "半導體", base: 22.25 },
{ id: "3570", name: "大塚", sector: "資訊服務", base: 174.5 },
{ id: "3576", name: "聯合再生", sector: "光電", base: 14.4 },
{ id: "3577", name: "泓格", sector: "電腦周邊", base: 78.9 },
{ id: "3580", name: "友威科", sector: "其他電子", base: 81.9 },
{ id: "3581", name: "博磊", sector: "半導體", base: 77.2 },
{ id: "3583", name: "辛耘", sector: "半導體", base: 418.0 },
{ id: "3587", name: "閎康", sector: "其他電子", base: 172.5 },
{ id: "3588", name: "通嘉", sector: "半導體", base: 41.95 },
{ id: "3591", name: "艾笛森", sector: "光電", base: 21.1 },
{ id: "3592", name: "瑞鼎", sector: "半導體", base: 190.5 },
{ id: "3593", name: "力銘", sector: "電子零組件", base: 5.5 },
{ id: "3594", name: "磐儀", sector: "電腦周邊", base: 40.5 },
{ id: "3596", name: "智易", sector: "通信網路", base: 144.0 },
{ id: "3597", name: "映興", sector: "電子零組件", base: 30.95 },
{ id: "3605", name: "宏致", sector: "電子零組件", base: 118.5 },
{ id: "3607", name: "谷崧", sector: "電子零組件", base: 10.8 },
{ id: "3609", name: "三一東林", sector: "電子零組件", base: 36.55 },
{ id: "3611", name: "鼎翰", sector: "電腦周邊", base: 178.5 },
{ id: "3615", name: "安可", sector: "光電", base: 26.45 },
{ id: "3617", name: "碩天", sector: "其他電子", base: 211.0 },
{ id: "3622", name: "洋華", sector: "光電", base: 41.15 },
{ id: "3623", name: "富晶通", sector: "光電", base: 20.25 },
{ id: "3624", name: "光頡", sector: "電子零組件", base: 97.7 },
{ id: "3625", name: "西勝", sector: "電腦周邊", base: 13.8 },
{ id: "3628", name: "盈正", sector: "其他電子", base: 59.6 },
{ id: "3629", name: "地心引力", sector: "文化創意", base: 11.55 },
{ id: "3630", name: "新鉅科", sector: "光電", base: 20.35 },
{ id: "3631", name: "晟楠", sector: "電子零組件", base: 38.5 },
{ id: "3632", name: "研勤", sector: "通信網路", base: 13.05 },
{ id: "3645", name: "達邁", sector: "電子零組件", base: 45.5 },
{ id: "3646", name: "艾恩特", sector: "電子零組件", base: 24.4 },
{ id: "3652", name: "精聯", sector: "電腦周邊", base: 28.95 },
{ id: "3653", name: "健策", sector: "電子零組件", base: 5100.0 },
{ id: "3661", name: "世芯-KY", sector: "半導體", base: 4160.0 },
{ id: "3663", name: "鑫科", sector: "其他電子", base: 42.7 },
{ id: "3664", name: "安瑞-KY", sector: "通信網路", base: 7.19 },
{ id: "3665", name: "貿聯-KY", sector: "其他電子", base: 1435.0 },
{ id: "3666", name: "光耀", sector: "光電", base: 23.7 },
{ id: "3669", name: "圓展", sector: "通信網路", base: 27.1 },
{ id: "3672", name: "康聯訊", sector: "通信網路", base: 7.26 },
{ id: "3673", name: "TPK-KY", sector: "光電", base: 53.3 },
{ id: "3675", name: "德微", sector: "半導體", base: 201.0 },
{ id: "3679", name: "新至陞", sector: "電子零組件", base: 101.0 },
{ id: "3680", name: "家登", sector: "半導體", base: 379.5 },
{ id: "3684", name: "榮昌", sector: "通信網路", base: 45.25 },
{ id: "3685", name: "元創精密", sector: "電機", base: 34.35 },
{ id: "3686", name: "達能", sector: "半導體", base: 11.9 },
{ id: "3687", name: "歐買尬", sector: "數位雲端", base: 41.1 },
{ id: "3689", name: "湧德", sector: "電子零組件", base: 93.0 },
{ id: "3691", name: "碩禾", sector: "光電", base: 119.0 },
{ id: "3693", name: "營邦", sector: "電腦周邊", base: 487.0 },
{ id: "3694", name: "海華", sector: "通信網路", base: 37.9 },
{ id: "3701", name: "大眾控", sector: "電腦周邊", base: 65.0 },
{ id: "3702", name: "大聯大", sector: "電子通路", base: 81.2 },
{ id: "3703", name: "欣陸", sector: "建材營造", base: 22.6 },
{ id: "3704", name: "合勤控", sector: "通信網路", base: 41.85 },
{ id: "3705", name: "永信", sector: "生技醫療", base: 57.3 },
{ id: "3706", name: "神達", sector: "電腦周邊", base: 62.3 },
{ id: "3707", name: "漢磊", sector: "半導體", base: 48.15 },
{ id: "3708", name: "上緯投控", sector: "綠能環保", base: 88.6 },
{ id: "3709", name: "鑫聯大投控", sector: "電腦周邊", base: 49.7 },
{ id: "3710", name: "連展投控", sector: "電子零組件", base: 6.29 },
{ id: "3711", name: "日月光投控", sector: "半導體", base: 536.0 },
{ id: "3712", name: "永崴投控", sector: "電腦周邊", base: 17.4 },
{ id: "3713", name: "新晶投控", sector: "綠能環保", base: 13.9 },
{ id: "3714", name: "富采", sector: "光電", base: 76.4 },
{ id: "3715", name: "定穎投控", sector: "電子零組件", base: 162.5 },
{ id: "3716", name: "中化控股", sector: "生技醫療", base: 29.9 },
{ id: "3717", name: "聯嘉投控", sector: "汽車", base: 18.8 },
{ id: "3718", name: "中光電投控", sector: "光電", base: 43.9 },
{ id: "4102", name: "永日", sector: "生技醫療", base: 16.65 },
{ id: "4104", name: "佳醫", sector: "生技醫療", base: 70.0 },
{ id: "4105", name: "東洋", sector: "生技醫療", base: 84.8 },
{ id: "4106", name: "雃博", sector: "生技醫療", base: 25.1 },
{ id: "4107", name: "邦特", sector: "生技醫療", base: 107.5 },
{ id: "4108", name: "懷特", sector: "生技醫療", base: 10.6 },
{ id: "4109", name: "加捷生醫", sector: "生技醫療", base: 10.15 },
{ id: "4111", name: "濟生", sector: "生技醫療", base: 28.0 },
{ id: "4113", name: "聯上", sector: "建材營造", base: 12.1 },
{ id: "4114", name: "健喬", sector: "生技醫療", base: 26.05 },
{ id: "4116", name: "明基醫", sector: "生技醫療", base: 42.5 },
{ id: "4119", name: "旭富", sector: "生技醫療", base: 47.5 },
{ id: "4120", name: "友華", sector: "生技醫療", base: 41.5 },
{ id: "4121", name: "優盛", sector: "生技醫療", base: 10.15 },
{ id: "4123", name: "晟德", sector: "生技醫療", base: 25.35 },
{ id: "4126", name: "太醫", sector: "生技醫療", base: 72.2 },
{ id: "4127", name: "天良", sector: "生技醫療", base: 35.75 },
{ id: "4128", name: "中天", sector: "生技醫療", base: 12.4 },
{ id: "4129", name: "聯合", sector: "生技醫療", base: 71.9 },
{ id: "4131", name: "浩泰", sector: "生技醫療", base: 30.3 },
{ id: "4133", name: "亞諾法", sector: "生技醫療", base: 19.6 },
{ id: "4137", name: "麗豐-KY", sector: "生技醫療", base: 74.1 },
{ id: "4138", name: "曜亞", sector: "生技醫療", base: 52.3 },
{ id: "4139", name: "馬光-KY", sector: "生技醫療", base: 28.9 },
{ id: "4142", name: "國光生", sector: "生技醫療", base: 15.35 },
{ id: "4147", name: "中裕", sector: "生技醫療", base: 59.3 },
{ id: "4148", name: "全宇生技-KY", sector: "生技醫療", base: 33.35 },
{ id: "4153", name: "鈺緯", sector: "生技醫療", base: 32.25 },
{ id: "4154", name: "樂威科-KY", sector: "其他", base: 9.69 },
{ id: "4155", name: "訊映", sector: "生技醫療", base: 16.75 },
{ id: "4157", name: "太景*-KY", sector: "生技醫療", base: 7.99 },
{ id: "4160", name: "訊聯基因", sector: "生技醫療", base: 31.8 },
{ id: "4161", name: "聿新科", sector: "生技醫療", base: 19.15 },
{ id: "4162", name: "智擎", sector: "生技醫療", base: 52.7 },
{ id: "4163", name: "鐿鈦", sector: "生技醫療", base: 120.5 },
{ id: "4164", name: "承業醫", sector: "生技醫療", base: 23.15 },
{ id: "4166", name: "友霖", sector: "生技醫療", base: 22.1 },
{ id: "4167", name: "松瑞藥", sector: "生技醫療", base: 17.6 },
{ id: "4168", name: "醣聯", sector: "生技醫療", base: 19.55 },
{ id: "4169", name: "泰宗", sector: "生技醫療", base: 105.5 },
{ id: "4171", name: "瑞基", sector: "農業科技", base: 12.65 },
{ id: "4173", name: "久裕", sector: "生技醫療", base: 18.4 },
{ id: "4174", name: "浩鼎", sector: "生技醫療", base: 99.6 },
{ id: "4175", name: "杏一", sector: "生技醫療", base: 49.1 },
{ id: "4178", name: "永笙-KY", sector: "生技醫療", base: 12.55 },
{ id: "4183", name: "福永生技", sector: "生技醫療", base: 14.4 },
{ id: "4188", name: "安克", sector: "生技醫療", base: 11.2 },
{ id: "4190", name: "佐登-KY", sector: "生技醫療", base: 22.0 },
{ id: "4192", name: "杏國", sector: "生技醫療", base: 14.65 },
{ id: "4195", name: "基米-創", sector: "生技醫療", base: 12.1 },
{ id: "4198", name: "欣大健康", sector: "生技醫療", base: 58.2 },
{ id: "4205", name: "中華食", sector: "食品", base: 64.2 },
{ id: "4207", name: "環泰", sector: "食品", base: 17.85 },
{ id: "4303", name: "信立", sector: "塑膠", base: 22.6 },
{ id: "4304", name: "勝昱", sector: "塑膠", base: 12.3 },
{ id: "4305", name: "世坤", sector: "塑膠", base: 50 },
{ id: "4306", name: "炎洲", sector: "塑膠", base: 12.35 },
{ id: "4401", name: "東隆興", sector: "紡織", base: 13.1 },
{ id: "4402", name: "郡都開發", sector: "紡織", base: 10.5 },
{ id: "4406", name: "新昕纖", sector: "紡織", base: 9.54 },
{ id: "4413", name: "飛寶企業", sector: "紡織", base: 16.0 },
{ id: "4414", name: "如興", sector: "紡織", base: 6.48 },
{ id: "4416", name: "三圓", sector: "建材營造", base: 8.16 },
{ id: "4417", name: "金洲", sector: "紡織", base: 45.35 },
{ id: "4419", name: "皇家美食", sector: "觀光餐旅", base: 46.3 },
{ id: "4420", name: "光明", sector: "紡織", base: 33.5 },
{ id: "4426", name: "利勤", sector: "紡織", base: 7.13 },
{ id: "4430", name: "耀億", sector: "其他", base: 20.95 },
{ id: "4432", name: "銘旺實", sector: "紡織", base: 15.6 },
{ id: "4433", name: "興采", sector: "紡織", base: 14.2 },
{ id: "4438", name: "廣越", sector: "紡織", base: 50.2 },
{ id: "4439", name: "冠星-KY", sector: "紡織", base: 92.8 },
{ id: "4440", name: "宜新實業", sector: "紡織", base: 16.5 },
{ id: "4441", name: "振大環球", sector: "紡織", base: 179.5 },
{ id: "4442", name: "竣邦-KY", sector: "紡織", base: 51.4 },
{ id: "4502", name: "健信", sector: "電機", base: 16.05 },
{ id: "4503", name: "金雨", sector: "電機", base: 19.65 },
{ id: "4506", name: "崇友", sector: "電機", base: 111.5 },
{ id: "4510", name: "高鋒", sector: "電機", base: 35.9 },
{ id: "4513", name: "福裕", sector: "電機", base: 13.95 },
{ id: "4523", name: "永彰", sector: "電機", base: 20.4 },
{ id: "4526", name: "東台", sector: "電機", base: 37.9 },
{ id: "4527", name: "方方土霖", sector: "電機", base: 40.55 },
{ id: "4528", name: "江興鍛", sector: "電機", base: 12.3 },
{ id: "4529", name: "淳紳", sector: "其他", base: 2.81 },
{ id: "4530", name: "天意能創", sector: "觀光餐旅", base: 22.2 },
{ id: "4532", name: "瑞智", sector: "電機", base: 20.2 },
{ id: "4533", name: "協易機", sector: "電機", base: 33.1 },
{ id: "4534", name: "慶騰", sector: "電機", base: 26.1 },
{ id: "4535", name: "至興", sector: "電機", base: 24.85 },
{ id: "4536", name: "拓凱", sector: "運動休閒", base: 134.5 },
{ id: "4538", name: "大詠城", sector: "電機", base: 17.3 },
{ id: "4540", name: "全球傳動", sector: "電機", base: 57.2 },
{ id: "4541", name: "晟田", sector: "其他", base: 52.7 },
{ id: "4542", name: "科嶠", sector: "電子零組件", base: 187.5 },
{ id: "4543", name: "萬在", sector: "電機", base: 21.1 },
{ id: "4545", name: "銘鈺", sector: "電子零組件", base: 34.4 },
{ id: "4549", name: "桓達", sector: "電機", base: 78.8 },
{ id: "4550", name: "長佳", sector: "電機", base: 23.95 },
{ id: "4551", name: "智伸科", sector: "汽車", base: 132.0 },
{ id: "4552", name: "力達-KY", sector: "電機", base: 11.45 },
{ id: "4554", name: "橙的", sector: "其他電子", base: 23.9 },
{ id: "4555", name: "氣立", sector: "電機", base: 35.25 },
{ id: "4556", name: "旭然", sector: "其他", base: 119.5 },
{ id: "4557", name: "永新-KY", sector: "汽車", base: 49.15 },
{ id: "4558", name: "寶緯", sector: "電機", base: 16.95 },
{ id: "4560", name: "強信-KY", sector: "電機", base: 29.0 },
{ id: "4561", name: "健椿", sector: "電機", base: 43.15 },
{ id: "4562", name: "穎漢", sector: "電機", base: 28.15 },
{ id: "4563", name: "百德", sector: "電機", base: 53.4 },
{ id: "4564", name: "元翎", sector: "電機", base: 11.9 },
{ id: "4566", name: "時碩工業", sector: "電機", base: 69.4 },
{ id: "4568", name: "科際精密", sector: "電機", base: 45.85 },
{ id: "4569", name: "六方科-KY", sector: "汽車", base: 132.0 },
{ id: "4571", name: "鈞興-KY", sector: "電機", base: 175.5 },
{ id: "4572", name: "駐龍", sector: "電機", base: 105.0 },
{ id: "4576", name: "大銀微系統", sector: "電機", base: 256.0 },
{ id: "4577", name: "達航科技", sector: "其他電子", base: 104.0 },
{ id: "4580", name: "捷流閥業", sector: "電機", base: 76.5 },
{ id: "4581", name: "光隆精密-KY", sector: "汽車", base: 43.8 },
{ id: "4582", name: "聚恆-創", sector: "綠能環保", base: 16.15 },
{ id: "4583", name: "台灣精銳", sector: "電機", base: 411.0 },
{ id: "4584", name: "君帆", sector: "電機", base: 34.85 },
{ id: "4585", name: "達明", sector: "其他電子", base: 239.5 },
{ id: "4588", name: "玖鼎電力", sector: "其他電子", base: 47.8 },
{ id: "4590", name: "富田-創", sector: "電機", base: 68.6 },
{ id: "4609", name: "唐鋒", sector: "居家生活", base: 3.94 },
{ id: "4702", name: "中美實", sector: "居家生活", base: 9.56 },
{ id: "4706", name: "大恭", sector: "化學", base: 45.15 },
{ id: "4707", name: "磐亞", sector: "化學", base: 23.1 },
{ id: "4711", name: "永純", sector: "化學", base: 14.85 },
{ id: "4714", name: "永捷", sector: "化學", base: 9.43 },
{ id: "4716", name: "大立", sector: "化學", base: 12.5 },
{ id: "4720", name: "德淵", sector: "化學", base: 20.8 },
{ id: "4721", name: "美琪瑪", sector: "化學", base: 57.8 },
{ id: "4722", name: "國精化", sector: "化學", base: 106.0 },
{ id: "4726", name: "永昕", sector: "生技醫療", base: 20.45 },
{ id: "4728", name: "雙美", sector: "生技醫療", base: 386.5 },
{ id: "4729", name: "熒茂", sector: "光電", base: 14.65 },
{ id: "4735", name: "豪展", sector: "生技醫療", base: 32.1 },
{ id: "4736", name: "泰博", sector: "生技醫療", base: 119.5 },
{ id: "4737", name: "華廣", sector: "生技醫療", base: 60.9 },
{ id: "4739", name: "康普", sector: "化學", base: 65.7 },
{ id: "4741", name: "泓瀚", sector: "化學", base: 38.9 },
{ id: "4743", name: "合一", sector: "生技醫療", base: 42.35 },
{ id: "4744", name: "皇將", sector: "生技醫療", base: 28.8 },
{ id: "4745", name: "合富-KY", sector: "生技醫療", base: 10.15 },
{ id: "4746", name: "台耀", sector: "生技醫療", base: 43.85 },
{ id: "4747", name: "強生*", sector: "生技醫療", base: 13.55 },
{ id: "4749", name: "新應材", sector: "半導體", base: 630.0 },
{ id: "4754", name: "國碳科", sector: "化學", base: 37.2 },
{ id: "4755", name: "三福化", sector: "化學", base: 112.5 },
{ id: "4760", name: "勤凱科技", sector: "其他電子", base: 227.5 },
{ id: "4763", name: "材料*-KY", sector: "化學", base: 33.8 },
{ id: "4764", name: "雙鍵", sector: "化學", base: 92.8 },
{ id: "4766", name: "南寶", sector: "化學", base: 298.0 },
{ id: "4767", name: "誠泰科技", sector: "化學", base: 27.55 },
{ id: "4768", name: "晶呈科技", sector: "化學", base: 243.0 },
{ id: "4770", name: "上品", sector: "化學", base: 259.0 },
{ id: "4771", name: "望隼", sector: "生技醫療", base: 176.0 },
{ id: "4772", name: "台特化", sector: "化學", base: 183.0 },
{ id: "4804", name: "大略-KY", sector: "觀光餐旅", base: 50 },
{ id: "4806", name: "桂田文創", sector: "文化創意", base: 50 },
{ id: "4807", name: "日成-KY", sector: "貿易百貨", base: 31.25 },
{ id: "4903", name: "聯光通", sector: "通信網路", base: 43.25 },
{ id: "4904", name: "遠傳", sector: "通信網路", base: 105.0 },
{ id: "4905", name: "台聯電", sector: "生技醫療", base: 78.0 },
{ id: "4906", name: "正文", sector: "通信網路", base: 32.95 },
{ id: "4907", name: "富宇", sector: "建材營造", base: 38.7 },
{ id: "4908", name: "前鼎", sector: "通信網路", base: 143.5 },
{ id: "4909", name: "新復興", sector: "通信網路", base: 34.75 },
{ id: "4911", name: "德英", sector: "生技醫療", base: 25.2 },
{ id: "4912", name: "聯德控股-KY", sector: "電子零組件", base: 81.9 },
{ id: "4915", name: "致伸", sector: "電子零組件", base: 43.3 },
{ id: "4916", name: "事欣科", sector: "電腦周邊", base: 116.0 },
{ id: "4919", name: "新唐", sector: "半導體", base: 100.0 },
{ id: "4923", name: "力士", sector: "半導體", base: 38.9 },
{ id: "4924", name: "欣厚-KY", sector: "綠能環保", base: 13.85 },
{ id: "4927", name: "泰鼎-KY", sector: "電子零組件", base: 41.8 },
{ id: "4930", name: "燦星網", sector: "電器電纜", base: 12.55 },
{ id: "4931", name: "新盛力", sector: "電腦周邊", base: 149.5 },
{ id: "4933", name: "友輝", sector: "光電", base: 32.0 },
{ id: "4934", name: "太極", sector: "光電", base: 11.65 },
{ id: "4935", name: "茂林-KY", sector: "光電", base: 26.85 },
{ id: "4938", name: "和碩", sector: "電腦周邊", base: 83.1 },
{ id: "4939", name: "亞電", sector: "電子零組件", base: 49.5 },
{ id: "4942", name: "嘉彰", sector: "光電", base: 26.45 },
{ id: "4943", name: "康控-KY", sector: "電子零組件", base: 5.48 },
{ id: "4946", name: "辣椒", sector: "文化創意", base: 81.8 },
{ id: "4949", name: "有成精密", sector: "光電", base: 59.0 },
{ id: "4950", name: "金耘國際", sector: "鋼鐵", base: 15.0 },
{ id: "4951", name: "精拓科", sector: "半導體", base: 77.9 },
{ id: "4952", name: "凌通", sector: "半導體", base: 39.2 },
{ id: "4953", name: "緯致", sector: "資訊服務", base: 118.0 },
{ id: "4956", name: "光鋐", sector: "光電", base: 28.1 },
{ id: "4958", name: "臻鼎-KY", sector: "電子零組件", base: 344.0 },
{ id: "4960", name: "誠美材", sector: "光電", base: 23.35 },
{ id: "4961", name: "天鈺", sector: "半導體", base: 183.5 },
{ id: "4966", name: "譜瑞-KY", sector: "半導體", base: 378.5 },
{ id: "4967", name: "十銓", sector: "半導體", base: 224.5 },
{ id: "4968", name: "立積", sector: "半導體", base: 70.8 },
{ id: "4971", name: "IET-KY", sector: "半導體", base: 310.5 },
{ id: "4972", name: "湯石照明", sector: "光電", base: 12.1 },
{ id: "4973", name: "廣穎電通", sector: "半導體", base: 100.5 },
{ id: "4974", name: "亞泰", sector: "電子零組件", base: 59.1 },
{ id: "4976", name: "佳凌", sector: "光電", base: 27.8 },
{ id: "4977", name: "眾達-KY", sector: "通信網路", base: 133.0 },
{ id: "4979", name: "華星光", sector: "通信網路", base: 329.5 },
{ id: "4989", name: "榮科", sector: "電子零組件", base: 44.65 },
{ id: "4991", name: "環宇-KY", sector: "半導體", base: 271.0 },
{ id: "4994", name: "傳奇", sector: "資訊服務", base: 79.3 },
{ id: "4995", name: "晶達", sector: "光電", base: 38.8 },
{ id: "4999", name: "鑫禾", sector: "電子零組件", base: 13.75 },
{ id: "5007", name: "三星", sector: "鋼鐵", base: 56.0 },
{ id: "5009", name: "榮剛", sector: "鋼鐵", base: 28.1 },
{ id: "5011", name: "久陽", sector: "鋼鐵", base: 18.0 },
{ id: "5013", name: "強新", sector: "鋼鐵", base: 41.7 },
{ id: "5014", name: "建錩", sector: "鋼鐵", base: 8.12 },
{ id: "5015", name: "華祺", sector: "鋼鐵", base: 22.6 },
{ id: "5016", name: "松和", sector: "鋼鐵", base: 25.3 },
{ id: "5201", name: "凱衛", sector: "資訊服務", base: 26.55 },
{ id: "5202", name: "力新", sector: "資訊服務", base: 15.85 },
{ id: "5203", name: "訊連", sector: "資訊服務", base: 62.2 },
{ id: "5205", name: "中茂", sector: "綠能環保", base: 18.4 },
{ id: "5206", name: "坤悅", sector: "建材營造", base: 23.05 },
{ id: "5209", name: "新鼎", sector: "其他", base: 223.0 },
{ id: "5210", name: "寶碩", sector: "資訊服務", base: 27.1 },
{ id: "5211", name: "蒙恬", sector: "資訊服務", base: 17.0 },
{ id: "5212", name: "凌網", sector: "資訊服務", base: 48.95 },
{ id: "5213", name: "亞昕", sector: "建材營造", base: 20.8 },
{ id: "5215", name: "科嘉-KY", sector: "電腦周邊", base: 29.7 },
{ id: "5220", name: "萬達光電", sector: "光電", base: 17.8 },
{ id: "5222", name: "全訊", sector: "半導體", base: 73.6 },
{ id: "5223", name: "安力-KY", sector: "電腦周邊", base: 23.0 },
{ id: "5225", name: "東科-KY", sector: "其他電子", base: 36.8 },
{ id: "5227", name: "立凱-KY", sector: "電子零組件", base: 23.7 },
{ id: "5228", name: "鈺鎧", sector: "電子零組件", base: 34.3 },
{ id: "5230", name: "雷笛克光學", sector: "光電", base: 28.8 },
{ id: "5234", name: "達興材料", sector: "光電", base: 222.0 },
{ id: "5236", name: "凌陽創新", sector: "半導體", base: 110.5 },
{ id: "5243", name: "乙盛-KY", sector: "光電", base: 75.8 },
{ id: "5244", name: "弘凱", sector: "光電", base: 28.5 },
{ id: "5245", name: "智晶", sector: "光電", base: 14.7 },
{ id: "5251", name: "天鉞電", sector: "光電", base: 19.05 },
{ id: "5258", name: "虹堡", sector: "電腦周邊", base: 45.8 },
{ id: "5263", name: "智崴", sector: "文化創意", base: 87.5 },
{ id: "5269", name: "祥碩", sector: "半導體", base: 1120.0 },
{ id: "5272", name: "笙科", sector: "半導體", base: 13.1 },
{ id: "5274", name: "信驊", sector: "半導體", base: 11915.0 },
{ id: "5276", name: "達輝-KY", sector: "其他", base: 17.2 },
{ id: "5278", name: "尚凡*", sector: "數位雲端", base: 23.3 },
{ id: "5283", name: "禾聯碩", sector: "電器電纜", base: 52.0 },
{ id: "5284", name: "jpp-KY", sector: "其他", base: 168.0 },
{ id: "5285", name: "界霖", sector: "半導體", base: 65.8 },
{ id: "5287", name: "數字", sector: "數位雲端", base: 121.5 },
{ id: "5288", name: "豐祥-KY", sector: "電機", base: 167.5 },
{ id: "5289", name: "宜鼎", sector: "電腦周邊", base: 798.0 },
{ id: "5291", name: "邑昇", sector: "電子零組件", base: 42.7 },
{ id: "5292", name: "華懋", sector: "綠能環保", base: 208.5 },
{ id: "5299", name: "杰力", sector: "半導體", base: 71.1 },
{ id: "5301", name: "寶得利", sector: "觀光餐旅", base: 7.1 },
{ id: "5302", name: "太欣", sector: "半導體", base: 7.45 },
{ id: "5306", name: "桂盟", sector: "運動休閒", base: 83.0 },
{ id: "5309", name: "系統電", sector: "電子零組件", base: 48.2 },
{ id: "5310", name: "天剛", sector: "資訊服務", base: 24.6 },
{ id: "5312", name: "寶島科", sector: "生技醫療", base: 90.0 },
{ id: "5314", name: "世紀*", sector: "其他", base: 20.2 },
{ id: "5315", name: "光聯", sector: "光電", base: 15.9 },
{ id: "5321", name: "美而快", sector: "數位雲端", base: 42.5 },
{ id: "5324", name: "士開", sector: "建材營造", base: 12.3 },
{ id: "5328", name: "華容", sector: "電子零組件", base: 35.3 },
{ id: "5340", name: "建榮", sector: "電子零組件", base: 74.4 },
{ id: "5344", name: "立衛", sector: "半導體", base: 10.4 },
{ id: "5345", name: "馥鴻", sector: "其他", base: 21.0 },
{ id: "5347", name: "世界", sector: "半導體", base: 119.0 },
{ id: "5348", name: "正能量智能", sector: "運動休閒", base: 17.0 },
{ id: "5351", name: "鈺創", sector: "半導體", base: 92.6 },
{ id: "5353", name: "台林", sector: "通信網路", base: 26.25 },
{ id: "5355", name: "佳總", sector: "電子零組件", base: 12.5 },
{ id: "5356", name: "協益", sector: "電腦周邊", base: 22.3 },
{ id: "5364", name: "力麗店", sector: "觀光餐旅", base: 6.45 },
{ id: "5381", name: "光譜", sector: "電機", base: 17.8 },
{ id: "5386", name: "青雲", sector: "電腦周邊", base: 130.0 },
{ id: "5388", name: "中磊", sector: "通信網路", base: 71.9 },
{ id: "5392", name: "能率", sector: "光電", base: 32.3 },
{ id: "5398", name: "慕康生醫", sector: "其他", base: 15.9 },
{ id: "5403", name: "中菲", sector: "資訊服務", base: 88.7 },
{ id: "5410", name: "國眾", sector: "資訊服務", base: 34.0 },
{ id: "5425", name: "台半", sector: "半導體", base: 68.1 },
{ id: "5426", name: "振發", sector: "電腦周邊", base: 22.25 },
{ id: "5432", name: "新門", sector: "綠能環保", base: 133.0 },
{ id: "5434", name: "崇越", sector: "電子通路", base: 429.0 },
{ id: "5438", name: "東友", sector: "電腦周邊", base: 14.1 },
{ id: "5439", name: "高技", sector: "電子零組件", base: 123.0 },
{ id: "5443", name: "均豪", sector: "半導體", base: 77.5 },
{ id: "5450", name: "南良", sector: "其他", base: 12.95 },
{ id: "5452", name: "佶優", sector: "其他電子", base: 21.0 },
{ id: "5455", name: "昇益", sector: "建材營造", base: 30.1 },
{ id: "5457", name: "宣德", sector: "電子零組件", base: 28.2 },
{ id: "5460", name: "同協", sector: "電子零組件", base: 14.8 },
{ id: "5464", name: "霖宏", sector: "電子零組件", base: 30.0 },
{ id: "5465", name: "富驊", sector: "電腦周邊", base: 29.0 },
{ id: "5468", name: "凱鈺", sector: "半導體", base: 18.75 },
{ id: "5469", name: "瀚宇博", sector: "電子零組件", base: 72.2 },
{ id: "5471", name: "松翰", sector: "半導體", base: 39.15 },
{ id: "5474", name: "聰泰", sector: "電腦周邊", base: 136.0 },
{ id: "5475", name: "德宏", sector: "電子零組件", base: 152.5 },
{ id: "5478", name: "智冠", sector: "文化創意", base: 96.4 },
{ id: "5481", name: "新華", sector: "其他", base: 18.95 },
{ id: "5483", name: "中美晶", sector: "半導體", base: 146.0 },
{ id: "5484", name: "慧友", sector: "光電", base: 25.3 },
{ id: "5487", name: "通泰", sector: "半導體", base: 27.8 },
{ id: "5488", name: "松普", sector: "電子零組件", base: 9.89 },
{ id: "5489", name: "彩富", sector: "其他電子", base: 40.95 },
{ id: "5490", name: "同亨", sector: "電腦周邊", base: 41.55 },
{ id: "5493", name: "三聯", sector: "其他電子", base: 77.7 },
{ id: "5498", name: "凱崴", sector: "電子零組件", base: 40.5 },
{ id: "5508", name: "永信建", sector: "建材營造", base: 48.6 },
{ id: "5511", name: "德昌", sector: "建材營造", base: 69.8 },
{ id: "5512", name: "力麒", sector: "建材營造", base: 6.12 },
{ id: "5514", name: "三豐", sector: "建材營造", base: 12.45 },
{ id: "5515", name: "建國", sector: "建材營造", base: 43.2 },
{ id: "5516", name: "雙喜", sector: "建材營造", base: 13.4 },
{ id: "5519", name: "隆大", sector: "建材營造", base: 19.05 },
{ id: "5520", name: "力泰", sector: "建材營造", base: 50 },
{ id: "5521", name: "工信", sector: "建材營造", base: 11.85 },
{ id: "5522", name: "遠雄", sector: "建材營造", base: 63.7 },
{ id: "5523", name: "豐謙", sector: "建材營造", base: 32.95 },
{ id: "5525", name: "順天", sector: "建材營造", base: 19.9 },
{ id: "5529", name: "鉅陞", sector: "建材營造", base: 21.2 },
{ id: "5530", name: "龍巖", sector: "其他", base: 42.15 },
{ id: "5531", name: "鄉林", sector: "建材營造", base: 6.27 },
{ id: "5533", name: "皇鼎", sector: "建材營造", base: 13.5 },
{ id: "5534", name: "長虹", sector: "建材營造", base: 66.4 },
{ id: "5536", name: "聖暉*", sector: "其他電子", base: 729.0 },
{ id: "5538", name: "東明-KY", sector: "鋼鐵", base: 36.4 },
{ id: "5543", name: "桓鼎-KY", sector: "建材營造", base: 25.4 },
{ id: "5546", name: "永固-KY", sector: "建材營造", base: 12.05 },
{ id: "5547", name: "久舜", sector: "建材營造", base: 20.7 },
{ id: "5548", name: "安倉", sector: "建材營造", base: 22.7 },
{ id: "5601", name: "台聯櫃", sector: "航運", base: 50 },
{ id: "5603", name: "陸海", sector: "航運", base: 13.5 },
{ id: "5604", name: "中連", sector: "其他", base: 30.7 },
{ id: "5607", name: "遠雄港", sector: "航運", base: 49.2 },
{ id: "5608", name: "四維航", sector: "航運", base: 14.35 },
{ id: "5609", name: "中菲行", sector: "航運", base: 78.0 },
{ id: "5701", name: "劍湖山", sector: "觀光餐旅", base: 3.55 },
{ id: "5703", name: "亞都麗緻", sector: "觀光餐旅", base: 13.1 },
{ id: "5704", name: "老爺知", sector: "觀光餐旅", base: 20.5 },
{ id: "5706", name: "鳳凰", sector: "觀光餐旅", base: 40.1 },
{ id: "5864", name: "致和證", sector: "金融保險", base: 20.85 },
{ id: "5871", name: "中租-KY", sector: "其他", base: 95.0 },
{ id: "5876", name: "上海商銀", sector: "金融保險", base: 51.9 },
{ id: "5878", name: "台名", sector: "金融保險", base: 32.55 },
{ id: "5880", name: "合庫金", sector: "金融保險", base: 26.2 },
{ id: "5902", name: "德記", sector: "居家生活", base: 32.1 },
{ id: "5903", name: "全家", sector: "居家生活", base: 189.0 },
{ id: "5904", name: "寶雅*", sector: "居家生活", base: 70.5 },
{ id: "5905", name: "南仁湖", sector: "觀光餐旅", base: 6.68 },
{ id: "5906", name: "台南-KY", sector: "貿易百貨", base: 37.95 },
{ id: "5907", name: "大洋-KY", sector: "貿易百貨", base: 3.72 },
{ id: "6005", name: "群益證", sector: "金融保險", base: 24.4 },
{ id: "6015", name: "宏遠證", sector: "金融保險", base: 13.65 },
{ id: "6016", name: "康和證", sector: "金融保險", base: 15.75 },
{ id: "6020", name: "大展證", sector: "金融保險", base: 18.8 },
{ id: "6021", name: "美好證", sector: "金融保險", base: 42.3 },
{ id: "6023", name: "元大期貨", sector: "金融保險", base: 84.4 },
{ id: "6024", name: "群益期", sector: "金融保險", base: 57.8 },
{ id: "6026", name: "福邦證", sector: "金融保險", base: 14.3 },
{ id: "6028", name: "公勝保經", sector: "金融保險", base: 99.5 },
{ id: "6101", name: "寬魚國際", sector: "文化創意", base: 38.0 },
{ id: "6103", name: "合邦", sector: "半導體", base: 28.9 },
{ id: "6104", name: "創惟", sector: "半導體", base: 64.1 },
{ id: "6108", name: "競國", sector: "電子零組件", base: 50 },
{ id: "6109", name: "亞元", sector: "通信網路", base: 8.85 },
{ id: "6111", name: "光聚晶電", sector: "文化創意", base: 30.8 },
{ id: "6112", name: "邁達特", sector: "資訊服務", base: 48.15 },
{ id: "6113", name: "亞矽", sector: "電子通路", base: 17.5 },
{ id: "6114", name: "久威", sector: "電子零組件", base: 20.1 },
{ id: "6115", name: "鎰勝", sector: "電子零組件", base: 40.95 },
{ id: "6116", name: "彩晶", sector: "光電", base: 11.7 },
{ id: "6117", name: "迎廣", sector: "電腦周邊", base: 61.5 },
{ id: "6118", name: "建達", sector: "電子通路", base: 12.1 },
{ id: "6120", name: "達運", sector: "光電", base: 9.79 },
{ id: "6121", name: "新普", sector: "電腦周邊", base: 280.0 },
{ id: "6122", name: "擎邦", sector: "電機", base: 54.9 },
{ id: "6123", name: "上奇", sector: "資訊服務", base: 39.05 },
{ id: "6124", name: "業強", sector: "電子零組件", base: 22.55 },
{ id: "6125", name: "廣運", sector: "電機", base: 36.1 },
{ id: "6126", name: "信音", sector: "電子零組件", base: 23.6 },
{ id: "6127", name: "九豪", sector: "電子零組件", base: 37.9 },
{ id: "6128", name: "上福", sector: "電腦周邊", base: 15.7 },
{ id: "6129", name: "普誠", sector: "半導體", base: 11.05 },
{ id: "6130", name: "上亞科技", sector: "生技醫療", base: 25.15 },
{ id: "6133", name: "金橋", sector: "電子零組件", base: 18.3 },
{ id: "6134", name: "萬旭", sector: "電子零組件", base: 24.95 },
{ id: "6136", name: "富爾特", sector: "通信網路", base: 24.2 },
{ id: "6138", name: "茂達", sector: "半導體", base: 191.5 },
{ id: "6139", name: "亞翔", sector: "其他電子", base: 591.0 },
{ id: "6140", name: "訊達電腦", sector: "資訊服務", base: 39.95 },
{ id: "6141", name: "柏承", sector: "電子零組件", base: 50 },
{ id: "6142", name: "友勁", sector: "通信網路", base: 7.34 },
{ id: "6143", name: "振曜", sector: "通信網路", base: 64.5 },
{ id: "6144", name: "得利影", sector: "文化創意", base: 12.45 },
{ id: "6146", name: "耕興", sector: "其他電子", base: 208.0 },
{ id: "6147", name: "頎邦", sector: "半導體", base: 140.0 },
{ id: "6148", name: "驊宏資", sector: "資訊服務", base: 49.0 },
{ id: "6150", name: "撼訊", sector: "電腦周邊", base: 85.2 },
{ id: "6151", name: "晉倫", sector: "其他電子", base: 31.35 },
{ id: "6152", name: "百一", sector: "通信網路", base: 18.4 },
{ id: "6153", name: "嘉聯益", sector: "電子零組件", base: 13.45 },
{ id: "6154", name: "順發", sector: "電子通路", base: 13.55 },
{ id: "6155", name: "鈞寶", sector: "電子零組件", base: 42.8 },
{ id: "6156", name: "松上", sector: "電子零組件", base: 22.7 },
{ id: "6158", name: "禾昌", sector: "電子零組件", base: 15.25 },
{ id: "6160", name: "欣技", sector: "電腦周邊", base: 10.3 },
{ id: "6161", name: "捷波", sector: "電腦周邊", base: 49.0 },
{ id: "6163", name: "華電網", sector: "資訊服務", base: 41.3 },
{ id: "6164", name: "華興", sector: "光電", base: 10.1 },
{ id: "6165", name: "浪凡", sector: "數位雲端", base: 35.3 },
{ id: "6166", name: "凌華", sector: "電腦周邊", base: 101.0 },
{ id: "6167", name: "久正", sector: "光電", base: 9.19 },
{ id: "6168", name: "宏齊", sector: "光電", base: 23.6 },
{ id: "6169", name: "昱泉", sector: "文化創意", base: 10.2 },
{ id: "6170", name: "統振", sector: "通信網路", base: 49.0 },
{ id: "6171", name: "大城地產", sector: "建材營造", base: 23.1 },
{ id: "6173", name: "信昌電", sector: "電子零組件", base: 160.0 },
{ id: "6174", name: "安碁", sector: "電子零組件", base: 34.9 },
{ id: "6175", name: "立敦", sector: "電子零組件", base: 46.65 },
{ id: "6176", name: "瑞儀", sector: "光電", base: 75.2 },
{ id: "6177", name: "達麗", sector: "建材營造", base: 43.95 },
{ id: "6179", name: "亞通", sector: "其他", base: 27.2 },
{ id: "6180", name: "橘子", sector: "文化創意", base: 39.0 },
{ id: "6182", name: "合晶", sector: "半導體", base: 65.6 },
{ id: "6183", name: "關貿", sector: "資訊服務", base: 90.7 },
{ id: "6184", name: "大豐電", sector: "其他", base: 37.3 },
{ id: "6185", name: "幃翔", sector: "電子零組件", base: 11.05 },
{ id: "6186", name: "新潤", sector: "建材營造", base: 30.4 },
{ id: "6187", name: "萬潤", sector: "半導體", base: 787.0 },
{ id: "6188", name: "廣明", sector: "電腦周邊", base: 51.2 },
{ id: "6189", name: "豐藝", sector: "電子通路", base: 40.4 },
{ id: "6190", name: "萬泰科", sector: "通信網路", base: 66.8 },
{ id: "6191", name: "精成科", sector: "電子零組件", base: 75.8 },
{ id: "6192", name: "巨路", sector: "其他電子", base: 97.4 },
{ id: "6194", name: "育富", sector: "電子零組件", base: 30.15 },
{ id: "6195", name: "詩肯", sector: "居家生活", base: 27.3 },
{ id: "6196", name: "帆宣", sector: "其他電子", base: 345.0 },
{ id: "6197", name: "佳必琪", sector: "電子零組件", base: 208.5 },
{ id: "6198", name: "瑞築", sector: "建材營造", base: 18.9 },
{ id: "6199", name: "天品", sector: "其他", base: 183.0 },
{ id: "6201", name: "亞弘電", sector: "其他電子", base: 47.8 },
{ id: "6202", name: "盛群", sector: "半導體", base: 42.8 },
{ id: "6203", name: "海韻電", sector: "電子零組件", base: 39.15 },
{ id: "6204", name: "艾華", sector: "電子零組件", base: 67.8 },
{ id: "6205", name: "詮欣", sector: "電子零組件", base: 53.1 },
{ id: "6206", name: "飛捷", sector: "電腦周邊", base: 107.0 },
{ id: "6207", name: "雷科", sector: "電子零組件", base: 79.3 },
{ id: "6208", name: "日揚", sector: "半導體", base: 67.4 },
{ id: "6209", name: "今國光", sector: "光電", base: 52.7 },
{ id: "6210", name: "慶生", sector: "電子零組件", base: 19.1 },
{ id: "6212", name: "理銘", sector: "建材營造", base: 35.3 },
{ id: "6213", name: "聯茂", sector: "電子零組件", base: 514.0 },
{ id: "6214", name: "精誠", sector: "資訊服務", base: 181.0 },
{ id: "6215", name: "和椿", sector: "其他電子", base: 75.1 },
{ id: "6216", name: "居易", sector: "通信網路", base: 17.95 },
{ id: "6217", name: "中探針", sector: "電子零組件", base: 96.7 },
{ id: "6218", name: "豪勉", sector: "通信網路", base: 33.55 },
{ id: "6219", name: "富旺", sector: "建材營造", base: 8.99 },
{ id: "6220", name: "岳豐", sector: "電子零組件", base: 21.5 },
{ id: "6221", name: "晉泰", sector: "資訊服務", base: 37.7 },
{ id: "6222", name: "立軒", sector: "光電", base: 19.3 },
{ id: "6223", name: "旺矽", sector: "半導體", base: 4420.0 },
{ id: "6224", name: "聚鼎", sector: "電子零組件", base: 52.0 },
{ id: "6225", name: "天瀚", sector: "光電", base: 106.0 },
{ id: "6226", name: "光鼎", sector: "光電", base: 23.65 },
{ id: "6227", name: "茂綸", sector: "電子通路", base: 97.9 },
{ id: "6228", name: "全譜", sector: "電腦周邊", base: 17.65 },
{ id: "6229", name: "研通", sector: "半導體", base: 19.95 },
{ id: "6230", name: "尼得科超眾", sector: "電腦周邊", base: 81.6 },
{ id: "6231", name: "系微", sector: "資訊服務", base: 185.0 },
{ id: "6233", name: "旺玖", sector: "半導體", base: 23.1 },
{ id: "6234", name: "高僑", sector: "光電", base: 43.1 },
{ id: "6235", name: "華孚", sector: "電腦周邊", base: 26.95 },
{ id: "6236", name: "中湛", sector: "數位雲端", base: 13.15 },
{ id: "6237", name: "驊訊", sector: "半導體", base: 23.25 },
{ id: "6239", name: "力成", sector: "半導體", base: 205.0 },
{ id: "6240", name: "松崗", sector: "資訊服務", base: 28.4 },
{ id: "6241", name: "鑫永洋", sector: "通信網路", base: 15.85 },
{ id: "6242", name: "立康", sector: "生技醫療", base: 32.0 },
{ id: "6243", name: "迅杰", sector: "半導體", base: 27.7 },
{ id: "6244", name: "茂迪", sector: "光電", base: 17.75 },
{ id: "6245", name: "立端", sector: "通信網路", base: 118.5 },
{ id: "6246", name: "臺龍", sector: "光電", base: 11.45 },
{ id: "6248", name: "沛波", sector: "鋼鐵", base: 16.4 },
{ id: "6257", name: "矽格", sector: "半導體", base: 151.5 },
{ id: "6259", name: "百徽", sector: "電子零組件", base: 20.35 },
{ id: "6261", name: "久元", sector: "半導體", base: 59.6 },
{ id: "6263", name: "普萊德", sector: "通信網路", base: 169.5 },
{ id: "6264", name: "富裔", sector: "建材營造", base: 6.0 },
{ id: "6265", name: "方土昶", sector: "電子通路", base: 30.75 },
{ id: "6266", name: "泰詠", sector: "電子零組件", base: 20.5 },
{ id: "6269", name: "台郡", sector: "電子零組件", base: 57.1 },
{ id: "6270", name: "倍微", sector: "電子通路", base: 22.55 },
{ id: "6271", name: "同欣電", sector: "半導體", base: 216.5 },
{ id: "6272", name: "驊陞", sector: "電子零組件", base: 24.7 },
{ id: "6274", name: "台燿", sector: "電子零組件", base: 663.0 },
{ id: "6275", name: "元山", sector: "電子零組件", base: 34.5 },
{ id: "6276", name: "安鈦克", sector: "電腦周邊", base: 16.1 },
{ id: "6277", name: "宏正", sector: "電腦周邊", base: 69.7 },
{ id: "6278", name: "台表科", sector: "光電", base: 184.0 },
{ id: "6279", name: "胡連", sector: "電子零組件", base: 95.5 },
{ id: "6281", name: "全國電", sector: "電子通路", base: 48.5 },
{ id: "6282", name: "康舒", sector: "電子零組件", base: 33.85 },
{ id: "6283", name: "淳安", sector: "其他電子", base: 13.9 },
{ id: "6284", name: "佳邦", sector: "電子零組件", base: 59.3 },
{ id: "6285", name: "啟碁", sector: "通信網路", base: 211.0 },
{ id: "6290", name: "良維", sector: "電子零組件", base: 173.0 },
{ id: "6291", name: "沛亨", sector: "半導體", base: 236.5 },
{ id: "6292", name: "迅德", sector: "電子零組件", base: 46.9 },
{ id: "6294", name: "智基", sector: "文化創意", base: 22.15 },
{ id: "6405", name: "悅城", sector: "光電", base: 30.6 },
{ id: "6409", name: "旭隼", sector: "其他電子", base: 765.0 },
{ id: "6411", name: "晶焱", sector: "半導體", base: 56.5 },
{ id: "6412", name: "群電", sector: "電子零組件", base: 51.8 },
{ id: "6414", name: "樺漢", sector: "電腦周邊", base: 315.5 },
{ id: "6415", name: "矽力*-KY", sector: "半導體", base: 315.5 },
{ id: "6416", name: "瑞祺電通", sector: "通信網路", base: 130.0 },
{ id: "6417", name: "韋僑", sector: "通信網路", base: 90.0 },
{ id: "6418", name: "詠昇", sector: "電子零組件", base: 40.0 },
{ id: "6419", name: "京晨科", sector: "光電", base: 108.0 },
{ id: "6423", name: "億而得", sector: "半導體", base: 85.0 },
{ id: "6425", name: "易發", sector: "電機", base: 68.4 },
{ id: "6426", name: "統新", sector: "通信網路", base: 271.0 },
{ id: "6431", name: "光麗-KY", sector: "生技醫療", base: 16.5 },
{ id: "6432", name: "今展科", sector: "電子零組件", base: 42.75 },
{ id: "6435", name: "大中", sector: "半導體", base: 172.5 },
{ id: "6438", name: "迅得", sector: "其他電子", base: 136.0 },
{ id: "6441", name: "廣錠", sector: "電腦周邊", base: 17.5 },
{ id: "6442", name: "光聖", sector: "通信網路", base: 997.0 },
{ id: "6443", name: "元晶", sector: "光電", base: 24.45 },
{ id: "6446", name: "藥華藥", sector: "生技醫療", base: 1325.0 },
{ id: "6449", name: "鈺邦", sector: "電子零組件", base: 122.5 },
{ id: "6451", name: "訊芯-KY", sector: "半導體", base: 227.0 },
{ id: "6456", name: "GIS-KY", sector: "光電", base: 63.1 },
{ id: "6461", name: "益得", sector: "生技醫療", base: 26.95 },
{ id: "6462", name: "神盾", sector: "半導體", base: 73.0 },
{ id: "6464", name: "台數科", sector: "其他", base: 75.0 },
{ id: "6465", name: "威潤", sector: "通信網路", base: 40.7 },
{ id: "6467", name: "泰合", sector: "生技醫療", base: 217.5 },
{ id: "6469", name: "大樹", sector: "生技醫療", base: 54.4 },
{ id: "6470", name: "宇智", sector: "通信網路", base: 44.2 },
{ id: "6472", name: "保瑞", sector: "生技醫療", base: 317.0 },
{ id: "6474", name: "維夫拉克控股", sector: "電子通路", base: 33.0 },
{ id: "6477", name: "安集", sector: "光電", base: 25.3 },
{ id: "6482", name: "弘煜科", sector: "文化創意", base: 21.0 },
{ id: "6485", name: "點序", sector: "半導體", base: 53.4 },
{ id: "6486", name: "互動", sector: "通信網路", base: 80.2 },
{ id: "6488", name: "環球晶", sector: "半導體", base: 549.0 },
{ id: "6491", name: "晶碩", sector: "生技醫療", base: 375.5 },
{ id: "6492", name: "生華科", sector: "生技醫療", base: 28.4 },
{ id: "6494", name: "九齊", sector: "半導體", base: 35.7 },
{ id: "6496", name: "科懋", sector: "生技醫療", base: 20.55 },
{ id: "6498", name: "久禾光", sector: "光電", base: 43.2 },
{ id: "6499", name: "益安", sector: "生技醫療", base: 69.9 },
{ id: "6504", name: "南六", sector: "其他", base: 36.95 },
{ id: "6505", name: "台塑化", sector: "油電燃氣", base: 83.7 },
{ id: "6506", name: "雙邦", sector: "紡織", base: 18.2 },
{ id: "6508", name: "惠光", sector: "農業科技", base: 26.1 },
{ id: "6509", name: "聚和", sector: "化學", base: 41.15 },
{ id: "6510", name: "精測", sector: "半導體", base: 2365.0 },
{ id: "6512", name: "啟發電", sector: "其他電子", base: 50 },
{ id: "6515", name: "穎崴", sector: "半導體", base: 3525.0 },
{ id: "6516", name: "勤崴國際", sector: "資訊服務", base: 53.3 },
{ id: "6517", name: "保勝光學", sector: "光電", base: 50.8 },
{ id: "6523", name: "達爾膚", sector: "生技醫療", base: 82.3 },
{ id: "6525", name: "捷敏-KY", sector: "半導體", base: 97.3 },
{ id: "6526", name: "達發", sector: "半導體", base: 730.0 },
{ id: "6527", name: "明達醫", sector: "生技醫療", base: 71.2 },
{ id: "6530", name: "創威", sector: "通信網路", base: 64.0 },
{ id: "6531", name: "愛普*", sector: "半導體", base: 486.5 },
{ id: "6532", name: "瑞耘", sector: "半導體", base: 83.1 },
{ id: "6533", name: "晶心科", sector: "半導體", base: 229.0 },
{ id: "6534", name: "正瀚-創", sector: "生技醫療", base: 79.2 },
{ id: "6535", name: "順藥", sector: "生技醫療", base: 72.2 },
{ id: "6538", name: "倉和", sector: "電子零組件", base: 227.0 },
{ id: "6541", name: "泰福-KY", sector: "生技醫療", base: 24.2 },
{ id: "6542", name: "隆中", sector: "文化創意", base: 50 },
{ id: "6546", name: "正基", sector: "通信網路", base: 48.35 },
{ id: "6547", name: "高端疫苗", sector: "生技醫療", base: 42.75 },
{ id: "6548", name: "長科*", sector: "半導體", base: 62.0 },
{ id: "6550", name: "北極星藥業-KY", sector: "生技醫療", base: 13.3 },
{ id: "6552", name: "易華電", sector: "半導體", base: 16.65 },
{ id: "6556", name: "勝品", sector: "光電", base: 62.3 },
{ id: "6558", name: "興能高", sector: "其他電子", base: 16.9 },
{ id: "6560", name: "欣普羅", sector: "光電", base: 28.25 },
{ id: "6561", name: "是方", sector: "通信網路", base: 333.0 },
{ id: "6568", name: "宏觀", sector: "半導體", base: 97.5 },
{ id: "6569", name: "醫揚", sector: "生技醫療", base: 72.3 },
{ id: "6570", name: "維田", sector: "電腦周邊", base: 44.85 },
{ id: "6573", name: "虹揚-KY", sector: "半導體", base: 10.65 },
{ id: "6574", name: "霈方", sector: "生技醫療", base: 103.0 },
{ id: "6576", name: "逸達", sector: "生技醫療", base: 69.2 },
{ id: "6577", name: "勁豐", sector: "電腦周邊", base: 76.6 },
{ id: "6578", name: "達邦蛋白", sector: "農業科技", base: 16.1 },
{ id: "6579", name: "研揚", sector: "電腦周邊", base: 147.0 },
{ id: "6581", name: "鋼聯", sector: "綠能環保", base: 110.0 },
{ id: "6582", name: "申豐", sector: "橡膠", base: 28.3 },
{ id: "6584", name: "南俊國際", sector: "電子零組件", base: 280.5 },
{ id: "6585", name: "鼎基", sector: "其他", base: 94.7 },
{ id: "6588", name: "東典光電", sector: "通信網路", base: 79.7 },
{ id: "6589", name: "台康生技", sector: "生技醫療", base: 46.15 },
{ id: "6590", name: "普鴻", sector: "資訊服務", base: 154.5 },
{ id: "6591", name: "動力-KY", sector: "電腦周邊", base: 27.65 },
{ id: "6592", name: "和潤企業", sector: "其他", base: 53.1 },
{ id: "6593", name: "台灣銘板", sector: "資訊服務", base: 34.65 },
{ id: "6596", name: "寬宏藝術", sector: "文化創意", base: 97.2 },
{ id: "6597", name: "立誠", sector: "電子零組件", base: 63.9 },
{ id: "6598", name: "ABC-KY", sector: "生技醫療", base: 21.75 },
{ id: "6603", name: "富強鑫", sector: "電機", base: 19.0 },
{ id: "6604", name: "儒億", sector: "電機", base: 22.35 },
{ id: "6605", name: "帝寶", sector: "汽車", base: 127.5 },
{ id: "6606", name: "建德工業", sector: "電機", base: 22.55 },
{ id: "6609", name: "瀧澤科", sector: "電機", base: 45.75 },
{ id: "6612", name: "奈米醫材", sector: "生技醫療", base: 61.5 },
{ id: "6613", name: "朋億*", sector: "其他電子", base: 234.5 },
{ id: "6614", name: "資拓宏宇", sector: "數位雲端", base: 50.9 },
{ id: "6615", name: "慧智", sector: "生技醫療", base: 50 },
{ id: "6616", name: "特昇-KY", sector: "居家生活", base: 6.95 },
{ id: "6617", name: "共信-KY", sector: "生技醫療", base: 92.0 },
{ id: "6620", name: "漢達", sector: "生技醫療", base: 83.8 },
{ id: "6624", name: "萬年清", sector: "綠能環保", base: 34.0 },
{ id: "6625", name: "必應", sector: "其他", base: 67.9 },
{ id: "6629", name: "泰金-KY", sector: "居家生活", base: 100.0 },
{ id: "6637", name: "醫影", sector: "生技醫療", base: 50.0 },
{ id: "6640", name: "均華", sector: "半導體", base: 703.0 },
{ id: "6641", name: "基士德-KY", sector: "綠能環保", base: 16.45 },
{ id: "6642", name: "富致", sector: "電子零組件", base: 51.6 },
{ id: "6643", name: "M31", sector: "半導體", base: 313.5 },
{ id: "6645", name: "金萬林-創", sector: "生技醫療", base: 12.2 },
{ id: "6649", name: "台生材", sector: "生技醫療", base: 32.0 },
{ id: "6651", name: "全宇昕", sector: "半導體", base: 126.5 },
{ id: "6654", name: "天正國際", sector: "其他電子", base: 141.0 },
{ id: "6655", name: "科定", sector: "其他", base: 140.5 },
{ id: "6657", name: "華安", sector: "生技醫療", base: 32.0 },
{ id: "6658", name: "聯策", sector: "其他電子", base: 155.0 },
{ id: "6661", name: "威健生技", sector: "生技醫療", base: 14.3 },
{ id: "6662", name: "樂斯科", sector: "生技醫療", base: 28.2 },
{ id: "6664", name: "群翊", sector: "電子零組件", base: 268.0 },
{ id: "6666", name: "羅麗芬-KY", sector: "生技醫療", base: 39.8 },
{ id: "6667", name: "信紘科", sector: "其他電子", base: 266.0 },
{ id: "6668", name: "中揚光", sector: "光電", base: 36.85 },
{ id: "6669", name: "緯穎", sector: "電腦周邊", base: 1480.0 },
{ id: "6670", name: "復盛應用", sector: "運動休閒", base: 279.5 },
{ id: "6671", name: "三能-KY", sector: "居家生活", base: 23.3 },
{ id: "6672", name: "騰輝電子-KY", sector: "電子零組件", base: 376.5 },
{ id: "6674", name: "鋐寶科技", sector: "通信網路", base: 18.4 },
{ id: "6679", name: "鈺太", sector: "半導體", base: 144.0 },
{ id: "6680", name: "鑫創電子", sector: "電腦周邊", base: 52.5 },
{ id: "6683", name: "雍智科技", sector: "半導體", base: 800.0 },
{ id: "6684", name: "安格", sector: "半導體", base: 34.5 },
{ id: "6689", name: "伊雲谷", sector: "數位雲端", base: 62.6 },
{ id: "6690", name: "安碁資訊", sector: "數位雲端", base: 325.0 },
{ id: "6691", name: "洋基工程", sector: "其他電子", base: 568.0 },
{ id: "6692", name: "進能服", sector: "綠能環保", base: 50 },
{ id: "6693", name: "廣閎科", sector: "半導體", base: 92.8 },
{ id: "6695", name: "芯鼎", sector: "半導體", base: 47.6 },
{ id: "6697", name: "東捷資訊", sector: "資訊服務", base: 55.8 },
{ id: "6698", name: "旭暉應材", sector: "其他電子", base: 28.4 },
{ id: "6703", name: "軒郁", sector: "生技醫療", base: 98.5 },
{ id: "6706", name: "惠特", sector: "光電", base: 101.0 },
{ id: "6708", name: "天擎", sector: "半導體", base: 51.8 },
{ id: "6712", name: "長聖", sector: "生技醫療", base: 139.0 },
{ id: "6715", name: "嘉基", sector: "電子零組件", base: 261.0 },
{ id: "6716", name: "應廣", sector: "半導體", base: 65.4 },
{ id: "6719", name: "力智", sector: "半導體", base: 170.0 },
{ id: "6720", name: "久昌", sector: "半導體", base: 93.5 },
{ id: "6721", name: "信實", sector: "其他", base: 50 },
{ id: "6722", name: "輝創", sector: "其他電子", base: 28.2 },
{ id: "6725", name: "矽科宏晟", sector: "其他電子", base: 178.0 },
{ id: "6727", name: "亞泰金屬", sector: "電子零組件", base: 296.5 },
{ id: "6728", name: "上洋", sector: "居家生活", base: 86.1 },
{ id: "6730", name: "常廣", sector: "生技醫療", base: 30.25 },
{ id: "6732", name: "昇佳電子", sector: "半導體", base: 113.5 },
{ id: "6733", name: "博晟生醫", sector: "生技醫療", base: 20.1 },
{ id: "6735", name: "美達科技", sector: "其他電子", base: 49.4 },
{ id: "6739", name: "竹陞科技", sector: "其他電子", base: 652.0 },
{ id: "6741", name: "91APP*-KY", sector: "數位雲端", base: 40.1 },
{ id: "6742", name: "澤米", sector: "光電", base: 45.75 },
{ id: "6743", name: "安普新", sector: "其他電子", base: 32.25 },
{ id: "6751", name: "智聯服務", sector: "資訊服務", base: 71.4 },
{ id: "6752", name: "叡揚", sector: "資訊服務", base: 108.5 },
{ id: "6753", name: "龍德造船", sector: "航運", base: 117.0 },
{ id: "6754", name: "匯僑設計", sector: "居家生活", base: 39.85 },
{ id: "6756", name: "威鋒電子", sector: "半導體", base: 79.9 },
{ id: "6757", name: "台灣虎航", sector: "航運", base: 51.2 },
{ id: "6761", name: "穩得", sector: "電子零組件", base: 105.0 },
{ id: "6762", name: "達亞", sector: "生技醫療", base: 114.0 },
{ id: "6763", name: "綠界科技*", sector: "數位雲端", base: 31.55 },
{ id: "6767", name: "台微醫", sector: "生技醫療", base: 20.0 },
{ id: "6768", name: "志強-KY", sector: "運動休閒", base: 59.2 },
{ id: "6770", name: "力積電", sector: "半導體", base: 50.9 },
{ id: "6771", name: "平和環保-創", sector: "綠能環保", base: 33.45 },
{ id: "6776", name: "展碁國際", sector: "電子通路", base: 49.8 },
{ id: "6781", name: "AES-KY", sector: "電子零組件", base: 650.0 },
{ id: "6782", name: "視陽", sector: "生技醫療", base: 340.5 },
{ id: "6785", name: "昱展新藥", sector: "生技醫療", base: 76.7 },
{ id: "6788", name: "華景電", sector: "半導體", base: 253.0 },
{ id: "6789", name: "采鈺", sector: "半導體", base: 328.5 },
{ id: "6790", name: "永豐實", sector: "造紙", base: 35.6 },
{ id: "6791", name: "虎門科技", sector: "資訊服務", base: 86.7 },
{ id: "6792", name: "詠業", sector: "通信網路", base: 45.8 },
{ id: "6794", name: "向榮生技", sector: "生技醫療", base: 70.3 },
{ id: "6796", name: "晉弘", sector: "生技醫療", base: 43.0 },
{ id: "6799", name: "來頡", sector: "半導體", base: 60.5 },
{ id: "6803", name: "崑鼎", sector: "綠能環保", base: 247.0 },
{ id: "6804", name: "明係", sector: "運動休閒", base: 14.4 },
{ id: "6805", name: "富世達", sector: "電子零組件", base: 1560.0 },
{ id: "6807", name: "峰源-KY", sector: "居家生活", base: 34.35 },
{ id: "6811", name: "宏碁資訊", sector: "數位雲端", base: 264.5 },
{ id: "6821", name: "聯寶", sector: "電子零組件", base: 39.35 },
{ id: "6823", name: "濾能", sector: "半導體", base: 45.4 },
{ id: "6825", name: "和暢科技", sector: "電腦周邊", base: 17.15 },
{ id: "6829", name: "千附精密", sector: "半導體", base: 165.5 },
{ id: "6830", name: "汎銓", sector: "其他電子", base: 369.5 },
{ id: "6831", name: "邁科", sector: "電腦周邊", base: 239.5 },
{ id: "6834", name: "天二科技", sector: "電子零組件", base: 101.5 },
{ id: "6835", name: "圓裕", sector: "電子零組件", base: 29.05 },
{ id: "6838", name: "台新藥", sector: "生技醫療", base: 18.0 },
{ id: "6840", name: "東研信超", sector: "其他電子", base: 59.5 },
{ id: "6841", name: "長佳智能", sector: "生技醫療", base: 47.15 },
{ id: "6843", name: "進典", sector: "電機", base: 41.5 },
{ id: "6844", name: "諾貝兒", sector: "生技醫療", base: 52.7 },
{ id: "6846", name: "綠茵", sector: "食品", base: 40.95 },
{ id: "6854", name: "錼創科技-KY創", sector: "半導體", base: 55.0 },
{ id: "6855", name: "數泓科", sector: "其他電子", base: 100.0 },
{ id: "6856", name: "鑫傳", sector: "文化創意", base: 42.55 },
{ id: "6859", name: "伯特光", sector: "光電", base: 91.5 },
{ id: "6861", name: "睿生光電", sector: "生技醫療", base: 144.5 },
{ id: "6862", name: "三集瑞-KY", sector: "電子零組件", base: 104.5 },
{ id: "6863", name: "永道-KY", sector: "通信網路", base: 91.0 },
{ id: "6865", name: "偉康科技", sector: "數位雲端", base: 45.4 },
{ id: "6869", name: "雲豹能源", sector: "綠能環保", base: 53.0 },
{ id: "6870", name: "騰雲", sector: "數位雲端", base: 632.0 },
{ id: "6872", name: "浩宇生醫", sector: "生技醫療", base: 17.45 },
{ id: "6873", name: "泓德能源", sector: "綠能環保", base: 42.4 },
{ id: "6874", name: "倍力", sector: "資訊服務", base: 73.0 },
{ id: "6875", name: "國邑*", sector: "生技醫療", base: 28.0 },
{ id: "6877", name: "鏵友益", sector: "其他電子", base: 92.2 },
{ id: "6881", name: "潤德", sector: "其他", base: 215.5 },
{ id: "6884", name: "海柏特", sector: "資訊服務", base: 30.65 },
{ id: "6885", name: "全福生技", sector: "生技醫療", base: 26.7 },
{ id: "6887", name: "寶綠特-KY", sector: "綠能環保", base: 25.25 },
{ id: "6890", name: "來億-KY", sector: "運動休閒", base: 135.5 },
{ id: "6894", name: "衛司特", sector: "綠能環保", base: 304.5 },
{ id: "6895", name: "宏碩系統", sector: "半導體", base: 92.5 },
{ id: "6898", name: "程曦資訊", sector: "資訊服務", base: 66.9 },
{ id: "6899", name: "創為精密", sector: "光電", base: 41.05 },
{ id: "6901", name: "鑽石投資", sector: "其他", base: 13.15 },
{ id: "6902", name: "GOGOLOOK", sector: "數位雲端", base: 128.0 },
{ id: "6903", name: "巨漢", sector: "其他電子", base: 226.0 },
{ id: "6904", name: "伯鑫", sector: "其他", base: 129.0 },
{ id: "6906", name: "現觀科", sector: "數位雲端", base: 67.0 },
{ id: "6907", name: "雅特力-KY", sector: "半導體", base: 109.0 },
{ id: "6908", name: "宏碁遊戲-創", sector: "電子通路", base: 29.1 },
{ id: "6909", name: "創控", sector: "半導體", base: 39.55 },
{ id: "6910", name: "德鴻", sector: "數位雲端", base: 23.25 },
{ id: "6913", name: "鴻呈", sector: "電子零組件", base: 121.5 },
{ id: "6914", name: "阜爾運通", sector: "其他", base: 107.5 },
{ id: "6916", name: "華凌", sector: "光電", base: 17.0 },
{ id: "6918", name: "愛派司", sector: "生技醫療", base: 78.5 },
{ id: "6919", name: "康霈*", sector: "生技醫療", base: 83.9 },
{ id: "6921", name: "嘉雨思-創", sector: "半導體", base: 58.5 },
{ id: "6922", name: "宸曜", sector: "電腦周邊", base: 224.5 },
{ id: "6923", name: "中台", sector: "綠能環保", base: 61.2 },
{ id: "6924", name: "榮惠-KY創", sector: "電子零組件", base: 135.0 },
{ id: "6925", name: "意藍", sector: "數位雲端", base: 115.5 },
{ id: "6928", name: "攸泰科技", sector: "電腦周邊", base: 41.8 },
{ id: "6929", name: "佑全", sector: "生技醫療", base: 50 },
{ id: "6931", name: "青松健康", sector: "生技醫療", base: 35.4 },
{ id: "6933", name: "AMAX-KY", sector: "電腦周邊", base: 269.0 },
{ id: "6934", name: "心誠鎂", sector: "生技醫療", base: 71.3 },
{ id: "6936", name: "永鴻生技", sector: "生技醫療", base: 31.5 },
{ id: "6937", name: "天虹", sector: "半導體", base: 186.5 },
{ id: "6938", name: "藍新資訊", sector: "資訊服務", base: 89.3 },
{ id: "6944", name: "兆聯實業", sector: "綠能環保", base: 580.0 },
{ id: "6945", name: "圓祥生技", sector: "生技醫療", base: 122.0 },
{ id: "6947", name: "台鎔科技", sector: "綠能環保", base: 50.4 },
{ id: "6949", name: "沛爾*-創", sector: "生技醫療", base: 40.55 },
{ id: "6951", name: "青新-創", sector: "綠能環保", base: 57.0 },
{ id: "6952", name: "大武山", sector: "其他", base: 40.6 },
{ id: "6953", name: "家碩", sector: "半導體", base: 195.0 },
{ id: "6955", name: "邦睿生技-創", sector: "生技醫療", base: 100.0 },
{ id: "6957", name: "裕慶-KY", sector: "其他", base: 537.0 },
{ id: "6958", name: "日盛台駿", sector: "其他", base: 14.9 },
{ id: "6961", name: "旅天下", sector: "觀光餐旅", base: 39.2 },
{ id: "6962", name: "奕力-KY", sector: "半導體", base: 27.15 },
{ id: "6965", name: "中傑-KY", sector: "運動休閒", base: 60.0 },
{ id: "6967", name: "汎瑋材料", sector: "電子零組件", base: 61.9 },
{ id: "6968", name: "萬達寵物", sector: "居家生活", base: 37.4 },
{ id: "6969", name: "成信實業*-創", sector: "綠能環保", base: 19.9 },
{ id: "6971", name: "惠民實業", sector: "綠能環保", base: 20.8 },
{ id: "6982", name: "大井泵浦", sector: "電機", base: 32.0 },
{ id: "6983", name: "華洋精機", sector: "其他電子", base: 229.0 },
{ id: "6986", name: "和迅", sector: "生技醫療", base: 31.0 },
{ id: "6988", name: "威力暘-創", sector: "汽車", base: 11.2 },
{ id: "6994", name: "富威電力", sector: "綠能環保", base: 15.65 },
{ id: "6996", name: "力領科技", sector: "半導體", base: 149.0 },
{ id: "6997", name: "博弘", sector: "數位雲端", base: 66.0 },
{ id: "7402", name: "邑錡", sector: "光電", base: 70.0 },
{ id: "7547", name: "碩網", sector: "數位雲端", base: 50.9 },
{ id: "7556", name: "意德士科技", sector: "半導體", base: 233.5 },
{ id: "7584", name: "樂意", sector: "文化創意", base: 36.6 },
{ id: "7610", name: "聯友金屬-創", sector: "綠能環保", base: 772.0 },
{ id: "7631", name: "聚賢研發-創", sector: "其他電子", base: 98.3 },
{ id: "7642", name: "昶瑞機電", sector: "電機", base: 50.1 },
{ id: "7689", name: "大鵬科CLMX", sector: "通信網路", base: 140.5 },
{ id: "7703", name: "銳澤", sector: "其他電子", base: 148.0 },
{ id: "7704", name: "明遠精密", sector: "半導體", base: 59.2 },
{ id: "7705", name: "三商餐飲", sector: "觀光餐旅", base: 27.5 },
{ id: "7708", name: "全家餐飲", sector: "觀光餐旅", base: 89.5 },
{ id: "7709", name: "榮田", sector: "電機", base: 77.0 },
{ id: "7710", name: "東擎科技", sector: "電腦周邊", base: 108.0 },
{ id: "7711", name: "永擎", sector: "電腦周邊", base: 387.0 },
{ id: "7712", name: "博盛半導體", sector: "半導體", base: 116.0 },
{ id: "7713", name: "威力德生醫", sector: "生技醫療", base: 70.5 },
{ id: "7714", name: "創泓科技", sector: "數位雲端", base: 207.0 },
{ id: "7715", name: "裕山", sector: "綠能環保", base: 20.45 },
{ id: "7716", name: "昱臺國際", sector: "航運", base: 23.35 },
{ id: "7717", name: "萊德光電-KY", sector: "通信網路", base: 726.0 },
{ id: "7718", name: "友鋮", sector: "電機", base: 44.1 },
{ id: "7721", name: "微程式", sector: "數位雲端", base: 55.0 },
{ id: "7722", name: "LINEPAY", sector: "數位雲端", base: 218.5 },
{ id: "7723", name: "築間", sector: "觀光餐旅", base: 14.2 },
{ id: "7728", name: "光焱科技", sector: "其他電子", base: 460.0 },
{ id: "7730", name: "暉盛-創", sector: "半導體", base: 168.0 },
{ id: "7732", name: "金興精密", sector: "汽車", base: 30.25 },
{ id: "7734", name: "印能科技", sector: "半導體", base: 1630.0 },
{ id: "7736", name: "虎山", sector: "汽車", base: 69.0 },
{ id: "7738", name: "東聯互動", sector: "數位雲端", base: 148.5 },
{ id: "7740", name: "熙特爾-創", sector: "綠能環保", base: 69.9 },
{ id: "7743", name: "金利食安", sector: "食品", base: 19.8 },
{ id: "7744", name: "崴寶", sector: "電子零組件", base: 417.5 },
{ id: "7747", name: "昕奇雲端", sector: "數位雲端", base: 123.5 },
{ id: "7749", name: "意騰-KY", sector: "半導體", base: 245.0 },
{ id: "7750", name: "新代", sector: "電機", base: 1300.0 },
{ id: "7751", name: "竑騰", sector: "半導體", base: 936.0 },
{ id: "7753", name: "星亞", sector: "光電", base: 32.6 },
{ id: "7757", name: "金色三麥", sector: "觀光餐旅", base: 77.9 },
{ id: "7760", name: "享溫馨", sector: "觀光餐旅", base: 31.75 },
{ id: "7765", name: "中華資安", sector: "數位雲端", base: 431.5 },
{ id: "7767", name: "仁大資訊", sector: "資訊服務", base: 69.0 },
{ id: "7768", name: "頌勝科技", sector: "半導體", base: 210.0 },
{ id: "7769", name: "鴻勁", sector: "半導體", base: 3055.0 },
{ id: "7770", name: "君曜", sector: "半導體", base: 40.3 },
{ id: "7772", name: "耀穎", sector: "半導體", base: 74.9 },
{ id: "7777", name: "能率亞洲", sector: "其他", base: 26.85 },
{ id: "7780", name: "大研生醫*", sector: "食品", base: 14.05 },
{ id: "7782", name: "光速火箭", sector: "居家生活", base: 50 },
{ id: "7786", name: "東方風能", sector: "綠能環保", base: 87.2 },
{ id: "7788", name: "松川精密", sector: "電子零組件", base: 195.5 },
{ id: "7791", name: "皇家可口", sector: "食品", base: 40.8 },
{ id: "7792", name: "安葆", sector: "其他電子", base: 223.5 },
{ id: "7794", name: "宏碁智新", sector: "居家生活", base: 26.3 },
{ id: "7795", name: "長廣", sector: "電子零組件", base: 278.5 },
{ id: "7799", name: "禾榮科", sector: "生技醫療", base: 504.0 },
{ id: "7803", name: "雲象科技-創", sector: "生技醫療", base: 11.1 },
{ id: "7805", name: "威聯通", sector: "數位雲端", base: 377.5 },
{ id: "7806", name: "精華生醫", sector: "食品", base: 39.15 },
{ id: "7810", name: "捷創科技", sector: "半導體", base: 170.5 },
{ id: "7811", name: "民盛", sector: "運動休閒", base: 71.5 },
{ id: "7812", name: "稜研科技*-創", sector: "通信網路", base: 41.8 },
{ id: "7814", name: "海昌生技", sector: "生技醫療", base: 25.65 },
{ id: "7818", name: "溢泰實業", sector: "綠能環保", base: 51.3 },
{ id: "7819", name: "精誠金融", sector: "資訊服務", base: 33.65 },
{ id: "7820", name: "立盈", sector: "綠能環保", base: 81.1 },
{ id: "7821", name: "神數", sector: "汽車", base: 33.0 },
{ id: "7822", name: "倍利科", sector: "半導體", base: 501.0 },
{ id: "7823", name: "奧義賽博-KY創", sector: "數位雲端", base: 79.7 },
{ id: "7825", name: "和亞智慧", sector: "其他電子", base: 37.9 },
{ id: "7827", name: "漢康-KY創", sector: "生技醫療", base: 83.6 },
{ id: "7828", name: "創新服務", sector: "半導體", base: 1335.0 },
{ id: "7835", name: "永悅健康-創", sector: "數位雲端", base: 11.75 },
{ id: "7839", name: "達人網", sector: "數位雲端", base: 39.95 },
{ id: "7842", name: "天能綠電", sector: "綠能環保", base: 82.2 },
{ id: "7848", name: "騏億鑫", sector: "其他電子", base: 210.0 },
{ id: "7855", name: "和運租車", sector: "其他", base: 38.25 },
{ id: "7856", name: "漢測", sector: "半導體", base: 1705.0 },
{ id: "7867", name: "特力屋", sector: "居家生活", base: 43.6 },
{ id: "7869", name: "宏于電機", sector: "電機", base: 163.0 },
{ id: "7889", name: "騰勢", sector: "食品", base: 46.5 },
{ id: "8011", name: "台通", sector: "通信網路", base: 13.75 },
{ id: "8016", name: "矽創", sector: "半導體", base: 249.0 },
{ id: "8021", name: "尖點", sector: "其他電子", base: 266.0 },
{ id: "8024", name: "佑華", sector: "半導體", base: 10.4 },
{ id: "8027", name: "鈦昇", sector: "電機", base: 119.5 },
{ id: "8028", name: "昇陽半導體", sector: "半導體", base: 159.0 },
{ id: "8032", name: "光菱", sector: "電子通路", base: 29.4 },
{ id: "8033", name: "雷虎", sector: "其他", base: 118.5 },
{ id: "8034", name: "榮群", sector: "通信網路", base: 15.45 },
{ id: "8038", name: "長園科", sector: "電子零組件", base: 21.3 },
{ id: "8039", name: "台虹", sector: "電子零組件", base: 149.5 },
{ id: "8040", name: "九暘", sector: "半導體", base: 64.6 },
{ id: "8042", name: "金山電", sector: "電子零組件", base: 82.2 },
{ id: "8043", name: "蜜望實", sector: "電子零組件", base: 76.9 },
{ id: "8044", name: "網家", sector: "數位雲端", base: 20.2 },
{ id: "8045", name: "達運光電", sector: "通信網路", base: 39.0 },
{ id: "8046", name: "南電", sector: "電子零組件", base: 614.0 },
{ id: "8047", name: "星雲", sector: "其他電子", base: 38.95 },
{ id: "8048", name: "德勝", sector: "通信網路", base: 45.8 },
{ id: "8049", name: "晶采", sector: "光電", base: 21.2 },
{ id: "8050", name: "廣積", sector: "電腦周邊", base: 54.5 },
{ id: "8054", name: "安國", sector: "半導體", base: 63.8 },
{ id: "8059", name: "凱碩", sector: "通信網路", base: 10.0 },
{ id: "8064", name: "東捷", sector: "光電", base: 79.9 },
{ id: "8066", name: "來思達", sector: "居家生活", base: 12.8 },
{ id: "8067", name: "志旭", sector: "電子通路", base: 11.5 },
{ id: "8068", name: "全達", sector: "電子通路", base: 13.4 },
{ id: "8069", name: "元太", sector: "光電", base: 137.5 },
{ id: "8070", name: "長華*", sector: "電子通路", base: 47.55 },
{ id: "8071", name: "能率網通", sector: "電子零組件", base: 15.5 },
{ id: "8072", name: "陞泰", sector: "電子通路", base: 23.0 },
{ id: "8074", name: "鉅橡", sector: "電子零組件", base: 41.3 },
{ id: "8076", name: "伍豐", sector: "電腦周邊", base: 17.9 },
{ id: "8077", name: "洛碁", sector: "觀光餐旅", base: 50 },
{ id: "8080", name: "泰霖", sector: "建材營造", base: 27.5 },
{ id: "8081", name: "致新", sector: "半導體", base: 210.0 },
{ id: "8083", name: "瑞穎", sector: "電機", base: 154.5 },
{ id: "8084", name: "巨虹", sector: "電子通路", base: 50 },
{ id: "8085", name: "福華", sector: "其他電子", base: 10.85 },
{ id: "8086", name: "宏捷科", sector: "半導體", base: 86.3 },
{ id: "8087", name: "麗升能源", sector: "綠能環保", base: 14.15 },
{ id: "8088", name: "品安", sector: "半導體", base: 33.55 },
{ id: "8089", name: "康全電訊", sector: "通信網路", base: 26.9 },
{ id: "8091", name: "翔名", sector: "半導體", base: 154.0 },
{ id: "8092", name: "建暐", sector: "其他電子", base: 9.74 },
{ id: "8093", name: "保銳", sector: "電子零組件", base: 22.4 },
{ id: "8096", name: "擎亞", sector: "電子通路", base: 55.1 },
{ id: "8097", name: "常珵", sector: "通信網路", base: 49.3 },
{ id: "8099", name: "大世科", sector: "資訊服務", base: 190.0 },
{ id: "8101", name: "華冠", sector: "通信網路", base: 8.69 },
{ id: "8102", name: "傑霖科技", sector: "半導體", base: 43.5 },
{ id: "8103", name: "瀚荃", sector: "電子零組件", base: 76.7 },
{ id: "8104", name: "錸寶", sector: "光電", base: 22.3 },
{ id: "8105", name: "凌巨", sector: "光電", base: 11.35 },
{ id: "8107", name: "大億金茂", sector: "電機", base: 10.15 },
{ id: "8109", name: "博大", sector: "電子零組件", base: 125.5 },
{ id: "8110", name: "華東", sector: "半導體", base: 31.8 },
{ id: "8111", name: "立碁", sector: "光電", base: 61.3 },
{ id: "8112", name: "至上", sector: "電子通路", base: 76.8 },
{ id: "8114", name: "振樺電", sector: "電腦周邊", base: 154.5 },
{ id: "8121", name: "越峰", sector: "電子零組件", base: 20.05 },
{ id: "8131", name: "福懋科", sector: "半導體", base: 46.75 },
{ id: "8147", name: "正淩", sector: "電子零組件", base: 87.0 },
{ id: "8150", name: "南茂", sector: "半導體", base: 70.1 },
{ id: "8155", name: "博智", sector: "電子零組件", base: 173.5 },
{ id: "8162", name: "微矽電子-創", sector: "半導體", base: 41.2 },
{ id: "8163", name: "達方", sector: "電腦周邊", base: 22.65 },
{ id: "8171", name: "天宇", sector: "綠能環保", base: 16.6 },
{ id: "8176", name: "智捷", sector: "通信網路", base: 11.7 },
{ id: "8182", name: "加高", sector: "電子零組件", base: 27.9 },
{ id: "8201", name: "無敵", sector: "其他電子", base: 12.6 },
{ id: "8210", name: "勤誠", sector: "電腦周邊", base: 453.5 },
{ id: "8213", name: "志超", sector: "電子零組件", base: 37.1 },
{ id: "8215", name: "明基材", sector: "光電", base: 21.1 },
{ id: "8222", name: "寶一", sector: "電機", base: 31.7 },
{ id: "8227", name: "巨有科技", sector: "半導體", base: 184.5 },
{ id: "8234", name: "新漢", sector: "電腦周邊", base: 66.0 },
{ id: "8240", name: "華宏", sector: "光電", base: 37.8 },
{ id: "8249", name: "菱光", sector: "電子零組件", base: 30.7 },
{ id: "8255", name: "朋程", sector: "電機", base: 107.0 },
{ id: "8261", name: "富鼎", sector: "半導體", base: 103.5 },
{ id: "8271", name: "宇瞻", sector: "半導體", base: 146.0 },
{ id: "8272", name: "全景軟體", sector: "資訊服務", base: 125.0 },
{ id: "8277", name: "商丞", sector: "半導體", base: 11.85 },
{ id: "8279", name: "生展", sector: "生技醫療", base: 78.6 },
{ id: "8284", name: "三竹", sector: "資訊服務", base: 50 },
{ id: "8289", name: "泰藝", sector: "電子零組件", base: 40.1 },
{ id: "8291", name: "尚茂", sector: "電子零組件", base: 39.75 },
{ id: "8299", name: "群聯", sector: "半導體", base: 1665.0 },
{ id: "8341", name: "日友", sector: "綠能環保", base: 71.7 },
{ id: "8342", name: "益張", sector: "其他", base: 84.0 },
{ id: "8349", name: "恒耀國際", sector: "鋼鐵", base: 38.8 },
{ id: "8354", name: "冠好", sector: "其他", base: 13.55 },
{ id: "8358", name: "金居", sector: "電子零組件", base: 289.0 },
{ id: "8367", name: "建新國際", sector: "航運", base: 38.7 },
{ id: "8374", name: "羅昇", sector: "電機", base: 67.4 },
{ id: "8383", name: "千附", sector: "半導體", base: 61.6 },
{ id: "8390", name: "金益鼎", sector: "綠能環保", base: 69.9 },
{ id: "8401", name: "白紗科", sector: "其他", base: 21.85 },
{ id: "8403", name: "盛弘", sector: "生技醫療", base: 17.65 },
{ id: "8404", name: "百和興業-KY", sector: "其他", base: 10.4 },
{ id: "8409", name: "商之器", sector: "生技醫療", base: 18.0 },
{ id: "8410", name: "森田", sector: "電腦周邊", base: 21.75 },
{ id: "8411", name: "福貞-KY", sector: "其他", base: 10.1 },
{ id: "8415", name: "大國鋼", sector: "鋼鐵", base: 50.7 },
{ id: "8416", name: "實威", sector: "資訊服務", base: 168.0 },
{ id: "8421", name: "旭源", sector: "其他", base: 13.95 },
{ id: "8422", name: "可寧衛*", sector: "綠能環保", base: 23.3 },
{ id: "8423", name: "保綠-KY", sector: "綠能環保", base: 17.25 },
{ id: "8424", name: "惠普", sector: "建材營造", base: 63.7 },
{ id: "8426", name: "紅木-KY", sector: "其他", base: 23.95 },
{ id: "8429", name: "金麗-KY", sector: "貿易百貨", base: 4.73 },
{ id: "8431", name: "匯鑽科", sector: "其他電子", base: 41.7 },
{ id: "8432", name: "東生華", sector: "生技醫療", base: 62.2 },
{ id: "8433", name: "弘帆", sector: "居家生活", base: 47.35 },
{ id: "8435", name: "鉅邁", sector: "其他", base: 51.3 },
{ id: "8436", name: "大江", sector: "生技醫療", base: 91.9 },
{ id: "8437", name: "大地-KY", sector: "其他", base: 11.55 },
{ id: "8438", name: "昶昕", sector: "綠能環保", base: 53.8 },
{ id: "8440", name: "綠電", sector: "綠能環保", base: 18.25 },
{ id: "8442", name: "威宏-KY", sector: "其他", base: 40.95 },
{ id: "8443", name: "阿瘦", sector: "貿易百貨", base: 9.87 },
{ id: "8444", name: "綠河-KY", sector: "其他", base: 50 },
{ id: "8446", name: "華研", sector: "文化創意", base: 81.0 },
{ id: "8450", name: "霹靂", sector: "文化創意", base: 13.4 },
{ id: "8454", name: "富邦媒", sector: "數位雲端", base: 204.0 },
{ id: "8455", name: "大拓-KY", sector: "其他電子", base: 31.25 },
{ id: "8462", name: "柏文", sector: "運動休閒", base: 158.5 },
{ id: "8463", name: "潤泰材", sector: "其他", base: 20.65 },
{ id: "8464", name: "億豐", sector: "居家生活", base: 365.0 },
{ id: "8466", name: "美吉吉-KY", sector: "其他", base: 19.15 },
{ id: "8467", name: "波力-KY", sector: "運動休閒", base: 80.5 },
{ id: "8472", name: "納維康", sector: "數位雲端", base: 62.7 },
{ id: "8473", name: "山林水", sector: "綠能環保", base: 33.2 },
{ id: "8476", name: "台境*", sector: "綠能環保", base: 18.2 },
{ id: "8477", name: "創業家", sector: "數位雲端", base: 13.75 },
{ id: "8478", name: "東哥遊艇", sector: "運動休閒", base: 102.0 },
{ id: "8481", name: "政伸", sector: "其他", base: 40.3 },
{ id: "8482", name: "商億-KY", sector: "居家生活", base: 50 },
{ id: "8487", name: "愛爾達-創", sector: "數位雲端", base: 57.6 },
{ id: "8488", name: "吉源-KY", sector: "其他", base: 7.3 },
{ id: "8489", name: "三貝德", sector: "其他", base: 20.65 },
{ id: "8499", name: "鼎炫-KY", sector: "其他電子", base: 157.0 },
{ id: "8905", name: "裕國", sector: "其他", base: 36.8 },
{ id: "8906", name: "花王", sector: "其他", base: 24.05 },
{ id: "8908", name: "欣雄", sector: "油電燃氣", base: 38.55 },
{ id: "8916", name: "光隆", sector: "其他", base: 39.0 },
{ id: "8917", name: "欣泰", sector: "油電燃氣", base: 50.8 },
{ id: "8921", name: "沈氏", sector: "其他", base: 13.25 },
{ id: "8923", name: "時報", sector: "文化創意", base: 50 },
{ id: "8924", name: "大田", sector: "運動休閒", base: 36.65 },
{ id: "8926", name: "台汽電", sector: "油電燃氣", base: 48.8 },
{ id: "8927", name: "北基", sector: "油電燃氣", base: 13.05 },
{ id: "8928", name: "鉅明", sector: "運動休閒", base: 21.7 },
{ id: "8929", name: "富堡", sector: "其他", base: 10.1 },
{ id: "8930", name: "青鋼", sector: "鋼鐵", base: 29.1 },
{ id: "8931", name: "大汽電", sector: "油電燃氣", base: 38.0 },
{ id: "8932", name: "智通*", sector: "數位雲端", base: 48.0 },
{ id: "8933", name: "愛地雅", sector: "運動休閒", base: 3.48 },
{ id: "8935", name: "邦泰", sector: "其他", base: 15.45 },
{ id: "8936", name: "國統", sector: "其他", base: 36.3 },
{ id: "8937", name: "合騏*", sector: "其他", base: 22.85 },
{ id: "8938", name: "明安", sector: "運動休閒", base: 41.4 },
{ id: "8940", name: "新天地", sector: "觀光餐旅", base: 13.25 },
{ id: "8941", name: "關中", sector: "居家生活", base: 42.5 },
{ id: "8942", name: "森鉅", sector: "其他", base: 36.55 },
{ id: "8996", name: "高力", sector: "電機", base: 1290.0 },
{ id: "9103", name: "美德醫療-DR", sector: "其他", base: 4.94 },
{ id: "910322", name: "康師傅-DR", sector: "其他", base: 28.9 },
{ id: "9105", name: "泰金寶-DR", sector: "其他", base: 6.31 },
{ id: "910861", name: "神州-DR", sector: "其他", base: 3.72 },
{ id: "9110", name: "越南控-DR", sector: "其他", base: 2.13 },
{ id: "911608", name: "明輝-DR", sector: "其他", base: 2.41 },
{ id: "911622", name: "泰聚亨-DR", sector: "其他", base: 3.62 },
{ id: "911868", name: "同方友友-DR", sector: "其他", base: 1.12 },
{ id: "912000", name: "晨訊科-DR", sector: "其他", base: 2.13 },
{ id: "9136", name: "巨騰-DR", sector: "其他", base: 9.99 },
{ id: "9802", name: "鈺齊-KY", sector: "運動休閒", base: 58.9 },
{ id: "9902", name: "台火", sector: "其他", base: 12.1 },
{ id: "9904", name: "寶成", sector: "運動休閒", base: 25.05 },
{ id: "9905", name: "大華", sector: "其他", base: 20.2 },
{ id: "9906", name: "欣巴巴", sector: "建材營造", base: 29.8 },
{ id: "9907", name: "統一實", sector: "其他", base: 13.0 },
{ id: "9908", name: "大台北", sector: "油電燃氣", base: 28.65 },
{ id: "9910", name: "豐泰", sector: "運動休閒", base: 56.8 },
{ id: "9911", name: "櫻花", sector: "居家生活", base: 78.3 },
{ id: "9912", name: "偉聯", sector: "電腦周邊", base: 13.0 },
{ id: "9914", name: "美利達", sector: "運動休閒", base: 60.7 },
{ id: "9917", name: "中保科", sector: "其他", base: 106.0 },
{ id: "9918", name: "欣天然", sector: "油電燃氣", base: 41.45 },
{ id: "9919", name: "康那香", sector: "其他", base: 11.45 },
{ id: "9921", name: "巨大", sector: "運動休閒", base: 80.8 },
{ id: "9924", name: "福興", sector: "居家生活", base: 36.85 },
{ id: "9925", name: "新保", sector: "其他", base: 39.7 },
{ id: "9926", name: "新海", sector: "油電燃氣", base: 48.75 },
{ id: "9927", name: "泰銘", sector: "其他", base: 50.9 },
{ id: "9928", name: "中視", sector: "其他", base: 12.5 },
{ id: "9929", name: "秋雨", sector: "其他", base: 10.65 },
{ id: "9930", name: "中聯資源", sector: "綠能環保", base: 58.0 },
{ id: "9931", name: "欣高", sector: "油電燃氣", base: 35.1 },
{ id: "9933", name: "中鼎", sector: "其他", base: 62.5 },
{ id: "9934", name: "成霖", sector: "居家生活", base: 8.76 },
{ id: "9935", name: "慶豐富", sector: "居家生活", base: 20.15 },
{ id: "9937", name: "全國", sector: "油電燃氣", base: 52.6 },
{ id: "9938", name: "百和", sector: "其他", base: 31.35 },
{ id: "9939", name: "宏全", sector: "其他", base: 125.5 },
{ id: "9940", name: "信義", sector: "其他", base: 17.95 },
{ id: "9941", name: "裕融", sector: "其他", base: 69.2 },
{ id: "9942", name: "茂順", sector: "其他", base: 110.5 },
{ id: "9943", name: "好樂迪", sector: "觀光餐旅", base: 46.25 },
{ id: "9944", name: "新麗", sector: "其他", base: 16.75 },
{ id: "9945", name: "潤泰新", sector: "其他", base: 26.15 },
{ id: "9946", name: "三發地產", sector: "建材營造", base: 13.4 },
{ id: "9949", name: "琉園", sector: "文化創意", base: 25.15 },
{ id: "9950", name: "萬國通", sector: "塑膠", base: 9.78 },
{ id: "9951", name: "皇田", sector: "電機", base: 42.2 },
{ id: "9955", name: "佳龍", sector: "綠能環保", base: 18.05 },
{ id: "9958", name: "世紀鋼", sector: "鋼鐵", base: 61.2 },
{ id: "9960", name: "邁達康", sector: "運動休閒", base: 39.95 },
{ id: "9962", name: "有益", sector: "鋼鐵", base: 9.89 }
,
{ id: "1260", name: "富味鄉", sector: "興櫃", base: 30.65, emerging: true },
{ id: "1269", name: "乾杯", sector: "興櫃", base: 48, emerging: true },
{ id: "1271", name: "晨暉生技", sector: "興櫃", base: 59.7, emerging: true },
{ id: "1293", name: "利統", sector: "興櫃", base: 19.6, emerging: true },
{ id: "1343", name: "旭東環保", sector: "興櫃", base: 35.5, emerging: true },
{ id: "1480", name: "東盟開發", sector: "興櫃", base: 5.7, emerging: true },
{ id: "1594", name: "日高", sector: "興櫃", base: 6.4, emerging: true },
{ id: "2071", name: "震南鐵", sector: "興櫃", base: 18, emerging: true },
{ id: "2245", name: "詠勝昌*", sector: "興櫃", base: 20.2, emerging: true },
{ id: "2252", name: "為昇科", sector: "興櫃", base: 33.15, emerging: true },
{ id: "2255", name: "凱銳光電", sector: "興櫃", base: 11.3, emerging: true },
{ id: "2256", name: "歐特明", sector: "興櫃", base: 48.8, emerging: true },
{ id: "2644", name: "中信造船", sector: "興櫃", base: 69.7, emerging: true },
{ id: "2741", name: "老四川", sector: "興櫃", base: 17.05, emerging: true },
{ id: "2758", name: "路易莎咖啡", sector: "興櫃", base: 48.95, emerging: true },
{ id: "2761", name: "橘焱胡同", sector: "興櫃", base: 10.2, emerging: true },
{ id: "2940", name: "歐都納", sector: "興櫃", base: 23, emerging: true },
{ id: "2942", name: "京站", sector: "興櫃", base: 34.2, emerging: true },
{ id: "3097", name: "拍檔", sector: "興櫃", base: 20.15, emerging: true },
{ id: "3184", name: "微邦", sector: "興櫃", base: 10.45, emerging: true },
{ id: "3194", name: "圓方科技", sector: "興櫃", base: 24.5, emerging: true },
{ id: "3473", name: "智通聯網", sector: "興櫃", base: 69.8, emerging: true },
{ id: "3585", name: "聯致", sector: "興櫃", base: 40, emerging: true },
{ id: "3595", name: "山太士", sector: "興櫃", base: 488, emerging: true },
{ id: "3603", name: "建祥國際", sector: "興櫃", base: 5, emerging: true },
{ id: "3633", name: "云光", sector: "興櫃", base: 125.5, emerging: true },
{ id: "3644", name: "凌嘉科", sector: "興櫃", base: 300, emerging: true },
{ id: "3678", name: "聯享", sector: "興櫃", base: 38, emerging: true },
{ id: "4115", name: "善德生技", sector: "興櫃", base: 6.82, emerging: true },
{ id: "4117", name: "普生", sector: "興櫃", base: 7.93, emerging: true },
{ id: "4170", name: "鑫品生醫", sector: "興櫃", base: 10.45, emerging: true },
{ id: "4172", name: "因華", sector: "興櫃", base: 8, emerging: true },
{ id: "4186", name: "尖端醫", sector: "興櫃", base: 5.8, emerging: true },
{ id: "4194", name: "禾生技", sector: "興櫃", base: 5.62, emerging: true },
{ id: "4197", name: "暐世", sector: "興櫃", base: 7.1, emerging: true },
{ id: "4431", name: "敏成健康", sector: "興櫃", base: 19.6, emerging: true },
{ id: "4537", name: "旭東", sector: "興櫃", base: 98.9, emerging: true },
{ id: "4548", name: "名超", sector: "興櫃", base: 74.7, emerging: true },
{ id: "4553", name: "盛復", sector: "興櫃", base: 12.7, emerging: true },
{ id: "4559", name: "久裕興", sector: "興櫃", base: 7.23, emerging: true },
{ id: "4565", name: "宏偉", sector: "興櫃", base: 86.8, emerging: true },
{ id: "4570", name: "傑生", sector: "興櫃", base: 70.5, emerging: true },
{ id: "4573", name: "高明鐵", sector: "興櫃", base: 355, emerging: true },
{ id: "4575", name: "銓寶", sector: "興櫃", base: 18.6, emerging: true },
{ id: "4587", name: "寶元數控", sector: "興櫃", base: 30.45, emerging: true },
{ id: "4589", name: "碩陽電機", sector: "興櫃", base: 32.9, emerging: true },
{ id: "4724", name: "宣捷幹細胞", sector: "興櫃", base: 7.26, emerging: true },
{ id: "4732", name: "彥臣", sector: "興櫃", base: 13.85, emerging: true },
{ id: "4738", name: "大同精化", sector: "興櫃", base: 16.25, emerging: true },
{ id: "4765", name: "磐采", sector: "興櫃", base: 10.05, emerging: true },
{ id: "4925", name: "智微", sector: "興櫃", base: 76.5, emerging: true },
{ id: "4980", name: "佐臻", sector: "興櫃", base: 27.2, emerging: true },
{ id: "5235", name: "金運", sector: "興櫃", base: 53.5, emerging: true },
{ id: "5240", name: "建騰", sector: "興櫃", base: 14, emerging: true },
{ id: "5246", name: "勵威", sector: "興櫃", base: 85.5, emerging: true },
{ id: "5248", name: "景傳", sector: "興櫃", base: 16.6, emerging: true },
{ id: "5254", name: "欣訊科技", sector: "興櫃", base: 38.45, emerging: true },
{ id: "5262", name: "立達", sector: "興櫃", base: 40.5, emerging: true },
{ id: "5267", name: "龍翩", sector: "興櫃", base: 29.25, emerging: true },
{ id: "5271", name: "紘通", sector: "興櫃", base: 9.83, emerging: true },
{ id: "5297", name: "廣化", sector: "興櫃", base: 44.7, emerging: true },
{ id: "5859", name: "遠壽", sector: "興櫃", base: 13.35, emerging: true },
{ id: "5863", name: "瑞興銀", sector: "興櫃", base: 11.05, emerging: true },
{ id: "6027", name: "德信", sector: "興櫃", base: 11, emerging: true },
{ id: "6035", name: "悠遊卡", sector: "興櫃", base: 50.9, emerging: true },
{ id: "6407", name: "相互", sector: "興櫃", base: 14.05, emerging: true },
{ id: "6428", name: "淘米", sector: "興櫃", base: 23.3, emerging: true },
{ id: "6434", name: "達輝光電", sector: "興櫃", base: 9.9, emerging: true },
{ id: "6473", name: "美賣*", sector: "興櫃", base: 6.67, emerging: true },
{ id: "6475", name: "智賦科", sector: "興櫃", base: 79.5, emerging: true },
{ id: "6483", name: "原創生醫", sector: "興櫃", base: 12.9, emerging: true },
{ id: "6493", name: "雷虎生", sector: "興櫃", base: 23.9, emerging: true },
{ id: "6518", name: "康科特", sector: "興櫃", base: 28, emerging: true },
{ id: "6536", name: "碩豐", sector: "興櫃", base: 29.65, emerging: true },
{ id: "6539", name: "麗彤", sector: "興櫃", base: 40.75, emerging: true },
{ id: "6543", name: "普惠醫工", sector: "興櫃", base: 14.45, emerging: true },
{ id: "6549", name: "景凱", sector: "興櫃", base: 5.41, emerging: true },
{ id: "6555", name: "榮炭", sector: "興櫃", base: 9.18, emerging: true },
{ id: "6559", name: "研晶", sector: "興櫃", base: 12.35, emerging: true },
{ id: "6563", name: "映智", sector: "興櫃", base: 12.55, emerging: true },
{ id: "6564", name: "安特羅", sector: "興櫃", base: 14.85, emerging: true },
{ id: "6565", name: "物聯", sector: "興櫃", base: 27.55, emerging: true },
{ id: "6572", name: "博錸", sector: "興櫃", base: 5.15, emerging: true },
{ id: "6580", name: "台睿", sector: "興櫃", base: 10.3, emerging: true },
{ id: "6583", name: "友松", sector: "興櫃", base: 9.8, emerging: true },
{ id: "6586", name: "醣基", sector: "興櫃", base: 73.3, emerging: true },
{ id: "6595", name: "光禹國際", sector: "興櫃", base: 30.1, emerging: true },
{ id: "6599", name: "普達系統", sector: "興櫃", base: 30.75, emerging: true },
{ id: "6610", name: "安成生技", sector: "興櫃", base: 16.2, emerging: true },
{ id: "6621", name: "華宇藥", sector: "興櫃", base: 10.25, emerging: true },
{ id: "6622", name: "百聿數碼", sector: "興櫃", base: 8.07, emerging: true },
{ id: "6623", name: "施吉生技", sector: "興櫃", base: 62, emerging: true },
{ id: "6634", name: "欣耀", sector: "興櫃", base: 59.2, emerging: true },
{ id: "6638", name: "沅聖", sector: "興櫃", base: 40.75, emerging: true },
{ id: "6639", name: "源大環能", sector: "興櫃", base: 0.93, emerging: true },
{ id: "6648", name: "斯其大", sector: "興櫃", base: 14.05, emerging: true },
{ id: "6650", name: "帝圖", sector: "興櫃", base: 17.4, emerging: true },
{ id: "6659", name: "天明製藥", sector: "興櫃", base: 16.4, emerging: true },
{ id: "6660", name: "厚美德", sector: "興櫃", base: 8.7, emerging: true },
{ id: "6665", name: "康聯生醫", sector: "興櫃", base: 18, emerging: true },
{ id: "6673", name: "和詮", sector: "興櫃", base: 10.25, emerging: true },
{ id: "6676", name: "祥翊", sector: "興櫃", base: 6.73, emerging: true },
{ id: "6677", name: "瑩碩生技", sector: "興櫃", base: 18.5, emerging: true },
{ id: "6682", name: "華旭先進", sector: "興櫃", base: 19.45, emerging: true },
{ id: "6696", name: "仁新*", sector: "興櫃", base: 104, emerging: true },
{ id: "6704", name: "國璽幹細胞", sector: "興櫃", base: 17.55, emerging: true },
{ id: "6705", name: "振躍精密", sector: "興櫃", base: 84.9, emerging: true },
{ id: "6707", name: "富基電通", sector: "興櫃", base: 23.1, emerging: true },
{ id: "6709", name: "昱厚生技", sector: "興櫃", base: 25.1, emerging: true },
{ id: "6723", name: "傑智環境", sector: "興櫃", base: 22.85, emerging: true },
{ id: "6729", name: "機光科技", sector: "興櫃", base: 44, emerging: true },
{ id: "6734", name: "安盛生", sector: "興櫃", base: 4.65, emerging: true },
{ id: "6737", name: "秀育", sector: "興櫃", base: 22.9, emerging: true },
{ id: "6738", name: "鼎恒", sector: "興櫃", base: 74.2, emerging: true },
{ id: "6744", name: "豐技生技", sector: "興櫃", base: 12.15, emerging: true },
{ id: "6748", name: "亞果生醫", sector: "興櫃", base: 202, emerging: true },
{ id: "6750", name: "泰創工程", sector: "興櫃", base: 52.2, emerging: true },
{ id: "6755", name: "連鋐科技", sector: "興櫃", base: 7.91, emerging: true },
{ id: "6775", name: "穎台科技", sector: "興櫃", base: 21.5, emerging: true },
{ id: "6784", name: "天凱科技", sector: "興櫃", base: 18.6, emerging: true },
{ id: "6786", name: "芯測", sector: "興櫃", base: 39.1, emerging: true },
{ id: "6787", name: "晶瑞光", sector: "興櫃", base: 13.5, emerging: true },
{ id: "6793", name: "天力離岸", sector: "興櫃", base: 4.42, emerging: true },
{ id: "6797", name: "圓點奈米", sector: "興櫃", base: 9.4, emerging: true },
{ id: "6798", name: "展逸", sector: "興櫃", base: 49.3, emerging: true },
{ id: "6808", name: "三鼎生技", sector: "興櫃", base: 23, emerging: true },
{ id: "6810", name: "新穎生醫", sector: "興櫃", base: 18.05, emerging: true },
{ id: "6812", name: "梭特", sector: "興櫃", base: 73.9, emerging: true },
{ id: "6814", name: "路迦生醫", sector: "興櫃", base: 21.1, emerging: true },
{ id: "6815", name: "晶鑽生醫", sector: "興櫃", base: 20.9, emerging: true },
{ id: "6816", name: "捷智商訊", sector: "興櫃", base: 36.35, emerging: true },
{ id: "6817", name: "溫士頓", sector: "興櫃", base: 31.95, emerging: true },
{ id: "6818", name: "連騰", sector: "興櫃", base: 27.05, emerging: true },
{ id: "6819", name: "眾智", sector: "興櫃", base: 33.8, emerging: true },
{ id: "6820", name: "連訊", sector: "興櫃", base: 174, emerging: true },
{ id: "6826", name: "和淞", sector: "興櫃", base: 314, emerging: true },
{ id: "6827", name: "巨生醫", sector: "興櫃", base: 20.35, emerging: true },
{ id: "6832", name: "金鼎科", sector: "興櫃", base: 56, emerging: true },
{ id: "6833", name: "太康精密", sector: "興櫃", base: 13.8, emerging: true },
{ id: "6839", name: "開陽能源", sector: "興櫃", base: 11.75, emerging: true },
{ id: "6842", name: "瑞宇", sector: "興櫃", base: 47.25, emerging: true },
{ id: "6847", name: "普瑞博", sector: "興櫃", base: 58.2, emerging: true },
{ id: "6848", name: "拉法醫", sector: "興櫃", base: 19.25, emerging: true },
{ id: "6849", name: "奇鼎科技", sector: "興櫃", base: 112, emerging: true },
{ id: "6850", name: "光鼎生技", sector: "興櫃", base: 25, emerging: true },
{ id: "6857", name: "宏碁智醫", sector: "興櫃", base: 85, emerging: true },
{ id: "6858", name: "愛比科技", sector: "興櫃", base: 22, emerging: true },
{ id: "6864", name: "元樟生技", sector: "興櫃", base: 35.1, emerging: true },
{ id: "6867", name: "坦德科技", sector: "興櫃", base: 20.9, emerging: true },
{ id: "6868", name: "采威國際", sector: "興櫃", base: 24.5, emerging: true },
{ id: "6876", name: "朗齊生醫*", sector: "興櫃", base: 14, emerging: true },
{ id: "6878", name: "歐付寶", sector: "興櫃", base: 15, emerging: true },
{ id: "6879", name: "大江基因", sector: "興櫃", base: 31.55, emerging: true },
{ id: "6882", name: "甲尚", sector: "興櫃", base: 15.85, emerging: true },
{ id: "6886", name: "遠東生技", sector: "興櫃", base: 39.5, emerging: true },
{ id: "6891", name: "樂迦再生", sector: "興櫃", base: 27.75, emerging: true },
{ id: "6892", name: "台寶生醫", sector: "興櫃", base: 27.8, emerging: true },
{ id: "6911", name: "群運", sector: "興櫃", base: 24, emerging: true },
{ id: "6912", name: "益鈞環科*", sector: "興櫃", base: 7.13, emerging: true },
{ id: "6915", name: "美強光", sector: "興櫃", base: 33, emerging: true },
{ id: "6917", name: "竟天", sector: "興櫃", base: 27.85, emerging: true },
{ id: "6920", name: "恆勁科技", sector: "興櫃", base: 57.6, emerging: true },
{ id: "6926", name: "聖安生醫", sector: "興櫃", base: 53.7, emerging: true },
{ id: "6927", name: "聯合聚晶", sector: "興櫃", base: 49.5, emerging: true },
{ id: "6930", name: "盛新", sector: "興櫃", base: 26.95, emerging: true },
{ id: "6932", name: "水星生醫*", sector: "興櫃", base: 4.65, emerging: true },
{ id: "6935", name: "王子製藥", sector: "興櫃", base: 23.9, emerging: true },
{ id: "6939", name: "啟弘生技", sector: "興櫃", base: 18.5, emerging: true },
{ id: "6940", name: "格斯科技*", sector: "興櫃", base: 10.5, emerging: true },
{ id: "6946", name: "三地能源", sector: "興櫃", base: 7.02, emerging: true },
{ id: "6950", name: "科科科技-KY", sector: "興櫃", base: 20.2, emerging: true },
{ id: "6959", name: "兆捷科技", sector: "興櫃", base: 86.2, emerging: true },
{ id: "6972", name: "博瑞達應材", sector: "興櫃", base: 18, emerging: true },
{ id: "6973", name: "永立榮", sector: "興櫃", base: 52.8, emerging: true },
{ id: "6976", name: "育世博-KY", sector: "興櫃", base: 9.22, emerging: true },
{ id: "6977", name: "聯純", sector: "興櫃", base: 165, emerging: true },
{ id: "6979", name: "勝釩", sector: "興櫃", base: 47.6, emerging: true },
{ id: "6980", name: "鐳洋科技", sector: "興櫃", base: 98.4, emerging: true },
{ id: "6984", name: "ACpay", sector: "興櫃", base: 12.5, emerging: true },
{ id: "6987", name: "寶晶能源*", sector: "興櫃", base: 19.3, emerging: true },
{ id: "6990", name: "華鉬", sector: "興櫃", base: 73.8, emerging: true },
{ id: "6992", name: "萬勝發科技", sector: "興櫃", base: 41.25, emerging: true },
{ id: "6995", name: "野獸國", sector: "興櫃", base: 38, emerging: true },
{ id: "6999", name: "瀚醫生技", sector: "興櫃", base: 23.7, emerging: true },
{ id: "7415", name: "元澄半導體", sector: "興櫃", base: 229.5, emerging: true },
{ id: "7418", name: "香繼光", sector: "興櫃", base: 61, emerging: true },
{ id: "7419", name: "達勝", sector: "興櫃", base: 29, emerging: true },
{ id: "7422", name: "鴻林堂", sector: "興櫃", base: 26.65, emerging: true },
{ id: "7427", name: "華上生醫", sector: "興櫃", base: 47.25, emerging: true },
{ id: "7443", name: "凡事康", sector: "興櫃", base: 8.92, emerging: true },
{ id: "7507", name: "環拓科技", sector: "興櫃", base: 15, emerging: true },
{ id: "7516", name: "清淨海", sector: "興櫃", base: 7.2, emerging: true },
{ id: "7530", name: "鋒魁科技", sector: "興櫃", base: 18.75, emerging: true },
{ id: "7548", name: "偉喬生醫", sector: "興櫃", base: 65, emerging: true },
{ id: "7558", name: "群利科技", sector: "興櫃", base: 16.55, emerging: true },
{ id: "7561", name: "光晟生技", sector: "興櫃", base: 15.6, emerging: true },
{ id: "7562", name: "博來科技", sector: "興櫃", base: 54, emerging: true },
{ id: "7566", name: "亞果遊艇", sector: "興櫃", base: 8.63, emerging: true },
{ id: "7578", name: "利百景", sector: "興櫃", base: 25.2, emerging: true },
{ id: "7583", name: "國際海洋", sector: "興櫃", base: 26.3, emerging: true },
{ id: "7590", name: "怡和國際", sector: "興櫃", base: 10.2, emerging: true },
{ id: "7595", name: "世基生醫", sector: "興櫃", base: 14.95, emerging: true },
{ id: "7607", name: "通用幹細胞*", sector: "興櫃", base: 8.47, emerging: true },
{ id: "7669", name: "碩正科技", sector: "興櫃", base: 446.5, emerging: true },
{ id: "7686", name: "捷立康", sector: "興櫃", base: 541, emerging: true },
{ id: "7706", name: "宏碁創達", sector: "興櫃", base: 31.65, emerging: true },
{ id: "7707", name: "益芯科", sector: "興櫃", base: 67.7, emerging: true },
{ id: "7719", name: "碳基", sector: "興櫃", base: 33.95, emerging: true },
{ id: "7724", name: "諾亞克", sector: "興櫃", base: 14.55, emerging: true },
{ id: "7725", name: "列特博", sector: "興櫃", base: 21, emerging: true },
{ id: "7726", name: "暄達", sector: "興櫃", base: 32, emerging: true },
{ id: "7729", name: "仲恩生醫", sector: "興櫃", base: 204, emerging: true },
{ id: "7731", name: "火星生技*", sector: "興櫃", base: 3.83, emerging: true },
{ id: "7735", name: "台智雲", sector: "興櫃", base: 152.5, emerging: true },
{ id: "7737", name: "凱鈿", sector: "興櫃", base: 15.2, emerging: true },
{ id: "7742", name: "天弘化", sector: "興櫃", base: 58, emerging: true },
{ id: "7745", name: "紅陽", sector: "興櫃", base: 8.6, emerging: true },
{ id: "7748", name: "鑫囍創業", sector: "興櫃", base: 12.5, emerging: true },
{ id: "7752", name: "世紀樺欣", sector: "興櫃", base: 17, emerging: true },
{ id: "7754", name: "安基生技", sector: "興櫃", base: 60.7, emerging: true },
{ id: "7756", name: "多那之", sector: "興櫃", base: 37.2, emerging: true },
{ id: "7759", name: "視航生醫", sector: "興櫃", base: 52.2, emerging: true },
{ id: "7761", name: "三大未來", sector: "興櫃", base: 35, emerging: true },
{ id: "7762", name: "吉晟生", sector: "興櫃", base: 43.85, emerging: true },
{ id: "7763", name: "崇舜", sector: "興櫃", base: 109, emerging: true },
{ id: "7764", name: "聖州", sector: "興櫃", base: 8.9, emerging: true },
{ id: "7771", name: "綠基", sector: "興櫃", base: 41, emerging: true },
{ id: "7773", name: "富禾生醫", sector: "興櫃", base: 20.15, emerging: true },
{ id: "7776", name: "奧孟亞", sector: "興櫃", base: 18.25, emerging: true },
{ id: "7779", name: "鍇睿國際", sector: "興櫃", base: 26, emerging: true },
{ id: "7781", name: "昕力資*", sector: "興櫃", base: 17.4, emerging: true },
{ id: "7783", name: "佳運", sector: "興櫃", base: 63.4, emerging: true },
{ id: "7784", name: "安邦生技*", sector: "興櫃", base: 9.13, emerging: true },
{ id: "7785", name: "北祥科服", sector: "興櫃", base: 27.35, emerging: true },
{ id: "7789", name: "開展", sector: "興櫃", base: 39.75, emerging: true },
{ id: "7796", name: "擷發科", sector: "興櫃", base: 52.2, emerging: true },
{ id: "7797", name: "Q Burger", sector: "興櫃", base: 50.5, emerging: true },
{ id: "7798", name: "將捷", sector: "興櫃", base: 14.95, emerging: true },
{ id: "7801", name: "華芸科技", sector: "興櫃", base: 57.2, emerging: true },
{ id: "7808", name: "訊聯智藥", sector: "興櫃", base: 28.95, emerging: true },
{ id: "7813", name: "宇辰系統", sector: "興櫃", base: 91.2, emerging: true },
{ id: "7815", name: "新特", sector: "興櫃", base: 221, emerging: true },
{ id: "7816", name: "來穎", sector: "興櫃", base: 27.4, emerging: true },
{ id: "7824", name: "智寶", sector: "興櫃", base: 25.65, emerging: true },
{ id: "7826", name: "極風雲創", sector: "興櫃", base: 25.2, emerging: true },
{ id: "7829", name: "思捷優達-KY", sector: "興櫃", base: 46.7, emerging: true },
{ id: "7832", name: "智新生技*", sector: "興櫃", base: 11.75, emerging: true },
{ id: "7833", name: "綠岩能源", sector: "興櫃", base: 15.4, emerging: true },
{ id: "7836", name: "智生活", sector: "興櫃", base: 42.3, emerging: true },
{ id: "7837", name: "啟新生", sector: "興櫃", base: 69.7, emerging: true },
{ id: "7840", name: "祥圃", sector: "興櫃", base: 29.15, emerging: true },
{ id: "7841", name: "經貿聯網", sector: "興櫃", base: 25.4, emerging: true },
{ id: "7843", name: "英柏得", sector: "興櫃", base: 45.75, emerging: true },
{ id: "7846", name: "德揚", sector: "興櫃", base: 77.3, emerging: true },
{ id: "7847", name: "豊漁", sector: "興櫃", base: 12, emerging: true },
{ id: "7849", name: "旭誼", sector: "興櫃", base: 173, emerging: true },
{ id: "7850", name: "寶泰生醫", sector: "興櫃", base: 18.6, emerging: true },
{ id: "7851", name: "慧康生技*-KY", sector: "興櫃", base: 23, emerging: true },
{ id: "7853", name: "政美應用", sector: "興櫃", base: 295.5, emerging: true },
{ id: "7854", name: "佐茂", sector: "興櫃", base: 52.4, emerging: true },
{ id: "7857", name: "合水先進", sector: "興櫃", base: 17.9, emerging: true },
{ id: "7858", name: "芝普", sector: "興櫃", base: 77, emerging: true },
{ id: "7859", name: "翰可能源", sector: "興櫃", base: 30.45, emerging: true },
{ id: "7860", name: "得生製藥", sector: "興櫃", base: 76.8, emerging: true },
{ id: "7861", name: "貝爾威勒", sector: "興櫃", base: 504, emerging: true },
{ id: "7862", name: "聚泰", sector: "興櫃", base: 15.95, emerging: true },
{ id: "7863", name: "中科物流", sector: "興櫃", base: 61, emerging: true },
{ id: "7865", name: "金聯成", sector: "興櫃", base: 30.7, emerging: true },
{ id: "7866", name: "丹立", sector: "興櫃", base: 94.2, emerging: true },
{ id: "7868", name: "聖育", sector: "興櫃", base: 56.6, emerging: true },
{ id: "7870", name: "聯剛科技", sector: "興櫃", base: 82.9, emerging: true },
{ id: "7871", name: "安立璽榮-KY", sector: "興櫃", base: 90.4, emerging: true },
{ id: "7872", name: "登豐", sector: "興櫃", base: 32.95, emerging: true },
{ id: "7873", name: "瑞峰", sector: "興櫃", base: 76, emerging: true },
{ id: "7875", name: "安圖斯", sector: "興櫃", base: 95.4, emerging: true },
{ id: "7876", name: "鼎晉生技", sector: "興櫃", base: 55.9, emerging: true },
{ id: "7877", name: "海利普", sector: "興櫃", base: 30.95, emerging: true },
{ id: "7878", name: "藥祇", sector: "興櫃", base: 91.3, emerging: true },
{ id: "7879", name: "益材科技", sector: "興櫃", base: 40.55, emerging: true },
{ id: "7880", name: "聖凰", sector: "興櫃", base: 76.8, emerging: true },
{ id: "7881", name: "科明", sector: "興櫃", base: 59, emerging: true },
{ id: "7882", name: "倍利創投", sector: "興櫃", base: 21.5, emerging: true },
{ id: "7883", name: "饗賓", sector: "興櫃", base: 270, emerging: true },
{ id: "7885", name: "宏羚", sector: "興櫃", base: 27.95, emerging: true },
{ id: "7886", name: "科建", sector: "興櫃", base: 80.1, emerging: true },
{ id: "7887", name: "宇川精材", sector: "興櫃", base: 83.5, emerging: true },
{ id: "7888", name: "麗寶新藥", sector: "興櫃", base: 23.1, emerging: true },
{ id: "7890", name: "明曜科技", sector: "興櫃", base: 49.85, emerging: true },
{ id: "7891", name: "博研醫藥", sector: "興櫃", base: 18.8, emerging: true },
{ id: "7892", name: "元鈦科", sector: "興櫃", base: 326.5, emerging: true },
{ id: "7893", name: "睿信", sector: "興櫃", base: 106, emerging: true },
{ id: "7894", name: "瀚軒", sector: "興櫃", base: 109, emerging: true },
{ id: "7895", name: "元進莊", sector: "興櫃", base: 62, emerging: true },
{ id: "7896", name: "喬越", sector: "興櫃", base: 125.5, emerging: true },
{ id: "7897", name: "禾迅綠電", sector: "興櫃", base: 27, emerging: true },
{ id: "7898", name: "乾瞻", sector: "興櫃", base: 204, emerging: true },
{ id: "7899", name: "景美", sector: "興櫃", base: 254.5, emerging: true },
{ id: "7901", name: "大大寬頻", sector: "興櫃", base: 67.7, emerging: true },
{ id: "7902", name: "宇越生醫*", sector: "興櫃", base: 29.4, emerging: true },
{ id: "7904", name: "任開數位", sector: "興櫃", base: 10.2, emerging: true },
{ id: "7907", name: "錸恩帕斯", sector: "興櫃", base: 192, emerging: true },
{ id: "7909", name: "鈺祥", sector: "興櫃", base: 367, emerging: true },
{ id: "7911", name: "阿波羅電力", sector: "興櫃", base: 70, emerging: true },
{ id: "7912", name: "新聿科", sector: "興櫃", base: 168, emerging: true },
{ id: "7913", name: "通寶半導體", sector: "興櫃", base: 301, emerging: true },
{ id: "7915", name: "廌家", sector: "興櫃", base: 172.5, emerging: true },
{ id: "7917", name: "源傑科技", sector: "興櫃", base: 183.5, emerging: true },
{ id: "7918", name: "創鉅材料", sector: "興櫃", base: 505, emerging: true },
{ id: "7919", name: "禾蒼", sector: "興櫃", base: 32.55, emerging: true },
{ id: "7920", name: "瀚陽*", sector: "興櫃", base: 5.95, emerging: true },
{ id: "7921", name: "台普威", sector: "興櫃", base: 53.5, emerging: true },
{ id: "7924", name: "TLC-KY", sector: "興櫃", base: 319, emerging: true },
{ id: "7925", name: "健生", sector: "興櫃", base: 73.5, emerging: true },
{ id: "7926", name: "中華立鼎", sector: "興櫃", base: 301.5, emerging: true },
{ id: "7927", name: "連距電機", sector: "興櫃", base: 185, emerging: true },
{ id: "7928", name: "合聖科技*", sector: "興櫃", base: 197, emerging: true },
{ id: "7929", name: "碩通", sector: "興櫃", base: 198.5, emerging: true },
{ id: "7930", name: "威世波", sector: "興櫃", base: 128, emerging: true },
{ id: "7932", name: "昱鐳應材", sector: "興櫃", base: 187, emerging: true },
{ id: "7933", name: "威旭", sector: "興櫃", base: 24.7, emerging: true },
{ id: "7934", name: "鋒霈環境科技", sector: "興櫃", base: 401.5, emerging: true },
{ id: "7935", name: "安富", sector: "興櫃", base: 31, emerging: true },
{ id: "7936", name: "寰聖", sector: "興櫃", base: 13, emerging: true },
{ id: "7939", name: "技宸", sector: "興櫃", base: 105.5, emerging: true },
{ id: "7942", name: "東佑達", sector: "興櫃", base: 325, emerging: true },
{ id: "7943", name: "鴻璟科技", sector: "興櫃", base: 46.35, emerging: true },
{ id: "7944", name: "睿禾金碳", sector: "興櫃", base: 29.6, emerging: true },
{ id: "7945", name: "廣盛科技", sector: "興櫃", base: 170, emerging: true },
{ id: "7946", name: "廣騰", sector: "興櫃", base: 41.15, emerging: true },
{ id: "7947", name: "補丁科", sector: "興櫃", base: 286, emerging: true },
{ id: "7949", name: "耀寬", sector: "興櫃", base: 69.1, emerging: true },
{ id: "7950", name: "盛大資訊", sector: "興櫃", base: 46.45, emerging: true },
{ id: "7951", name: "大易橙", sector: "興櫃", base: 413, emerging: true },
{ id: "7953", name: "峻佳裝修", sector: "興櫃", base: 102.5, emerging: true },
{ id: "7954", name: "鑫詮科技", sector: "興櫃", base: 94.2, emerging: true },
{ id: "7955", name: "車麗屋", sector: "興櫃", base: 177.5, emerging: true },
{ id: "7956", name: "啟賦", sector: "興櫃", base: 121, emerging: true },
{ id: "7957", name: "第一傳動", sector: "興櫃", base: 152.5, emerging: true },
{ id: "7958", name: "六俊", sector: "興櫃", base: 45.75, emerging: true },
{ id: "7959", name: "富宸材料", sector: "興櫃", base: 51.7, emerging: true },
{ id: "7960", name: "亞昕科技", sector: "興櫃", base: 122, emerging: true },
{ id: "7961", name: "凱智科技", sector: "興櫃", base: 46.4, emerging: true },
{ id: "7962", name: "宇田控制", sector: "興櫃", base: 45.45, emerging: true },
{ id: "7963", name: "安達康", sector: "興櫃", base: 141, emerging: true },
{ id: "7965", name: "昆桐", sector: "興櫃", base: 785, emerging: true },
{ id: "7966", name: "璦司柏", sector: "興櫃", base: 127, emerging: true },
{ id: "7967", name: "旭電馳*", sector: "興櫃", base: 8.5, emerging: true },
{ id: "7968", name: "圓達科", sector: "興櫃", base: 126.5, emerging: true },
{ id: "7969", name: "聚達", sector: "興櫃", base: 51.5, emerging: true },
{ id: "7971", name: "視博網訊", sector: "興櫃", base: 20.6, emerging: true },
{ id: "7972", name: "三福生醫", sector: "興櫃", base: 22.6, emerging: true },
{ id: "7973", name: "數位至匯", sector: "興櫃", base: 106, emerging: true },
{ id: "7974", name: "數聯資安", sector: "興櫃", base: 132.5, emerging: true },
{ id: "7975", name: "佳宸", sector: "興櫃", base: 1090, emerging: true },
{ id: "7977", name: "亞洲準譯", sector: "興櫃", base: 55.1, emerging: true },
{ id: "8058", name: "耐特", sector: "興櫃", base: 69.9, emerging: true },
{ id: "8098", name: "慶康科技", sector: "興櫃", base: 303, emerging: true },
{ id: "8119", name: "公信", sector: "興櫃", base: 9.1, emerging: true },
{ id: "8244", name: "DIGITIMES", sector: "興櫃", base: 39.5, emerging: true },
{ id: "8298", name: "威睿", sector: "興櫃", base: 25.55, emerging: true },
{ id: "8329", name: "台視", sector: "興櫃", base: 9.7, emerging: true },
{ id: "8345", name: "超秦", sector: "興櫃", base: 41, emerging: true },
{ id: "8359", name: "錢櫃", sector: "興櫃", base: 53.9, emerging: true },
{ id: "9957", name: "燁聯", sector: "興櫃", base: 4.79, emerging: true }
];
function generateStock(rng, usedNames, usedIds) {
  let tw = null;
  for (let t = 0; t < 80; t++) {
    tw = TW_STOCKS[Math.floor(rng() * TW_STOCKS.length)];
    if (!usedIds.has(tw.id)) break;
  }
  usedIds.add(tw.id); usedNames.add(tw.name);
  const base = Math.max(5, Math.round(tw.base * (0.85 + rng() * 0.3) * 2) / 2);
  const vol = (0.012 + Math.pow(rng(), 1.25) * 0.055) * (tw.emerging ? 1.8 : 1);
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
  return { id: tw.id, name: tw.name, sector: tw.sector, emerging: !!tw.emerging, base, vol: Math.round(vol * 10000) / 10000, drift: Math.round(drift * 100000) / 100000, bullBias: Math.round(bullBias * 100) / 100, pattern, trendStrength, tag, tagClass };
}
function generateMarket(seed) {
  const rng = mulberry32(seed >>> 0);
  const usedNames = new Set(), usedIds = new Set();
  const out = [];
  for (let i = 0; i < TW_STOCKS.length; i++) out.push(generateStock(rng, usedNames, usedIds));
  return out;
}
const TW_EMERGING = new Set(TW_STOCKS.filter(t => t.emerging).map(t => t.id));
function currentStocks() {
  const list = (typeof save !== "undefined" && save && Array.isArray(save.market) && save.market.length) ? save.market : STOCKS;
  for (const s of list) if (s.emerging === undefined) s.emerging = TW_EMERGING.has(s.id);
  return list;
}
function ensureMarket() {
  if (save.market && save.market.length && save.marketSeed && (save.market.length < TW_STOCKS.length || !/^\d+$/.test(save.market[0].id))) {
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


const SHOP_ITEMS = [
  { id: "foresight", name: "遮天蔽日", coins: 500, consumable: true, desc: "交易中預知後十根K線（不限次數）" },
  { id: "xpboost", name: "經驗加倍卡", coins: 120, consumable: true, desc: "接下來 3 場結算經驗值 2 倍" },
  { id: "customtitle", name: "自訂稱號", coins: 1000, consumable: true, desc: "自訂專屬稱號（限 8 字），顯示在名字旁" },
  { id: "cutticket", name: "割韭菜券", coins: 999999, consumable: true, desc: "挑戰場抽獎限定：讓排行榜任一玩家資產 -25%（不可購買）" },
  { id: "goldframe", name: "金色龍框", coins: 500, desc: "永久造型：金龍盤繞頭像框，大廳與排行榜都看得到" },
  { id: "rebirth", name: "重生那年我成為億萬富翁", coins: 300, consumable: true, desc: "使用後資產直接增加 500 萬（一次性）" },
  { id: "title_rich", name: "稱號：老子有錢", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_dad", name: "稱號：我爸會養我", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_money", name: "稱號：錢多到花不完", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_number", name: "稱號：帳戶只是數字", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_bank", name: "稱號：銀行是我家開的", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_car", name: "稱號：超跑當代步車", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_jet", name: "稱號：私人飛機通勤中", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_mom", name: "稱號：我媽說我最棒", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_mine", name: "稱號：家裡有礦", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_landlord", name: "稱號：房東是我爸", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_card", name: "稱號：副卡無上限", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_leek", name: "稱號：天選韭菜", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_down", name: "稱號：買什麼跌什麼", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_roller", name: "稱號：雲霄飛車股東", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_knife", name: "稱號：接刀俠", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_stuck", name: "稱號：套牢專業戶", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_spend", name: "稱號：散財童子", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_king", name: "稱號：股海之王", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_wolf", name: "稱號：華爾街之狼（台版）", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_short", name: "稱號：空軍總司令", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" },
  { id: "title_limit", name: "稱號：漲停獵人", coins: 500, desc: "永久稱號，購買後自動裝上，顯示在名字旁邊" }
];

const MISSIONS = [
  { id: "m_swing1", text: "完成 1 場波段場", reward: 3 },
  { id: "m_day1", text: "完成 1 場當沖場", reward: 3 },
  { id: "m_profit10", text: "任一場報酬率達 +10%", reward: 6 },
  { id: "m_stage3", text: "資產滾存完成 3 場", reward: 6 },
  { id: "m_streak3", text: "連續 3 場獲利結算", reward: 10 },
  { id: "m_swing20", text: "波段場單場報酬率達 +20%", reward: 12 }
];

const SWING_WARMUP = 45;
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
  if (Math.abs(n) >= 100000000) return fmtWan(n);
  return "$" + Math.round(n).toLocaleString("en-US");
}
function fmtWan(n) {
  const a = Math.abs(n);
  const sign = n < 0 ? "-$" : "$";
  
  if (a >= 1e16) return sign + (a / 1e16).toFixed(2) + "京";
  if (a >= 1e12) return sign + (a / 1e12).toFixed(2) + "兆";
  if (a >= 1e8) return sign + (a / 1e8).toFixed(1) + "億";
  if (a >= 10000) return sign + (a / 10000).toFixed(1) + "萬";
  return fmt(n).replace("$-", "-$");
}
function fmtPrice(n) {
  if (typeof S !== "undefined" && S && (S.mode === "us" || (S.mode === "crypto" || S.mode === "fx"))) n = n / 33;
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

const US_STOCKS = [
  { id:"NVDA", name:"輝達", base:185 }, { id:"AMD", name:"超微", base:215 }, { id:"AVGO", name:"博通", base:350 },
  { id:"MU", name:"美光", base:240 }, { id:"TSM", name:"台積電ADR", base:300 }, { id:"ASML", name:"艾司摩爾", base:1050 },
  { id:"AMAT", name:"應用材料", base:210 }, { id:"LRCX", name:"科林研發", base:155 }, { id:"KLAC", name:"科磊", base:1150 },
  { id:"MRVL", name:"邁威爾", base:95 }, { id:"INTC", name:"英特爾", base:38 }, { id:"QCOM", name:"高通", base:175 },
  { id:"TXN", name:"德州儀器", base:195 }, { id:"ADI", name:"亞德諾", base:245 }, { id:"NXPI", name:"恩智浦", base:225 },
  { id:"MCHP", name:"微芯科技", base:68 }, { id:"ON", name:"安森美", base:52 }, { id:"SWKS", name:"思佳訊", base:72 },
  { id:"QRVO", name:"威訊聯合", base:78 }, { id:"MPWR", name:"芯源系統", base:920 }, { id:"ENTG", name:"英特格", base:105 },
  { id:"TER", name:"泰瑞達", base:155 }, { id:"COHR", name:"高意", base:165 }, { id:"WOLF", name:"沃孚半導體", base:18 },
  { id:"CRUS", name:"凌雲半導體", base:118 }, { id:"DIOD", name:"達爾科技", base:42 }, { id:"POWI", name:"帕沃英蒂格盛", base:58 },
  { id:"AMKR", name:"艾克爾", base:32 }, { id:"FORM", name:"福姆因子", base:48 }, { id:"LSCC", name:"萊迪思", base:62 }
];
const TW_EVENTS = [
  { t: "台積電法說優於預期", s: [0.04, 0.09] }, { t: "外資大買超", s: [0.03, 0.07] },
  { t: "央行降息", s: [0.02, 0.05] }, { t: "政府護盤基金進場", s: [0.03, 0.08] },
  { t: "蘋果新機熱賣，供應鏈受惠", s: [0.04, 0.1] }, { t: "AI 伺服器訂單爆發", s: [0.05, 0.12] },
  { t: "匯率貶值，出口商受惠", s: [0.02, 0.05] }, { t: "除權息行情啟動", s: [0.02, 0.06] },
  { t: "MSCI 調升台股權重", s: [0.03, 0.06] }, { t: "兩岸關係緩和", s: [0.02, 0.05] },
  { t: "減稅政策通過", s: [0.02, 0.05] }, { t: "半導體先進製程突破", s: [0.04, 0.09] },
  { t: "觀光客大增，內需暢旺", s: [0.02, 0.05] }, { t: "原油大跌，成本下降", s: [0.02, 0.04] },
  { t: "國際股市大漲，台股跟漲", s: [0.03, 0.07] },
  { t: "台積電下修財測", s: [-0.09, -0.04] }, { t: "外資大賣超", s: [-0.07, -0.03] },
  { t: "央行升息", s: [-0.05, -0.02] }, { t: "台海軍演，市場緊張", s: [-0.1, -0.05] },
  { t: "美國對台加徵關稅", s: [-0.09, -0.04] }, { t: "匯率升值，出口受衝擊", s: [-0.05, -0.02] },
  { t: "半導體庫存調整", s: [-0.08, -0.03] }, { t: "蘋果砍單", s: [-0.1, -0.04] },
  { t: "停電缺電危機", s: [-0.07, -0.03] }, { t: "地震影響廠區生產", s: [-0.08, -0.03] },
  { t: "MSCI 調降台股權重", s: [-0.06, -0.03] }, { t: "國際股市大跌，台股跟跌", s: [-0.07, -0.03] },
  { t: "原油大漲，通膨升溫", s: [-0.04, -0.02] }, { t: "選舉不確定性升高", s: [-0.05, -0.02] },
  { t: "主力大戶倒貨", s: [-0.09, -0.04] },
];
const US_EVENTS = [
  { t:"Fed 降息 1 碼，科技股大漲", s:[0.04,0.09] }, { t:"Fed 降息 2 碼，市場狂歡", s:[0.07,0.13] },
  { t:"Fed 升息，估值遭壓縮", s:[-0.09,-0.04] }, { t:"Fed 鷹派談話，降息預期降溫", s:[-0.06,-0.02] },
  { t:"FOMC 暗示暫停升息", s:[0.03,0.07] }, { t:"CPI 低於預期，通膨降溫", s:[0.03,0.08] },
  { t:"CPI 高於預期，市場擔憂", s:[-0.08,-0.03] }, { t:"非農就業過熱，升息疑慮再起", s:[-0.05,-0.02] },
  { t:"俄烏戰爭升級，油價飆漲避險升溫", s:[-0.11,-0.05] }, { t:"俄烏停火談判傳出進展", s:[0.04,0.09] },
  { t:"中東衝突擴大，市場恐慌", s:[-0.09,-0.04] }, { t:"台海軍演，半導體供應鏈承壓", s:[-0.14,-0.06] },
  { t:"美中關稅戰升級", s:[-0.10,-0.04] }, { t:"AI 晶片出口管制加碼", s:[-0.13,-0.05] },
  { t:"出口管制放寬豁免", s:[0.05,0.11] }, { t:"NVIDIA 財報大超預期，半導體噴出", s:[0.08,0.16] },
  { t:"AI 資料中心資本支出上修", s:[0.05,0.11] }, { t:"AI 泡沫疑慮，訂單砍單傳聞", s:[-0.11,-0.05] },
  { t:"財報暴雷＋指引下修", s:[-0.22,-0.10] }, { t:"財報超預期＋上修指引", s:[0.10,0.22] },
  { t:"宣布股票分割", s:[0.04,0.09] }, { t:"大型併購案宣布", s:[0.06,0.14] },
  { t:"銀行倒閉引發恐慌（SVB 事件）", s:[-0.13,-0.06] }, { t:"美債殖利率飆破 5%", s:[-0.08,-0.03] },
  { t:"VIX 飆破 40，恐慌性殺盤", s:[-0.12,-0.05] }, { t:"迷因股軋空熱潮", s:[0.05,0.12] },
  { t:"HBM 缺貨，記憶體報價大漲", s:[0.05,0.11] }, { t:"晶片庫存調整，需求疲弱", s:[-0.09,-0.04] },
  { t:"先進封裝產能吃緊", s:[0.04,0.09] }
];
let pendingUsStock = null;
const ETF_LIST=[{id:"0050",name:"元大台灣50",base:185,div:3.6,yld:2.0,desc:"台股市值前50大"},{id:"0056",name:"元大高股息",base:38,div:2.4,yld:6.3,desc:"高股息成分股"},{id:"00878",name:"國泰永續高股息",base:22,div:1.4,yld:6.4,desc:"ESG高股息"},{id:"00919",name:"群益台灣精選高息",base:23,div:1.8,yld:7.8,desc:"精選高息"},{id:"00929",name:"復華台灣科技優息",base:19,div:1.2,yld:6.3,desc:"科技高息"},{id:"006208",name:"富邦台50",base:105,div:2.2,yld:2.1,desc:"台50指數"},{id:"00713",name:"元大台灣高息低波",base:55,div:3.2,yld:5.8,desc:"高息低波動"},{id:"00940",name:"元大台灣價值高息",base:10,div:0.6,yld:6.0,desc:"價值高息"},{id:"00881",name:"國泰台灣5G+",base:28,div:0.9,yld:3.2,desc:"5G主題"},{id:"00692",name:"富邦公司治理",base:42,div:1.6,yld:3.8,desc:"公司治理"},{id:"00900",name:"富邦特選高股息30",base:14,div:1.0,yld:7.1,desc:"特選高息30"},{id:"00757",name:"統一FANG+",base:95,div:0,yld:0,desc:"美股科技巨頭"}];
let pendingEtf=null;
const CRYPTO_LIST=[{id:"BTC",name:"比特幣",base:97000},{id:"ETH",name:"以太幣",base:3400},{id:"SOL",name:"Solana",base:210},{id:"DOGE",name:"狗狗幣",base:0.32},{id:"XRP",name:"瑞波幣",base:2.4},{id:"ADA",name:"Cardano",base:0.95},{id:"AVAX",name:"Avalanche",base:38},{id:"LINK",name:"Chainlink",base:22},{id:"DOT",name:"Polkadot",base:7},{id:"LTC",name:"萊特幣",base:105},{id:"NEAR",name:"NEAR",base:5.2},{id:"PEPE",name:"Pepe",base:0.000018}];
let pendingCrypto=null;
const FX_LIST=[{id:"USDTWD",name:"美元/台幣",base:31.5},{id:"USDJPY",name:"美元/日圓",base:155},{id:"EURUSD",name:"歐元/美元",base:1.08},{id:"GBPUSD",name:"英鎊/美元",base:1.27},{id:"AUDUSD",name:"澳幣/美元",base:0.66},{id:"USDCNY",name:"美元/人民幣",base:7.25},{id:"USDHKD",name:"美元/港幣",base:7.8},{id:"EURJPY",name:"歐元/日圓",base:168}];
let pendingFx=null; let pendingChallenge=false;



function usStockObj(u) { return { id: u.id, name: u.name, sector: "美股半導體", base: u.base * 33, us: true, vol: 0.028, drift: 0.0004, bullBias: 0.52, pattern: Math.floor(Math.random() * PATTERNS.length) }; }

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
    if (stock.us) {
      if (i >= SWING_WARMUP && rng() < 0.09) {
        const ev = US_EVENTS[Math.floor(rng() * US_EVENTS.length)];
        const shock = ev.s[0] + rng() * (ev.s[1] - ev.s[0]);
        ret += shock;
        event = (shock > 0 ? "🟢 " : "🔴 ") + ev.t;
      }
    } else if (i >= SWING_WARMUP && rng() < 0.09) {
      const ev = TW_EVENTS[Math.floor(rng() * TW_EVENTS.length)];
      const shock = ev.s[0] + rng() * (ev.s[1] - ev.s[0]);
      ret += shock;
      event = (shock > 0 ? "🔴 " : "🟢 ") + ev.t;
    }
    ret = clamp(ret, stock.id === "TXF" ? -0.03 : stock.us ? -0.35 : stock.emerging ? -0.5 : -0.099, stock.id === "TXF" ? 0.03 : stock.us ? 0.35 : stock.emerging ? 0.5 : 0.099);
    const prevClose = price;
    const gap = clamp(gauss(rng) * stock.vol * 0.35 * (pat.gap ?? 1) + ret * 0.35, stock.us ? -0.2 : stock.emerging ? -0.15 : -0.06, stock.us ? 0.2 : stock.emerging ? 0.15 : 0.06);
    const open = roundTick(prevClose * (1 + gap));
    const close = roundTick(prevClose * (1 + ret));
    const hiBase = Math.max(open, close);
    const loBase = Math.min(open, close);
    const limUp = stock.us ? prevClose * 1.6 : stock.emerging ? prevClose * 1.5 : roundTick(prevClose * 1.099);
    const limDn = stock.us ? prevClose * 0.4 : stock.emerging ? prevClose * 0.5 : roundTick(prevClose * 0.901);
    const high = clamp(roundTick(hiBase * (1 + Math.abs(gauss(rng)) * stock.vol * 0.45)), hiBase, limUp);
    const low = clamp(roundTick(loBase * (1 - Math.abs(gauss(rng)) * stock.vol * 0.45)), limDn, loBase);
    const volume = Math.round((800 + rng() * 2400) * (1 + Math.abs(ret) * 14) * volMul);
    bars.push({ o: open, h: Math.max(high, hiBase), l: Math.min(low, loBase), c: close, v: volume });
    if (event) events[i] = event;
    price = close;
    if (price < 1) price = 1 + rng() * 2;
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
  const limitUp = prevClose * (stock.emerging ? 3 : 1.1), limitDown = prevClose * (stock.emerging ? 0.3 : 0.9);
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
    ret = clamp(ret, stock.emerging ? -0.08 : -0.035, stock.emerging ? 0.08 : 0.035);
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
    stats: { swingPlayed: 0, dayPlayed: 0, bestSwing: null, bestDay: null, bestFutures: null, futPlayed: 0, winStreak: 0, profit10: false, swing20: false, trades: 0, wins: 0, sCount: 0, aCount: 0, marginTrades: 0, shortTrades: 0, limitTrades: 0, dailyPlays: 0, dailyWins: 0, foresightUses: 0, lifesaveUsed: 0, totalProfit: 0, bestStreak: 0, bankrupt: 0, bigWin: 0, fullClose: 0 },
    run: { stage: 0, capital: 1000000, best: 1000000, bestStage: 0, finished: false },
    daily: { date: "", ret: null },
    records: [],
    lastVipDate: ""
  };
}
if (new URLSearchParams(location.search).get("clearsave") === "1") { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SESSION_KEY); sessionStorage.setItem("skipCloudPull", "1"); } catch (e) {} }
let save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return Object.assign(defaultSave(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return defaultSave();
}
function persist() {
  if (save) save.savedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  cloudSavePush();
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
  document.body.classList.toggle("playing", id === "tradeScreen");
  for (const s of ["createScreen", "lobbyScreen", "tradeScreen", "resultScreen", "mapScreen"]) {
    el(s).classList.toggle("hidden", s !== id);
  }
  window.scrollTo(0, 0);
}

/* ---------- 創角 ---------- */
let selectedAvatar = AVATARS[0];
function renderAvatars2() {
  const g = el("avatarGrid2"); if (!g) return;
  g.innerHTML = "";
  for (const av of AVATARS) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = avatarHtml(av);
    if (save && save.profile && av === save.profile.avatar) b.classList.add("selected");
    b.addEventListener("click", () => { save.profile.avatar = av; selectedAvatar = av; persist(); syncAccount(); renderLobby(); el("avatarModal").classList.add("hidden"); });
    g.appendChild(b);
  }
}
function renderAvatars() {
  const g = el("avatarGrid");
  g.innerHTML = "";
  if (typeof selectedAvatar === "string" && selectedAvatar.startsWith("data:image")) { const ub = document.createElement("button"); ub.type = "button"; ub.className = "avatar-opt selected"; ub.innerHTML = avatarHtml(selectedAvatar); g.appendChild(ub); }
  for (const a of AVATARS) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = avatarHtml(a);
    if (a === selectedAvatar) b.classList.add("selected");
    b.addEventListener("click", () => { selectedAvatar = a; renderAvatars(); });
    g.appendChild(b);
  }
}
async function createProfile() {
  const name = el("playerName").value.trim();
  if (!name) { el("createError").textContent = "請先輸入角色名稱。"; return; }
  el("createError").textContent = "檢查名字中…";
  let taken = (cloudRows || []).some(r => r.name === name && !(cloudUser && r.id === cloudUser.id));
  if (!taken) {
    try { const d = await api("/board"); if (Array.isArray(d) && d.some(r => r.name === name && !(cloudUser && r.id === cloudUser.id))) taken = true; } catch (e) {}
  }
  if (taken) { el("createError").textContent = "這個名字已經有人用了，換一個吧。"; return; }
  el("createError").textContent = "";
  save.profile = { name, avatar: selectedAvatar };
  persist();
  enterLobby();
  maybeShowTutorial();
}

/* ---------- 大廳 ---------- */
let lobbyMode = "swing";
const FUTURES = {
  big: { name: "大台", margin: 6000000, mult: 1200, fee: 60 },
  small: { name: "小台", margin: 1000000, mult: 200, fee: 20 },
  micro: { name: "微台", margin: 200000, mult: 40, fee: 10 }
};
let pendingFutType = "micro";
function futLocked() { return S && S.fut ? Math.abs(S.me.qty) * S.fut.margin : 0; }
function futMaxContracts() { if (!S || !S.fut) return 0; const eq = equityOf(S.me, curPrice()); const used = Math.abs(S.me.qty) * S.fut.margin; const per = S.fut.margin + S.fut.fee + curPrice() * S.fut.mult * 0.00002; return Math.max(0, Math.floor((eq - used) / per)); }
let lobbyStockId = "YUAN";
let lobbyCash = 1000000;
let pendingDaily = false;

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

const SESSION_KEY = "muji-session-v1";
function saveSessionSnap() {
  try {
    if (S && !S.finished) localStorage.setItem(SESSION_KEY, JSON.stringify({ mode: S.mode, stock: S.stock, seed: S.seed, seedLabel: S.seedLabel, blind: S.blind, bars: S.bars, events: S.events, prevClose: S.prevClose, idx: S.idx, startIdx: S.startIdx, total: S.total, startCash: S.startCash, isRun: S.isRun, isDaily: S.isDaily, fut: S.fut || null, me: S.me, markers: S.markers, log: S.log, foresightUntil: S.foresightUntil || 0 }));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
}
function restoreSessionSnap() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (!s || !s.bars || !s.me) return false;
    S = Object.assign({ opp: null, oppCfg: null, finished: false }, s);
    show("tradeScreen");
    el("eventBox").classList.add("hidden");
    el("tradeMsg").textContent = "已恢復上一場進度。";
    renderTrade();
    requestAnimationFrame(() => { if (S && !S.finished) drawChart(); });
    return true;
  } catch (e) { return false; }
}
let danmakuTimer = null;
function showDanmaku(text) {
  const d = el("danmaku"), t = el("danmakuText");
  if (!d || !t) return;
  t.textContent = "📢 " + text;
  d.classList.remove("hidden", "run");
  void d.offsetWidth;
  d.classList.add("run");
  clearTimeout(danmakuTimer);
  danmakuTimer = setTimeout(() => d.classList.add("hidden"), 10000);
}
function enterLobby() { settleLandIncome(); api("/top5-online", {}, true).catch(() => {}); 
  const _lm = el("lobbyMsg"); if (_lm) _lm.textContent = "";
  if (save && save.entitlements && save.entitlements.analysis) { save.entitlements.analysis = false; save.coins += 300; persist(); setTimeout(() => { const lm = el("lobbyMsg"); if (lm) lm.textContent = "進階分析包已下架，退還 300 韭菜幣。"; }, 300); }
  stopPlay();
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  show("lobbyScreen");
  ensureBackupCode();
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

/* ---------- 雲端帳號與真人排行榜（Supabase） ---------- */
const API = "https://leek-api.leekgame.workers.dev";
let sb = true, cloudUser = null, cloudRows = null, cloudToken = null;
try { const bc = JSON.parse(localStorage.getItem("muji-board-cache") || "null"); if (Array.isArray(bc) && bc.length) cloudRows = bc; } catch (e) {}
try { cloudToken = localStorage.getItem("leek-token"); const uid = localStorage.getItem("leek-uid"); if (cloudToken && uid) cloudUser = { id: uid }; } catch (e) {}
function cloudReady() { return true; }
async function api(path, body, auth, _retry) {
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers: Object.assign({ "Content-Type": "application/json" }, auth && cloudToken ? { Authorization: "Bearer " + cloudToken } : {}), body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    if (auth && !_retry && data && data.error === "unauthorized") {
      cloudToken = null; cloudUser = null;
      await cloudEnsureGuest();
      if (cloudToken) return api(path, body, auth, true);
    }
    throw new Error((data && data.error) || ("http " + r.status));
  }
  return data;
}
function setCloudAuth(token, uid) { cloudToken = token; cloudUser = { id: uid }; try { localStorage.setItem("leek-token", token); localStorage.setItem("leek-uid", uid); } catch (e) {} }
function updateOnlineBadge() { if (window.__totalPlayers == null) { try { const t = parseInt(localStorage.getItem("muji-total-players"), 10); if (t > 0) window.__totalPlayers = t; } catch (e) {} } const t2 = el("onlineTop"); if (t2) t2.textContent = "在線 " + (window.__onlineN == null ? "…" : window.__onlineN); const b = el("onlineBadge"); if (b) b.textContent = "👥 在線 " + (window.__onlineN == null ? "…" : window.__onlineN) + " / 總人數 " + (window.__totalPlayers == null ? "…" : window.__totalPlayers); }
let cloudInited = false;
function cloudInit() {
  if (cloudInited) return; cloudInited = true;
  const presenceKey = localStorage.getItem("muji-presence-key") || ("p" + Math.random().toString(36).slice(2)); localStorage.setItem("muji-presence-key", presenceKey);
  const pollAnn = async () => { if (document.hidden) return; try { const d = await api("/announcements/latest"); if (d && d.id) { if (window.__lastAnnId == null) window.__lastAnnId = d.id; else if (d.id > window.__lastAnnId) { window.__lastAnnId = d.id; showDanmaku(d.text); } } } catch (e) {} };
  pollAnn(); setInterval(pollAnn, 300000);
  const fetchTotal = async () => { if (document.hidden) return; try { const d = await api("/count"); if (d && d.count != null) { window.__totalPlayers = d.count; try { localStorage.setItem("muji-total-players", d.count); } catch (e) {} updateOnlineBadge(); } } catch (e) {} };
  fetchTotal(); setInterval(fetchTotal, 300000);
  const beat = async () => { if (document.hidden) return; try { await api("/presence", { key: presenceKey }); const d = await api("/online"); window.__onlineN = d.online; updateOnlineBadge(); } catch (e) {} };
  beat(); setInterval(beat, 180000);
  cloudEnsureGuest().then(() => { if (cloudUser) { cloudSync(); cloudSavePull(); } });
}
async function cloudEnsureGuest() {
  if (cloudUser && cloudToken) return;
  try {
    const code = save && save.backupCode ? save.backupCode : null;
    const d = await api("/auth/claim", code ? { code } : {});
    setCloudAuth(d.token, d.user_id);
  } catch (e) {
    try { const d = await api("/auth/claim", {}); setCloudAuth(d.token, d.user_id); } catch (e2) {}
  }
}
let cloudSaveTimer = null;
function cloudSavePush() {
  if (!cloudUser || !save) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(async () => {
    try { const slim = Object.assign({}, save); delete slim.market; await api("/sync", { save: slim, code: save.backupCode || null }, true); } catch (e) {}
  }, 1500);
}
async function cloudSavePull() {
  if (!cloudUser) return;
  try { if (sessionStorage.getItem("skipCloudPull") === "1") { sessionStorage.removeItem("skipCloudPull"); return; } } catch (e) {}
  try {
    const d = await api("/save", null, true);
    if (d && d.save && d.save.profile && (!save || !save.profile || (d.save.savedAt || 0) > (save.savedAt || 0))) {
      const keepMarket = save && save.market;
      save = d.save;
      if (!save.market && keepMarket) save.market = keepMarket;
      persist();
      if (!document.body.classList.contains("playing")) { show("lobbyScreen"); renderLobby(); syncFromServer(); api("/cut-events", {}, true).then(rows => { (rows || []).forEach(r => alert("🔪 你被 " + r.cutter + " 割韭菜了！資產 -25%")); }).catch(() => {}); }
    }
  } catch (e) {}
}
function genBackupCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 12; i++) { s += chars[Math.floor(Math.random() * chars.length)]; if (i === 3 || i === 7) s += "-"; }
  return s;
}
function ensureBackupCode() {
  if (!save) return;
  if (!save.backupCode) { save.backupCode = genBackupCode(); persist(); cloudSavePush(); }
}
async function restoreByCode() {
  const msg = el("restoreMsg") || el("backupMsg");
  const code = el("restoreCodeInput").value.trim().toUpperCase();
  if (!code) { msg.textContent = "請先輸入備用碼。"; return; }
  cloudInit();
  msg.textContent = "載入中…";
  try {
    const d = await api("/restore", { code });
    if (!d || !d.save || !d.save.profile) { msg.textContent = "找不到這個備用碼，請確認輸入正確。"; return; }
    const rb = el("restoreBackupBtn");
    if (rb.dataset.armed !== code) { rb.dataset.armed = code; rb.textContent = "確定載入「" + d.save.profile.name + "」（資產 " + fmtWan(d.save.run.capital) + "）？再點一次確認"; msg.textContent = "目前裝置的進度會被覆蓋，請再點一次按鈕確認。"; return; }
    rb.dataset.armed = ""; rb.textContent = "用備用碼載入帳號";
    const keepMarket = save && save.market;
    save = d.save;
    if (!save.market && keepMarket) save.market = keepMarket;
    save.backupCode = code;
    setCloudAuth(d.token, d.user_id);
    persist();
    cloudSync();
    cloudSavePush();
    el("backupModal").classList.add("hidden");
    enterLobby();
    const lm = el("lobbyMsg"); if (lm) { const m2 = "✅ 已載入帳號「" + save.profile.name + "」。"; lm.textContent = m2; setTimeout(() => { if (lm.textContent === m2) lm.textContent = ""; }, 3000); }
  } catch (e) { msg.textContent = "找不到這個備用碼，請確認輸入正確。"; }
}
async function cloudSync() {
  if (!cloudUser || !save || !save.profile) return;
  try {
    await api("/sync", { profile: { name: save.profile.name, avatar: save.profile.avatar, capital: Math.round(save.run.capital), best: Math.round(save.run.best), xp: save.xp, badge: achTitle(), best_swing: save.stats.bestSwing, best_day: save.stats.bestDay, best_futures: save.stats.bestFutures == null ? null : save.stats.bestFutures, best_us: save.stats.bestUs == null ? null : save.stats.bestUs, gold_frame: !!save.entitlements.goldframe && save.goldFrameOn !== false, plays: (save.stats.swingPlayed || 0) + (save.stats.dayPlayed || 0) + (save.stats.futPlayed || 0) + (save.stats.usPlayed || 0), win_rate: (save.stats.wins != null && ((save.stats.swingPlayed||0)+(save.stats.dayPlayed||0)+(save.stats.futPlayed||0)+(save.stats.usPlayed||0)) > 0 ? Math.round(save.stats.wins / ((save.stats.swingPlayed||0)+(save.stats.dayPlayed||0)+(save.stats.futPlayed||0)+(save.stats.usPlayed||0)) * 1000) / 10 : (save.records && save.records.length ? Math.round(save.records.filter(r => r.ret > 0).length / save.records.length * 1000) / 10 : null)) }, code: save.backupCode || null }, true);
  } catch (e) {}
  cloudFetchBoard();
}
setInterval(() => { if (document.hidden) return; const ls = el("lobbyScreen"); if (ls && !ls.classList.contains("hidden")) cloudFetchBoard(); }, 300000);
async function cloudFetchBoard() {
  try {
    const data = await api("/board");
    if (Array.isArray(data)) { cloudRows = data; window.__boardFailed = false; try { localStorage.setItem("muji-board-cache", JSON.stringify(data)); } catch (e) {} renderLeaderboard(); }
  } catch (e) { if (!cloudRows) { window.__boardFailed = true; renderLeaderboard(); } }
}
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
  cloudSync();
}
function rankFrame(i) { return i === 0 ? " rank-1" : i === 1 ? " rank-2" : i === 2 ? " rank-3" : ""; }
function rankMedal(i) { return i === 0 ? "👑 " : i === 1 ? "🥈 " : i === 2 ? "🥉 " : ""; }
function showProfile(r) {
  const lv = levelOf(r.xp || 0);
  const last = r.updated ? new Date(r.updated).toLocaleString("zh-TW", { timeZone: "Asia/Taipei", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
  el("profileBody").innerHTML =
    '<div class="profile-head">' + avatarHtml(r.avatar, r.goldFrame) + '<div><div class="profile-name">' + escapeHtml(r.name) + (r.me ? ' <span class="board-me">你</span>' : "") + '</div>' +
    (r.badge ? '<span class="board-badge">' + escapeHtml(r.badge) + '</span>' : "") +
    '<div class="muted small">Lv ' + lv + ' · 經驗 ' + (r.xp || 0) + '</div></div></div>' +
    '<div class="profile-grid">' +
    '<div><span>目前資產</span><strong>' + fmtWan(r.capital) + '</strong></div>' +
    '<div><span>歷史最高</span><strong>' + fmtWan(r.best || r.capital) + '</strong></div>' +
    '<div><span>波段最佳</span><strong>' + (r.bestSwing == null ? "—" : pct(r.bestSwing)) + '</strong></div>' +
    '<div><span>當沖最佳</span><strong>' + (r.bestDay == null ? "—" : pct(r.bestDay)) + '</strong></div>' +
     '<div><span>期貨最佳</span><strong>' + (r.bestFutures == null ? "—" : pct(r.bestFutures)) + '</strong></div>' +
    '<div><span>總場次</span><strong>' + (r.plays == null ? "—" : r.plays + " 場") + '</strong></div>' +
    '<div><span>勝率</span><strong>' + (r.winRate == null ? "—" : r.winRate + "%") + '</strong></div>' +
    '<div><span>最後上線</span><strong>' + last + '</strong></div>' +
    '</div>';
  el("profileModal").classList.remove("hidden");
}
function renderLeaderboard() {
  try { if (cloudRows && cloudRows.length) { const sorted = [...cloudRows].sort((x, y) => y.capital - x.capital); const myIdx = sorted.findIndex(r => r.id === cloudUser.id); if (myIdx >= 0) { let _ch=false; if (myIdx < 100 && !save.stats.top100) { save.stats.top100 = 1; _ch=true; } if (myIdx < 10 && !save.stats.top10) { save.stats.top10 = 1; _ch=true; } if (myIdx < 3 && !save.stats.top3) { save.stats.top3 = 1; _ch=true; } if (myIdx === 0 && !save.stats.top1) { save.stats.top1 = 1; _ch=true; } if (_ch) checkAchievements(); } } } catch (e) {}
  const note = document.querySelector(".board-note");
  if (note) note.textContent = cloudReady() ? "真人排行榜：所有玩家資產即時同步。" : "依個人資產排名；示範為電腦帳號，真人排名待後端上線。";
  if (cloudReady() && !cloudRows && !window.__boardFailed) { el("leaderboardList").innerHTML = '<div class="board-row"><span class="board-name">排行榜載入中…</span></div>'; return; }
  if (cloudRows && cloudRows.length) {
    const seenNames = new Map();
    for (const r of cloudRows) { const k = r.name; if (!seenNames.has(k) || (cloudUser && r.id === cloudUser.id)) seenNames.set(k, r); }
    const dedupRows = [...seenNames.values()];
    const rows = dedupRows.map(r => ({ name: r.name, avatar: r.avatar || "🐰", capital: (cloudUser && r.id === cloudUser.id && save && save.run) ? Math.round(save.run.capital) : r.capital, demo: false, me: cloudUser && r.id === cloudUser.id, guest: r.is_guest, badge: (cloudUser && r.id === cloudUser.id) ? achTitle() : (r.badge || ""), bestSwing: (cloudUser && r.id === cloudUser.id) ? save.stats.bestSwing : r.best_swing, bestDay: (cloudUser && r.id === cloudUser.id) ? save.stats.bestDay : r.best_day, bestFutures: (cloudUser && r.id === cloudUser.id) ? save.stats.bestFutures : r.best_futures, bestUs: (cloudUser && r.id === cloudUser.id) ? save.stats.bestUs : r.best_us, goldFrame: (cloudUser && r.id === cloudUser.id) ? (!!save.entitlements.goldframe && save.goldFrameOn !== false) : !!r.gold_frame, xp: (cloudUser && r.id === cloudUser.id) ? save.xp : (r.xp || 0), best: (cloudUser && r.id === cloudUser.id) ? save.run.best : (r.best || r.capital), updated: r.updated_at || null, plays: r.plays, winRate: r.win_rate }));
    const bm = window.__boardMode || "capital";
    const keyOf = r => bm === "swing" ? (r.bestSwing == null ? -Infinity : r.bestSwing) : bm === "day" ? (r.bestDay == null ? -Infinity : r.bestDay) : bm === "futures" ? (r.bestFutures == null ? -Infinity : r.bestFutures) : bm === "us" ? (r.bestUs == null ? -Infinity : r.bestUs) : r.capital;
    if (!rows.some(r => r.me) && save && save.profile) { const mine = rows.find(r => r.name === save.profile.name); if (mine) { mine.me = true; mine.xp = save.xp; mine.best = save.run.best; mine.capital = Math.round(save.run.capital); mine.bestSwing = save.stats.bestSwing; mine.bestDay = save.stats.bestDay; mine.bestFutures = save.stats.bestFutures; mine.bestUs = save.stats.bestUs; mine.goldFrame = !!save.entitlements.goldframe && save.goldFrameOn !== false; mine.plays = (save.stats.swingPlayed || 0) + (save.stats.dayPlayed || 0) + (save.stats.futPlayed || 0); mine.winRate = (save.stats.wins != null && ((save.stats.swingPlayed||0)+(save.stats.dayPlayed||0)+(save.stats.futPlayed||0)+(save.stats.usPlayed||0)) > 0 ? Math.round(save.stats.wins / ((save.stats.swingPlayed||0)+(save.stats.dayPlayed||0)+(save.stats.futPlayed||0)+(save.stats.usPlayed||0)) * 1000) / 10 : (save.records && save.records.length ? Math.round(save.records.filter(r => r.ret > 0).length / save.records.length * 1000) / 10 : null)); } }
    rows.sort((a, b) => keyOf(b) - keyOf(a));
    const meIdx = rows.findIndex(r => r.me);
    let shown = rows.slice(0, 100);
    window.__boardRows = rows;
    el("leaderboardList").innerHTML = shown.map(r => { const i = rows.indexOf(r); return (
      '<div class="board-row' + (r.me ? " me" : "") + rankFrame(i) + '">' +
      '<span class="board-rank">' + (i + 1) + '</span>' +
      '<span class="board-name board-click" data-idx="' + i + '">' + rankMedal(i) + avatarHtml(r.avatar, r.goldFrame) + '<span class="name-frame' + (r.goldFrame ? " gold-frame" : "") + '">' + (r.goldFrame ? "🐉" : "") + escapeHtml(r.name) + '</span>' + ' ' + tierBadge(r.capital, i) + (r.badge ? ' <span class="board-badge">' + escapeHtml(r.badge) + '</span>' : "") + (r.me ? ' <span class="board-me">你</span>' : "") + '</span>' +
      '<span class="board-cap">' + (bm === "capital" ? fmtWan(r.capital) : (keyOf(r) === -Infinity ? "—" : pct(keyOf(r)))) + '</span></div>'); }).join("");
    return;
  }
  const acc = loadAccounts();
  const rows = Object.keys(acc).map(name => ({ name, avatar: acc[name].avatar, capital: acc[name].capital, stage: acc[name].stage, demo: false, me: save && save.profile && name === save.profile.name }));
  for (const d of DEMO_ACCOUNTS) {
    if (!acc[d.name]) rows.push({ name: d.name, avatar: d.avatar, capital: d.capital, stage: d.stage, demo: true, me: false });
  }
  rows.sort((a, b) => b.capital - a.capital);
  const meIdx = rows.findIndex(r => r.me);
  let shown = rows;
  el("leaderboardList").innerHTML = shown.map(r => { const i = rows.indexOf(r); return (
    '<div class="board-row' + (r.me ? " me" : "") + rankFrame(i) + '">' +
    '<span class="board-rank">' + (i + 1) + '</span>' +
    '<span class="board-name board-click" data-idx="' + i + '">' + rankMedal(i) + '<span class="name-frame">' + avatarHtml(r.avatar, r.goldFrame) + " " + (r.goldFrame ? "🐉" : "") + escapeHtml(r.name) + '</span>' + (r.me ? ' <span class="board-me">你</span>' : "") + (r.demo ? ' <span class="board-demo">示範</span>' : "") + '</span>' +
    '<span class="board-cap">' + fmtWan(r.capital) + '</span></div>'); }).join("");
}

const TUTORIAL_STEPS = [
  { title: "歡迎來到韭菜的逆襲", text: "你有 100 萬虛擬資金。點「波段場」或「當沖場」就會隨機拿到一檔台股，目標是靠看 K 線低買高賣，把資產滾大。" },
  { title: "看 K 線做決定", text: "紅色蠟燭是上漲、綠色是下跌，下方有成交量與 MACD。趨勢向上時買進、轉弱時賣出；也可以放空賺下跌的錢。" },
  { title: "下單與推進", text: "選好股數按「買進」或「放空」，再按播放或下一根推進行情。融資可以放大部位，但維持率太低會被強制平倉，小心使用。" },
  { title: "結算與排行榜", text: "按「結算本關」結束這一場，資產會滾存到下一場並同步到真人排行榜。完成任務可以賺韭菜幣，去商店換道具。祝你股海順風！" }
];
let tutorialIdx = 0;
function showTutorialStep() {
  const st = TUTORIAL_STEPS[tutorialIdx];
  el("tutorialStep").textContent = "新手教學 " + (tutorialIdx + 1) + " / " + TUTORIAL_STEPS.length;
  el("tutorialTitle").textContent = st.title;
  el("tutorialText").textContent = st.text;
  el("tutorialNextBtn").textContent = tutorialIdx === TUTORIAL_STEPS.length - 1 ? "開始遊玩" : "下一步";
}
function maybeShowTutorial() {
  if (!save || !save.profile || save.tutorialDone || !el("tutorialModal")) return;
  tutorialIdx = 0;
  showTutorialStep();
  el("tutorialModal").classList.remove("hidden");
}
function finishTutorial() {
  save.tutorialDone = true;
  persist();
  el("tutorialModal").classList.add("hidden");
}

async function syncFromServer() {
  try { if (!cloudToken) return; const r = await api("/save", null, true);
    if (r && r.save && r.save.run) { if (r.save.run.capital >= save.run.capital) r.save.run.capital = save.run.capital; save.run.capital = r.save.run.capital; if (r.save.entitlements) { const localCut = save.entitlements.cutticket || 0; save.entitlements = r.save.entitlements; save.entitlements.cutticket = Math.max(localCut, r.save.entitlements.cutticket || 0); } if (r.save.coins != null) save.coins = r.save.coins; persist(); renderLobby(); }
  } catch (e) {}
}
function renderLobby() {
  ensureMarket();
  const p = save.profile;
  setAvatarEl(el("playerAvatar"), p.avatar);
  { const pa = el("playerAvatar"); if (!pa.parentElement.classList.contains("avatar-wrap")) { const w = document.createElement("span"); w.className = "avatar-wrap lobby-avatar-wrap"; pa.parentElement.insertBefore(w, pa); w.appendChild(pa); } let fr = pa.parentElement.querySelector(".dragon-frame"); if (save.entitlements.goldframe && save.goldFrameOn !== false && !fr) { fr = document.createElement("img"); fr.className = "dragon-frame"; fr.src = DRAGON_FRAME; pa.parentElement.appendChild(fr); } if (fr) fr.style.display = (save.entitlements.goldframe && save.goldFrameOn !== false) ? "" : "none"; }
  const tb = el("titleBadge"); if (tb) { const t = achTitle(); tb.textContent = t; tb.classList.toggle("hidden", !t); }
  el("playerNameLabel").textContent = p.name;
  el("playerTier").textContent = tierOf(save.xp).name + " · Lv " + levelOf(save.xp) + " · 經驗 " + save.xp;
  { const lv = levelOf(save.xp); const cur = (lv - 1) * (lv - 1) * 60, nxt = lv * lv * 60; const pctv = Math.max(0, Math.min(100, Math.round((save.xp - cur) / (nxt - cur) * 100))); const f = el("xpFill"); if (f) f.style.width = pctv + "%"; const p = el("xpPct"); if (p) p.textContent = pctv + "%"; }
  el("vipBadge").classList.toggle("hidden", !isVip());
  syncAccount();
  renderLeaderboard();
  const run = save.run;
  const totalPlays = (save.stats.swingPlayed || 0) + (save.stats.dayPlayed || 0) + (save.stats.futPlayed || 0) + (save.stats.usPlayed || 0);
  const winRate = totalPlays ? Math.min(100, Math.round((save.stats.wins || 0) / totalPlays * 100)) : 0;
  el("runInfo").innerHTML = run.finished
    ? '<span class="ri-main">已破產（最高 ' + fmt(run.best) + '），點「重置資產」回到 100 萬。</span>'
    : '<span class="ri-main">個人資產 <strong>' + fmtWan(run.capital) + '</strong> · 最高 ' + fmtWan(run.best) + '</span>'
      + '<span class="ri-grid">'
      + '<span class="ri-stat"><em>個人資產</em><b>' + fmtWan(run.capital) + (run.capital < 1000000 ? ' <button id="assetResetBtn" type="button" style="font-size:11px;padding:1px 6px;border-radius:6px">資產重置</button>' : '') + '</b></span>'
      + '<span class="ri-stat"><em>歷史最高</em><b>' + fmtWan(run.best) + '</b></span>'
      + '<span class="ri-stat"><em>總場次</em><b>' + totalPlays + '</b></span>'
      + '<span class="ri-stat"><em>勝率</em><b>' + winRate + '%</b></span>'
      + '<span class="ri-stat"><em>波段最佳</em><b>' + (save.stats.bestSwing == null || isNaN(save.stats.bestSwing) ? "-" : pct(save.stats.bestSwing)) + '</b></span>'
      + '<span class="ri-stat"><em>當沖最佳</em><b>' + (save.stats.bestDay == null || isNaN(save.stats.bestDay) ? "-" : pct(save.stats.bestDay)) + '</b></span>'
      + '<span class="ri-stat"><em>期貨最佳</em><b>' + (save.stats.bestFutures == null ? "-" : pct(save.stats.bestFutures)) + '</b></span>'
      + '<span class="ri-stat"><em>美股最佳</em><b>' + (save.stats.bestUs == null ? "-" : pct(save.stats.bestUs)) + '</b></span>'
      + '<span class="ri-stat"><em>韭菜幣</em><b>' + save.coins + '</b></span>'
      + '</span>';
  const ds = dailySetup();
  const _di=el("dailyInfo"); if(_di) _di.innerHTML = "今日題目：" + ds.key + " · 盲測波段（股票結算揭曉）" +
    (save.daily.date === ds.key && save.daily.ret !== null
      ? " · 今日已記錄成績 <strong class=\"" + (save.daily.ret >= 0 ? "up" : "down") + "\">" + pct(save.daily.ret) + "</strong>，可重玩練習"
      : " · 今日尚未挑戰");


  el("modeSwingBtn").classList.toggle("active", lobbyMode === "swing");
  el("modeDayBtn").classList.toggle("active", lobbyMode === "day");
  renderMissions();
  const arb = el("assetResetBtn"); if (arb) arb.addEventListener("click", () => { if (confirm("你確定要重置資產嗎？重置後資產回到 100 萬。") && confirm("再次確認：真的要重置嗎？此動作無法復原。")) { save.run.capital = 1000000; persist(); cloudSync(); renderLobby(); } });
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
  const box = el("missionList"); if (!box) return;
  box.innerHTML = "";
  for (const m of MISSIONS) {
    const row = document.createElement("div");
    row.className = "mission-row";
    const claimed = save.missionsClaimed[m.id];
    const done = missionDone(m.id);
    row.innerHTML = "<span class=\"m-icon\">" + (claimed ? "✅" : done ? "🎁" : "🔲") + "</span><span class=\"m-text\">" + m.text + "</span><span class=\"m-reward\">+" + m.reward + " 幣</span>";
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

const MARGIN_RATIO = 0.6; function marginRatio(){ return (typeof S!=="undefined" && S && (S.mode==="crypto"||S.mode==="fx") && S.lev>1) ? 1-1/S.lev : MARGIN_RATIO; }      // 融資成數 60%（自備 40%）
const MARGIN_RATE_DAILY = 0.065 / 360; // 融資年息約 6.5%
const SHORT_MARGIN_RATIO = 0.9; function shortMarginRatio(){ return (typeof S!=="undefined" && S && (S.mode==="crypto"||S.mode==="fx") && S.lev>1) ? 1/S.lev : SHORT_MARGIN_RATIO; } // 融券保證金 90%
const BORROW_FEE_DAILY = 0.0003; // 波段融券借券費（每日）
const BORROW_FEE_DAY = 0.001;    // 當沖融券借券費（每場）
const MAINT_CALL = 130;
const MAINT_FORCE = 120;

function newAccount(cash) {
  return {
    cash, qty: 0, avgCost: 0, realized: 0, trades: 0, wins: 0, closedTrades: 0,
    loan: 0, shortMargin: 0, shortProceeds: 0, interestPaid: 0, feesPaid: 0,
    equityCurve: [cash], peak: cash, maxDD: 0
  };
}
function equityOf(acc, price) {
  if (S && S.mode === "futures" && S.fut) return acc.cash + acc.qty * (price - acc.avgCost) * S.fut.mult;
  return acc.cash + acc.qty * price - acc.loan + acc.shortMargin + acc.shortProceeds;
}
function maintenanceOf(acc, price) {
  if (S && S.mode === "futures" && S.fut) {
    const locked = Math.abs(acc.qty) * S.fut.margin;
    return locked > 0 ? equityOf(acc, price) / locked * 100 : Infinity;
  }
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
  const pickT = el("pickStockToggle"), pickI = el("pickStockInput");
  let picked = false;
  if (pickT && pickT.checked && pickI && pickI.value.trim()) {
    const q = pickI.value.trim();
    const found = list.find(s => String(s.id) === q || s.name === q || (s.id + " " + s.name) === q || q.startsWith(String(s.id)));
    if (found) { stock = found; picked = true; }
  }
  if (!picked && list.length > 1 && stock.id === save.lastStockId) stock = list[(list.indexOf(stock) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];
  save.lastStockId = stock.id;
  persist();
  lobbyStockId = stock.id;
  const seedText = "";
  let seed = seedText ? hashSeed(seedText + stock.id + lobbyMode) : (Date.now() % 2147483647);
  let blind = false;
  let sessionCash = lobbyCash;
  const isDaily = pendingDaily || pendingChallenge;
  const isChallenge = pendingChallenge;
  pendingDaily = false; pendingChallenge = false;
  if (isChallenge) {
    blind = false; lobbyMode = "swing"; sessionCash = 10000000;
  } else if (isDaily) {
    const ds = dailySetup();
    stock = ds.stock;
    if (stock && stock.emerging === undefined) stock.emerging = TW_EMERGING.has(stock.id);
    seed = ds.seed;
    blind = true;
    lobbyMode = "swing";
    sessionCash = 1000000;
  } else {
    if (save.run.finished) {
      save.run.capital = 1000000; save.run.finished = false; persist();
      return;
    }
    sessionCash = save.run.capital;
  }
  let bars, startIdx, events = {}, prevClose = null;
  let fut = null;
  if (lobbyMode === "futures") {
    fut = Object.assign({ type: pendingFutType }, FUTURES[pendingFutType]);
    stock = { id: "TXF", name: "台指期", sector: "期貨", base: 21000 + Math.random() * 5000, vol: 0.02, drift: 0, bullBias: 0.5, pattern: Math.floor(Math.random() * PATTERNS.length) };
    const g = genSwingBars(stock, seed);
    bars = g.bars; events = g.events; startIdx = g.startIdx; prevClose = bars[startIdx - 1].c;
  } else if (lobbyMode === "fx") {
    const c = pendingFx || FX_LIST[0];
    stock = { id: c.id, name: c.name, sector: "外匯", base: c.base * 33, vol: 0.008, drift: 0, bullBias: 0.5, pattern: Math.floor(Math.random() * PATTERNS.length) };
    const g = genSwingBars(stock, seed); bars = g.bars; events = g.events; startIdx = g.startIdx; prevClose = bars[startIdx - 1].c;
  } else if (lobbyMode === "crypto") {
    const c = pendingCrypto || CRYPTO_LIST[0];
    stock = { id: c.id, name: c.name, sector: "虛擬幣", base: c.base * 33, vol: 0.05, drift: 0, bullBias: 0.5, crypto: true, pattern: Math.floor(Math.random() * PATTERNS.length) };
    const g = genSwingBars(stock, seed); bars = g.bars; events = g.events; startIdx = g.startIdx; prevClose = bars[startIdx - 1].c;
  } else if (lobbyMode === "etf") {
    const e = pendingEtf || ETF_LIST[0];
    stock = { id: e.id, name: e.name, sector: "ETF", base: e.base, vol: 0.014, drift: 0, bullBias: 0.52, pattern: Math.floor(Math.random() * PATTERNS.length) };
    const g = genSwingBars(stock, seed); bars = g.bars; events = g.events; startIdx = g.startIdx; prevClose = bars[startIdx - 1].c;
  } else if (lobbyMode === "us") {
    stock = usStockObj(pendingUsStock || US_STOCKS[Math.floor(Math.random() * US_STOCKS.length)]);
    const g = genSwingBars(stock, seed);
    bars = g.bars; events = g.events; startIdx = g.startIdx;
    prevClose = bars[startIdx - 1].c;
  } else if (lobbyMode === "swing") {
    const g = genSwingBars(stock, seed);
    bars = g.bars; events = g.events; startIdx = g.startIdx;
    prevClose = bars[startIdx - 1].c;
  } else {
    const g = genDayBars(stock, seed);
    bars = g.bars; prevClose = g.prevClose; startIdx = 0;
  }
  S = {
    mode: lobbyMode,
    fut,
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
    isDaily, isChallenge,
    me: newAccount(sessionCash),
    opp: null,
    oppCfg: null,
    markers: [],
    log: [],
    finished: false,
  };
  show("tradeScreen");
  el("eventBox").textContent = "";
  el("eventBox").classList.add("hidden");
  el("tradeMsg").textContent = "";
  logLine("開場：" + (blind ? "盲測股票" : stock.name) + "，" + (S.mode === "swing" ? "波段場 6 個月日K" : S.mode === "us" ? "美股場 6 個月日K" : S.mode === "futures" ? "期貨場 " + S.fut.name + " 5 分K" : "當沖場 5 分K"));
  renderTrade();
  requestAnimationFrame(() => { if (S && !S.finished) drawChart(); });
}

function curBar() { return S.bars[S.idx]; }
function curPrice() { return curBar().c; }
function visibleBars() {
  if (!S.view) return S.bars.slice(0, S.idx + 1);
  const end = Math.min(S.idx + 1, S.view.start + S.view.count);
  return S.bars.slice(S.view.start, end);
}
function viewRange() {
  const total = S.idx + 1;
  if (!S.view) return { start: 0, count: total };
  return { start: Math.max(0, Math.min(S.view.start, total - 1)), count: Math.max(10, Math.min(S.view.count, total)) };
}
function setView(start, count) {
  const total = S.idx + 1;
  count = Math.max(10, Math.min(count, total));
  start = Math.max(0, Math.min(start, total - count));
  S.view = (count >= total && start === 0) ? null : { start, count };
  drawChart();
}
function followView() {
  if (!S || !S.view) return;
  if (S.view.start + S.view.count >= S.idx) S.view.start = Math.max(0, S.idx + 1 - S.view.count);
}
function zoomView(factor, centerFrac) {
  if (!S) return;
  const total = S.idx + 1;
  const cur = viewRange();
  const newCount = Math.round(cur.count * factor);
  const center = cur.start + cur.count * (centerFrac == null ? 1 : centerFrac);
  setView(Math.round(center - newCount * (centerFrac == null ? 1 : centerFrac)), newCount);
}

function logLine(text) {
  S.log.unshift(text);
}

/* 成交：side = buy/marginBuy/sell/short（融券）/cover；qty 正數 */
function execute(acc, side, qty, price, isMe) {
  qty = Math.floor(qty);
  if (qty <= 0) return { ok: false, msg: "股數要大於 0。" };
  const amount = qty * price;
  const fee = tradeFee(amount);
  acc.feesPaid = (acc.feesPaid || 0) + fee;
  if (side === "buy") {
    if (acc.qty < 0) return { ok: false, msg: "你有融券空單，請先回補。" };
    if (amount + fee > acc.cash) return { ok: false, msg: "現金不足，最多可買 " + maxBuyQty(acc, price) + " 股（或改用融資買進）。" };
    acc.avgCost = acc.qty > 0 ? (acc.avgCost * acc.qty + amount) / (acc.qty + qty) : price;
    acc.qty += qty;
    acc.cash -= amount + fee;
  } else if (side === "marginBuy") {
    if (acc.qty < 0) return { ok: false, msg: "你有融券空單，請先回補。" };
    const selfPay = amount * (1 - marginRatio()) + fee;
    if (selfPay > acc.cash) return { ok: false, msg: "自備款不足，融資最多可買 " + maxMarginQty(acc, price) + " 股。" };
    acc.avgCost = acc.qty > 0 ? (acc.avgCost * acc.qty + amount) / (acc.qty + qty) : price;
    acc.qty += qty;
    acc.cash -= selfPay;
    acc.loan += amount * marginRatio();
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
    const marginNeed = amount * shortMarginRatio();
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
  let q = Math.floor(acc.cash / (price * (1 + feeRate())));
  while (q > 0 && q * price + tradeFee(q * price) > acc.cash) q = Math.floor(q * (acc.cash / (q * price + tradeFee(q * price))) * (1 - 1e-9));
  return Math.max(0, q);
}
function maxMarginQty(acc, price) {
  let q = Math.floor(acc.cash / (price * ((1 - marginRatio()) + feeRate())));
  while (q > 0 && q * price * (1 - marginRatio()) + tradeFee(q * price) > acc.cash) q = Math.floor(q * (acc.cash / (q * price * (1 - marginRatio()) + tradeFee(q * price))) * (1 - 1e-9));
  return Math.max(0, q);
}
function maxShortQty(acc, price) {
  const per = price * (shortMarginRatio() + feeRate() + (S.mode === "day" ? 0.0015 + BORROW_FEE_DAY : 0.003));
  let q = Math.floor(acc.cash / per);
  while (q > 0) {
    const amt = q * price;
    const need = amt * shortMarginRatio() + tradeFee(amt) + sellTax(amt, S.mode) + (S.mode === "day" ? amt * BORROW_FEE_DAY : 0);
    if (need <= acc.cash) break;
    q = Math.floor(q * (acc.cash / need) * (1 - 1e-9));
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
  if (S && S.mode === "futures" && S.fut) {
    if (acc.qty === 0) return { ok: false, msg: "目前沒有持倉。" };
    return executeFut(-Math.sign(acc.qty), Math.abs(acc.qty), price);
  }
  if (acc.qty > 0) return execute(acc, "sell", acc.qty, price, isMe);
  if (acc.qty < 0) return execute(acc, "cover", -acc.qty, price, isMe);
  return { ok: false, msg: "目前沒有持倉。" };
}

function limitState() {
  if (!S) return null;
  if (S.stock && (S.stock.emerging || S.stock.us)) return null;
  const price = curPrice();
  const ref = S.mode === "day" ? S.prevClose : (S.idx > 0 ? S.bars[S.idx - 1].c : S.bars[0].o);
  if (!ref) return null;
  const chg = price / ref - 1;
  if (chg >= 0.0985) return "up";
  if (chg <= -0.0985) return "down";
  return null;
}

/* ---------- 音效（合成 WAV 經 Audio 播放，iOS 相容） ---------- */
function makeWav(notes) {
  const sr = 22050;
  let total = 0;
  for (const n of notes) total = Math.max(total, n.t + n.d);
  const len = Math.ceil(sr * total);
  const buf = new Int16Array(len);
  for (const n of notes) {
    const start = Math.floor(n.t * sr), cnt = Math.floor(n.d * sr);
    for (let i = 0; i < cnt && start + i < len; i++) {
      const tt = i / sr;
      let s;
      if (n.type === "bell") s = Math.sin(2 * Math.PI * n.f * tt) + 0.45 * Math.sin(2 * Math.PI * n.f * 2.76 * tt) * Math.exp(-6 * tt / n.d) + 0.2 * Math.sin(2 * Math.PI * n.f * 5.4 * tt) * Math.exp(-10 * tt / n.d);
      else if (n.type === "square") s = Math.sign(Math.sin(2 * Math.PI * n.f * tt)) * 0.6;
      else if (n.type === "saw") s = 2 * ((n.f * tt) % 1) - 1;
      else s = Math.sin(2 * Math.PI * n.f * tt);
      const env = Math.min(1, i / (sr * 0.008)) * Math.exp(-3 * tt / n.d);
      buf[start + i] += Math.max(-1, Math.min(1, s * env * (n.v || 0.5) * 2.2)) * 32767;
    }
  }
  const bytes = new Uint8Array(44 + len * 2);
  const dv = new DataView(bytes.buffer);
  const wstr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  wstr(0, "RIFF"); dv.setUint32(4, 36 + len * 2, true); wstr(8, "WAVE"); wstr(12, "fmt ");
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  wstr(36, "data"); dv.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) dv.setInt16(44 + i * 2, buf[i], true);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return "data:audio/wav;base64," + btoa(bin);
}
const SOUNDS = {
  buy: makeWav([{ f: 1568, t: 0, d: 0.35, type: "bell", v: 0.55 }]),
  sell: makeWav([{ f: 1175, t: 0, d: 0.35, type: "bell", v: 0.55 }]),
  error: makeWav([{ f: 220, t: 0, d: 0.18, type: "saw", v: 0.4 }]),
  tick: makeWav([{ f: 880, t: 0, d: 0.05, v: 0.25 }]),
  win: makeWav([{ f: 1046, t: 0, d: 0.12, v: 0.5 }, { f: 1318, t: 0.1, d: 0.12, v: 0.5 }, { f: 1568, t: 0.2, d: 0.22, v: 0.5 }]),
  lose: makeWav([{ f: 392, t: 0, d: 0.16, v: 0.45 }, { f: 330, t: 0.14, d: 0.24, v: 0.45 }]),
  click: makeWav([{ f: 660, t: 0, d: 0.06, v: 0.35 }])
};
function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
function flashEl(id, cls) { const e = el(id); if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
function playSound(kind) {
  if (save.soundOn === false) return;
  const src = SOUNDS[kind]; if (!src) return;
  try { const au = new Audio(src); au.volume = 1; au.play().catch(() => {}); } catch (e) {}
}
function executeFut(dir, contracts, price) {
  const F = S.fut, acc = S.me;
  contracts = Math.floor(contracts);
  if (!(contracts > 0)) return { ok: false, msg: "請輸入口數（至少 1 口）。" };
  const fee = F.fee * contracts + price * F.mult * contracts * 0.00002;
  let remain = contracts, realized = 0;
  if (acc.qty !== 0 && Math.sign(acc.qty) !== dir) {
    const closeN = Math.min(remain, Math.abs(acc.qty));
    realized = (price - acc.avgCost) * F.mult * closeN * Math.sign(acc.qty);
    acc.cash += realized;
    acc.qty += dir * closeN;
    remain -= closeN;
    if (acc.qty === 0) acc.avgCost = 0;
  }
  if (remain > 0) {
    const newQty = acc.qty + dir * remain;
    const eq = equityOf(acc, price) - fee;
    if (Math.abs(newQty) * F.margin > eq) return { ok: false, msg: "保證金不足：每口需 " + fmtWan(F.margin) + "，目前權益 " + fmtWan(eq) + "。" };
    acc.avgCost = acc.qty === 0 ? price : (acc.avgCost * Math.abs(acc.qty) + price * remain) / Math.abs(newQty);
    acc.qty = newQty;
  }
  acc.cash -= fee;
  acc.feesPaid += fee;
  acc.trades++;
  return { ok: true, qty: contracts, realized };
}
function futTrade(side) {
  const price = curPrice();
  const dir = side === "buy" ? 1 : -1;
  let n = parseInt(el("qtyInput").value, 10) || 0;
  const cap = futMaxContracts();
  let adjNote = "";
  if (n > cap && cap > 0) { n = cap; adjNote = "（已自動調整為保證金可下上限 " + n + " 口）"; }
  const r = executeFut(dir, n, price);
  if (r.ok) { showTradeToast(dir > 0 ? "買進" : "賣出", r.qty + " 口", price); el("tradeMsg").textContent = adjNote; } else el("tradeMsg").textContent = r.msg;
  if (!r.ok) { playSound("error"); return; }
  playSound(dir > 0 ? "buy" : "sell"); buzz(12); S._flashSide = dir > 0 ? "buy" : "sell";
  logLine(progressLabel() + " " + (dir > 0 ? "做多" : "做空") + " " + r.qty + " 口 @ " + fmtPrice(price));
  if (S.me.qty !== 0) el("qtyInput").value = Math.abs(S.me.qty);
  save.stats.trades = (save.stats.trades || 0) + 1;
  checkMaintenance(S.me, true);
  renderTrade();
}
function qtyUnit() { return (S && (S.mode === "swing" || S.mode === "day")) ? 1000 : 1; }
function readQty() { return (parseInt(el("qtyInput").value, 10) || 0) * qtyUnit(); }
function setQtyDisplay(shares) { el("qtyInput").value = Math.max(1, Math.round(shares / qtyUnit())); }
function fmtQty(shares) { if (qtyUnit() !== 1000) return shares.toLocaleString() + " 股"; const lots = Math.floor(shares / 1000), odd = shares % 1000; return lots > 0 ? lots.toLocaleString() + " 張" + (odd ? " " + odd + " 股" : "") : odd + " 股"; }
function myTrade(side) {
  if (!S || S.finished) return;
  if (S.mode === "futures") { futTrade(side === "cover" ? "buy" : side === "short" ? "sell" : side); return; }
  const ls = limitState();
  if (ls === "up" && (side === "buy" || side === "marginBuy" || side === "cover")) { el("tradeMsg").textContent = "🔒 漲停鎖死：買單排隊中無法成交（賣出可成交）。"; playSound("error"); return; }
  if (ls === "down" && (side === "sell" || side === "short")) { el("tradeMsg").textContent = "🔒 跌停鎖死：賣單排隊中無法成交（買進可成交）。"; playSound("error"); return; }
  let qty = readQty();
  let adjNote = "";
  const cap = side === "buy" ? maxBuyQty(S.me, curPrice()) : side === "marginBuy" ? maxMarginQty(S.me, curPrice()) : side === "short" ? maxShortQty(S.me, curPrice()) : null;
  if (cap !== null && qty > cap && cap > 0) {
    qty = cap >= 1000 ? Math.floor(cap / 1000) * 1000 : cap;
    adjNote = "（已自動調整為可" + (side === "short" ? "放空" : "買") + "上限 " + fmtQty(qty) + "）";
  }
  let r = execute(S.me, side, qty, curPrice(), true);
  if (!r.ok && cap !== null && cap > 0 && qty > cap) { qty = cap; r = execute(S.me, side, qty, curPrice(), true); if (r.ok) adjNote = "（已自動調整為可" + (side === "short" ? "放空" : "買") + "上限 " + fmtQty(qty) + "）"; }
  if (r.ok) { showTradeToast(sideLabel(side), fmtQty(r.qty), curPrice()); el("tradeMsg").textContent = adjNote; } else el("tradeMsg").textContent = r.msg;
  if (!r.ok) playSound("error");
  if (r.ok) {
    playSound((side === "buy" || side === "marginBuy" || side === "cover") ? "buy" : "sell");
    buzz(12);
    S._flashSide = side;
    logLine(progressLabel() + " " + sideLabel(side) + " " + fmtQty(r.qty) + " @ " + fmtPrice(curPrice()));
    checkMaintenance(S.me, true);
    // 成交後股數欄自動跳到目前倉位股數，方便直接平倉/減碼
    if (S.me.qty !== 0) setQtyDisplay(Math.abs(S.me.qty));
    save.stats.trades = (save.stats.trades || 0) + 1;
    if (side === "marginBuy") save.stats.marginTrades = (save.stats.marginTrades || 0) + 1;
    if (side === "short") save.stats.shortTrades = (save.stats.shortTrades || 0) + 1;
    if (limitState()) save.stats.limitTrades = (save.stats.limitTrades || 0) + 1;
    if (S.stock.id === "2330" || S.stock.id === 2330) save.stats.tsmcTrades = (save.stats.tsmcTrades || 0) + 1;
    if (curPrice() >= 1000) save.stats.highPriceTrades = (save.stats.highPriceTrades || 0) + 1;
    if (S.stock.sector && (S.stock.sector.includes("半導體") || S.stock.sector.includes("電子"))) save.stats.techTrades = (save.stats.techTrades || 0) + 1;
    if (S.stock.sector && S.stock.sector.includes("金融")) save.stats.finTrades = (save.stats.finTrades || 0) + 1;
    if (S.stock.sector && S.stock.sector.includes("航運")) save.stats.shipTrades = (save.stats.shipTrades || 0) + 1;
  }
  renderTrade();
}
function sideLabel(side) {
  return { buy: "現股買進", marginBuy: "融資買進", sell: "賣出", short: "融券賣出", cover: "融券回補" }[side];
}
function progressLabel() {
  if (S.mode === "swing" || S.mode === "us") return "第 " + (S.idx - S.startIdx + 1) + " 日";
  return barTimeLabel(S.idx);
}

/* ---------- AI 對手 ---------- */
function maOf(bars, n, endIdx) {
  if (endIdx < n - 1) return null;
  let s = 0;
  for (let i = endIdx - n + 1; i <= endIdx; i++) s += bars[i].c;
  return s / n;
}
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
  if (S && S.mode === "futures") {
    if (S && (S.mode === "crypto" || S.mode === "fx") && S.lev > 1 && acc.qty !== 0 && acc.avgCost) {
    const liq = acc.qty > 0 ? acc.avgCost * (1 - 1 / S.lev) : acc.avgCost * (1 + 1 / S.lev);
    if ((acc.qty > 0 && price <= liq) || (acc.qty < 0 && price >= liq)) {
      const cashBefore = acc.cash; flatAll(acc, price, isMe); acc.cash = Math.max(0, Math.min(acc.cash, cashBefore)); acc.loan = 0;
      if (isMe) showEvent("💥 爆倉！價格觸及強制平倉價，部位已平倉，自備款全數賠掉。");
      return;
    }
    return;
  }
  if (m === Infinity) return;
    if (m < 25 || equityOf(acc, price) <= 0) {
      flatAll(acc, price, isMe);
      logLine(progressLabel() + " ⚠ 權益低於保證金 25%，強制平倉（斷頭）。");
      if (isMe) showEvent("⚠ 保證金不足：權益低於保證金 25%，已強制平倉。");
    } else if (m < 50 && isMe) {
      showEvent("⚠ 追繳警告：權益僅剩保證金的 " + m.toFixed(1) + "%，跌破 25% 將強制平倉。");
    }
    return;
  }
  if (S && (S.mode === "crypto" || S.mode === "fx") && S.lev > 1 && acc.qty !== 0 && acc.avgCost) {
    const liq = acc.qty > 0 ? acc.avgCost * (1 - 1 / S.lev) : acc.avgCost * (1 + 1 / S.lev);
    if ((acc.qty > 0 && price <= liq) || (acc.qty < 0 && price >= liq)) {
      const cashBefore = acc.cash; flatAll(acc, price, isMe); acc.cash = Math.max(0, Math.min(acc.cash, cashBefore)); acc.loan = 0;
      if (isMe) showEvent("💥 爆倉！價格觸及強制平倉價，部位已平倉，自備款全數賠掉。");
      return;
    }
    return;
  }
  if (m === Infinity) return;
  if ((acc.loan > 0 || acc.qty < 0) && (m < MAINT_FORCE || equityOf(acc, price) <= 0)) {
    const cashBefore = acc.cash; flatAll(acc, price, isMe); acc.cash = Math.max(0, Math.min(acc.cash, cashBefore)); acc.loan = 0;
    logLine(progressLabel() + " ⚠ 維持率 " + m.toFixed(1) + "% 低於 120%，爆倉強制平倉，自備款全數賠掉。");
    if (isMe) showEvent("💥 爆倉！融資部位強制平倉，自備款全數賠掉，剩餘現金保留。");
  } else if (m < MAINT_CALL && isMe) {
    showEvent("⚠ 追繳警告：維持率 " + m.toFixed(1) + "% 低於 130%，請補保證金、償還融資或減碼，跌破 120% 將強制平倉。");
  }
}
function advance(n) {
  playSound("tick");
  if (!S || S.finished) return;
  for (let k = 0; k < n; k++) {
    if (S.idx >= S.total - 1) { finishSession(); return; }
    S.idx++;
    followView();
    accrueCosts(S.me);
    checkMaintenance(S.me, true);
    trackEquity(S.me);
    const ev = S.events[S.idx];
    if (ev) showEvent("📰 " + progressLabel() + "：" + ev);
    const lsHit = (S.mode === "day") ? limitState() : null;
    if (lsHit) {
      S.autoSettle = lsHit; showEvent(lsHit === "up" ? "🔒 漲停鎖死！本場自動結算。" : "🔒 跌停鎖死！本場自動結算。");
      logLine(progressLabel() + (lsHit === "up" ? " 漲停鎖死，自動結算。" : " 跌停鎖死，自動結算。"));
      buzz(30);
      finishSession();
      return;
    }
  const ls2 = limitState(); if (ls2) buzz(30);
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
  buzz(20);
  const b = el("eventBox");
  b.textContent = text;
  b.classList.remove("hidden");
}

function finishSession() {
  if (S.finished) return;
  stopPlay();
  const price = curPrice();
  if (S.me.qty !== 0) logLine(progressLabel() + " 結算平倉 " + Math.abs(S.me.qty) + (S.mode === "futures" ? " 口" : " 股") + " @ " + fmtPrice(price));
  flatAll(S.me, price, true);
  S.finished = true;
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  const meRet = equityOf(S.me, price) / S.startCash - 1;
  playSound(meRet >= 0 ? "win" : "lose");
  // 獎勵
  let coins = Math.floor((S.idx - S.startIdx + 1) / 5);
  let xp = 20 + Math.max(0, Math.round(meRet * 100 * 5));
  // 闖關滾存
  let runNote = "";
  if (S.isRun) {
    const finalEq = equityOf(S.me, price);
    save.run.stage++;
    save.run.capital = Math.round(finalEq);
    if (save.run.capital > save.run.best) save.run.best = save.run.capital;
    if (save.run.stage > save.run.bestStage) save.run.bestStage = save.run.stage;
    if ((save.run.capital < 100000 || S.marginBankrupt) && (save.entitlements.lifesave || 0) > 0) {
      save.entitlements.lifesave--; save.stats.lifesaveUsed = (save.stats.lifesaveUsed || 0) + 1;
      save.run.capital = Math.round(S.startCash);
      runNote = "免死金牌發動！本場破產結算作廢，資產回溯到本場開始前的 " + fmt(save.run.capital) + "，下一場以此資產開始。（免死金牌剩 " + save.entitlements.lifesave + "）";
    } else if (save.run.capital < 100000 || S.marginBankrupt) {
      save.run.capital = 1000000;
      save.run.bankrupt = (save.run.bankrupt || 0) + 1;
      runNote = (S.marginBankrupt ? "💀 融資斷頭！維持率低於 120% 直接判定破產" : "破產！結算資產低於 10 萬") + "，系統已自動補足 100 萬，下一場以 100 萬重新開始。歷史最高 " + fmt(save.run.best) + "。";
    } else {
      runNote = "結算完成，個人資產滾存為 " + fmt(save.run.capital) + "，下一場以此資產開始。";
    }
  }
  // 每日挑戰記錄
  let dailyNote = "";
  if (S.isDaily) {
    const key = dailyKey();
    if (save.daily.date !== key || save.daily.ret === null || meRet > save.daily.ret) {
      save.daily = { date: key, ret: meRet };
      dailyNote = "每日挑戰成績已記錄：" + pct(meRet) + "（" + key + " 題目）。";
    } else {
      dailyNote = "每日挑戰練習完成（今日正式成績 " + pct(save.daily.ret) + " 已記錄，不覆寫）。";
    }
  }
  save.stats.totalProfit = (save.stats.totalProfit || 0) + Math.round(equityOf(S.me, price) - S.startCash);
  if (meRet > 0) save.stats.wins = (save.stats.wins || 0) + 1;
  if (meRet >= 0.3) save.stats.sCount = (save.stats.sCount || 0) + 1;
  if (meRet >= 0.15) save.stats.aCount = (save.stats.aCount || 0) + 1;
  if (meRet >= 1) save.stats.bigWin = (save.stats.bigWin || 0) + 1;
  const hadCrash = S.bars.slice(S.startIdx, S.idx + 1).some((b, i, arr) => i > 0 && (b.c / arr[i - 1].c - 1) <= -0.08);
  if (hadCrash && meRet > 0) save.stats.crashSurvive = (save.stats.crashSurvive || 0) + 1;
  if (hadCrash) save.stats.crashSeen = (save.stats.crashSeen || 0) + 1;
  if (S.isDaily) { save.stats.dailyPlays = (save.stats.dailyPlays || 0) + 1; if (meRet > 0) save.stats.dailyWins = (save.stats.dailyWins || 0) + 1; }
  if ((save.stats.winStreak || 0) > (save.stats.bestStreak || 0)) save.stats.bestStreak = save.stats.winStreak;
  checkAchievements();
  S._extraNotes = [runNote, dailyNote, S.me.interestPaid > 0 ? "本場融資利息與借券費合計 " + fmt(S.me.interestPaid) + "。" : ""].filter(Boolean);
  if (save.entitlements.pass) { xp *= 2; }
  if ((save.xpBoostLeft || 0) <= 0 && (save.entitlements.xpboost || 0) > 0) { save.entitlements.xpboost--; save.xpBoostLeft = 3; }
  if ((save.xpBoostLeft || 0) > 0) { xp *= 2; save.xpBoostLeft--; S._extraNotes.push("經驗加倍卡生效（剩 " + save.xpBoostLeft + " 場）。"); }
  save.coins += coins;
  if (S.isChallenge && meRet >= 0.4 && !S._lotteryDone) { S._lotteryDone = true; setTimeout(() => runLottery(), 600); }
  save.xp += xp;
  if (S.mode === "swing") {
    save.stats.swingPlayed++;
    if (save.stats.bestSwing == null || isNaN(save.stats.bestSwing) || meRet > save.stats.bestSwing) save.stats.bestSwing = meRet;
    if (meRet >= 0.2) save.stats.swing20 = true;
  } else if (S.mode === "us") {
    save.stats.usPlayed = (save.stats.usPlayed || 0) + 1;
    if (save.stats.bestUs == null || meRet > save.stats.bestUs) save.stats.bestUs = meRet;
  } else if (S.mode === "futures") {
    save.stats.futPlayed = (save.stats.futPlayed || 0) + 1;
    if (save.stats.bestFutures == null || meRet > save.stats.bestFutures) save.stats.bestFutures = meRet;
  } else {
    save.stats.dayPlayed++;
    if (save.stats.bestDay == null || isNaN(save.stats.bestDay) || meRet > save.stats.bestDay) save.stats.bestDay = meRet;
  }
  if (meRet >= 0.1) save.stats.profit10 = true;
  save.stats.winStreak = meRet > 0 ? save.stats.winStreak + 1 : 0;
  save.stats.lossStreak = meRet <= 0 ? (save.stats.lossStreak || 0) + 1 : 0;
  if (save.stats.lossStreak > (save.stats.bestLossStreak || 0)) save.stats.bestLossStreak = save.stats.lossStreak;
  if (meRet <= -0.3) save.stats.bigLoss = (save.stats.bigLoss || 0) + 1;
  if (meRet >= 2) save.stats.bigWin200 = (save.stats.bigWin200 || 0) + 1;
  save.records.unshift({
    date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" }),
    mode: S.mode,
    stock: S.stock.name,
    code: S.stock.id || "",
    ret: meRet,
    pnl: Math.round(equityOf(S.me, curPrice()) - S.startCash),
  });
  save.records = save.records.slice(0, 30);
  persist();
  renderResult(meRet, coins, xp);
}

/* ---------- 圖表 ---------- */
function setupCanvas(cv, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 720;
  cv.width = w * dpr;
  cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/* ---------- K線型態辨識 ---------- */
function detectPatterns(bars, upto) {
  const out = [];
  const body = b => Math.abs(b.c - b.o);
  const range = b => Math.max(0.0001, b.h - b.l);
  const isR = b => b.c > b.o, isG = b => b.c < b.o;
  const avgBody = i => { let s = 0, n = 0; for (let k = Math.max(0, i - 10); k < i; k++) { s += body(bars[k]); n++; } return n ? s / n : body(bars[i]); };
  const zonePos = i => { let hi = -Infinity, lo = Infinity; for (let k = Math.max(0, i - 20); k <= i; k++) { hi = Math.max(hi, bars[k].h); lo = Math.min(lo, bars[k].l); } return hi > lo ? (bars[i].c - lo) / (hi - lo) : 0.5; };
  for (let i = 2; i <= upto; i++) {
    const b = bars[i], p1 = bars[i - 1], p2 = bars[i - 2];
    // 紅三兵 / 三隻烏鴉
    if (isR(b) && isR(p1) && isR(p2) && body(b) >= avgBody(i) * 0.7 && body(p1) >= avgBody(i) * 0.7 && b.c > p1.c && p1.c > p2.c && p1.o > p2.o && b.o > p1.o) out.push({ i, name: "紅三兵", bull: true });
    else if (isG(b) && isG(p1) && isG(p2) && body(b) >= avgBody(i) * 0.7 && body(p1) >= avgBody(i) * 0.7 && b.c < p1.c && p1.c < p2.c && p1.o < p2.o && b.o < p1.o) out.push({ i, name: "三隻烏鴉", bull: false });
    // 低檔長紅 / 高檔長黑
    else if (isR(b) && body(b) > avgBody(i) * 2 && zonePos(i) < 0.35) out.push({ i, name: "低檔長紅", bull: true });
    else if (isG(b) && body(b) > avgBody(i) * 2 && zonePos(i) > 0.65) out.push({ i, name: "高檔長黑", bull: false });
    // 孤島晨星：跳空下 + 小實體 + 跳空上
    else if (p1.h < p2.l && body(p1) < avgBody(i) * 0.6 && b.l > p1.h && isR(b)) out.push({ i, name: "孤島晨星", bull: true });
    // 晨星 / 夜星
    else if (isG(p2) && body(p2) > avgBody(i) && body(p1) < avgBody(i) * 0.5 && isR(b) && b.c > (p2.o + p2.c) / 2) out.push({ i, name: "晨星", bull: true });
    else if (isR(p2) && body(p2) > avgBody(i) && body(p1) < avgBody(i) * 0.5 && isG(b) && b.c < (p2.o + p2.c) / 2) out.push({ i, name: "夜星", bull: false });
    // 破底翻：前一根跌破近10根低點，本根紅K收回
    else if (i >= 11 && isR(b) && (() => { let lo = Infinity; for (let k = i - 11; k < i - 1; k++) lo = Math.min(lo, bars[k].l); return p1.l < lo && b.c > lo; })()) out.push({ i, name: "破底翻", bull: true });
    // 吞噬
    else if (isR(b) && isG(p1) && b.c >= p1.o && b.o <= p1.c) out.push({ i, name: "多頭吞噬", bull: true });
    else if (isG(b) && isR(p1) && b.c <= p1.o && b.o >= p1.c) out.push({ i, name: "空頭吞噬", bull: false });
    // 錘子線 / 射擊之星
    else if (body(b) > 0 && (Math.min(b.o, b.c) - b.l) >= body(b) * 2 && (b.h - Math.max(b.o, b.c)) <= body(b) * 0.6 && zonePos(i) < 0.35) out.push({ i, name: "錘子線", bull: true });
    else if (body(b) > 0 && (b.h - Math.max(b.o, b.c)) >= body(b) * 2 && (Math.min(b.o, b.c) - b.l) <= body(b) * 0.6 && zonePos(i) > 0.65) out.push({ i, name: "射擊之星", bull: false });
    // 跳空
    else if (b.l > p1.h) out.push({ i, name: "向上跳空", bull: true });
    else if (b.h < p1.l) out.push({ i, name: "向下跳空", bull: false });
    // 十字星
    else if (body(b) <= range(b) * 0.1 && range(b) > avgBody(i) * 0.8) out.push({ i, name: "十字星", bull: null });
  }
  return out;
}
function drawChart() {
  const cv = el("chart");
  let ch = cv.clientHeight;
  if (ch < 60 && cv.parentElement) ch = cv.parentElement.clientHeight;
  if (ch < 60) ch = 200;
  const { ctx, w, h } = setupCanvas(cv, ch);
  const bars = visibleBars();
  const showVol = true;
  const showMa = true;
  const padR = 56, padL = 6, padT = 8;
  const showMacd = true;
  const volH = showVol ? Math.max(14, Math.round(h * 0.06)) : 0;
  const macdH = showMacd ? Math.max(36, Math.round(h * 0.10)) : 0;
  const bottomPad = 6;
  const priceH = h - padT - volH - macdH - bottomPad;
  const volTop = padT + priceH + 4;
  const macdTop = volTop + volH + 4;
  let hi = -Infinity, lo = Infinity, vmax = 0;
  for (const b of bars) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); vmax = Math.max(vmax, b.v); }
  const ghost = (S.foresightUntil && S.foresightUntil > S.idx) ? S.bars.slice(S.idx + 1, S.foresightUntil + 1) : [];
  for (const b of ghost) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); }
  if (S.me.qty !== 0 && S.me.avgCost > 0) { hi = Math.max(hi, S.me.avgCost); lo = Math.min(lo, S.me.avgCost); }
  const span = (hi - lo) || 1;
  hi += span * 0.06; lo -= span * 0.06;
  const y = p => padT + (1 - (p - lo) / (hi - lo)) * priceH;
  const plotW = w - padL - padR;
  const step = plotW / Math.max(bars.length + ghost.length, 30);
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
  // 缺口標示（未回補的跳空缺口色塊）
  for (let i = 1; i < bars.length; i++) {
    const prev = bars[i - 1], cur = bars[i];
    let gTop = null, gBot = null, col = null;
    if (cur.l > prev.h) { gBot = prev.h; gTop = cur.l; col = "rgba(255,90,90,.28)"; }
    else if (cur.h < prev.l) { gTop = prev.l; gBot = cur.h; col = "rgba(46,204,113,.28)"; }
    if (gTop === null || (gTop - gBot) / prev.c < 0.004) continue;
    let end = bars.length - 1;
    for (let j = i + 1; j < bars.length; j++) {
      if (col.includes("255") ? bars[j].l <= gBot : bars[j].h >= gTop) { end = j; break; }
    }
    ctx.fillStyle = col;
    ctx.fillRect(x(i) - step / 2, y(gTop), x(end) + step / 2 - (x(i) - step / 2), Math.max(2, y(gBot) - y(gTop)));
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
    const mas = (S.mode === "swing" || S.mode === "us")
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
  // VOL 標示與量均線
  if (showVol && bars.length) {
    const vma = (n) => bars.map((b, i) => { const s = bars.slice(Math.max(0, i - n + 1), i + 1); return s.reduce((t, q) => t + q.v, 0) / s.length; });
    const v5 = vma(5), v10 = vma(10);
    const vy = v => volTop + volH - (v / (vmax || 1)) * Math.max(2, volH - 6);
    const drawVMA = (arr, color) => { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); arr.forEach((v, i) => { i ? ctx.lineTo(x(i), vy(v)) : ctx.moveTo(x(i), vy(v)); }); ctx.stroke(); };
    drawVMA(v5, "#f5c542"); drawVMA(v10, "#7aa2ff");
    const cur = bars[bars.length - 1];
    ctx.font = "bold 10px sans-serif"; ctx.fillStyle = "#8fa0c9";
    ctx.fillText("VOL " + cur.v.toLocaleString() + " 張", padL + 2, volTop + 10);
    ctx.fillStyle = "#f5c542"; ctx.fillText("MA5 " + Math.round(v5[v5.length - 1]).toLocaleString(), padL + 92, volTop + 10);
    ctx.fillStyle = "#7aa2ff"; ctx.fillText("MA10 " + Math.round(v10[v10.length - 1]).toLocaleString(), padL + 152, volTop + 10);
  }
  // 遮天蔽日：未來K線（半透明）
  if (ghost.length) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([3, 3]);
    ghost.forEach((b, gi) => {
      const i = bars.length + gi;
      const up = b.c >= b.o;
      ctx.strokeStyle = up ? "#ff5a5a" : "#2ecc71";
      ctx.fillStyle = up ? "#ff5a5a" : "#2ecc71";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x(i), y(b.h)); ctx.lineTo(x(i), y(b.l)); ctx.stroke();
      const top = y(Math.max(b.o, b.c)), bot = y(Math.min(b.o, b.c));
      ctx.strokeRect(x(i) - bw / 2, top, bw, Math.max(1.5, bot - top));
    });
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("遮天蔽日·預知" + ghost.length + "根", padL + 4, padT + 12);
    ctx.restore();
  }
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
  // K線型態標示（畫在K線下方）
  const pats = detectPatterns(S.bars, S.idx);
  const vStart = viewRange().start;
  ctx.font = "10px sans-serif";
  ctx.textAlign = "center";
  let lastPat = null;
  const seenNames = new Set();
  const drawPats = [];
  for (let k = pats.length - 1; k >= 0 && drawPats.length < 6; k--) {
    const pt = pats[k];
    if (seenNames.has(pt.name)) continue;
    if (pt.name === "十字星" && pt.i < S.idx - 5) continue;
    seenNames.add(pt.name);
    drawPats.unshift(pt);
  }
  let lastPatX = -999;
  for (const pt of drawPats) {
    const vi = pt.i - vStart;
    if (vi < 0 || vi >= bars.length) continue;
    if (Math.abs(x(vi) - lastPatX) < 38) continue;
    lastPatX = x(vi);
    const b = S.bars[pt.i];
    const lx = x(vi);
    const ly = Math.min(y(b.l) + 16, padT + priceH - 2);
    ctx.fillStyle = pt.bull === true ? "#ffd166" : pt.bull === false ? "#6ee7ff" : "#c9d4ff";
    ctx.fillText(pt.name, lx, ly);
    ctx.fillRect(lx - 0.5, y(b.l) + 3, 1, 6);
    if (pt.i >= S.idx - 2) lastPat = pt;
  }
  ctx.textAlign = "left";
  const tagEl = el("patternTag");
  if (tagEl) {
    if (lastPat) { tagEl.textContent = "型態：" + lastPat.name + (lastPat.bull === true ? "（偏多）" : lastPat.bull === false ? "（偏空）" : "（多空拉鋸）"); tagEl.classList.remove("hidden"); }
    else tagEl.classList.add("hidden");
  }
  // 儲存幾何供滑鼠查詢
  S._geom = { step, padL, barsLen: bars.length, start: viewRange().start };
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
  saveSessionSnap();
  updateForesightBtn();
  if (!S) return;
  const price = curPrice();
  const baseRef = (S.mode === "swing" || S.mode === "us") ? S.bars[S.idx - 1].c : S.prevClose;
  const chg = price / baseRef - 1;
  el("tradeTitle").textContent = S.blind ? "盲測股票（結算揭曉）" : S.mode === "futures" ? "台指期（" + S.fut.name + "）" : S.stock.name + " " + S.stock.id + (S.stock.emerging ? "（興櫃·漲跌幅±50%）" : S.mode === "us" ? "（美金計價·匯率33）" : "");
  el("tradeMeta").textContent = "";
  el("tradePrice").textContent = fmtPrice(price);
  const chEl = el("tradeChange");
  chEl.textContent = progressLabel() + " (" + (S.idx - S.startIdx + 1) + "/" + (S.total - S.startIdx) + ") · " + pct(chg);
  chEl.className = "change " + (chg >= 0 ? "up" : "down");
  const totalPlayable = S.total - S.startIdx;
  const done = S.idx - S.startIdx + 1;
  el("progressFill").style.width = (done / totalPlayable * 100) + "%";
  el("progressLabel").textContent = "進度 " + done + " / " + totalPlayable + " 根";
  const cb = S.bars[S.idx];
  el("barInfo").textContent = progressLabel() + " 開" + fmtPrice(cb.o) + " 高" + fmtPrice(cb.h) + " 低" + fmtPrice(cb.l) + " 收" + fmtPrice(cb.c);
  // 情境變形面板：空倉隱藏平倉、持倉顯示
  const hasPos = S.me.qty !== 0;
  el("flatBtn").classList.toggle("hidden", !hasPos);
  el("tradeActions").classList.toggle("two-col", !hasPos);

  const eq = equityOf(S.me, price);
  const ret = eq / S.startCash - 1;
  const maint = maintenanceOf(S.me, price);
  const maintText = maint === Infinity ? "-" : maint.toFixed(1) + "%";
  const maintCls = maint === Infinity ? "" : maint < MAINT_FORCE ? "down" : maint < MAINT_CALL ? "warn-text" : "up";
  el("pnlEquity").textContent = fmtWan(eq);
  el("pnlEquity").className = ret >= 0 ? "up" : "down";
  if (S._flashSide) { const fs = S._flashSide; S._flashSide = null; flashEl("pnlEquity", fs === "buy" || fs === "marginBuy" || fs === "cover" ? "flash-up" : "flash-down"); }
  const unreal = S.me.qty !== 0 ? (price - S.me.avgCost) * S.me.qty * (S.mode === "futures" ? S.fut.mult : 1) : 0;
  const unrealEl = el("pnlUnreal");
  unrealEl.textContent = (unreal > 0 ? "+" : "") + fmtWan(unreal);
  unrealEl.className = unreal >= 0 ? "up" : "down";
  el("pnlPos").textContent = S.me.qty !== 0
    ? (S.me.qty > 0 ? "多 " : "空 ") + (S.mode === "futures" ? Math.abs(S.me.qty) + "口" : fmtQty(Math.abs(S.me.qty)))
    : "空手";
  el("pnlCash").textContent = S.mode === "futures" ? fmtWan(Math.max(0, eq - futLocked())) : fmtWan(S.me.cash);
  const mt = el("marginToggleBtn"); if (mt) { mt.classList.toggle("hidden", S.mode === "futures" || S.isChallenge); mt.textContent = (S.mode === "crypto" || S.mode === "fx") ? "槓桿：" + (S.lev || 1) + "倍" : (marginOn ? "融資：開" : "融資：關"); }
  const sw = el("swapBtn"); if (sw) sw.classList.add("hidden");
  if ((S.mode === "crypto" || S.mode === "fx")) { el("maintLabel").textContent = "強制平倉價"; const q = S.me.qty, avg = S.me.avgCost || 0, lev = S.lev || 1; el("pnlMaint").textContent = (q && lev > 1) ? fmtPrice(q > 0 ? avg * (1 - 1 / lev) : avg * (1 + 1 / lev)) : "—"; } else { el("maintLabel").textContent = "維持率"; el("pnlMaint").textContent = maintText; }
  el("pnlMaint").className = maintCls;
  el("repayBtn").classList.toggle("hidden", S.me.loan <= 0);
  renderTrendInfo();

  updateEstimate();
  drawChart();
}
function renderTrendInfo() {
  if (!S) return;
  const bars = visibleBars();
  const unit = (S.mode === "swing" || S.mode === "us") ? "日" : "根";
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
  const ls2 = limitState();
  if (ls2 === "up") text += " · 🔒漲停鎖死";
  else if (ls2 === "down") text += " · 🔒跌停鎖死";
  const ti = el("trendInfo");
  ti.textContent = text;
  const ls3 = limitState();
  ti.classList.toggle("limit-up", ls3 === "up");
  ti.classList.toggle("limit-down", ls3 === "down");
  const tp = el("tradePrice"), tc = el("tradeChange");
  if (tp) tp.classList.toggle("limit-up", ls3 === "up"), tp.classList.toggle("limit-down", ls3 === "down");
  if (tc) tc.classList.toggle("limit-up", ls3 === "up"), tc.classList.toggle("limit-down", ls3 === "down");
}
let _toastTimer = null;
function showTradeToast(action, qtyText, price) {
  const t = el("tradeToast"); if (!t) return;
  const name = S.blind ? "盲測股票" : S.mode === "futures" ? "台指期（" + S.fut.name + "）" : S.stock.id + " " + S.stock.name;
  t.textContent = "✅ 已成交 " + action + " " + name + " @ " + fmtPrice(price) + " · " + qtyText;
  t.className = "trade-toast show " + (action.includes("賣") || action.includes("空") ? "sell" : "buy");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => { t.className = "trade-toast"; }, 3000);
}
function handleAvatarUpload(file) {
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 160;
    const cx = cv.getContext("2d");
    const s = Math.min(img.width, img.height);
    cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
    save.profile.avatar = cv.toDataURL("image/jpeg", 0.82);
    persist(); renderLobby(); cloudSync();
    el("avatarModal").classList.add("hidden");
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}
async function refreshFeedbackCount() { try { const r = await api("/feedback/count"); if (r && r.count != null) el("feedbackCount").textContent = r.count; } catch (e) {} }
function updateEstimate() {
  if (!S) return;
  const qty = readQty();
  if (S.mode === "futures") {
    el("tradeEstimate").textContent = qty > 0
      ? qty + " 口 · 保證金 " + fmtWan(qty * S.fut.margin) + " · 費 " + fmt(S.fut.fee * qty + curPrice() * S.fut.mult * qty * 0.00002) + " · 可下 " + futMaxContracts() + " 口"
      : "輸入口數後顯示估算（每口保證金 " + fmtWan(S.fut.margin) + "）。";
    return;
  }
  const price = curPrice();
  const amt = qty * price;
  el("tradeEstimate").textContent = qty > 0
    ? (marginOn && S.me.qty >= 0 ? "自備 " + fmtWan(amt * 0.4) + " · " : "") +
      "可買 " + fmtQty(marginOn ? maxMarginQty(S.me, price) : maxBuyQty(S.me, price)) + " · 可放空 " + fmtQty(maxShortQty(S.me, price))
    : (qtyUnit() === 1000 ? "輸入張數後顯示估算。" : "輸入股數後顯示估算。");
}

/* ---------- 結算 ---------- */

/* ---------- 成就系統（50 個） ---------- */
const ACHIEVEMENTS = [
  { id:"first_trade", icon:"🌱", name:"初入股海", title:"股海新鮮人", desc:"完成第一筆交易", coins:2, test:s=>s.trades>=1 },
  { id:"trade10", icon:"📈", name:"小試身手", title:"交易新手", desc:"累計交易 10 次", coins:3, test:s=>s.trades>=10 },
  { id:"trade50", icon:"🔁", name:"熟能生巧", title:"盤面熟手", desc:"累計交易 50 次", coins:6, test:s=>s.trades>=50 },
  { id:"trade100", icon:"⚙️", name:"百次操盤", title:"百戰操盤手", desc:"累計交易 100 次", coins:10, test:s=>s.trades>=100 },
  { id:"trade300", icon:"🏭", name:"交易機器", title:"交易機器", desc:"累計交易 300 次", coins:20, test:s=>s.trades>=300 },
  { id:"first_win", icon:"🎉", name:"首勝", title:"初嚐勝果", desc:"完成一場獲利結算", coins:2, test:s=>s.wins>=1 },
  { id:"win10", icon:"🏅", name:"常勝軍", title:"常勝將軍", desc:"累計 10 場獲利", coins:6, test:s=>s.wins>=10 },
  { id:"win30", icon:"👑", name:"股海王者", title:"股海王者", desc:"累計 30 場獲利", coins:15, test:s=>s.wins>=30 },
  { id:"streak3", icon:"🔥", name:"三連勝", title:"火熱手感", desc:"達成 3 連勝", coins:4, test:s=>s.bestStreak>=3 },
  { id:"streak5", icon:"🔥", name:"五連勝", title:"勢不可擋", desc:"達成 5 連勝", coins:8, test:s=>s.bestStreak>=5 },
  { id:"streak10", icon:"🌋", name:"十連勝", title:"傳說連勝", desc:"達成 10 連勝", coins:20, test:s=>s.bestStreak>=10 },
  { id:"gradeS", icon:"⭐", name:"S 級操盤", title:"S級操盤手", desc:"單場報酬 +30% 拿 S 評級", coins:8, test:s=>s.sCount>=1 },
  { id:"gradeS5", icon:"🌟", name:"S 級常客", title:"S級常客", desc:"累計 5 次 S 評級", coins:20, test:s=>s.sCount>=5 },
  { id:"gradeA5", icon:"💎", name:"A 級好手", title:"A級好手", desc:"累計 5 次 A 以上評級", coins:10, test:s=>s.aCount>=5 },
  { id:"double", icon:"🚀", name:"翻倍傳奇", title:"翻倍傳奇", desc:"單場報酬 +100%", coins:30, test:s=>s.bigWin>=1 },
  { id:"cap200", icon:"💰", name:"資產翻倍", title:"百萬富翁", desc:"個人資產達 200 萬", coins:8, test:(s,sv)=>sv.run.best>=2000000 },
  { id:"cap500", icon:"💸", name:"五百萬俱樂部", title:"五百萬大戶", desc:"個人資產達 500 萬", coins:15, test:(s,sv)=>sv.run.best>=5000000 },
  { id:"cap1000", icon:"🏦", name:"千萬身家", title:"千萬富豪", desc:"個人資產達 1000 萬", coins:30, test:(s,sv)=>sv.run.best>=10000000 },
  { id:"cap5000", icon:"🌐", name:"半億操盤手", title:"半億操盤手", desc:"個人資產達 5000 萬", coins:50, test:(s,sv)=>sv.run.best>=50000000 },
  { id:"cap1e8", icon:"🛸", name:"億元傳奇", title:"億元傳奇", desc:"個人資產達 1 億", coins:100, test:(s,sv)=>sv.run.best>=100000000 },
  { id:"swing10", icon:"🌊", name:"波段玩家", title:"波段獵手", desc:"完成 10 場波段", coins:5, test:s=>s.swingPlayed>=10 },
  { id:"swing30", icon:"🏄", name:"波段達人", title:"波段達人", desc:"完成 30 場波段", coins:12, test:s=>s.swingPlayed>=30 },
  { id:"day10", icon:"⚡", name:"當沖玩家", title:"當沖快手", desc:"完成 10 場當沖", coins:5, test:s=>s.dayPlayed>=10 },
  { id:"day30", icon:"🌪️", name:"當沖達人", title:"當沖達人", desc:"完成 30 場當沖", coins:12, test:s=>s.dayPlayed>=30 },
  { id:"bestSwing30", icon:"🎯", name:"波段神準", title:"波段神準", desc:"波段單場最佳 +30%", coins:10, test:s=>(s.bestSwing||0)>=0.3 },
  { id:"us1", icon:"🇺🇸", name:"美股初體驗", title:"華爾街新兵", desc:"完成 1 場美股場", coins:3, test:s=>(s.usPlayed||0)>=1 },
  { id:"usBest30", icon:"🦅", name:"費半獵手", title:"費半獵手", desc:"美股場單場最佳 +30%", coins:10, test:s=>(s.bestUs||0)>=0.3 },
  { id:"fut1", icon:"📊", name:"期貨初體驗", title:"期貨新手", desc:"完成 1 場期貨", coins:5, test:s=>(s.futPlayed||0)>=1 },
  { id:"futBest30", icon:"🎢", name:"期貨高手", title:"期貨高手", desc:"期貨單場最佳 +30%", coins:15, test:s=>(s.bestFutures||0)>=0.3 },
  { id:"bestDay20", icon:"🎯", name:"當沖神準", title:"當沖神準", desc:"當沖單場最佳 +20%", coins:10, test:s=>(s.bestDay||0)>=0.2 },
  { id:"margin1", icon:"🏦", name:"槓桿初體驗", title:"槓桿玩家", desc:"使用融資買進 1 次", coins:3, test:s=>s.marginTrades>=1 },
  { id:"margin20", icon:"🎢", name:"槓桿老手", title:"槓桿老手", desc:"融資買進 20 次", coins:10, test:s=>s.marginTrades>=20 },
  { id:"short1", icon:"🐻", name:"空軍出擊", title:"空軍飛行員", desc:"融券放空 1 次", coins:3, test:s=>s.shortTrades>=1 },
  { id:"short20", icon:"🦅", name:"放空高手", title:"放空高手", desc:"融券放空 20 次", coins:10, test:s=>s.shortTrades>=20 },
  { id:"limit1", icon:"🔒", name:"漲跌停交易員", title:"漲跌停獵人", desc:"在漲停或跌停時成交 1 次", coins:5, test:s=>s.limitTrades>=1 },
  { id:"limit10", icon:"🧲", name:"鎖死專家", title:"鎖死專家", desc:"漲跌停成交 10 次", coins:15, test:s=>s.limitTrades>=10 },
  { id:"daily1", icon:"📅", name:"每日挑戰者", title:"每日挑戰者", desc:"完成 1 次每日挑戰", coins:3, test:s=>s.dailyPlays>=1 },
  { id:"daily7", icon:"🗓️", name:"週週挑戰", title:"挑戰常客", desc:"完成 7 次每日挑戰", coins:8, test:s=>s.dailyPlays>=7 },
  { id:"dailyWin5", icon:"🏆", name:"每日贏家", title:"每日贏家", desc:"每日挑戰獲利 5 次", coins:12, test:s=>s.dailyWins>=5 },
  { id:"level5", icon:"⬆️", name:"升級之路", title:"進階交易員", desc:"達到 Lv 5", coins:5, test:(s,sv)=>levelOf(sv.xp)>=5 },
  { id:"level10", icon:"🎓", name:"資深交易員", title:"資深交易員", desc:"達到 Lv 10", coins:12, test:(s,sv)=>levelOf(sv.xp)>=10 },
  { id:"level20", icon:"🧙", name:"股海大師", title:"股海大師", desc:"達到 Lv 20", coins:30, test:(s,sv)=>levelOf(sv.xp)>=20 },
  { id:"foresight1", icon:"🔮", name:"預知未來", title:"預言家", desc:"使用遮天蔽日 1 次", coins:4, test:s=>s.foresightUses>=1 },
  { id:"foresight10", icon:"👁️", name:"天眼通", title:"天眼通", desc:"使用遮天蔽日 10 次", coins:15, test:s=>s.foresightUses>=10 },
  { id:"lifesave1", icon:"🛡️", name:"絕處逢生", title:"不死鳥", desc:"免死金牌發動 1 次", coins:8, test:s=>s.lifesaveUsed>=1 },
  { id:"bankrupt1", icon:"💀", name:"破產重生", title:"浴火重生", desc:"破產後自動補足 100 萬 1 次", coins:5, test:(s,sv)=>(sv.run.bankrupt||0)>=1 },
  { id:"profit100", icon:"🧮", name:"百萬獲利", title:"獲利機器", desc:"累計獲利達 100 萬", coins:10, test:s=>s.totalProfit>=1000000 },
  { id:"profit1000", icon:"🏧", name:"千萬獲利", title:"印鈔機", desc:"累計獲利達 1000 萬", coins:30, test:s=>s.totalProfit>=10000000 },
  { id:"play50", icon:"🎮", name:"股海常客", title:"股海常客", desc:"完成 50 場對局", coins:10, test:s=>(s.swingPlayed+s.dayPlayed)>=50 },
  { id:"play100", icon:"🕹️", name:"百場老將", title:"百場老將", desc:"完成 100 場對局", coins:20, test:s=>(s.swingPlayed+s.dayPlayed)>=100 },
  { id:"play300", icon:"🏛️", name:"股海元老", title:"股海元老", desc:"完成 300 場對局", coins:50, test:s=>(s.swingPlayed+s.dayPlayed)>=300 },
  { id:"rich_coins", icon:"🪙", name:"韭菜富翁", title:"韭菜富翁", desc:"持有韭菜幣 1000 枚", coins:1, test:(s,sv)=>sv.coins>=1000 },
  { id:"allround", icon:"🌈", name:"全能操盤手", title:"全能操盤手", desc:"波段與當沖各完成 20 場", coins:20, test:s=>s.swingPlayed>=20&&s.dayPlayed>=20 },
  { id:"legend", icon:"👑", name:"韭菜傳奇", title:"韭菜傳奇", desc:"解鎖其他 30 個成就", coins:100, test:(s,sv)=>(sv.achievements?Object.keys(sv.achievements).length:0)>=30 },
  { id:"tsmc1", icon:"🏭", name:"護國神山股東", title:"護國神山股東", desc:"交易台積電（2330）1 次", coins:6, test:s=>(s.tsmcTrades||0)>=1 },
  { id:"tsmc10", icon:"⛰️", name:"神山常客", title:"神山常客", desc:"交易台積電 10 次", coins:15, test:s=>(s.tsmcTrades||0)>=10 },
  { id:"highprice", icon:"💎", name:"千金股獵人", title:"千金股獵人", desc:"交易股價 1000 元以上股票 1 次", coins:8, test:s=>(s.highPriceTrades||0)>=1 },
  { id:"ai_trend", icon:"🤖", name:"AI 浪潮", title:"AI 浪潮玩家", desc:"交易半導體/電子股 20 次", coins:12, test:s=>(s.techTrades||0)>=20 },
  { id:"fin_king", icon:"🏦", name:"金融股大戶", title:"金融股大戶", desc:"交易金融股 20 次", coins:12, test:s=>(s.finTrades||0)>=20 },
  { id:"ship_king", icon:"🚢", name:"航運王", title:"航運王", desc:"交易航運股 20 次", coins:12, test:s=>(s.shipTrades||0)>=20 },
  { id:"crash_seen", icon:"📉", name:"見證崩盤", title:"崩盤見證者", desc:"經歷單日跌幅 8% 以上的場次", coins:6, test:s=>(s.crashSeen||0)>=1 },
  { id:"crash_survive", icon:"🦾", name:"崩盤倖存者", title:"崩盤倖存者", desc:"崩盤場次仍獲利結算", coins:20, test:s=>(s.crashSurvive||0)>=1 },
  { id:"limit_hunter2", icon:"🚀", name:"漲停敢死隊", title:"漲停敢死隊", desc:"漲跌停成交 25 次", coins:25, test:s=>s.limitTrades>=25 },
  { id:"night_owl", icon:"🦉", name:"夜貓操盤手", title:"夜貓操盤手", desc:"完成 200 場對局", coins:30, test:s=>(s.swingPlayed+s.dayPlayed)>=200 },
  { id:"cool_army", icon:"🧊", name:"散熱大軍", title:"散熱大軍", desc:"交易散熱股（奇鋐/雙鴻等）10 次", coins:12, test:s=>(s.coolTrades||0)>=10 },
  { id:"heavy_elec", icon:"⚡", name:"重電之王", title:"重電之王", desc:"交易重電股（華城/中興電等）10 次", coins:12, test:s=>(s.heavyElecTrades||0)>=10 },
  { id:"defense", icon:"🪖", name:"軍工概念", title:"軍工概念股玩家", desc:"交易軍工/航太股 10 次", coins:12, test:s=>(s.defenseTrades||0)>=10 },
  { id:"robot", icon:"🤖", name:"機器人覺醒", title:"機器人股東", desc:"交易機器人概念股 10 次", coins:12, test:s=>(s.robotTrades||0)>=10 },
  { id:"memory_king", icon:"💾", name:"記憶體漲價潮", title:"記憶體獵人", desc:"交易記憶體股 10 次", coins:12, test:s=>(s.memoryTrades||0)>=10 },
  { id:"cowos", icon:"📦", name:"CoWoS 供應鏈", title:"CoWoS 供應鏈", desc:"交易半導體股 50 次", coins:20, test:s=>(s.techTrades||0)>=50 },
  { id:"tsmc_2nm", icon:"🔬", name:"2 奈米時代", title:"2奈米股東", desc:"交易台積電 30 次", coins:25, test:s=>(s.tsmcTrades||0)>=30 },
  { id:"apple_chain", icon:"🍎", name:"蘋概股玩家", title:"蘋概股玩家", desc:"交易蘋果供應鏈股 20 次", coins:15, test:s=>(s.appleTrades||0)>=20 },
  { id:"ev_era", icon:"🚗", name:"電車時代", title:"電車時代", desc:"交易汽車/電動車股 20 次", coins:15, test:s=>(s.evTrades||0)>=20 },
  { id:"green_pioneer", icon:"☀️", name:"綠能先鋒", title:"綠能先鋒", desc:"交易綠能環保股 20 次", coins:15, test:s=>(s.greenTrades||0)>=20 },
  { id:"bio_player", icon:"💊", name:"生技玩家", title:"生技玩家", desc:"交易生技醫療股 20 次", coins:15, test:s=>(s.bioTrades||0)>=20 },
  { id:"builder", icon:"🏠", name:"營建大亨", title:"營建大亨", desc:"交易建材營造股 20 次", coins:15, test:s=>(s.buildTrades||0)>=20 },
  { id:"game_stock", icon:"🎮", name:"遊戲股玩家", title:"遊戲股玩家", desc:"交易遊戲股 10 次", coins:12, test:s=>(s.gameTrades||0)>=10 },
  { id:"telecom3", icon:"📱", name:"電信三雄", title:"電信三雄股東", desc:"交易中華電/台灣大/遠傳各 1 次", coins:15, test:s=>(s.telecomSet||[]).length>=3 },
  { id:"trad_guard", icon:"🛒", name:"傳產守護者", title:"傳產守護者", desc:"交易傳產股 30 次", coins:18, test:s=>(s.tradTrades||0)>=30 },
  { id:"fx_winner", icon:"💱", name:"匯率贏家", title:"匯率贏家", desc:"在跳空波動場次獲利 5 次", coins:15, test:s=>(s.gapWinSessions||0)>=5 },
  { id:"black_swan", icon:"🌪️", name:"黑天鵝倖存者", title:"黑天鵝倖存者", desc:"崩盤場次不虧損結算", coins:20, test:s=>(s.blackSwan||0)>=1 },
  { id:"bull_commander", icon:"🐂", name:"多頭總司令", title:"多頭總司令", desc:"做多單場獲利 +50%", coins:25, test:s=>(s.longBest50||0)>=1 },
  { id:"bear_commander", icon:"🐻", name:"空頭總司令", title:"空頭總司令", desc:"放空單場獲利 +30%", coins:25, test:s=>(s.shortBest30||0)>=1 },
  { id:"rollercoaster", icon:"🎢", name:"雲霄飛車", title:"雲霄飛車玩家", desc:"單場經歷漲停又跌停", coins:20, test:s=>(s.rollercoaster||0)>=1 },
  { id:"emerging_hunter", icon:"🌱", name:"興櫃獵人", title:"興櫃獵人", desc:"交易興櫃股 10 次（單日漲跌幅±50%）", coins:15, test:s=>(s.emergingTrades||0)>=10 },
  { id:"tutorial_done", icon:"👋", name:"歡迎來到股海", title:"股海新人", desc:"完成新手教學", coins:2, test:s=>!!save.tutorialDone },
  { id:"first_buy_item", icon:"🛒", name:"第一桶道具", title:"道具新手", desc:"購買任一道具 1 次", coins:2, test:s=>(s.shopBuys||0)>=1 },
  { id:"swap_master", icon:"🔄", name:"換股達人", title:"換股達人", desc:"使用換股券 5 次", coins:8, test:s=>(s.swapUses||0)>=5 },
  { id:"xp_accel", icon:"⏩", name:"經驗加速", title:"經驗加速者", desc:"購買經驗加倍卡 3 次", coins:8, test:s=>(s.xpBoostUses||0)>=3 },
  { id:"pick_master", icon:"🎲", name:"指定操盤", title:"指定操盤手", desc:"用指定股票開局 5 次", coins:6, test:s=>(s.pickUses||0)>=5 },
  { id:"top10", icon:"🏆", name:"榜上有名", title:"榜上有名", desc:"資產擠進排行榜前 10 名", coins:20, test:s=>(s.top10||0)>=1 },
  { id:"land1", icon:"🏠", name:"首購族", title:"首購族", desc:"購買第一處房地產", coins:5, test:s=>(s.landBuys||0)>=1 },
  { id:"land3", icon:"🏘️", name:"包租公", title:"包租公", desc:"累計購買 3 處房地產", coins:12, test:s=>(s.landBuys||0)>=3 },
  { id:"land5", icon:"🌆", name:"信義區地主", title:"信義區地主", desc:"同時持有 5 處房地產", coins:25, test:s=>(s.landMax||0)>=5 },
  { id:"land101", icon:"🗼", name:"入主101", title:"101之主", desc:"買下台北101", coins:100, test:s=>(s.land101||0)>=1 },
  { id:"rent1", icon:"💵", name:"租金入帳", title:"收租新手", desc:"領取第一次租金", coins:3, test:s=>(s.rentCount||0)>=1 },
  { id:"rent_big", icon:"🏦", name:"租金大戶", title:"租金大戶", desc:"累計租金達 1 億", coins:20, test:s=>(s.rentTotal||0)>=100000000 },
  { id:"land_sell", icon:"🤝", name:"房產交易員", title:"房產交易員", desc:"賣出一處房地產", coins:8, test:s=>(s.landSells||0)>=1 },
  { id:"land_build", icon:"🏗️", name:"蓋房達人", title:"蓋房達人", desc:"在土地上蓋房 1 次", coins:8, test:s=>(s.landBuilds||0)>=1 },
  { id:"land_rich", icon:"👑", name:"地產大亨", title:"地產大亨", desc:"單處房地產價格達 100 億", coins:30, test:s=>(s.landMaxPrice||0)>=10000000000 },
  { id:"land_jing", icon:"🌌", name:"京級地主", title:"京級地主", desc:"買下京級地標", coins:80, test:s=>(s.landMaxPrice||0)>=1e16 },
  { id:"trade500", icon:"🔥", name:"五百次操盤", title:"操盤狂人", desc:"累計交易 500 次", coins:30, test:s=>s.trades>=500 },
  { id:"trade1000", icon:"⚡", name:"千次操盤", title:"千次操盤手", desc:"累計交易 1000 次", coins:50, test:s=>s.trades>=1000 },
  { id:"win50", icon:"🏆", name:"五十勝", title:"常勝將軍", desc:"累計 50 場獲利", coins:25, test:s=>s.wins>=50 },
  { id:"win100", icon:"👑", name:"百勝傳說", title:"百勝傳說", desc:"累計 100 場獲利", coins:50, test:s=>s.wins>=100 },
  { id:"streak15", icon:"🌋", name:"十五連勝", title:"連勝之神", desc:"達成 15 連勝", coins:40, test:s=>s.bestStreak>=15 },
  { id:"gradeS10", icon:"✨", name:"S級大師", title:"S級大師", desc:"累計 10 次 S 評級", coins:35, test:s=>s.sCount>=10 },
  { id:"bigwin200", icon:"🚀", name:"三倍傳奇", title:"三倍傳奇", desc:"單場報酬 +200%", coins:60, test:s=>(s.bigWin200||0)>=1 },
  { id:"profit1e8", icon:"💎", name:"億元獲利", title:"億元獲利", desc:"累計獲利達 1 億", coins:60, test:s=>s.totalProfit>=100000000 },
  { id:"profit1e10", icon:"🌌", name:"百億獲利", title:"百億獲利", desc:"累計獲利達 100 億", coins:100, test:s=>s.totalProfit>=10000000000 },
  { id:"play500", icon:"🏛️", name:"五百場老將", title:"五百場老將", desc:"完成 500 場對局", coins:60, test:s=>(s.swingPlayed+s.dayPlayed+(s.futPlayed||0)+(s.usPlayed||0))>=500 },
  { id:"swing50", icon:"🌊", name:"波段宗師", title:"波段宗師", desc:"完成 50 場波段", coins:20, test:s=>s.swingPlayed>=50 },
  { id:"swing100", icon:"🏄", name:"波段之神", title:"波段之神", desc:"完成 100 場波段", coins:40, test:s=>s.swingPlayed>=100 },
  { id:"day50", icon:"⚡", name:"當沖宗師", title:"當沖宗師", desc:"完成 50 場當沖", coins:20, test:s=>s.dayPlayed>=50 },
  { id:"day100", icon:"🌪️", name:"當沖之神", title:"當沖之神", desc:"完成 100 場當沖", coins:40, test:s=>s.dayPlayed>=100 },
  { id:"fut10", icon:"📊", name:"期貨玩家", title:"期貨玩家", desc:"完成 10 場期貨", coins:10, test:s=>(s.futPlayed||0)>=10 },
  { id:"fut30", icon:"🎢", name:"期貨達人", title:"期貨達人", desc:"完成 30 場期貨", coins:20, test:s=>(s.futPlayed||0)>=30 },
  { id:"futBest100", icon:"💥", name:"期貨翻倍", title:"期貨翻倍王", desc:"期貨單場最佳 +100%", coins:40, test:s=>(s.bestFutures||0)>=1 },
  { id:"us10", icon:"🇺🇸", name:"美股玩家", title:"美股玩家", desc:"完成 10 場美股場", coins:10, test:s=>(s.usPlayed||0)>=10 },
  { id:"us30", icon:"🦅", name:"美股達人", title:"美股達人", desc:"完成 30 場美股場", coins:20, test:s=>(s.usPlayed||0)>=30 },
  { id:"usBest100", icon:"🚀", name:"美股翻倍", title:"美股翻倍王", desc:"美股場單場最佳 +100%", coins:40, test:s=>(s.bestUs||0)>=1 },
  { id:"bestSwing100", icon:"🎯", name:"波段翻倍", title:"波段翻倍王", desc:"波段單場最佳 +100%", coins:40, test:s=>(s.bestSwing||0)>=1 },
  { id:"bestDay50", icon:"🎯", name:"當沖半百", title:"當沖半百", desc:"當沖單場最佳 +50%", coins:30, test:s=>(s.bestDay||0)>=0.5 },
  { id:"cap10e8", icon:"💰", name:"十億身家", title:"十億富豪", desc:"個人資產達 10 億", coins:100, test:(s,sv)=>sv.run.best>=1000000000 },
  { id:"cap100e8", icon:"💸", name:"百億身家", title:"百億富豪", desc:"個人資產達 100 億", coins:100, test:(s,sv)=>sv.run.best>=10000000000 },
  { id:"cap1e12", icon:"🏦", name:"兆元身家", title:"兆元富豪", desc:"個人資產達 1 兆", coins:100, test:(s,sv)=>sv.run.best>=1000000000000 },
  { id:"cap1e14", icon:"🌐", name:"百兆身家", title:"百兆富豪", desc:"個人資產達 100 兆", coins:100, test:(s,sv)=>sv.run.best>=100000000000000 },
  { id:"cap1e16", icon:"🌌", name:"京級身家", title:"京級富豪", desc:"個人資產達 1 京", coins:100, test:(s,sv)=>sv.run.best>=1e16 },
  { id:"level30", icon:"🧙", name:"股海宗師", title:"股海宗師", desc:"達到 Lv 30", coins:50, test:(s,sv)=>levelOf(sv.xp)>=30 },
  { id:"level50", icon:"👑", name:"股海之神", title:"股海之神", desc:"達到 Lv 50", coins:100, test:(s,sv)=>levelOf(sv.xp)>=50 },
  { id:"coins5000", icon:"🪙", name:"韭菜幣大戶", title:"韭菜幣大戶", desc:"持有韭菜幣 5000 枚", coins:20, test:(s,sv)=>sv.coins>=5000 },
  { id:"loss_streak3", icon:"🥬", name:"三連虧", title:"天選韭菜", desc:"連續虧損 3 場", coins:3, test:s=>(s.bestLossStreak||0)>=3 },
  { id:"loss_streak5", icon:"📉", name:"五連虧", title:"套牢專業戶", desc:"連續虧損 5 場", coins:5, test:s=>(s.bestLossStreak||0)>=5 },
  { id:"big_loss", icon:"🧨", name:"慘賠一場", title:"接刀俠", desc:"單場虧損超過 30%", coins:5, test:s=>(s.bigLoss||0)>=1 },
  { id:"margin50", icon:"🎢", name:"槓桿狂人", title:"槓桿狂人", desc:"融資買進 50 次", coins:20, test:s=>s.marginTrades>=50 },
  { id:"short50", icon:"🦅", name:"空軍司令", title:"空軍司令", desc:"融券放空 50 次", coins:20, test:s=>s.shortTrades>=50 },
  { id:"daily30", icon:"📅", name:"每日堅持", title:"每日堅持者", desc:"完成 30 次每日挑戰", coins:20, test:s=>s.dailyPlays>=30 },
  { id:"dailyWin20", icon:"🏆", name:"每日王者", title:"每日王者", desc:"每日挑戰獲利 20 次", coins:30, test:s=>s.dailyWins>=20 },
  { id:"foresight30", icon:"👁️", name:"預知大師", title:"預知大師", desc:"使用遮天蔽日 30 次", coins:30, test:s=>s.foresightUses>=30 },
  { id:"bankrupt3", icon:"💀", name:"三度破產", title:"不死韭菜", desc:"破產 3 次仍站起來", coins:15, test:(s,sv)=>(sv.run.bankrupt||0)>=3 },
  { id:"lifesave3", icon:"🛡️", name:"九命怪貓", title:"九命怪貓", desc:"免死金牌發動 3 次", coins:20, test:s=>s.lifesaveUsed>=3 },
  { id:"top100", icon:"📋", name:"榜上留名", title:"榜上留名", desc:"資產擠進排行榜前 100 名", coins:10, test:s=>(s.top100||0)>=1 },
  { id:"top3", icon:"🥉", name:"三甲之列", title:"三甲之列", desc:"資產擠進排行榜前 3 名", coins:50, test:s=>(s.top3||0)>=1 },
  { id:"top1", icon:"👑", name:"登頂股海", title:"股海之巔", desc:"資產登上排行榜第 1 名", coins:100, test:s=>(s.top1||0)>=1 },
  { id:"shop10", icon:"🛒", name:"購物狂", title:"購物狂", desc:"購買道具 10 次", coins:10, test:s=>(s.shopBuys||0)>=10 },
  { id:"shop30", icon:"🛍️", name:"商店常客", title:"商店常客", desc:"購買道具 30 次", coins:20, test:s=>(s.shopBuys||0)>=30 },
  { id:"title_buy", icon:"💸", name:"炫富稱號", title:"炫富玩家", desc:"購買任一商店稱號", coins:8, test:(s,sv)=>Object.keys(sv.entitlements||{}).some(k=>k.startsWith('title_')) },
  { id:"goldframe_buy", icon:"🐉", name:"金色龍框", title:"龍框玩家", desc:"購買金色龍框", coins:15, test:(s,sv)=>!!(sv.entitlements||{}).goldframe },
  { id:"ach50", icon:"🏅", name:"成就收藏家", title:"成就收藏家", desc:"解鎖 50 個成就", coins:30, test:(s,sv)=>(sv.achievements?Object.keys(sv.achievements).length:0)>=50 },
  { id:"ach100", icon:"🏆", name:"成就大師", title:"成就大師", desc:"解鎖 100 個成就", coins:60, test:(s,sv)=>(sv.achievements?Object.keys(sv.achievements).length:0)>=100 },
];
function rankTier(capital, rank) {
  if (rank != null && rank < 3 && (capital||0) >= 5e11) return { name: "菁英", cls: "elite" };
  if (rank != null && rank < 8 && (capital||0) >= 5e10) return { name: "宗師", cls: "master" };
  if (rank != null && rank < 18 && (capital||0) >= 5e9) return { name: "大師", cls: "grand" };
  const tiers = [[5e8,"鑽石","diamond"],[1e8,"白金","plat"],[3e7,"金牌","gold"],[1e7,"銀牌","silver"],[0,"銅牌","bronze"]];
  for (const [min,name,cls] of tiers) if ((capital||0) >= min) return { name, cls };
  return { name: "銅牌", cls: "bronze" };
}
function tierBadge(capital, rank) { const t = rankTier(capital, rank); return '<span class="tier-badge tier-' + t.cls + '">' + t.name + '</span>'; }
const SHOP_TITLES = { title_rich: "💸老子有錢", title_dad: "👨我爸會養我", title_money: "💎錢多到花不完", title_number: "🤑帳戶只是數字", title_bank: "🏦銀行是我家開的", title_car: "🚗超跑當代步車", title_jet: "✈️私人飛機通勤中", title_mom: "👩我媽說我最棒", title_mine: "🏠家裡有礦", title_landlord: "🔑房東是我爸", title_card: "💳副卡無上限", title_leek: "🥬天選韭菜", title_down: "📉買什麼跌什麼", title_roller: "🎢雲霄飛車股東", title_knife: "🧨接刀俠", title_stuck: "🌧️套牢專業戶", title_spend: "💸散財童子", title_king: "👑股海之王", title_wolf: "🐉華爾街之狼（台版）", title_short: "⚔️空軍總司令", title_limit: "🔥漲停獵人" };
function achTitle() {
  if (!save) return "";
  if (save.customTitle) return save.customTitle;
  if (SHOP_TITLES[save.titleId] && save.entitlements[save.titleId]) return SHOP_TITLES[save.titleId];
  if (!save.titleId) return "";
  const a = ACHIEVEMENTS.find(x => x.id === save.titleId);
  return a && save.achievements && save.achievements[a.id] ? a.icon + a.title : "";
}
function checkAchievements() {
  if (!save) return;
  if (!save.achievements) save.achievements = {};
  const s = save.stats || {};
  let newly = [];
  for (const a of ACHIEVEMENTS) {
    if (!save.achievements[a.id] && a.test(s, save)) { save.achievements[a.id] = Date.now(); save.coins += a.coins; newly.push(a); }
  }
  if (newly.length) {
    if (!save.titleId) save.titleId = newly[newly.length - 1].id;
    const msg = "🏅 解鎖成就：" + newly.map(a => a.icon + a.name + "（稱號「" + a.title + "」+" + a.coins + "幣）").join("、");
    const lm = el("lobbyMsg"); if (lm) { lm.textContent = msg; setTimeout(() => { if (lm.textContent === msg) lm.textContent = ""; }, 4500); }
    if (S && S._extraNotes) S._extraNotes.push(msg);
    const tm = el("tradeMsg"); if (tm) { tm.textContent = msg; setTimeout(() => { if (tm.textContent === msg) tm.textContent = ""; }, 4500); }
    persist();
  }
}
function renderAchievements() {
  const box = el("achList"); if (!box) return;
  const un = save.achievements || {};
  el("achCount").textContent = "已解鎖 " + Object.keys(un).length + " / " + ACHIEVEMENTS.length + "（點已解鎖成就可設為名字旁稱號）";
  box.innerHTML = ACHIEVEMENTS.map(a => {
    const got = !!un[a.id];
    const sel = save.titleId === a.id;
    return '<button type="button" class="ach-item' + (got ? " got" : " locked") + (sel ? " sel" : "") + '" data-ach="' + a.id + '">' +
      '<span class="ach-icon">' + (got ? a.icon : "🔒") + '</span><span class="ach-main"><b>' + a.name + '</b><small>' + a.desc + '</small><small class="ach-title">稱號：' + a.title + (got ? "（+" + a.coins + "幣）" : "") + (sel ? " · 使用中" : "") + '</small></span></button>';
  }).join("");
  box.querySelectorAll("[data-ach]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.ach;
    if (save.achievements && save.achievements[id]) { save.titleId = id; persist(); renderAchievements(); renderLobby(); }
  }));
}
function gradeOf(ret) {
  if (ret >= 0.3) return "S";
  if (ret >= 0.15) return "A";
  if (ret >= 0.05) return "B";
  if (ret >= 0) return "C";
  if (ret >= -0.1) return "D";
  return "E";
}
function reviewLine(meRet) {
  const cs = S.bars.slice(S.startIdx, S.idx + 1).map(b => b.c);
  let best = 0, bi = 0, bj = 0, minC = Infinity, minI = 0;
  for (let j = 0; j < cs.length; j++) {
    if (cs[j] < minC) { minC = cs[j]; minI = j; }
    const r = cs[j] / minC - 1;
    if (r > best) { best = r; bi = minI; bj = j; }
  }
  let bestS = 0, si = 0, sj = 0, maxC = -Infinity, maxI = 0;
  for (let j = 0; j < cs.length; j++) {
    if (cs[j] > maxC) { maxC = cs[j]; maxI = j; }
    const r = 1 - cs[j] / maxC;
    if (r > bestS) { bestS = r; si = maxI; sj = j; }
  }
  const bestAll = Math.max(best, bestS);
  const cap = bestAll > 0 ? Math.max(0, Math.min(100, meRet / bestAll * 100)) : 0;
  const pts = best >= bestS ? ("最佳買點第 " + (bi + 1) + " 根 → 最佳賣點第 " + (bj + 1) + " 根") : ("最佳放空點第 " + (si + 1) + " 根 → 最佳回補點第 " + (sj + 1) + " 根");
  return "<p class=\"muted\">覆盤：最佳獲利抓取率 <strong>" + cap.toFixed(0) + "%</strong>（理論最佳 " + pct(bestAll) + "）· " + pts + "</p>";
}

function drawReview() {
  const cv = el("reviewChart"); if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 340, h = 170;
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const bars = S.bars.slice(S.startIdx, S.idx + 1);
  if (!bars.length) return;
  let hi = -Infinity, lo = Infinity;
  for (const b of bars) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); }
  const pad = (hi - lo) * 0.08 || 1; hi += pad; lo -= pad;
  const slots = Math.max(bars.length, 40);
  const xOff = bars.length <= 40 ? (w - 12) * (40 - bars.length) / 80 : 0;
  const X = i => 6 + xOff + (w - 12) * (bars.length <= 40 ? (i + 0.5) / 40 : i / (bars.length - 1));
  const Y = p => 8 + (h - 22) * (1 - (p - lo) / (hi - lo));
  // 理論最佳買賣點
  const cs = bars.map(b => b.c);
  let best = 0, bi = 0, bj = 0, minC = Infinity, minI = 0;
  for (let j = 0; j < cs.length; j++) { if (cs[j] < minC) { minC = cs[j]; minI = j; } const r = cs[j] / minC - 1; if (r > best) { best = r; bi = minI; bj = j; } }
  ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(X(bi), Y(cs[bi])); ctx.lineTo(X(bj), Y(cs[bj])); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#ffd166"; ctx.font = "10px sans-serif";
  ctx.fillText("最佳買", Math.max(2, Math.min(X(bi) - 10, w - 36)), Y(cs[bi]) + 14); ctx.fillText("最佳賣", Math.max(2, Math.min(X(bj) - 10, w - 36)), Y(cs[bj]) - 5);
  // K線（簡化蠟燭）
  const bw = Math.min(14, Math.max(1.5, (w - 12) / Math.max(bars.length, 40) * 0.6));
  bars.forEach((b, i) => {
    ctx.strokeStyle = b.c >= b.o ? "#ff5a5a" : "#2ecc71";
    ctx.beginPath(); ctx.moveTo(X(i), Y(b.h)); ctx.lineTo(X(i), Y(b.l)); ctx.stroke();
    ctx.fillStyle = b.c >= b.o ? "#ff5a5a" : "#2ecc71";
    const y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
    ctx.fillRect(X(i) - bw / 2, y1, bw, Math.max(1, y2 - y1));
  });
  // 我的買賣標記
  for (const mk of S.markers) {
    const i = mk.idx - S.startIdx; if (i < 0 || i >= bars.length) continue;
    const buySide = mk.side === "buy" || mk.side === "marginBuy" || mk.side === "cover";
    ctx.fillStyle = buySide ? "#ff5a5a" : "#2ecc71";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(buySide ? "▲買" : "▼賣", Math.max(2, Math.min(X(i) - 8, w - 30)), buySide ? Y(bars[i].l) + 13 : Y(bars[i].h) - 4);
  }
  // 覆盤統計
  const pnlAmt = equityOf(S.me, curPrice()) - S.startCash;
  const holds = [];
  let openI = null;
  for (const mk of S.markers) {
    if (mk.side === "buy" || mk.side === "marginBuy" || mk.side === "short") { if (openI === null) openI = mk.idx; }
    else if (openI !== null) { holds.push(mk.idx - openI); openI = null; }
  }
  const avgHold = holds.length ? (holds.reduce((s, x) => s + x, 0) / holds.length).toFixed(1) : "-";
  const unit = (S.mode === "swing" || S.mode === "us") ? "日" : "根";
  el("reviewStats").innerHTML =
    "<span>本場損益 <strong class=\"" + (pnlAmt >= 0 ? "up" : "down") + "\">" + (pnlAmt >= 0 ? "+" : "") + fmt(pnlAmt) + "</strong></span>" +
    "<span>平均持倉 " + avgHold + " " + unit + "</span>" +
    "<span>最大回撤 " + (S.me.maxDD * 100).toFixed(1) + "%</span>" +
    "<span>手續費+稅 " + fmt(S.me.feesPaid || 0) + "</span>";
  const logs = S.log.slice().reverse().filter(t => t.includes("股 @") || t.includes("平倉") || t.includes("強制"));
  el("tradeList").innerHTML = logs.length ? "<h4>交易明細</h4>" + logs.map(t => "<div class=\"trade-row\">" + t + "</div>").join("") : "<p class=\"muted\">本場沒有交易紀錄</p>";
}

function celebrate(meRet) {
  const card = document.querySelector("#resultScreen .result-card");
  if (!card) return;
  const old = card.querySelector(".confetti-layer"); if (old) old.remove();
  if (meRet <= 0) return;
  const layer = document.createElement("div"); layer.className = "confetti-layer";
  const colors = ["#f5c542", "#ff5a5a", "#2ecc71", "#6ee7ff", "#ffd166"];
  const n = meRet >= 0.15 ? 60 : 30;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    p.style.left = Math.random() * 100 + "%";
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = (Math.random() * 0.4) + "s";
    p.style.animationDuration = (1.4 + Math.random() * 1.2) + "s";
    p.style.transform = "rotate(" + Math.random() * 360 + "deg)";
    layer.appendChild(p);
  }
  card.appendChild(layer);
  setTimeout(() => layer.remove(), 3200);
}
function countUp(elx, target, dur) {
  const t0 = performance.now();
  function frame(t) {
    const k = Math.min(1, (t - t0) / dur);
    const v = target * (1 - Math.pow(1 - k, 3));
    elx.innerHTML = "本場損益 <strong class=\"" + (target >= 0 ? "up" : "down") + "\">" + (v >= 0 ? "+" : "") + fmt(Math.round(v)) + "</strong>（" + pct(target / S.startCash) + "）";
    if (k < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function renderResult(meRet, coins, xp) {
  show("resultScreen");
  const eq = equityOf(S.me, curPrice());
  el("resultTitle").textContent = (S.mode === "swing" ? "波段場" : S.mode === "us" ? "美股場" : S.mode === "futures" ? "期貨場（" + S.fut.name + "）" : "當沖場") + "結算 · " + S.stock.name;
  el("resultGrade").textContent = gradeOf(meRet);
  el("resultMascot").src = meRet >= 0 ? MASCOTS.win : MASCOTS.lose;
  const winRate = S.me.closedTrades ? Math.round(S.me.wins / S.me.closedTrades * 100) : 0;
  el("resultSummary").innerHTML =
    (S.autoSettle ? '<p class="' + (S.autoSettle === "up" ? "up" : "down") + '"><strong>🔒 ' + (S.autoSettle === "up" ? "漲停" : "跌停") + '鎖死，本場自動結算</strong></p>' : "") +
    "<p>最終資產 <strong>" + fmt(eq) + "</strong>，報酬率 <strong class=\"" + (meRet >= 0 ? "up" : "down") + "\">" + pct(meRet) + "</strong></p>" +
    "<p class=\"muted\">交易 " + S.me.trades + " 筆 · 勝率 " + winRate + "% · 最大回撤 " + (S.me.maxDD * 100).toFixed(1) + "%" + "</p>" +
    reviewLine(meRet) +
    (S.blind ? "<p class=\"muted\">盲測揭曉：你操作的股票是 " + S.stock.name + "（" + S.stock.sector + "）</p>" : "");
  el("resultRewards").innerHTML = "獎勵：+" + coins + " 韭菜幣 · +" + xp + " 經驗值（目前 " + tierOf(save.xp).name + " Lv " + levelOf(save.xp) + "）" +
    (S._extraNotes && S._extraNotes.length ? "<br>" + S._extraNotes.join("<br>") : "");
  el("resultMsg").textContent = "";
  const pnlAmt2 = eq - S.startCash;
  countUp(el("resultPnl"), pnlAmt2, 700);
  celebrate(meRet);
  const gEl = el("resultGrade"); gEl.classList.remove("grade-pop"); void gEl.offsetWidth; gEl.classList.add("grade-pop");
  const mEl = el("resultMascot"); mEl.classList.remove("mascot-bounce"); void mEl.offsetWidth; if (meRet > 0) mEl.classList.add("mascot-bounce");
  drawEquity();
  drawReview();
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

function useSwapStock() {
  if (!S || S.finished || S.isDaily) return;
  if (S.me.qty !== 0 || (S.markers && S.markers.length)) { el("tradeMsg").textContent = "已開始交易，無法換股。"; return; }
  if ((save.entitlements.swapstock || 0) <= 0) { el("tradeMsg").textContent = "沒有換股券，先到商店購買。"; return; }
  save.entitlements.swapstock--;
  save.stats.swapUses = (save.stats.swapUses || 0) + 1; persist();
  startSession(S.mode);
  el("tradeMsg").textContent = "已使用換股券，換一檔新股票。";
}
function useForesight() {
  if (!S || S.finished) return;
  if ((save.entitlements.foresight || 0) <= 0) { el("tradeMsg").textContent = "沒有遮天蔽日，先到商店購買。"; return; }
  if (S.idx >= S.bars.length - 1) { el("tradeMsg").textContent = "已是最後一根，無法預知。"; return; }
  const today = new Date().toISOString().slice(0, 10);
  if (save.foresightDate !== today) { save.foresightDate = today; save.foresightToday = 0; }
  S.foresightUsed = true; save.foresightToday = (save.foresightToday || 0) + 1;
  save.entitlements.foresight--;
  S.foresightUntil = Math.min(S.bars.length - 1, S.idx + 10); save.stats.foresightUses = (save.stats.foresightUses || 0) + 1;
  persist();
  el("tradeMsg").textContent = "遮天蔽日發動：預知後 " + (S.foresightUntil - S.idx) + " 根K線（剩 " + save.entitlements.foresight + "）";
  updateForesightBtn();
  drawChart();
}
function updateForesightBtn() {
  const b = el("foresightBtn");
  if (!b) return;
  const n = save.entitlements.foresight || 0;
  b.textContent = "🔮 遮天蔽日" + (n ? "（" + n + "）" : "");
  b.classList.toggle("hidden", n <= 0 && !(S && S.foresightUntil > S.idx));
  b.textContent = "🔮 遮天蔽日×" + n;
  const sw = el("swapBtn");
  const canSwap = S && !S.isDaily && (save.entitlements.swapstock || 0) > 0 && S.me.qty === 0 && !(S.markers && S.markers.length > 0);
  if (sw) { sw.classList.toggle("hidden", !canSwap); sw.textContent = "🔄 換股×" + (save.entitlements.swapstock || 0); }
  const ls = el("lifesaveInfo");
  if (ls) { const ln = save.entitlements.lifesave || 0; ls.classList.toggle("hidden", ln <= 0); ls.textContent = "🛡️ 免死金牌×" + ln; }
  const bar = el("itemBar");
  if (bar) bar.classList.toggle("hidden", (S && (S.mode === "crypto" || S.mode === "fx")) || !((n > 0 || (S && S.foresightUntil > S.idx)) || canSwap || (save.entitlements.lifesave || 0) > 0));
}

/* ---------- 商店與戰績 ---------- */
function renderShop() {
  const sc = el("shopCoins"); if (sc) sc.textContent = save.coins;
  const box = el("shopList");
  box.innerHTML = "";
  for (const item of SHOP_ITEMS) {
    const owned = item.consumable ? false : !!save.entitlements[item.id];
    const have = item.consumable ? (save.entitlements[item.id] || 0) : 0;
    const row = document.createElement("div");
    row.className = "shop-row";
    row.innerHTML = (item.id === "goldframe" ? '<img class="shop-dragon" src="' + DRAGON_FRAME + '" alt="">' : "") + "<span><strong>" + item.name + "</strong><br><span class=\"muted small\">" + item.desc +
      "</span></span>";
    const b = document.createElement("button");
    b.type = "button";
    if (item.id.startsWith("title_") && owned) {
      b.textContent = save.titleId === item.id ? "使用中" : "裝上稱號";
      b.disabled = save.titleId === item.id;
      b.addEventListener("click", () => { save.titleId = item.id; persist(); cloudSync(); renderLobby(); renderShop(); });
    } else if (item.id === "goldframe" && owned) {
      b.textContent = save.goldFrameOn === false ? "裝上龍框" : "拿掉龍框";
      b.addEventListener("click", () => { save.goldFrameOn = save.goldFrameOn === false ? true : false; persist(); cloudSync(); renderLobby(); renderShop(); });
    } else {
      b.textContent = item.id === "cutticket" ? ("使用（持有 " + have + "）") : owned ? "已開通" : (item.coins + " 韭菜幣" + (have ? "（持有 " + have + "）" : ""));
      b.disabled = owned;
      b.addEventListener("click", () => buyItem(item));
    }
    row.appendChild(b);
    box.appendChild(row);
  }
}
async function buyItem(item) {
  if (item.id === "customtitle") {
    if (save.coins < 1000) { el("shopMsg").textContent = "韭菜幣不足。"; return; }
    const t = prompt("輸入自訂稱號（限 8 字）："); if (!t) return;
    save.coins -= 1000; save.customTitle = t.slice(0, 8); persist(); cloudSync(); renderShop(); renderLobby();
    el("shopMsg").textContent = "稱號已設定：" + save.customTitle; return;
  }
  if (item.id === "cutticket") {
    if ((save.entitlements.cutticket || 0) <= 0) { el("shopMsg").textContent = "沒有割韭菜券，挑戰場抽獎獲得。"; return; }
    window.__cutArmed = true; el("shopModal").classList.add("hidden"); document.querySelector("[data-nav=rank]")?.click(); el("shopMsg").textContent = "點排行榜任一玩家割他 -25%"; return;
  }
  if (save.coins < item.coins) {
    el("shopMsg").textContent = "韭菜幣不足，先完成任務賺幣吧。";
    return;
  }
  save.coins -= item.coins;
  save.stats.shopBuys = (save.stats.shopBuys || 0) + 1;
  if (item.id === "xpboost") save.stats.xpBoostUses = (save.stats.xpBoostUses || 0) + 1;
  checkAchievements();
  if (item.id.startsWith("title_")) { save.entitlements[item.id] = true; save.titleId = item.id; cloudSync(); }
  else if (item.id === "rebirth") { save.run.capital += 5000000; if (save.run.capital > save.run.best) save.run.best = save.run.capital; cloudSync(); }
  else if (item.consumable) save.entitlements[item.id] = (save.entitlements[item.id] || 0) + 1;
  else save.entitlements[item.id] = true;
  persist();
  el("shopMsg").textContent = item.id === "rebirth" ? "💰 重生成功！資產 +500 萬，目前 " + fmtWan(save.run.capital) : item.consumable ? "已購入：" + item.name + "（持有 " + save.entitlements[item.id] + "）" : "已開通：" + item.name;
  renderShop();
  renderLobby();
}
function renderRecords() {
  const box = el("recordsList");
  if (!save.records.length) { box.innerHTML = "<p class=\"muted\">尚無戰績，完成一場交易後會記錄在這裡。</p>"; return; }
  const modeName = m => m === "swing" ? "波段" : m === "us" ? "美股" : m === "futures" ? "期貨" : "當沖";
  box.innerHTML = "<table class=\"rec-table\"><thead><tr><th>日期</th><th>股票</th><th>模式</th><th>報酬率</th><th>損益</th><th>評級</th></tr></thead><tbody>" +
    save.records.map(r => "<tr><td>" + r.date.slice(5).replace("-", "/") + "</td><td class=\"rec-stock\">" + escapeHtml(r.stock) + (r.code ? "<br><span>" + r.code + "</span>" : "") + "</td><td>" + modeName(r.mode) + "</td><td class=\"" + (r.ret >= 0 ? "up" : "down") + "\">" + pct(r.ret) + "</td><td class=\"" + (r.ret >= 0 ? "up" : "down") + "\">" + (r.pnl == null ? "—" : (r.pnl >= 0 ? "+" : "-") + fmtWan(Math.abs(r.pnl)).replace("$","")) + "</td><td>" + gradeOf(r.ret) + "</td></tr>").join("") +
    "</tbody></table>";
}

/* ---------- 事件綁定 ---------- */
function bindEvents() {
  cloudInit();
  el("startGameBtn").addEventListener("click", () => { cloudEnsureGuest(); createProfile(); });
  el("continueBtn").addEventListener("click", enterLobby);
  el("playerName").addEventListener("keydown", e => { if (e.key === "Enter") createProfile(); });
  el("tutorialNextBtn") && el("tutorialNextBtn").addEventListener("click", () => { if (tutorialIdx >= TUTORIAL_STEPS.length - 1) finishTutorial(); else { tutorialIdx++; showTutorialStep(); } });
  el("tutorialSkipBtn") && el("tutorialSkipBtn").addEventListener("click", finishTutorial);
  document.querySelectorAll("#bottomNav button").forEach(b => {
    b.addEventListener("click", () => {
      const nav = b.dataset.nav;
      if (nav === "shop") { renderShop(); el("shopModal").classList.remove("hidden"); return; }
      if (nav === "map") { openMap(); return; }
      if (nav === "ach") { checkAchievements(); renderAchievements(); el("achModal").classList.remove("hidden"); return; }
      document.querySelectorAll("#bottomNav button").forEach(x => x.classList.toggle("active", x === b));
      el("lobbyBoardPage").classList.toggle("hidden", nav !== "rank");
      el("lobbyHomePage").classList.toggle("hidden", nav !== "home"); document.body.classList.toggle("page-rank", nav === "rank");
    });
  });
  el("closeShopBtn").addEventListener("click", () => el("shopModal").classList.add("hidden"));
  el("playerAvatar").addEventListener("click", () => { renderRecords(); el("recordsModal").classList.remove("hidden"); });
  initMap();
  el("closeRecordsBtn").addEventListener("click", () => el("recordsModal").classList.add("hidden"));

  el("modeSwingBtn").addEventListener("click", () => startSession("swing"));
  el("modeDayBtn").addEventListener("click", () => startSession("day"));
  el("modeUsBtn").addEventListener("click", () => {
    const daySeed = Math.floor(Date.now() / 86400000);
    el("usChoices").innerHTML = US_STOCKS.map((u, i) => {
      const rng = mulberry32(hashSeed(u.id + daySeed));
      const chg = (rng() - 0.46) * 0.09;
      const price = u.base * (1 + chg);
      return '<button type="button" class="us-row" data-us="' + i + '"><span class="us-code">' + u.id + '</span><span class="us-name">' + u.name + '</span><span class="us-price">$' + price.toFixed(2) + '</span><span class="us-chg ' + (chg >= 0 ? "up" : "down") + '">' + (chg >= 0 ? "+" : "") + (u.base * chg).toFixed(2) + '</span><span class="us-chg ' + (chg >= 0 ? "up" : "down") + '">' + pct(chg) + '</span></button>';
    }).join("");
    el("usModal").classList.remove("hidden");
  });
  el("modeChallengeBtn").addEventListener("click", () => {
    if (confirm("🎰 挑戰場\n固定資金 1,000 萬，120 根 K 線，無融資無道具。\n報酬率達 +40% 即可抽獎！\n\n獎項：資產 +100萬/+500萬/+1,000萬/+5,000萬/+1億、韭菜幣 50/100/200、割韭菜券（讓任一玩家資產 -25%）\n\n開始挑戰？")) { pendingChallenge = true; startSession("swing"); }
  });
  el("modeFxBtn").addEventListener("click", () => {
    el("fxChoices").innerHTML = FX_LIST.map((c, i) => '<button type="button" class="etf-row" data-fx="' + i + '"><span class="etf-line1"><b>' + c.name + '</b><span>' + c.base + '</span></span><span class="etf-line2">槓桿最高 200 倍 · 無漲跌停</span></button>').join("");
    el("fxModal").classList.remove("hidden");
    el("fxChoices").querySelectorAll("[data-fx]").forEach(b => b.addEventListener("click", () => { pendingFx = FX_LIST[Number(b.dataset.fx)]; el("fxModal").classList.add("hidden"); startSession("fx"); }));
  });
  el("closeFxBtn").addEventListener("click", () => el("fxModal").classList.add("hidden"));
  el("modeCryptoBtn").addEventListener("click", () => {
    el("cryptoChoices").innerHTML = CRYPTO_LIST.map((c, i) => '<button type="button" class="etf-row" data-crypto="' + i + '"><span class="etf-line1"><b>' + c.id + ' ' + c.name + '</b><span>$' + c.base + '</span></span><span class="etf-line2">合約 · 槓桿最高 200 倍 · 無漲跌停</span></button>').join("");
    el("cryptoModal").classList.remove("hidden");
    el("cryptoChoices").querySelectorAll("[data-crypto]").forEach(b => b.addEventListener("click", () => { pendingCrypto = CRYPTO_LIST[Number(b.dataset.crypto)]; el("cryptoModal").classList.add("hidden"); startSession("crypto"); }));
  });
  el("closeCryptoBtn").addEventListener("click", () => el("cryptoModal").classList.add("hidden"));
  el("modeEtfBtn").addEventListener("click", () => {
    el("etfChoices").innerHTML = ETF_LIST.map((e, i) => '<button type="button" class="etf-row" data-etf="' + i + '"><span class="etf-line1"><b>' + e.id + ' ' + e.name + '</b><span>$' + e.base + '</span></span><span class="etf-line2">配息 ' + e.div + ' · 殖利率 ' + e.yld + '% · ' + e.desc + '</span></button>').join("");
    el("etfModal").classList.remove("hidden");
    el("etfChoices").querySelectorAll("[data-etf]").forEach(b => b.addEventListener("click", () => { pendingEtf = ETF_LIST[Number(b.dataset.etf)]; el("etfModal").classList.add("hidden"); startSession("etf"); }));
  });
  el("closeEtfBtn").addEventListener("click", () => el("etfModal").classList.add("hidden"));
  el("closeUsBtn").addEventListener("click", () => el("usModal").classList.add("hidden"));
  el("usChoices").addEventListener("click", e => {
    const b = e.target.closest("[data-us]"); if (!b) return;
    pendingUsStock = US_STOCKS[Number(b.dataset.us)];
    el("usModal").classList.add("hidden");
    startSession("us");
  });
  el("closeFutBtn").addEventListener("click", () => el("futModal").classList.add("hidden"));
  el("modeFutBtn").addEventListener("click", () => {
    const cap = save && save.run ? save.run.capital : 1000000;
    el("futChoices").innerHTML = Object.keys(FUTURES).map(k => {
      const f = FUTURES[k]; const n = Math.floor(cap / f.margin);
      return '<button type="button" class="fut-choice" data-fut="' + k + '"><strong>' + f.name + '</strong><span>保證金 ' + fmtWan(f.margin) + '/口 · 每點 ' + f.mult + ' 元 · 手續費 ' + f.fee + '/口</span><span>' + (n > 0 ? "目前資產可下 " + n + " 口" : "資產不足，無法下單") + '</span></button>';
    }).join("");
    el("futChoices").querySelectorAll("[data-fut]").forEach(b => b.addEventListener("click", () => {
      pendingFutType = b.dataset.fut;
      el("futModal").classList.add("hidden");
      startSession("futures");
    }));
    el("futModal").classList.remove("hidden");
  });
  lobbyCash = 1000000; // 起始資金固定 100 萬


  el("dailyBtn") && el("dailyBtn").addEventListener("click", () => {
    const ds = dailySetup();
    if (save.daily.date === ds.key && save.daily.ret !== null) {
      if ((save.entitlements.dailyretry || 0) > 0) { save.entitlements.dailyretry--; persist(); }
      else { el("lobbyMsg").textContent = "今日挑戰已完成，明天中午換新題（或到商店買重玩券）。"; return; }
    }
    pendingDaily = true; startSession("swing");
  });
  el("speedBtn").addEventListener("click", () => {
    const order = [1, 2, 4];
    playSpeed = order[(order.indexOf(playSpeed) + 1) % 3];
    el("speedBtn").textContent = playSpeed + "x";
    if (playTimer) { stopPlay(); togglePlay(); }
  });
  el("playBtn").addEventListener("click", togglePlay);
  const bm = el("brandMascot"); if (bm && typeof MASCOTS !== "undefined") bm.src = MASCOTS.hero;
  const sndBtn = el("soundBtn");
  if (sndBtn) {
    sndBtn.textContent = save.soundOn === false ? "🔇" : "🔊";
    sndBtn.addEventListener("click", () => {
      save.soundOn = save.soundOn === false ? true : false;
      sndBtn.textContent = save.soundOn ? "🔊" : "🔇";
      persist();
      if (save.soundOn) playSound("click");
    });
  }
  el("stepBtn").addEventListener("click", () => advance(1));
  el("finishBtn").addEventListener("click", () => { if (S) finishSession(); });

  el("marginToggleBtn").addEventListener("click", () => {
    if (S && (S.mode === "crypto" || S.mode === "fx")) { if (S.me.qty !== 0) { showEvent("持倉中不能調整槓桿，先平倉再改。"); return; } const LEVS=[1,2,5,10,50,100,200]; S.lev = LEVS[(LEVS.indexOf(S.lev||1)+1)%LEVS.length]; marginOn = S.lev>1; el("marginToggleBtn").textContent = "槓桿：" + S.lev + "倍"; el("marginToggleBtn").classList.toggle("on", S.lev>1); renderTrade(); return; }
    marginOn = !marginOn;
    el("marginToggleBtn").textContent = marginOn ? "融資：開" : "融資：關";
    el("marginToggleBtn").classList.toggle("on", marginOn);
    updateEstimate();
  });
  el("qtyMinus").addEventListener("click", () => {
    const q = parseInt(el("qtyInput").value, 10) || 1;
    el("qtyInput").value = Math.max(1, q - 1);
    updateEstimate();
  });
  el("qtyPlus").addEventListener("click", () => {
    const q = parseInt(el("qtyInput").value, 10) || 1;
    el("qtyInput").value = q + 1;
    updateEstimate();
  });
  const fb = el("foresightBtn"); if (fb) fb.addEventListener("click", useForesight);
  const swb = el("swapBtn"); if (swb) swb.addEventListener("click", useSwapStock);
  el("buyBtn").addEventListener("click", () => {
    if (!S) return;
    if (S.mode === "futures") { myTrade("buy"); return; }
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
    if (S.mode === "futures") { myTrade("sell"); return; }
    if (S.me.qty > 0) { myTrade("sell"); return; }
    const price = curPrice();
    const maxS = maxShortQty(S.me, price);
    const q = readQty();
    if (maxS <= 0) { el("tradeMsg").textContent = "可用資金不足，無法放空。"; return; }
    if (q > maxS) { setQtyDisplay(maxS); updateEstimate(); }
    myTrade("short");
    if (q > maxS && S.me.qty < 0) el("tradeMsg").textContent = "已自動調整為可放空上限 " + fmtQty(maxS) + "並成交。";
  });
  el("flatBtn").addEventListener("click", () => {
    if (!S || S.finished) return;
    const q = readQty();
    if (S.me.qty !== 0 && q > 0 && q < Math.abs(S.me.qty)) { myTrade(S.me.qty > 0 ? "sell" : "cover"); return; }
    const flatQty = Math.abs(S.me.qty), flatSide = S.me.qty > 0 ? "賣出" : "買進";
    const r = flatAll(S.me, curPrice(), true);
    if (r.ok) { showTradeToast(flatSide, S.mode === "futures" ? flatQty + " 口" : fmtQty(flatQty), curPrice()); el("tradeMsg").textContent = ""; } else el("tradeMsg").textContent = r.msg;
    if (r.ok) { logLine(progressLabel() + " 全部平倉 @ " + fmtPrice(curPrice())); playSound("sell"); buzz(12); S._flashSide = "sell"; }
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
    const vi = Math.floor((mx - S._geom.padL) / S._geom.step);
    if (vi < 0 || vi >= S._geom.barsLen) return;
    const i = (S._geom.start || 0) + vi;
    const b = S.bars[i];
    const label = (S.mode === "swing" || S.mode === "us") ? "第 " + (i - S.startIdx + 1) + " 日" : barTimeLabel(i);
    el("barInfo").textContent = label + " 開" + fmtPrice(b.o) + " 高" + fmtPrice(b.h) + " 低" + fmtPrice(b.l) + " 收" + fmtPrice(b.c);
  });

  const chartEl = el("chart");
  chartEl.style.touchAction = "none";
  chartEl.addEventListener("wheel", e => {
    if (!S) return;
    e.preventDefault();
    const rect = chartEl.getBoundingClientRect();
    zoomView(e.deltaY < 0 ? 0.8 : 1.25, 1);
  }, { passive: false });
  const pointers = new Map();
  let pinchDist = 0, dragX = null, dragStart = 0;
  chartEl.addEventListener("pointerdown", e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { dragX = e.clientX; dragStart = viewRange().start; }
    if (pointers.size === 2) { const p = [...pointers.values()]; pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  });
  chartEl.addEventListener("pointermove", e => {
    if (!S || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const p = [...pointers.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (pinchDist > 0 && Math.abs(d - pinchDist) > 8) { zoomView(d > pinchDist ? 0.85 : 1.18, 1); pinchDist = d; }
    } else if (pointers.size === 1 && dragX !== null && S.view) {
      const rect = chartEl.getBoundingClientRect();
      const barsPerPx = viewRange().count / rect.width;
      setView(Math.round(dragStart - (e.clientX - dragX) * barsPerPx), viewRange().count);
    }
  });
  const endPointer = e => { pointers.delete(e.pointerId); if (!pointers.size) { dragX = null; pinchDist = 0; } };
  chartEl.addEventListener("pointerup", endPointer);
  chartEl.addEventListener("pointercancel", endPointer);
  chartEl.addEventListener("dblclick", e => e.preventDefault());
  document.addEventListener("gesturestart", e => e.preventDefault());
  let _lastTouch = 0;
  chartEl.addEventListener("touchend", e => { const now = Date.now(); if (now - _lastTouch < 350) e.preventDefault(); _lastTouch = now; }, { passive: false });

  el("achCloseBtn") && el("achCloseBtn").addEventListener("click", () => el("achModal").classList.add("hidden"));
  el("backupBtn").addEventListener("click", () => { ensureBackupCode(); el("backupCodeText").textContent = save.backupCode || "----"; el("backupMsg").textContent = ""; el("backupModal").classList.remove("hidden"); cloudSavePush(); });
  if (localStorage.getItem("leek-update-seen") !== "20261213b") { el("updateModal").classList.remove("hidden"); localStorage.setItem("leek-update-seen", "20261213b"); }
  el("donateBtn").addEventListener("click", () => el("donateModal").classList.remove("hidden")); el("closeDonateBtn").addEventListener("click", () => el("donateModal").classList.add("hidden")); el("closeUpdateBtn").addEventListener("click", () => { el("updateModal").classList.add("hidden"); if (el("updateNoRemind") && el("updateNoRemind").checked) localStorage.setItem("leek-update-noremind", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" })); });
  el("closeBackupBtn").addEventListener("click", () => el("backupModal").classList.add("hidden"));
  el("copyBackupBtn").addEventListener("click", () => { const c = save.backupCode || ""; if (navigator.clipboard) navigator.clipboard.writeText(c); el("backupMsg").textContent = "已複製備用碼：" + c; });
  el("restoreBackupBtn").addEventListener("click", restoreByCode);
  let delArmed = 0, delTimer = null;
  el("logoutBtn").addEventListener("click", () => {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SESSION_KEY); localStorage.removeItem("leek-token"); localStorage.removeItem("leek-uid"); } catch (e) {}
    cloudUser = null; cloudToken = null; save = defaultSave(); stopPlay(); show("createScreen");
  });
  if (el("deleteAcctBtn")) el("deleteAcctBtn").addEventListener("click", async () => {
    const btn = el("deleteAcctBtn");
    delArmed++;
    clearTimeout(delTimer);
    if (delArmed === 1) { btn.textContent = "確定刪除？再按兩下"; el("lobbyMsg").textContent = "⚠ 刪除後資產、進度與排行榜紀錄都會消失（備用碼也會失效）。再按兩下確認。"; }
    else if (delArmed === 2) { btn.textContent = "最後確認！再按一下刪除"; el("lobbyMsg").textContent = "⚠ 真的要刪除嗎？再按一下就刪除了。"; }
    else {
      btn.textContent = "刪除中…";
      if (cloudUser) { try { await api("/delete", {}, true); } catch (e) {} }
      try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) {}
      cloudUser = null; cloudToken = null; try { localStorage.removeItem("leek-token"); localStorage.removeItem("leek-uid"); } catch (e) {}
      save = defaultSave(); delArmed = 0; btn.textContent = "刪除帳號";
      stopPlay(); show("createScreen");
      return;
    }
    delTimer = setTimeout(() => { delArmed = 0; btn.textContent = "刪除帳號"; const lm2 = el("lobbyMsg"); if (lm2 && lm2.textContent.startsWith("⚠")) lm2.textContent = ""; }, 4000);
  });
  el("avatarBtn").addEventListener("click", () => { renderAvatars2(); const tb = el("goldFrameToggle"); if (tb) { tb.style.display = save.entitlements.goldframe ? "" : "none"; tb.textContent = save.goldFrameOn === false ? "🐉 裝上金色龍框" : "🐉 拿掉金色龍框"; } el("avatarModal").classList.remove("hidden"); });
  el("goldFrameToggle").addEventListener("click", () => { save.goldFrameOn = save.goldFrameOn === false ? true : false; persist(); cloudSync(); renderLobby(); el("goldFrameToggle").textContent = save.goldFrameOn === false ? "🐉 裝上金色龍框" : "🐉 拿掉金色龍框"; });
  el("closeProfileBtn").addEventListener("click", () => el("profileModal").classList.add("hidden"));
  el("leaderboardList").addEventListener("click", e => {
    const t = e.target.closest(".board-click");
    if (!t || !window.__boardRows) return;
    const r = window.__boardRows[Number(t.dataset.idx)];
    if (r && window.__cutArmed && (save.entitlements.cutticket || 0) > 0) {
      window.__cutArmed = false;
      api("/cut", { name: r.name }, true).then(() => { save.entitlements.cutticket--; if (r.name === save.profile.name) save.run.capital = Math.round(save.run.capital * 0.75); persist(); cloudSync(); alert(r.name === save.profile.name ? "🔪 你被自己割韭菜了！資產 -25%" : "已割 " + r.name + "，資產 -25%！"); cloudFetchBoard(); }).catch(() => alert("使用失敗"));
      return;
    }
    if (r) showProfile(r);
  });
  el("announceBtn").addEventListener("click", () => { el("announceKey").value = localStorage.getItem("announceKey") || ""; el("announceMsg").textContent = ""; el("announceModal").classList.remove("hidden"); });
  el("closeAnnounceBtn").addEventListener("click", () => el("announceModal").classList.add("hidden"));
  el("sendAnnounceBtn").addEventListener("click", async () => {
    const key = el("announceKey").value.trim(), text = el("announceText").value.trim();
    if (!key || !text) { el("announceMsg").textContent = "請填金鑰與公告內容。"; return; }
    el("announceMsg").textContent = "發送中…";
    try { await api("/announce", { key, text }); } catch (e) { el("announceMsg").textContent = "發送失敗：金鑰錯誤或後端未設定"; return; }
    localStorage.setItem("announceKey", key); showDanmaku(text);
    el("announceText").value = "";
    el("announceModal").classList.add("hidden");
  });
  el("closeAvatarBtn").addEventListener("click", () => el("avatarModal").classList.add("hidden"));
  el("avatarUpload").addEventListener("change", e => handleAvatarUpload(e.target.files[0]));
  el("avatarUploadCreate").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 160; const cx = cv.getContext("2d"); const s = Math.min(img.width, img.height); cx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160); selectedAvatar = cv.toDataURL("image/jpeg", 0.82); renderAvatars(); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(f); });
  el("feedbackBtn").addEventListener("click", () => { el("feedbackModal").classList.remove("hidden"); refreshFeedbackCount(); });
  el("closeFeedbackBtn").addEventListener("click", () => el("feedbackModal").classList.add("hidden"));
  el("sendFeedbackBtn").addEventListener("click", async () => {
    const text = el("feedbackText").value.trim(); if (!text) { el("feedbackMsg").textContent = "先寫點內容吧"; return; }
    el("sendFeedbackBtn").disabled = true;
    try { const r = await api("/feedback", { name: save.profile.name, text }); el("feedbackMsg").textContent = "✅ 已送出，謝謝你的反饋！"; el("feedbackText").value = ""; if (r && r.count != null) el("feedbackCount").textContent = r.count; }
    catch (e) { el("feedbackMsg").textContent = "送出失敗，稍後再試"; }
    el("sendFeedbackBtn").disabled = false;
  });
  refreshFeedbackCount();
  const pt = el("pickStockToggle");
  if (pt) {
    const dl = el("stockList");
    if (dl && !dl.children.length) dl.innerHTML = TW_STOCKS.map(s => '<option value="' + s.id + ' ' + s.name + '">').join("");
    pt.addEventListener("change", () => el("pickStockInput").classList.toggle("hidden", !pt.checked));
  }
  document.querySelectorAll(".board-tab").forEach(b => b.addEventListener("click", () => {
    window.__boardMode = b.dataset.board;
    document.querySelectorAll(".board-tab").forEach(x => x.classList.toggle("active", x === b));
    renderLeaderboard();
  }));
  el("boardMoreBtn") && el("boardMoreBtn").addEventListener("click", () => {
    const rows = window.__boardRows || [];
    el("boardFullList").innerHTML = rows.slice(0, 50).map((r, i) =>
      '<div class="board-row' + (r.me ? " me" : "") + rankFrame(i) + '">' +
      '<span class="board-rank">' + (i + 1) + '</span>' +
      '<span class="board-name board-click" data-idx="' + i + '">' + rankMedal(i) + '<span class="name-frame">' + avatarHtml(r.avatar, r.goldFrame) + " " + (r.goldFrame ? "🐉" : "") + escapeHtml(r.name) + '</span>' + (r.me ? ' <span class="board-me">你</span>' : "") + (r.demo ? ' <span class="board-demo">示範</span>' : "") + '</span>' +
      '<span class="board-cap">' + fmtWan(r.capital) + '</span></div>').join("") || '<p class="muted">尚無資料</p>';
    el("boardModal").classList.remove("hidden");
  });
  el("boardCloseBtn") && el("boardCloseBtn").addEventListener("click", () => el("boardModal").classList.add("hidden"));

  el("againBtn").addEventListener("click", () => { startSession(); });
  el("backLobbyBtn").addEventListener("click", enterLobby);
  el("shareBtn").addEventListener("click", () => {
    const meRet = equityOf(S.me, curPrice()) / S.startCash - 1;
    const text = "我在《韭菜的逆襲》" + (S.mode === "swing" ? "波段場" : S.mode === "us" ? "美股場" : S.mode === "futures" ? "期貨場" : "當沖場") + "操作 " + S.stock.name +
      "，報酬率 " + pct(meRet) + "，評級 " + gradeOf(meRet) +
      "來挑戰同一段行情：https://xiaojuji0112.github.io/stock-trading-game/";
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => { el("resultMsg").textContent = "戰績已複製，貼到 LINE 或社群就能分享。"; });
    } else el("resultMsg").textContent = text;
  });
  window.addEventListener("resize", () => { if (S && !el("tradeScreen").classList.contains("hidden")) drawChart(); });
}
function setQtyByCash(frac) {
  if (S && S.mode === "futures") {
    const add = futMaxContracts();
    const cap = add > 0 ? add : Math.abs(S.me.qty);
    el("qtyInput").value = Math.max(1, Math.floor(cap * frac));
    updateEstimate();
    return;
  }
  if (!S) return;
  const price = curPrice();
  // 判斷迴圈：可用資金還買得起 1 張 → 以資產可買股數為基準；滿倉（買不起 1 張）→ 以現有倉位股數為基準
  const buyCap = marginOn ? maxMarginQty(S.me, price) : maxBuyQty(S.me, price);
  const base = (S.me.qty !== 0 && buyCap < (S.mode === "us" ? 1 : 1000)) ? Math.abs(S.me.qty) : buyCap;
  let q = Math.floor(base * frac);
  // 整張制：結果 ≥1000 股時向下取整到整張（1000 股）；不足 1 張時以股計算（零股）
  if (q >= 1000 && S.mode !== "us") q = Math.floor(q / 1000) * 1000;
  if (q < 1) q = 1;
  setQtyDisplay(q);
  updateEstimate();
}

/* ---------- 初始化 ---------- */
function init() {
  renderAvatars();
  bindEvents();
  if (save.profile) {
    selectedAvatar = save.profile.avatar || AVATARS[0];
    el("playerName").value = save.profile.name;
    renderAvatars();
    // 已登入：重新整理後留在原介面（有進行中對局則恢復對局，否則直接進大廳）
    if (restoreSessionSnap()) return;
    enterLobby();
    return;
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

/* ---------- 房地產地圖（信義區） ---------- */
const LANDMARKS = [
  { name: "台北101", x: 1640, y: 1240, price: 5e19, icon: "🗼" },
  { name: "陶朱隱園", x: 1400, y: 1040, price: 3e19, icon: "🏢" },
  { name: "南山廣場", x: 1900, y: 1120, price: 2e19, icon: "🏙️" },
  { name: "新光三越A11", x: 1760, y: 860, price: 8e18, icon: "🏬" },
  { name: "信義威秀", x: 1520, y: 800, price: 5e18, icon: "🎬" },
  { name: "國父紀念館", x: 1040, y: 600, price: 1e19, icon: "🏛️" },
  { name: "台北市政府", x: 2100, y: 660, price: 1.5e19, icon: "🏛️" },
  { name: "統一時代百貨", x: 2300, y: 960, price: 6e18, icon: "🏬" },
];
const ROADS = [
  // 東西向幹道（跨區連續）
  { name: "民生西路", x: 0, y: 880, w: 3200, h: 36 }, { name: "民生東路", x: 3200, y: 880, w: 6400, h: 36 },
  { name: "南京西路", x: 0, y: 1280, w: 3200, h: 38 }, { name: "南京東路", x: 3200, y: 1280, w: 6400, h: 38 },
  { name: "八德路", x: 4800, y: 1760, w: 4800, h: 36 },
  { name: "市民大道", x: 0, y: 2280, w: 12800, h: 40 },
  { name: "忠孝西路", x: 0, y: 2760, w: 3200, h: 40 }, { name: "忠孝東路", x: 3200, y: 2760, w: 9600, h: 40 },
  { name: "仁愛路", x: 1600, y: 3120, w: 8000, h: 36 },
  { name: "松高路", x: 6400, y: 3160, w: 3200, h: 34 }, { name: "松壽路", x: 6400, y: 3460, w: 3200, h: 30 },
  { name: "信義路", x: 0, y: 3760, w: 9600, h: 40 },
  { name: "松廉路", x: 6400, y: 4060, w: 3200, h: 30 },
  { name: "和平西路", x: 0, y: 4360, w: 3200, h: 36 }, { name: "和平東路", x: 3200, y: 4360, w: 6400, h: 36 },
  { name: "南港路", x: 9600, y: 1760, w: 3200, h: 36 },
  { name: "酒泉街", x: 0, y: 480, w: 3200, h: 30 }, { name: "哈密街", x: 0, y: 1960, w: 3200, h: 30 },
  // 南北向幹道（跨區連續）
  { name: "迪化街", x: 620, y: 0, w: 32, h: 2400 }, { name: "延平北路", x: 980, y: 0, w: 38, h: 2800 },
  { name: "重慶南北路", x: 1500, y: 0, w: 38, h: 4800 }, { name: "承德路", x: 1720, y: 0, w: 40, h: 2800 },
  { name: "中華路", x: 420, y: 2400, w: 38, h: 2400 }, { name: "羅斯福路", x: 1180, y: 2760, w: 42, h: 2040 },
  { name: "新生南北路", x: 3520, y: 0, w: 36, h: 4800 }, { name: "建國南北路", x: 3960, y: 0, w: 38, h: 4800 },
  { name: "中山北路", x: 4400, y: 0, w: 40, h: 2400 }, { name: "中山南路", x: 4400, y: 2400, w: 40, h: 2400 },
  { name: "復興南北路", x: 4600, y: 0, w: 38, h: 4800 }, { name: "敦化南北路", x: 5960, y: 0, w: 40, h: 4800 },
  { name: "基隆路", x: 7000, y: 1600, w: 40, h: 3200 }, { name: "松智路", x: 7680, y: 2400, w: 34, h: 2400 },
  { name: "松仁路", x: 8360, y: 2400, w: 38, h: 2400 }, { name: "光復南北路", x: 8440, y: 0, w: 36, h: 4800 },
  { name: "市府路", x: 8560, y: 2760, w: 32, h: 1000 }, { name: "逸仙路", x: 9000, y: 2400, w: 30, h: 2400 },
  { name: "塔悠路", x: 9120, y: 0, w: 34, h: 2400 },
  { name: "東新街", x: 10320, y: 1200, w: 32, h: 2400 }, { name: "三重路", x: 10780, y: 1200, w: 34, h: 2400 },
  { name: "昆陽街", x: 11240, y: 1200, w: 32, h: 2400 }, { name: "經貿二路", x: 11560, y: 1200, w: 34, h: 2400 },
  { name: "研究院路", x: 11980, y: 1200, w: 38, h: 2400 },
];
const HOUSE_NAMES = ["陶朱隱園","琢白","信義首席公館","冠德信義","皇翔御琚","信義富邦","聯合大於","信義之星","松濤苑","信義國寶","帝璽","文心信義","國泰信義經貿大樓","南山廣場","台北101","新光三越A11","微風信義","統一時代百貨","信義威秀","市政府大樓"];
const PLOTS = (() => {
  const rng = mulberry32(20261213); const arr = [];
  const CELL = 80, COLS = 40, ROWS = 30, used = new Set();
  const claim = (gx, gy, gw, gh) => { for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) used.add(x + "," + y); };
  const free = (gx, gy, gw, gh) => { if (gx < 0 || gy < 0 || gx + gw > COLS || gy + gh > ROWS) return false; for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) if (used.has(x + "," + y)) return false; return true; };
  const LM_SIZE = [[3,3],[2,3],[2,3],[2,2],[2,2],[3,2],[3,2],[2,2]];
  LANDMARKS.forEach((L, i) => { const [gw, gh] = LM_SIZE[i]; const gx = Math.round(L.x / CELL - gw / 2), gy = Math.round(L.y / CELL - gh / 2); claim(gx, gy, gw, gh);
    arr.push({ id: i, type: "landmark", name: L.name, x: gx * CELL, y: gy * CELL, gw, gh, price: L.price, icon: L.icon, rent: 0.015 }); });
  const place = (gw, gh) => { for (let t = 0; t < 400; t++) { const gx = Math.floor(rng() * (COLS - gw)), gy = Math.floor(rng() * (ROWS - gh)); if (free(gx, gy, gw, gh)) { claim(gx, gy, gw, gh); return [gx, gy]; } } return null; };
  for (let i = 0; i < 192; i++) {
    const price0 = Math.round(3e7 * Math.pow(10, rng() * 6.5) / 1e6) * 1e6;
    const price = Math.min(Math.max(price0, 3e7), 9e18);
    const [gw, gh] = price >= 1e12 ? [2, 2] : price >= 1e10 ? [2, 1] : [1, 1];
    const pos = place(gw, gh) || place(1, 1); if (!pos) continue;
    arr.push({ id: 8 + i, type: "house", name: HOUSE_NAMES[i % HOUSE_NAMES.length] + ["","二期","三期","東棟","西棟","南棟","北棟","A棟","B棟","C棟"][Math.floor(i / HOUSE_NAMES.length)], x: pos[0] * CELL, y: pos[1] * CELL, gw: pos && gw, gh, price, icon: price > 1e11 ? "🏢" : "🏠", rent: 0.008 });
  }
  for (let i = 0; i < 100; i++) {
    const price = Math.min(Math.max(Math.round(3e7 * Math.pow(10, rng() * 5) / 1e6) * 1e6, 3e7), 3e12);
    const pos = place(1, 1); if (!pos) continue;
    arr.push({ id: 200 + i, type: "land", name: "信義空地" + (i + 1) + "號", x: pos[0] * CELL, y: pos[1] * CELL, gw: 1, gh: 1, price, icon: "🌱", rent: 0.005 });
  }
  return arr;
})();
/* ---------- 地圖擴區：大安/松山/中正/大同/南港（舊信義 300 地塊不動，新地塊 id 自 300 起） ---------- */
const MAP_W = 12800, MAP_H = 4800;
const DISTRICT_LABELS = [
  { name: "大同區", x: 60, y: 40 }, { name: "松山區", x: 6460, y: 40 },
  { name: "中正區", x: 60, y: 2440 }, { name: "大安區", x: 3260, y: 2440 },
  { name: "信義區", x: 6460, y: 2440 }, { name: "南港區", x: 9660, y: 1240 },
  { name: "淡水河", x: 30, y: 1500 },
];
(() => {
  const CELL = 80;
  // 舊信義 300 地塊整區平移到東南（6400,2400），內部相對位置/id/價格不變
  PLOTS.forEach(p => { p.x += 6400; p.y += 2400; p.district = "信義區"; });
  // 信義新增地標（id 300/301，位置選舊地圖空格）
  PLOTS.push({ id: 300, type: "landmark", name: "微風信義", x: 6400 + 22 * CELL, y: 2400 + 16 * CELL, gw: 2, gh: 2, price: 7e18, icon: "🏬", rent: 0.015, district: "信義區" });
  PLOTS.push({ id: 301, type: "landmark", name: "象山", x: 6400 + 33 * CELL, y: 2400 + 24 * CELL, gw: 2, gh: 2, price: 4e18, icon: "⛰️", rent: 0.015, district: "信義區" });
  const DISTRICTS = [
    { name: "大安區", ox: 3200, oy: 2400, factor: 0.6, seed: 20261214,
      landmarks: [["大安森林公園", 1.5e19, "🌳"], ["帝寶", 1.2e19, "🏰"], ["師大", 4e18, "🎓"], ["永康街", 5e18, "🍜"], ["東區商圈", 9e18, "🛍️"], ["忠孝敦化", 8e18, "🚇"], ["仁愛圓環", 7e18, "⭕"], ["台大", 6e18, "🎓"]],
      pre: ["敦南", "仁愛", "永康", "青田", "麗水", "金華", "瑞安", "溫州", "龍泉", "錦安", "福住", "通化"],
      suf: ["華廈", "公館", "大樓", "名邸", "苑", "庭"] },
    { name: "松山區", ox: 6400, oy: 0, factor: 0.25, seed: 20261215,
      landmarks: [["松山機場", 5e18, "✈️"], ["饒河夜市", 3e18, "🏮"], ["松山文創", 3.5e18, "🎨"], ["五分埔", 2.5e18, "👕"], ["民生社區", 4e18, "🌳"], ["小巨蛋", 4.5e18, "🥚"], ["松山車站", 3.8e18, "🚉"], ["南京東路商圈", 4.2e18, "🏙️"]],
      pre: ["民生", "南京", "敦北", "復北", "光復", "健康", "延壽", "新東", "富錦", "三民", "塔悠", "饒河"],
      suf: ["華廈", "公寓", "大樓", "名邸", "苑", "居"] },
    { name: "中正區", ox: 0, oy: 2400, factor: 0.12, seed: 20261216,
      landmarks: [["中正紀念堂", 3e18, "🏛️"], ["總統府", 2.8e18, "🏛️"], ["台大醫院", 2e18, "🏥"], ["台北車站", 2.6e18, "🚉"], ["西門町", 2.2e18, "🎬"], ["植物園", 1.2e18, "🌿"], ["公館", 1.8e18, "📚"], ["華山", 1.5e18, "🎨"]],
      pre: ["羅斯福", "中山", "重慶", "愛國", "和平", "汀州", "牯嶺", "南昌", "寧波", "廈門", "詔安", "水源"],
      suf: ["華廈", "公寓", "大樓", "名邸", "苑", "居"] },
    { name: "大同區", ox: 0, oy: 0, factor: 0.08, seed: 20261217,
      landmarks: [["大稻埕", 1.5e18, "🏮"], ["迪化街", 1.4e18, "🧧"], ["寧夏夜市", 1.1e18, "🍢"], ["延平北路", 8e17, "🛣️"], ["圓環", 9e17, "⭕"], ["保安宮", 7e17, "⛩️"], ["孔廟", 7.5e17, "📜"], ["台北橋", 6e17, "🌉"]],
      pre: ["大稻埕", "迪化", "延平", "承德", "重慶北", "雙連", "寧夏", "酒泉", "哈密", "保安", "涼州", "歸綏"],
      suf: ["華廈", "公寓", "大樓", "名邸", "苑", "居"] },
    { name: "南港區", ox: 9600, oy: 1200, factor: 0.2, seed: 20261218,
      landmarks: [["南港展覽館", 4e18, "🏢"], ["軟體園區", 3.6e18, "💻"], ["南港車站", 3.2e18, "🚉"], ["昆陽", 2e18, "🚇"], ["中央研究院", 2.4e18, "🔬"], ["瓶蓋工廠", 1.2e18, "🏭"], ["流行音樂中心", 2.8e18, "🎵"], ["東新街", 1.5e18, "🛣️"]],
      pre: ["經貿", "南港", "昆陽", "東新", "研究院", "三重", "重陽", "玉成", "成福", "福德", "中坡", "合成"],
      suf: ["華廈", "公寓", "大樓", "名邸", "苑", "居"] },
  ];
  const LM_POS = [[6, 4], [16, 3], [27, 4], [4, 12], [15, 11], [26, 12], [8, 21], [22, 21]];
  let nextId = 302;
  DISTRICTS.forEach(D => {
    const rng = mulberry32(D.seed), used = new Set();
    const claim = (gx, gy, gw, gh) => { for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) used.add(x + "," + y); };
    const free = (gx, gy, gw, gh) => { if (gx < 0 || gy < 0 || gx + gw > 40 || gy + gh > 30) return false; for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) if (used.has(x + "," + y)) return false; return true; };
    const place = (gw, gh) => { for (let t = 0; t < 800; t++) { const gx = Math.floor(rng() * (40 - gw)), gy = Math.floor(rng() * (30 - gh)); if (free(gx, gy, gw, gh)) { claim(gx, gy, gw, gh); return [gx, gy]; } } return null; };
    D.landmarks.forEach((L, i) => { const [gx, gy] = LM_POS[i]; const gw = i % 3 === 0 ? 3 : 2, gh = 2; claim(gx, gy, gw, gh);
      PLOTS.push({ id: nextId++, type: "landmark", name: L[0], x: D.ox + gx * CELL, y: D.oy + gy * CELL, gw, gh, price: L[1], icon: L[2], rent: 0.015, district: D.name }); });
    for (let i = 0; i < 72; i++) {
      const price = Math.min(Math.max(Math.round(3e7 * D.factor * Math.pow(10, rng() * 6.5) / 1e6) * 1e6, 2e7), 9e18 * D.factor);
      const [gw, gh] = price >= 1e12 ? [2, 2] : price >= 1e10 ? [2, 1] : [1, 1];
      const pos = place(gw, gh) || place(1, 1); if (!pos) continue;
      PLOTS.push({ id: nextId++, type: "house", name: D.pre[i % 12] + D.suf[Math.floor(i / 12)], x: D.ox + pos[0] * CELL, y: D.oy + pos[1] * CELL, gw, gh, price, icon: price > 1e11 ? "🏢" : "🏠", rent: 0.008, district: D.name });
    }
    for (let i = 0; i < 40; i++) {
      const price = Math.min(Math.max(Math.round(3e7 * D.factor * Math.pow(10, rng() * 5) / 1e6) * 1e6, 2e7), 3e12 * D.factor);
      const pos = place(1, 1); if (!pos) continue;
      PLOTS.push({ id: nextId++, type: "land", name: D.name.replace("區", "") + "空地" + ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"][i % 10] + ["東", "西", "南", "北"][Math.floor(i / 10)], x: D.ox + pos[0] * CELL, y: D.oy + pos[1] * CELL, gw: 1, gh: 1, price, icon: "🌱", rent: 0.005, district: D.name });
    }
  });
  // 地標依真實地理相對位置重排（格座標，北上南下西左東右）；房子/土地若與地標重疊移至同區最近空格
  const LM_GEO = {
    "大稻埕": [2, 14], "迪化街": [4, 9], "寧夏夜市": [16, 14], "延平北路": [10, 11], "圓環": [16, 24], "保安宮": [13, 3], "孔廟": [18, 3], "台北橋": [2, 2],
    "中正紀念堂": [17, 18], "總統府": [15, 9], "台大醫院": [20, 11], "台北車站": [21, 3], "西門町": [7, 10], "植物園": [11, 22], "公館": [23, 26], "華山": [31, 2],
    "松山機場": [9, 2], "饒河夜市": [32, 20], "松山文創": [13, 22], "五分埔": [29, 15], "民生社區": [26, 4], "小巨蛋": [4, 12], "松山車站": [25, 24], "南京東路商圈": [15, 12],
    "大安森林公園": [15, 14], "帝寶": [13, 3], "師大": [5, 22], "永康街": [5, 11], "東區商圈": [30, 4], "忠孝敦化": [25, 8], "仁愛圓環": [19, 5], "台大": [15, 25],
    "南港展覽館": [32, 10], "軟體園區": [4, 10], "南港車站": [21, 10], "昆陽": [13, 5], "中央研究院": [29, 24], "瓶蓋工廠": [11, 16], "流行音樂中心": [16, 13], "東新街": [17, 22],
  };
  const BOUNDS = { "大同區": [0, 0], "松山區": [6400, 0], "中正區": [0, 2400], "大安區": [3200, 2400], "信義區": [6400, 2400], "南港區": [9600, 1200] };
  PLOTS.forEach(p => { const t = LM_GEO[p.name]; if (p.type === "landmark" && t && BOUNDS[p.district]) { p.x = BOUNDS[p.district][0] + t[0] * CELL; p.y = BOUNDS[p.district][1] + t[1] * CELL; } });
  const occ = new Set();
  const rectFree = (x, y, gw, gh) => { for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (occ.has((x / CELL + i) + "," + (y / CELL + j))) return false; return true; };
  const rectClaim = (x, y, gw, gh) => { for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) occ.add((x / CELL + i) + "," + (y / CELL + j)); };
  PLOTS.filter(p => p.type === "landmark").forEach(p => rectClaim(p.x, p.y, p.gw, p.gh));
  PLOTS.filter(p => p.type !== "landmark").forEach(p => {
    if (rectFree(p.x, p.y, p.gw, p.gh)) { rectClaim(p.x, p.y, p.gw, p.gh); return; }
    const b = BOUNDS[p.district] || [0, 0]; let best = null, bestD = 1e18;
    for (let gy = 0; gy + p.gh <= 30; gy++) for (let gx = 0; gx + p.gw <= 40; gx++) {
      const x = b[0] + gx * CELL, y = b[1] + gy * CELL;
      if (!rectFree(x, y, p.gw, p.gh)) continue;
      const d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
      if (d < bestD) { bestD = d; best = [x, y]; }
    }
    if (best) { p.x = best[0]; p.y = best[1]; rectClaim(p.x, p.y, p.gw, p.gh); }
  });
})();
let landOwners = {}, mapView = { x: -2600, y: -1000, k: 0.45 };
function clampMapView() {
  const vp = el("mapViewport"); if (!vp) return;
  const vw = vp.clientWidth || 390, vh = vp.clientHeight || 600;
  const minK = Math.max(vw / MAP_W, vh / MAP_H);
  mapView.k = Math.min(2, Math.max(minK, mapView.k));
  mapView.x = Math.min(0, Math.max(vw - MAP_W * mapView.k, mapView.x));
  mapView.y = Math.min(0, Math.max(vh - MAP_H * mapView.k, mapView.y));
}
function plotRent(p, o) { return (o && o.built && p.type === "land") ? 0.008 : p.rent; }
async function fetchLands() { try { const rows = await api("/lands?t=" + Date.now()); landOwners = {}; (rows || []).forEach(r => landOwners[r.id] = r); } catch (e) {} }
function renderMap() {
  el("mapAssets").textContent = "資產 " + fmtWan(save.run.capital) + " · 🪙 " + save.coins + " 韭菜幣";
  clampMapView();
  const w = el("mapWorld");
  w.style.transform = "translate(" + mapView.x + "px," + mapView.y + "px) scale(" + mapView.k + ")";
  let html = DISTRICT_LABELS.map(d => '<div class="map-district" style="left:' + d.x + 'px;top:' + d.y + 'px">' + d.name + '</div>').join("") + ROADS.map(r => '<div class="map-road" style="left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px"><span style="left:8px;top:2px">' + r.name + '</span></div>').join("");
  html += PLOTS.map(p => {
    const o = landOwners[p.id];
    const mine = o && cloudUser && o.owner_id === cloudUser.id;
    const price = o && o.listed_price ? o.listed_price : p.price;
    const spr = typeof MAP_SPRITES !== "undefined" ? (p.type === "landmark" ? MAP_SPRITES["lm" + p.id] : p.type === "land" ? (o && o.built ? MAP_SPRITES.house0 : MAP_SPRITES["land" + (p.id % 2)]) : p.price >= 1e12 ? MAP_SPRITES.tower : p.price >= 1e10 ? MAP_SPRITES.villa : p.price >= 1e9 ? MAP_SPRITES.apt : MAP_SPRITES["house" + (p.id % 2)]) : null;
    const icon = spr ? '<img class="mp-img" src="' + spr + '" alt="">' : p.icon;
    const tier = p.type === "landmark" ? " plot-landmark" : p.type === "land" ? " plot-land" : p.price >= 1e10 ? " plot-lux" : " plot-house";
    return '<div class="map-plot' + tier + (o ? " owned" : "") + (mine ? " mine" : "") + '" data-plot="' + p.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + (p.gw * 80 - 4) + 'px;height:' + (p.gh * 80 - 4) + 'px"><div class="mp-icon">' + icon + '</div><div class="mp-name">' + escapeHtml(p.name.replace(/\d+號$/,"")) + '</div><div class="mp-price">' + fmtWan(price) + '</div>' + (o ? '<div class="mp-owner">' + escapeHtml(o.owner_name || "") + '</div>' : "") + '</div>';
  }).join("");
  w.innerHTML = html;
}
async function openMap() { show("mapScreen"); await fetchLands(); renderMap(); }
function openLand(id) {
  const p = PLOTS[id], o = landOwners[id];
  const mine = o && cloudUser && o.owner_id === cloudUser.id;
  const price = o && o.listed_price ? o.listed_price : p.price;
  el("landTitle").textContent = p.icon + " " + p.name;
  el("landInfo").innerHTML = "<p>類型：" + (p.type === "landmark" ? "地標" : p.type === "house" ? "房子" : "土地" + (o && o.built ? "（已蓋房）" : "")) +
    "<br>價格：" + fmtWan(price) + (o && o.listed_price ? "（掛牌售價）" : "") +
    "<br>租金：" + (plotRent(p, o) * 100).toFixed(1) + "%/日（約 " + fmtWan(price * plotRent(p, o)) + "/日）" +
    "<br>地主：" + (o ? escapeHtml(o.owner_name || "") : "無（系統出售）") + "</p>";
  const act = el("landActions"); act.innerHTML = ""; el("landMsg").textContent = "";
  const btn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "primary-btn"; b.style.margin = "4px"; b.textContent = label; b.addEventListener("click", fn); act.appendChild(b); };
  if (o && !o.listed_price && !mine) btn("強制收購（2倍 " + fmtWan(price * 2) + "）", async () => { const p2 = price * 2; if (save.run.capital < p2) { el("landMsg").textContent = "資產不足"; return; } try { if (!cloudToken) await cloudEnsureGuest(); await api("/lands/buy", { id, price: p2 }, true); save.run.capital -= p2; persist(); cloudSync(); await fetchLands(); renderMap(); openLand(id); el("landMsg").textContent = "強制收購成功！"; } catch (e) { el("landMsg").textContent = "收購失敗：" + (e.message || e); } });
  if (!o || (o.listed_price && !mine)) btn("購買（" + fmtWan(price) + "）", async () => {
    if (save.run.capital < price) { el("landMsg").textContent = "資產不足"; return; }
    try { if (!cloudToken) await cloudEnsureGuest(); await api("/lands/buy", { id, price }, true); save.run.capital -= price; save.stats.landBuys = (save.stats.landBuys || 0) + 1; if (price > (save.stats.landMaxPrice || 0)) save.stats.landMaxPrice = price; const _p = PLOTS.find(x => x.id === id); if (_p && _p.name.includes("101")) save.stats.land101 = 1; checkAchievements(); persist(); cloudSync(); await fetchLands(); renderMap(); openLand(id); el("landMsg").textContent = "購買成功！"; }
    catch (e) { const m = String(e.message || e); el("landMsg").textContent = m.includes("own") ? "這塊已經是你的了（資料剛更新）" : "購買失敗：" + m; await fetchLands(); renderMap(); }
  });
  if (mine) {
    if (o.listed_price) btn("取消掛牌", async () => { await api("/lands/list", { id, price: null }, true); await fetchLands(); renderMap(); openLand(id); });
    else btn("掛牌出售（自訂售價）", async () => {
      const v = prompt("輸入售價（元）", Math.round(p.price * 1.2)); const lp = Number(v);
      if (!(lp > 0)) return;
      await api("/lands/list", { id, price: lp }, true); await fetchLands(); renderMap(); openLand(id);
    });
    if (p.type === "land" && !o.built) btn("蓋房（" + fmtWan(p.price * 0.5) + "，租金升至0.8%）", async () => {
      const cost = p.price * 0.5;
      if (save.run.capital < cost) { el("landMsg").textContent = "資產不足"; return; }
      await api("/lands/build", { id }, true); save.run.capital -= cost; save.stats.landBuilds = (save.stats.landBuilds || 0) + 1; checkAchievements(); persist(); cloudSync(); await fetchLands(); renderMap(); openLand(id);
    });
  }
  el("landModal").classList.remove("hidden");
}
async function settleLandIncome() {
  if (!cloudUser) return;
  try {
    const earn = await api("/lands/earnings", {}, true);
    if (earn && earn.amount > 0) { save.stats.landSells = (save.stats.landSells || 0) + 1; save.run.capital += earn.amount; persist(); cloudSync(); const lm = el("lobbyMsg"); if (lm) { const m = "🏠 房地產售出入帳 " + fmtWan(earn.amount); lm.textContent = m; setTimeout(() => { if (lm.textContent === m) lm.textContent = ""; }, 4000); } }
    await fetchLands();
    const mine = PLOTS.filter(p => landOwners[p.id] && landOwners[p.id].owner_id === cloudUser.id);
    if (!mine.length) return;
    const today = Math.floor(Date.now() / 86400000);
    const last = save.landRentDay || today;
    const days = Math.min(7, today - last);
    if (days > 0) {
      const rent = mine.reduce((s, p) => s + (landOwners[p.id].price || p.price) * plotRent(p, landOwners[p.id]) * days, 0);
      save.run.capital += Math.round(rent); save.stats.rentCount = (save.stats.rentCount || 0) + 1; save.stats.rentTotal = (save.stats.rentTotal || 0) + Math.round(rent); if (mine.length > (save.stats.landMax || 0)) save.stats.landMax = mine.length; checkAchievements(); save.landRentDay = today; persist(); cloudSync();
      const lm = el("lobbyMsg"); if (lm) { const m = "🏠 租金入帳 " + fmtWan(rent) + "（" + days + " 天）"; lm.textContent = m; setTimeout(() => { if (lm.textContent === m) lm.textContent = ""; }, 4000); }
    } else if (!save.landRentDay) { save.landRentDay = today; persist(); }
  } catch (e) {}
}
function initMap() {
  const vp = el("mapViewport"); if (!vp) return;
  let drag = null, pinch = null;
  vp.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, vx: mapView.x, vy: mapView.y, moved: false }; });
  vp.addEventListener("pointermove", e => { if (!drag || pinch) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; mapView.x = drag.vx + dx; mapView.y = drag.vy + dy; clampMapView(); el("mapWorld").style.transform = "translate(" + mapView.x + "px," + mapView.y + "px) scale(" + mapView.k + ")"; });
  vp.addEventListener("pointerup", e => {
    if (drag && !drag.moved) { const t = e.target.closest("[data-plot]"); if (t) openLand(Number(t.dataset.plot)); }
    drag = null;
  });
  vp.addEventListener("wheel", e => { e.preventDefault(); mapView.k = Math.min(2, Math.max(0.05, mapView.k * (e.deltaY < 0 ? 1.1 : 0.9))); renderMap(); }, { passive: false });
  vp.addEventListener("touchmove", e => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) { mapView.k = Math.min(2, Math.max(0.05, mapView.k * d / pinch)); clampMapView(); el("mapWorld").style.transform = "translate(" + mapView.x + "px," + mapView.y + "px) scale(" + mapView.k + ")"; }
      pinch = d;
    }
  }, { passive: false });
  vp.addEventListener("touchend", () => { pinch = null; });
  el("mapBackBtn").addEventListener("click", enterLobby);
  el("closeLandBtn").addEventListener("click", () => el("landModal").classList.add("hidden"));
}

function runLottery() {
  const prizes = [ ["資產 +100 萬", .25, () => save.run.capital += 1000000], ["資產 +500 萬", .20, () => save.run.capital += 5000000], ["資產 +1,000 萬", .15, () => save.run.capital += 10000000], ["資產 +5,000 萬", .08, () => save.run.capital += 50000000], ["資產 +1 億", .02, () => save.run.capital += 100000000], ["韭菜幣 50", .12, () => save.coins += 50], ["韭菜幣 100", .10, () => save.coins += 100], ["韭菜幣 200", .05, () => save.coins += 200], ["割韭菜券 ×1", .03, () => save.entitlements.cutticket = (save.entitlements.cutticket || 0) + 1] ];
  let r = Math.random(), win = prizes[0];
  for (const p of prizes) { if (r < p[1]) { win = p; break; } r -= p[1]; }
  win[2](); persist(); cloudSync();
  alert("🎰 挑戰達成 +40%！抽獎結果：" + win[0]);
}
