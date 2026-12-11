# 芋圓股市大亨：真人排行榜與收費後端規劃

> 目標：把目前的 GitHub Pages 單機版（進度存玩家瀏覽器）升級為「有帳號、真人排行榜、可正式收費」的營運版，同時維持低成本起步、逐步擴充。
> 前端維持 GitHub Pages 靜態網站，不必重寫；後端採 Supabase（Auth + Postgres + Edge Functions），金流採台灣可用的綠界 ECPay（Stripe 目前不支援台灣商家直接收款）。

## 一、總體架構

```
玩家瀏覽器（GitHub Pages 前端，現有 index.html / app.js）
   │  HTTPS（Supabase JS SDK + Edge Functions API）
   ▼
Supabase
   ├─ Auth：Email 魔術連結、Google / Apple 登入
   ├─ Postgres：角色、持股、委託、成交、排行榜、權益（entitlements）
   ├─ Row Level Security：玩家只能讀寫自己的資料
   ├─ Edge Functions：伺服器端撮合交易、推進行情、驗證金流回調
   ├─ Realtime：排行榜與行情即時更新
   └─ Cron（pg_cron / Edge Function 排程）：盤中 tick、每日結算、賽季結算
金流：綠界 ECPay（信用卡、ATM、超商代碼）→ Webhook 回調 → Edge Function 驗證簽章 → 開通權益
```

核心原則：**錢與排名由伺服器說了算**。前端只送出「想買什麼、幾股」，成交價格、餘額、排名全部由伺服器計算，杜絕改前端作弊。

## 二、資料庫設計（Postgres）

| 資料表 | 用途 | 關鍵欄位 |
| --- | --- | --- |
| profiles | 玩家帳號 | user_id、display_name、avatar、created_at |
| characters | 交易員角色 | id、user_id、name、style、season_id、cash、start_cash |
| seasons | 賽季 | id、starts_at、ends_at、status |
| stocks | 股票主檔 | id、name、sector、volatility、beta、dividend |
| price_ticks | 行情歷史 | stock_id、tick_at、price、volume |
| holdings | 持股 | character_id、stock_id、qty、avg_cost |
| orders | 委託單 | id、character_id、stock_id、side、type（market/limit/stop）、qty、limit_price、status |
| trades | 成交紀錄 | id、order_id、price、qty、fee、tax、executed_at |
| coin_ledger | 芋圓幣流水 | user_id、delta、reason、ref_id（不可直接改餘額） |
| purchases | 訂單 | id、user_id、product_id、amount_twd、provider、provider_trade_no、status |
| entitlements | 已開通權益 | user_id、product_id、starts_at、expires_at |
| leaderboard_snapshots | 排行榜快照 | season_id、character_id、net_worth、rank、taken_at |
| audit_log | 稽核 | actor、action、payload、created_at |

排行榜以「賽季總資產」排序，用 materialized view 每分鐘刷新前 100 名；聯賽依百分位分級（銅、銀、金、鑽石），賽季結束依聯賽發獎勵造型與稱號。

## 三、真人排行榜與防作弊

1. **伺服器端行情引擎**：股價由 Edge Function 依伺服器種子與排程推進，前端無法預知或竄改未來價格。
2. **伺服器端撮合**：買賣、限價/停損觸價、融資維持率、股息與財報全部在伺服器執行，成交寫入 trades 後才回傳結果。
3. **餘額不可信前端**：cash 與 holdings 只允許伺服器函數修改（RLS 拒絕前端直接 update），前端送來的金額一律忽略重算。
4. **速率與異常偵測**：下單頻率限制、異常報酬自動標記人工審查、排行榜結算前凍結並稽核前 20 名交易紀錄。
5. **訪客模式銜接**：未登入可先玩單機版；註冊後可把本機角色匯入帳號（匯入角色不進真人排行榜，避免洗榜，須新開賽季角色）。

## 四、收費設計（台灣可用方案）

### 金流選擇

