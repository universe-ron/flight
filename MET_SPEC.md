# MET_SPEC — Flight 航空氣象練習開發規格

版本：2026-12-14｜適用：長榮 EVA MPL 86 班期中考準備
Repository: universe-ron/flight｜branch: main｜題庫: assets/met.json

## 0. 給 Codex 的執行指令與規格優先順序

閱讀本文件及現有 index.html、app.js、style.css、assets/met.json，再實作 MET 頁面，使其還原 ChatGPT 練習體驗。以最後一次使用者修正優先：**所有題型、所有已出題目均須同步，不只是填充題；網站與對話使用同一份題目及答案，不另外生成縮寫版本。** 保留其他 Flight 功能及舊題、既有學習紀錄。不要將本規格解讀成此次文件提交已授權修改程式或題庫；本次提交只新增 MET_SPEC.md，實作留待使用者交給 Codex 的後續工作。

本規格區分「已確認要求」、「現況」、「實作建議」及「未確認事項」。實作建議是達成既定體驗的技術方法，不是新增使用者要求。若有衝突，使用者最新明示指令優先。不得把助手先前的推測當作使用者指令。

現況（2026-12-14 實際讀取 main）：78 筆題目，28 筆舊格式填充、41 筆簡答、9 筆選擇。先前已提交 Q091–Q160 相關題目，其中 Q111–Q130 填充已存在；舊填充缺 id 等欄位，部分匯入解析被縮短。Q001–Q090 完整原題未全部取得，不得聲稱已完整同步。前端已有三題型、逐題核對、答案展開、熟練度及題型篩選的初步實作，但尚無部署後操作驗證。後續應逐筆核對原對話，不要用摘要重建並冒稱原題。題庫累計與正式練習題號是不同概念。

## 1. 出題規則、範圍與數量

- 例行每次恰好 10 題；使用者當次要求再 20 題、20 題填充等，則該次恰好 20 題並遵守指定題型。不是固定每次都 20 題，也不是固定題型比例。
- 最新範圍：PPT 1.pdf、PPT 1_Ron.pdf。Ron 的手寫筆記、畫線、圈選、補充公式、老師強調觀念優先；PPT 1 原始教材核對。先前手動練習指定第 68 頁以前，該輪依此限制；例行任務原文限定兩份 PPT 1，沒有永久第 68 頁上限的明示要求。不要自動推進 PPT 2–8。
- 每次實際重新開啟兩份教材，必要時渲染頁面查看手寫筆記、圖表、公式；不能只靠文字擷取或猜測。無法取得筆記時明示，不能冒稱已看過。網站本身若沒有教材存取能力，應由出題端 AI 完成，不假裝網站能讀私人檔案。
- 優先 EVA 57_MET_Midterm_2.pdf 及其他 MET 考古，僅選與目前筆記相符者，保留英文原題、原選項、原題型；依教材實際頁碼排序。考古不足再依筆記自編，明確標示「教材改編／筆記改編／自編／重點複習」等實際性質，不偽造來源。沒有考古的觀念可先跳過，不必每頁大量自編。
- 從教材前面依頁碼循序推進，優先未練習筆記考點；重要舊考點可換角度複習並標示，不能隨機混合不同章節。計算題保留計算步驟；需要畫圖的題目保留圖示要求，不能以不相關的文字取代。
- 支援填充、選擇、簡答三類；計算可屬於其中適合的類型，不必新增第四種固定題型。考古選項及題型不可為了方便批改而改寫。
- 【AI】辨識手寫筆記、對應考古與教材、判斷考點是否重複、產生新題與因果解析、核實來源。網站的普通 JS 不具備這些能力。

## 2. 題目呈現與語言時機

每批顯示日期（如有）、範圍、題號、題數；每題獨立卡片，依序呈現：
1. Q 編號、教材檔名／頁碼、章節或題目性質。
2. 英文題目（主要、粗體）。
3. 繁體中文題意（作答前即可看見，與英文同時呈現；不應在翻譯中洩漏答案）。
4. 對應作答控制。
5. 顯示答案與解析／隱藏答案控制。

答案、中文因果解析及支持答案的教材原文預設隱藏；作答核對或主動展開才顯示。選擇題選完立即顯示本題結果；其他題不受影響。不需等整批交卷。不強制先作答才能看答案。英文選項保留原樣，沒有要求預設逐項翻譯或新增全站語言切換。中文使用繁體，航空英文術語保留。網站與對話的英文題目、中文題意、選項、答案、解析、來源逐字同步，不以摘要替代。

