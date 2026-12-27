# 專案交接（polyrhythm-lab）

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境

- 產品名稱：**複節奏訓練機 Polyrhythm Lab**（Top 100 #081｜音樂音訊與樂器學習，對標 PolyNome / Soundbrenner）。
- 核心價值：零訂閱鎖定、零廣告、純前端靜態網頁（100% 離線可用）。提供雙軌任意比例（`1:1`–`16:16`）同心圓盤視覺化（純 SVG＋可選幾何多邊形連線）、每拍 4 階重音自訂（強拍／一般／弱拍／靜音）、Lookahead Web Audio 超低延遲合成音色（木魚／響棒／低音鼓／柔和鐘琴／數位滴答）、Tap Tempo、進階練習器（自動漸快＋靜音間隔）、本地預設庫＋Undo 與一鍵 JSON 匯出／匯入備份。
- 預設狀態：開箱即載入 `3:2 @ 96 BPM`（A=木魚／B=響棒／首拍強拍），一鍵播放或空白鍵即可互動體驗。
- 地區分類：**(C) 可泛化工具**（無硬地區限定，公開清單不標記 `data-region`）。

## 施工前查核與適用條件

- 查核日期：2026-12-26。已完整讀取工作區入口、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`languages.md`、`legal.md`、`design.md` 核心章節與 `tools/stability-lint.mjs`。
- 本次授權：使用者明確授權直接完成實作、自動化驗收、本機 Git 首次提交、填妥 `tools/directory-names.json` 18 語系、登記 Local `catalog.mjs` 並釋放鎖；**嚴格禁止本對話執行 `gh repo create`、`gh-throttle.mjs`、推送 GitHub 或修改 `webApps`**。
- 主要裝置：全裝置 RWD（桌面 `1280×800` 雙欄平衡＋手機 `390×844` 單手大拇指熱區首屏完整容納播放鍵，按鈕 ≥ `44px`）。
- R020（無聲音訊防休眠）：嚴格遵循，絕不使用無聲震盪器／靜音迴圈防止休眠；停止即 `suspend()`、`pagehide` 即 `close()`。
- R053（分享二分）：純個人即時練習工具，分享按鈕收進「？」說明頁頂端，輸出可讀摘要＋參數連結（`?a=&b=&bpm=...`），不增加主頁按鈕。
- R098／R099（Top Layer Toast 與 Undo）：`#toast` 採 `popover="manual"`；重設重音與刪除預設均附 3.8 秒可點擊 Undo。
- R100（頂列減肥）：`#language` 收折於「？」頂端，頂列僅留標題、`v001 · Beta by TaiOne`、書籤預設鈕與 `?`。
- R042 與意見許願箱：頁首純文字 `v001 · Beta by TaiOne` 不可點擊；「？」底部含 `https://peterkuo.github.io/webApps/` 與 `https://peterkuo.github.io/webApps/feedback/?app=polyrhythm-lab&v=v001&lang=...`，兩者皆保留於 `offline.html` 並精確列入 `tools/verify.mjs` 與 `tools/history.mjs` 白名單。

## 預覽編號與 Beta 標記

- `version.js` 嚴格保持 `const RELEASE = 'v001';`（符合 `sw.js`／`verify.mjs`／`history.mjs` 正則）。
- 頁首顯示 **`v001 · Beta`**（搭低調 `by TaiOne`）。
- 離線單檔：`offline.html` 已由 `node tools/prepare-preview.mjs` 建置並與原始碼一致。
- Beta 暫緩項目（轉正移除 `Beta` 前補齊）：其餘 16 語系 App 專屬字串目前暫採英文 fallback（殼層 18 語系與 `tools/directory-names.json` 18 語系已全數補齊）；轉正前須另通過 5 角色黑盒假人驗貨（Persona QA）。

## 檔案分工、資料保存、版本與快取機制

- `index.html`：語意結構、純 SVG 雙軌圓盤、`?` 設定與說明 Dialog、`#toast` Top Layer、全域錯誤逃生橫幅 `#fatalBanner`、OG meta、`viewport-fit=cover`。
- `style.css`：無印暖紙風 Design Tokens（零 `url()`／`@import`）、`tabular-nums` 防抖動、安全區 `--top-gap`、桌面雙欄與手機緊湊單欄首屏保護、`prefers-reduced-motion`。
- `audio.js`：零依賴 Web Audio Lookahead 合成器（5 種音色、獨立音量／4 階重音、安全 `suspend()`／`close()`）。
- `app.js`：狀態管理（`localStorage` 鍵 `polyrhythm-lab.state.v1` 與 `polyrhythm-lab.language`，含 `schemaVersion: 1` 安全驗證與損毀降級）、URL 分享參數解析、SVG 互動圓盤與幾何多邊形、Lookahead 排程與 rAF 視覺同步、Tap Tempo、進階練習器、預設庫與 Undo、JSON 匯出／匯入、鍵盤快捷鍵。
- `locales.js`：18 語系殼層完整＋`en`／`zh-TW` App 介面完整（其餘 16 語系 Beta 期英文 fallback）。
- `site.js`：SW 更新保護（`canApplyUpdate()` 回傳 `!isPlaying`）＋ GoatCounter 固定路徑 `/polyrhythm-lab/`（僅限 `https://peterkuo.github.io/polyrhythm-lab/` 線上頂層瀏覽）。
- `sw.js`：瀏覽器／主畫面獨立快取隔離，含 `./audio.js` 全數本地資源。
- `download.js`／`versions.js`／`history/index.json`（首版 `[]`）／`tools/blocked-versions.json`（`[]`）。
- `tools/icons.mjs`：純 Node 產生 3:2 同心圓盤圖示（`icons/app-180.png`、`192`、`512`）。
- `tools/directory-names.json`：18 語系當地顯示名稱已完成並通過驗證。