- **綠界 ECPay（首選）**：一般賣家國內信用卡費率 2.75% 未稅，含稅約 2.89%，另每筆 1 元訂單處理費，T+10 撥款；個人賣家 30 日收款額度 20 萬元。支援信用卡、Apple Pay、ATM、超商代碼。
- **訂閱扣款注意**：綠界「定期定額」需特約賣家資格（設定費 5,000 元 + 年費 13,000 元起）。起步階段建議先賣「30 天 VIP（一次性購買、到期手動續購）」，等月營收穩定再申請特約做自動續訂。
- **Stripe**：目前不支援台灣商家直接收款，不列入首選；若未來做海外市場，可評估 Paddle 等 Merchant of Record 或海外公司架構。
- **App 版**：若之後包裝成 iOS/Android App，數位商品須走 Apple/Google 內購（抽成約 15–30%），與網頁版綠界並行。

### 商品與單位經濟（以綠界一般賣家費率試算）

| 商品 | 售價 | 金流成本約 | 實收約 |
| --- | ---: | ---: | ---: |
| VIP 30 天 | NT$149 | 149×2.89%＋1 ≈ NT$5.3 | NT$143.7 |
| 賽季通行證 | NT$299 | 299×2.89%＋1 ≈ NT$9.6 | NT$289.4 |
| 進階分析包 | NT$99 | 99×2.89%＋1 ≈ NT$3.9 | NT$95.1 |

後端成本：Supabase 免費版（500 MB 資料庫、50,000 MAU）足以完成開發與小規模測試，但免費專案一週無活動會暫停；正式收費上線建議升級 Pro US$25/月（約 NT$800），約 **6 位 VIP 玩家**即可覆蓋後端月費。

### 收費流程

1. 玩家在商店選商品 → Edge Function 建立 purchases 訂單（pending）。
2. 導向綠界付款頁（信用卡/ATM/超商代碼）。
3. 綠界以 Webhook 回調 → Edge Function 驗證 CheckMacValue 簽章與金額 → 訂單標記 paid → 寫入 entitlements（VIP 到期日、通行證、分析包）。
4. 前端讀取 entitlements 開通功能；所有開通以伺服器紀錄為準。
5. 退款：依平台政策處理，退款成功後撤銷對應權益並寫入稽核紀錄。

### 合規要點

- 虛擬幣與虛擬資產不可兌換現金、不可出金，避免賭博與金融業務疑慮。
- 明示價格、權益內容、退費方式；未成年人消費需家長同意機制與提醒。
- 營收達稅務門檻後需辦理稅籍登記並開立電子發票（綠界可串電子發票）。
- 隱私政策與個資刪除流程（帳號刪除需清除個人資料，交易稽核紀錄依法保存）。

## 五、實作階段與時程估計

| 階段 | 內容 | 估計 | 驗收標準 |
| --- | --- | --- | --- |
| 2A 帳號與雲端存檔 | Supabase 專案、Auth 登入、角色雲端存檔、本機角色匯入 | 1–2 週 | 換裝置登入可接續同一角色 |
| 2B 伺服器行情與真人排行榜 | 行情引擎、伺服器撮合、排行榜與聯賽、防作弊 | 2–3 週 | 兩位真人玩家同賽季排名正確、改前端無法改餘額 |
| 3A 正式收費 | 綠界串接、權益開通、退款流程、發票 | 1–2 週 | 測試訂單付款後 VIP 自動開通、退款後自動撤銷 |
| 3B 訂閱與廣告 | 特約定期定額（或續購提醒）、獎勵廣告/贊助版位 | 1–2 週 | 續訂成功率與廣告收益可量測 |
| 4 成長功能 | 好友聯賽、錦標賽、教學關卡、實況主房間 | 持續 | 留存與付費轉換達標 |

## 六、上線前驗證門檻（避免白做後端）

後端與金流是真金白銀的投入，建議先用現有單機版驗證需求，達標再進 2A：

- 招募 20–30 人試玩：創角完成率 ≥70%、完成第一筆交易率 ≥50%
- 商店購買點擊率 ≥3%（假門測試，先量意願再接金流）
- 7 日留存有回訪玩家（賽季制至少玩滿 7 個交易日）

未達標時，優先改新手教學與玩法，而不是先做後端。

## 七、需要 Huang 決定的事項

1. 註冊 Supabase 帳號並建立專案（免費版即可開始，我會給你逐步操作或代為設定所需的授權方式）。
2. 綠界賣家身分：先用個人賣家起步（額度 20 萬/30 日），或直接以行號/公司申請。
3. 是否購買自有網域（約 NT$400/年），讓遊戲網址更像正式產品。
4. 先做驗證（招募試玩）與 2A 開發並行，或等驗證達標再開發後端。