## 3. 三種作答互動

### 填充題 fill
題目使用 ___ 標記空格，提供英文／數值輸入框、確認答案、獨立顯示／隱藏答案。輸入後確認即批改本題。答錯可修改重試；不要鎖住整批。多空格若實際出現，需保留每空順序及各自接受答案，不把所有空格混成一組同義詞。現有題庫以單空為主，多空資料結構屬實作建議，不要求改寫既有題。

### 選擇題 choice
依原順序顯示 A、B、C、D 等實際選項，單選題使用 radio；點選立即判定正誤並展開本題答案與解析。保留原選項數量，不硬補四個選項。不自動跳下一題、不等待總交卷。若原題有其他選擇形式，先保留原題型，不能自行假設多選規則。

### 簡答題 short
英文題目及中文題意，讓使用者先在心中或口頭回答，再點獨立顯示／隱藏答案。現行對話並不強制輸入簡答文字或自動評分；可用「需要複習／已熟練」自評。若未來使用者要求輸入自由文字並自動批改，才啟用 AI 語意判斷；不能以字串完全相等判定整段簡答錯誤。計算簡答展開後列出公式、代入、步驟、單位及結果。

## 4. 答案判定與替代答案

- answers[0] 是主要英文答案；其餘是已確認可接受的替代答案。不能只接受第一個。
- 確定性填充可做 Unicode NFKC、去首尾空白、英文大小寫不敏感、Unicode 負號轉 ASCII 負號；已知等價的正號、數字格式依題目處理。保留負號及單位語意，不能無條件刪除標點、單位或數字分隔符造成誤判。既有實作有正號正規化；不要因此將正負數混為一談。
- 同義詞需符合該空格語法與物理意義，例如 lower/less/smaller；縮寫 IR/infrared 若題目允許則接受。數值替代依題目明確的近似條件，不設定全題庫通用誤差百分比。教材指定 27 ft/mb 時不能自動接受常用粗估 30。
- 選擇題依正確選項判定，不需 AI。資料應能定位正確選項，現有資料使用 answers 與 options 字串比對；若後續採穩定選項 ID，須保留原順序及向後相容。
- 【AI】只有無法由明確替代答案判斷的語意等價、自由簡答、因果關係、部分正確及未預列但合理的表達才需要語意判斷。不要用模糊字串相似度冒充理解。若沒有 AI 服務，維持確定性比對及簡答自評；未知答案可標示需人工確認，不冒稱 AI 已批改。AI 接入方式、模型、分數制、API 預算均未指定；不在前端暴露 API key，不強制增加付費服務。
- AI 判斷須依題目、標準答案、必要考點、來源及單位，區分核心正確與矛盾內容；不因文法小錯否定正確航空觀念，也不因關鍵字出現就接受錯誤因果。若新增替代答案至正式題庫，先核實並維持兩端一致，不由任意使用者輸入直接改寫答案庫。

## 5. 批改與解析

每題核對後顯示 Correct — 正確／Incorrect — 再複習，立即展開：
- Answer｜英文答案
- Explanation｜中文解析：繁體中文說明為什麼，交代因果機制，不只是重述答案。計算分步並標示單位、假設及近似。
- Original Text｜教材原文或可辨識筆記內容：如實引用支持答案的短句或圖示標示，與補充推導分開。
- 出處：教材完整檔名、實際 PDF 頁碼、章節；考古另列原始檔名、題號或頁碼。

顯示答案不等於答對。簡答自評不冒充客觀批改。重試更新本題狀態；修改填充答案後應避免保留過時的正誤標記。進度可呈現已作答／已複習、答對、答錯、已熟練、需要複習，區分客觀作答與自評。沒有要求部分給分、限時、排行榜或強制整批交卷。

## 6. 來源完整性

每題有可核實的教材索引，不能編造頁碼、章節、考古題號、手寫內容或英文原文。原文有語病時保留原文，必要時另外註明正確術語；不要默默改寫成引文。筆記、教材原文、考古原題、補充推導分欄或清楚標示。來源不足時標記未核實，不將猜測寫成已核實。既有題目缺原文或章節時，前端正常顯示現有欄位，後續由 AI 回到原始教材補齊。不得上傳完整教材、私人筆記、原始 PDF 或大量原文；只同步題目、答案、解析、必要短句及索引。

