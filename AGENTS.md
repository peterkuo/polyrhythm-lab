# polyrhythm-lab 專案規則

此為獨立的 GitHub Pages 純靜態 Web App（**複節奏訓練機 Polyrhythm Lab**，Top 100 #081）。先讀相鄰共用庫 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案特有需求與例外優先。協作溝通使用繁體中文（台灣）。

- 開工前依固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區，不主動讀取其他專案。
- 寫入前先在 `../webapp-kit` 執行 `node tools/lock.mjs acquire polyrhythm-lab ...` 取鎖；完成、交接或收尾時釋放。
- App 交付內容有變動時，於首次預覽前執行 `node tools/prepare-preview.mjs` 準備下一版並重建 `offline.html`，接著跑 `node --test tools/verify.mjs` 與共用庫 `node tools/stability-lint.mjs polyrhythm-lab --strict`。
- **嚴禁使用無聲音訊防休眠（R020）**：本工具僅於播放期間依排程合成實際可聽打擊音，停止時呼叫 `AudioContext.suspend()`、離開頁面呼叫 `close()`，絕不輸出無聲持續訊號。
- **Beta 標記與轉正門檻**：目前為 `v001 · Beta`（`version.js` 維持嚴格 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。`zh-TW` 與 `en` 為完整母語介面，其餘 16 語系殼層字串完整且 App 專屬字串暫採英文 fallback；轉正移除 `Beta` 前須補齊全 18 語系並通過 5 角色黑盒假人驗貨（Persona QA）。
- **公開範圍與新 App 首發解耦**：本 App 為 **(C) 可泛化工具**（無硬地區限定，公開清單不加 `data-region`）。首發 GH 建倉、推送、Pages 啟用與 `directory-queue` 投遞統一交由常駐窗口「GH 發布員」單線排隊處理。

## 本專案特有需求

- 雙軌任意比例（`1:1`–`16:16`）同心圓盤純 SVG 幾何視覺化（含可切換內接多邊形連線），支援直接點擊圓點與下方拍格切換 4 階重音（強拍／一般／弱拍／靜音）。
- Web Audio Lookahead Scheduler（`scheduleAheadTime = 0.12s`、`lookahead = 25ms`）搭配 5 種純合成免音檔音色（木魚／響棒／低音鼓／柔和鐘琴／數位滴答），獨立軌道音量／靜音、BPM 基準（`A`／`B`／`cycle`）、測速（Tap Tempo）、自動漸快與靜音間隔練習器。
- R053 分享歸類：個人即時練習工具，分享按鈕收折於「？」頂端，同時複製可讀參數摘要與 `?a=...&b=...&bpm=...` 分享連結。
- 資料持久化含 `schemaVersion: 1` 安全包裝、預設組合增刪 Undo（R098/R099）、一鍵 JSON 匯出／匯入備份，以及 PWA 加入主畫面引導。
