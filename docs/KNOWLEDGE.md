# polyrhythm-lab 專案知識庫

> 最後壓縮日期：2026-12-26（初版建立）
> 本檔為 `polyrhythm-lab` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓樂手打開網頁 1 秒就能免費練習任意比例（`3:2`、`4:3`、`5:4` 至 `16:16`）複節奏、自訂每拍重音並搭配超低延遲合成音色與幾何圓盤視覺，擺脫 PolyNome / Soundbrenner 的訂閱鎖與廣告干擾。

### 🏛️ 不可動憲法原則
- 100% 純前端靜態網頁（零後端、免登入、零廣告、零執行期 CDN），`offline.html` 斷網單檔完整可用。
- 嚴格遵守 R020：絕不使用無聲音訊迴圈防休眠；停止即暫停 `AudioContext`。
- 嚴守首發 GH 單線解耦：開發端只做本機驗收提交、交接與 Local 清單登記，由 GH 發布員統一排隊建倉發布。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「雙軌任意比例（3:2/4:3/5:4）視覺圓盤＋重音自訂＋超低延遲音效」——9 人陪審團公投榜 #081（對標 PolyNome / Soundbrenner）。

## 💡 第二層：給人看的技術真相與決策依據

- `2026-12-26`｜iOS Safari 音訊與鎖屏限制｜瀏覽器規定 `AudioContext` 須在使用者點擊手勢中解鎖，且 iPhone 側邊靜音開關／鎖屏／切換 App 都可能中斷 Web Audio；因此介面內必須明文提醒並提供「試聽雙軌音色」鈕。
- `2026-12-26`｜Lookahead 排程精度｜純用 `setInterval` 觸發音效會因 JS 主執行緒卡頓而忽快忽慢；改採 `AudioContext.currentTime` 搭配 120ms 預先排程（`setTimeout` 25ms 巡檢）並由 `requestAnimationFrame` 驅動圓盤指針，才能兼顧音訊精準與視覺流暢。
- `2026-12-26`｜Beta 語系策略｜`v001 · Beta` 先完成 `en` 與 `zh-TW` 完整母語介面，其餘 16 語系保留完整殼層翻譯並對 App 專屬文字使用英文 fallback，既通過 `verify.mjs` 18 語系鍵檢查又節省 Beta 期翻譯成本；`tools/directory-names.json` 則已先完成全 18 語系名稱。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜純 SVG 幾何圓盤＋線性拍格雙操控｜直接點圓盤直覺好懂，但手機上拍數多時圓點偏小；並排提供 ≥ `44px` 高的線性拍格條，兼顧視覺洞察與單手準確點擊。
- `2026-12-26`｜R053 分享收折於「？」｜複節奏訓練機屬個人即時練習工具，為守住主畫面 80/20 極簡，分享按鈕與偏好設定／JSON 備份皆收折於「？」Dialog 內。

### 踩坑與解法
- `2026-12-26`｜`offline.html` 掃描誤擊變數名 `src`｜`tools/verify.mjs` 與 `tools/history.mjs` 以 `/(?:href|src)\s*=/i` 檢查離線檔，Web Audio 變數 `const src = c.createBufferSource()` 會誤觸；改名為 `noiseNode` 並維持嚴格白名單即可。
- `2026-12-26`｜`#fatalReset` 避免使用 `location.reload()`｜`verify.mjs` 禁止 `offline.html` 出現 `location.reload`，改為原地重設記憶體狀態、清儲存鍵、重繪並顯示提示，離線體驗更流暢。
- `2026-12-26`｜R042 公開目錄連結白名單｜`offline.html` 與歷史封存皆保留 `https://peterkuo.github.io/webApps/`，於 `tools/verify.mjs` 與 `tools/history.mjs` 精確剝除該固定網址，其餘外部連結仍全面禁止。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不加入假「搖擺率 Swing」滑桿｜複節奏的本質是等距切分 `A:B`，粗糙扭曲比例反而誤導練習。
- `2026-12-26`｜不載入任何外部音訊樣本或 AI 模型｜避免增加載入延遲與 iOS 記憶體風險，5 種純合成音色即可零依賴即時出聲。

## 📥 第四層：近期討論收件區（待壓縮）

- （目前無）