## 7. 錯題與熟練度

- 每題可標「需要複習／已熟練」，可更改。答錯可列入待複習（現有網站會自動標記需要複習）；答對不必強制標熟練。
- 提供重練錯題／需要複習題、全部重練；題型篩選為現有網站功能，保留。
- 顯示／隱藏答案互不影響。重新練習清除本輪作答狀態，不應無意刪除長期熟練度。
- 現有網站使用 localStorage（flight-met-mastery-v1），保留已有資料；使用穩定題目 ID，舊題可沿用 prompt 作 key，遷移時映射既有紀錄。跨裝置帳號同步未要求，不宣稱已支援。
- 【AI】選擇重要舊題換角度、判斷是否已覆蓋考點需要語意理解；本機錯題篩選、計數與標記不需 AI。沒有指定間隔重複演算法或熟練度百分比，不自行強制新增。

## 8. 每日練習與進度

例行任務「MET 每日循序練習」每回 10 題；手動指定 20 題優先。歷史正式進度 Q001–Q090，第二輪 Q091 起，後續手動題已到 Q160，下一回 Q161（上一回指定 PPT 1 第18頁起）。不要因舊排程 prompt 寫 Q091 就重置進度；先核對最新實際發送及題庫，保留舊編號，不以網站總筆數推算題號。先前 Q001–Q090 含 PPT 2 歷史題，保留供複習但暫停新章節推進。
每回記錄本回範圍、題號、下一起點；依頁碼循序、避免重複，覆蓋後複習易錯題。例行任務曾改為每 5 小時、台灣時區，至 2027-01-31；這是歷史排程設定而非網站必須硬編碼的頻率，執行前以實際排程為準。期中考預計 2027 年 1 月，確切日期尚未確認；確認後考試當日及以後停止發送。不要自行猜考試日。網站靜態頁面不負責背景排程；既有 ChatGPT 排程負責出題與同步，Codex 不另建重複排程。

## 9. GitHub 資料契約

現有 assets/met.json 為 JSON array；舊欄位 prompt (string), answers (string[]), note (string) 必須保留。現有擴充欄位 id, type, translation, source, options 亦保留。以下為向後相容的建議契約，新增題完整填寫可核實欄位，舊題缺欄位不應造成崩潰：

```ts
type MetQuestion = {
  id?: string; // 新題 Qxxx，穩定且唯一
  type?: "fill" | "choice" | "short";
  prompt: string;
  translation?: string;
  answers: string[]; // 第一項主答案，其餘已確認替代答案
  note: string; // 完整中文因果解析，不縮寫
  options?: string[]; // choice 原選項順序
  source?: string; // 檔名、實際頁碼、章節、考古索引
  original?: string; // 已核實支持答案的短原文或筆記內容
  origin?: string; // 考古／教材改編／筆記改編／自編等
};
```

original 是現有前端可讀取的欄位；origin 是建議補充欄位。可選欄位不代表新題可任意省略來源；未知時明示缺失。舊題 type 缺失時依 ___ 判定 fill，否則 short；有明確 type 時以該值為準。不要把多空題答案陣列誤用為多個空格的順序；若需要擴充，先定義獨立 blanks 欄位及測試，保留 answers 相容性。不要把 JSON 改成另一個根物件、刪除舊欄位或重排舊題造成紀錄失效。

## 10. 實際出題、作答、批改範例

以下取自本 Session 已呈現題目，展示互動而非新題，不得再次新增重複資料。教材原文引述僅採此前對話已列出的內容；本規格整理未重新核對 PDF，正式補齊資料時須回原檔核實。

### A. 填充題（Q119）

PPT 1_Ron p.31｜筆記改編

**At an airport above MSL, if the air column is warmer than ISA, QFF is ___ than QNH.**

正海拔機場，空氣柱比ISA暖時的氣壓比較。

輸入英文答案或數值：[ lower ]　[確認答案]　[顯示答案]

核對後：✓ Correct — 正確

Answer｜lower（接受 less、smaller）

Explanation｜暖空氣密度較小，向下換算到MSL時氣壓增加較少，因此QFF小於QNH。

出處：PPT 1_Ron.pdf，第31頁，Appendix B. Standard Conversion Chart（前次對話所列筆記索引，正式補齊時核對章節及手寫內容）。