## 本機預覽、測試、建置與待發布規格

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- **GH 發布員待辦規格（本對話未執行）**：
  - GitHub 儲存庫：`<owner>/polyrhythm-lab`（公開、分支 `main`、Pages 來源 `main` 根目錄）
  - 預期正式網址：`https://peterkuo.github.io/polyrhythm-lab/`
  - 英文 About：`Pure, ad-free dual-track polyrhythm trainer with interactive visual disc, custom beat accents, and low-latency offline Web Audio.`
  - 公開清單標記：加上 `Beta` 標籤，無 `data-region`
  - 建倉並確認 Pages 部署成功後，投遞 `directory-queue` 並刷新 Local `catalog.mjs`
- **Local 測試清單**：於 `webapp-kit` 執行 `node tools/catalog.mjs --add polyrhythm-lab "複節奏訓練機"` 與 `--refresh` 完成登記。

## 已測項目與結果、實機待測項目

- **`node --test tools/verify.mjs`**：**19/19 PASS**（含 18 語系鍵完整性、`directory-names.json` 驗證、`offline.html` 完整性與授權、`history.mjs` 白名單與隔離、GoatCounter 隱私隔離、SW 隔離與 `preview.mjs` 放行清單、無孤兒互動控件）。
- **`node tools/stability-lint.mjs polyrhythm-lab --strict`**：**PASS（0 error, 0 warn）**。
- **無頭 Microsoft Edge CDP 實測**：
  - JS 語法（`node --check`）：全數 8 支 JS 通過。
  - 桌面 `1280×800`：0 `console.error`／`pageerror`／HTTP ≥ 400、0 水平溢位、0 裁切或遮擋控件、`#playBtn` 在首屏（`bottom=667`）、完整走通 `3:2` → `4:3` → 交換 `3:4` → 拍格與 SVG 圓點點擊切換重音 → BPM 加減 → 播放／停止 → 重設重音＋Undo → `?` 說明與預設儲存／刪除／Undo → `zh-TW`／`de`／`ar` RTL 切換 → 重新載入 `localStorage` 還原 → URL 分享參數還原 → 損毀 `localStorage` 容錯還原。
  - 手機 `390×844`：0 溢位、0 遮擋、0 過小按鈕、`#playBtn` 完整落在首屏內（`bottom=838 <= 844`），`zh-TW`／`de`／`ar` RTL 皆無水平溢位。
  - `file://offline.html` 實開：0 錯誤、0 溢位、互動切換正常、顯示固定離線版提示、不含 SW／更新按鈕。
- **待實機驗證項目**：
  - iPhone／iPad Safari 實體機：側邊靜音開關行為、鎖屏／切換 App 音訊恢復、頂部動態島與瀏海模糊區留白、主畫面安裝名稱與獨立快取手動更新。
  - Android Chrome 實體機：安裝體驗、觸控震感／音訊延遲體感。
  - 正式上線後：GoatCounter `/polyrhythm-lab/` 請求入帳確認、社群分享預覽與 `webApps` 目錄同步驗收。

## 已知限制與下一步

1. 目前為 **Beta 試作版**（`v001 · Beta`），`zh-TW` 與 `en` 為完整母語介面，其餘 16 語系 App 專屬字串暫為英文 fallback。
2. 等待常駐窗口「**GH 發布員**」單線建倉、推送、啟用 Pages 與投遞 `directory-queue`。
3. 後續若規劃轉正（移除 `Beta`），補齊 16 語系翻譯並執行 5 角色 Persona QA 與實機 iOS/Android 音訊驗收。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:10:39.700Z
- **GitHub 儲存庫**：https://github.com/peterkuo/polyrhythm-lab（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/polyrhythm-lab/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs polyrhythm-lab --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 回補（v002）
- 2026-12-27：補齊全域 `[hidden] { display: none !important; }`（R105/R143）與 `#toast:not(:popover-open):not(.show) { display: none; }`（R098/R154）；將 `#helpDialog` `.dialog-head` 改為 `position: sticky; top: 0;` 並加 `#savedPresetsSection { scroll-margin-top: 72px; }`，修復開啟預設捲動時關閉鈕被裁切於視窗外之問題（`y=-82`）；同步 `index.html` 至 `v002 · Beta`、重建 `offline.html` 並封存 `history/v001.html`。
- 驗收：`tools/verify.mjs` 19/19 PASS、`stability-lint` 0 error、`stability-smoke` 8/8 PASS。