輸入 higher → Incorrect — 再複習；顯示同一答案及原因。可修改再確認。按隱藏答案後本題答案區收合，不影響其他題。

```json
{
  "id": "Q119",
  "type": "fill",
  "prompt": "At an airport above MSL, if the air column is warmer than ISA, QFF is ___ than QNH.",
  "translation": "正海拔機場，空氣柱比ISA暖時的氣壓比較。",
  "answers": ["lower", "less", "smaller"],
  "note": "暖空氣密度較小，向下換算到MSL時氣壓增加較少，因此QFF小於QNH。",
  "source": "PPT 1_Ron.pdf p.31",
  "origin": "筆記改編"
}
```

### B. 選擇題（Q135）

PPT 1 p.7｜教材改編

**Why must an air parcel be sufficiently small?**

為什麼氣塊又必須足夠小？

A. To ensure that it contains no water vapor.
B. To ensure that its properties are approximately uniform.
C. To prevent it from expanding.
D. To maintain a constant temperature at all altitudes.

點 B 即顯示 Correct；點 C 即顯示 Incorrect，兩者均展開本題解析。

Answer｜So that its assigned properties are approximately uniform.

Explanation｜氣塊如果太大，內部不同位置的溫度、氣壓及濕度可能差異很大，就不能合理地用一組物理量描述整個氣塊。

Original Text｜Small enough so that the properties assigned to it are approximately uniform.

出處：PPT 1.pdf p.7 — 4.2.1 Air Parcel。

```json
{
  "id": "Q135",
  "type": "choice",
  "prompt": "Why must an air parcel be sufficiently small?",
  "translation": "為什麼氣塊又必須足夠小？",
  "options": [
    "To ensure that it contains no water vapor.",
    "To ensure that its properties are approximately uniform.",
    "To prevent it from expanding.",
    "To maintain a constant temperature at all altitudes."
  ],
  "answers": ["To ensure that its properties are approximately uniform."],
  "note": "氣塊如果太大，內部不同位置的溫度、氣壓及濕度可能差異很大，就不能合理地用一組物理量描述整個氣塊。",
  "original": "Small enough so that the properties assigned to it are approximately uniform.",
  "source": "PPT 1.pdf p.7 — 4.2.1 Air Parcel",
  "origin": "教材改編"
}
```

選項正解與完整英文解析答案措辭不同時，保留兩者；上述 answers 用於既有程式的選項比對，若要逐字呈現對話的完整英文答案，可另增 displayAnswer（實作建議），不要改寫原選項。

### C. 簡答題（Q147）

**Why is the stratosphere generally a calm layer?**

為什麼平流層通常比較平穩？

[顯示答案與解析]（無須輸入或交卷）

Answer｜Because it is generally stably stratified and contains very little water vapor.

Explanation｜穩定的溫度分布抑制垂直對流，加上水氣含量很少，因此一般天氣活動較少，但不代表完全沒有亂流。

Original Text｜Very little water vapor. It a calm layer.

出處：PPT 1.pdf p.15 — Stratosphere。

[需要複習] [已熟練] [隱藏答案]

若未來啟用 AI 自由文字批改，例：Stable stratification and very little moisture. 可視為語意等價；There is no turbulence at all. 則不能接受。此為 AI 功能示例，並非要求現行簡答強制輸入。

### D. 計算簡答（Q140）

**Using the textbook values of 15°C at sea level and −56.5°C at 11 km, calculate the average temperature lapse rate.**

利用教材海平面15°C及11 km處−56.5°C的數值，計算平均溫度遞減率。

[顯示答案與解析]

Answer｜6.5°C/km, approximately 2°C per 1,000 ft.

Explanation：
1. 溫差 = 15 − (−56.5) = 71.5°C。
2. 高度差 = 11 km。
3. 71.5 ÷ 11 = 6.5°C/km。
4. 1,000 ft = 0.3048 km；6.5 × 0.3048 = 1.9812°C/1,000 ft。

Original Text｜Tropopause – 11 km; −56.5°C; 15°C（圖示文字）。

出處：PPT 1.pdf p.9 — 4.3 Vertical Structure。

### E. 考古題呈現

例：EVA 57_MET_Midterm_2.pdf p.1 的「Why do pilots need to know the tropopause?」保留英文原題及原題型，附中文題意；展開英文答案及因果解析，並列對應 PPT 1 實際頁碼及考古檔案頁碼。此題在歷史練習已出現，不再作為新題；教材精確索引須回原檔核實，不能從本示例猜頁碼。

## 11. 驗收清單（Codex）

- 讀取 78 筆現有資料不報錯；舊題可練習；新增資料契約向後相容。
- 填充 lower、LESS、smaller 可正確核對；higher 判錯；負號與數值語意不被破壞。
- 選擇題點選即判定；原選項順序不變；其他題不展開。
- 簡答不強制作答，答案獨立顯示／隱藏；計算步驟完整。
- 答案、解析、原文預設不顯示；中文題意作答前可見；手機版可正常操作。
- 錯題篩選、重練、熟練度變更與重新載入後保留；不把揭曉答案計為答對。
- 來源欄位缺失時不捏造、不崩潰；可辨別教材與考古。
- 題庫匯入逐題核對對話原文；缺失 Q001–Q090 原題先列缺口，待取得後補入；不要以本規格示例替代完整歷史資料。
- 測試 JSON、JS 語法及實際瀏覽器操作（桌面／手機尺寸），確認其他 Flight 頁面不受影響。區分 commit 成功與部署測試成功。
- 不增加未要求的強制限時、題型比例、AI 評分門檻、付費服務或帳號系統。

## 12. 給未來 ChatGPT 的 GitHub 自動同步指令（可直接複製）

每次為 Ron 產生 MET 練習時，遵守 MET_SPEC.md 與使用者最新指令。例行恰好 10 題，手動指定數量優先。重新開啟 PPT 1.pdf 與 PPT 1_Ron.pdf，核對筆記及考古，依最新進度出題。先確定完整題目資料，再用同一資料生成對話互動題及 GitHub JSON，所有題型都同步，不只填充題。英文題目、中文題意、選項、答案、替代答案、完整中文解析、來源、原文、題號必須一致；不可縮寫或另外改寫網站版本。

同步操作：
1. 使用已授權 GitHub connector 或等效 Git 操作，讀取 universe-ron/flight 的 main 分支 assets/met.json 最新完整內容及 blob SHA；必要時讀取 MET_SPEC.md 最新版本。無權限或讀取失敗則停止寫入並明示。
2. 解析 JSON array，保留所有舊題、未知欄位及順序。檢查 id、正規化 prompt 及語意重複（【AI】）；相同原題不重複新增，刻意換角度的重點複習若題目實質不同可新增並標示。舊題缺 id 不任意覆寫；遇同 id 不同內容或疑似舊版縮寫，先核對原對話及來源，未確認不要覆蓋。
3. 以完整新題資料追加；若是明確授權修正既有題，僅更新對應欄位並保留其他欄位及紀錄。不得因同步順便修改 app.js、index.html、style.css 或其他檔案。
4. 驗證 JSON 可解析、根為 array、prompt 非空、answers 非空、note 存在、題型正確、選擇題答案對應原選項、填充有空格、id 無衝突；核對所有既有題仍存在。只同步必要題目與短來源索引，不上傳教材或私人筆記。
5. 以最新 SHA 更新 assets/met.json 至 main，commit message 例如 Add MET practice Q161–Q170. 遇並行衝突，重新讀取最新版本、重新去重合併再提交；不可強制覆蓋。
6. 提交後重新讀取 main 的 assets/met.json，解析並驗證所有新增資料、原有資料、總數及內容一致性。只有驗證成功才回報同步成功；無新增則說明去重結果，不做空提交。若提交成功但驗證失敗，分別說明。
7. 回報本回題號、教材範圍、下一起點、原有題數、新增題數、跳過重複題數、累計題數、同步結果、commit URL 及網站入口 https://universe-ron.github.io/flight/#met 。網站部署尚未驗證時明示，不把 GitHub 寫入當作瀏覽器測試。
8. 考試確切日期確認後，當日及以後停止例行發送；不自行重建排程。若使用者只要求規格文件或其他非出題工作，不觸發題庫同步。

## 13. 尚待核對事項

本文件依目前可讀取的對話、歷史要求及實際 repository 資料整理。未取得 Q001–Q090 完整逐題原文、所有手寫頁面及歷次完整對話；不能宣稱無遺漏。沒有明示的 AI API、自由簡答評分標準、多空格式、跨裝置同步及精確考試日期，均不視為已確定要求。若後續找到更晚的使用者修正，以其為準。此文件提交不修改網站程式、題庫或排程。
