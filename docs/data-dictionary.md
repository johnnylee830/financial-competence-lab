# FinLab 資料字典

## 本機儲存與移轉

同一瀏覽器、使用者設定與網站來源下的 IndexedDB 資料庫 `finlab-financial-competence-v1` 以 `sessions` 儲存活動，用 `activities` 儲存本機分派設定。不同裝置、不同網域或連接埠不會同步。活動代碼只對建立它的本機環境有效。記錄以隨機代號區分，重新建立活動會產生新的代號，不自動辨識同一位參與者。

- **sessions.json** 保留 `schemaVersion: 1`、UTC 時間 `exportedAt`、完整 `sessions[]`。匯入時核對整批格式、階段、題號、分數、事件、金額及版本，略過已有的 session ID，不合併或覆寫。保留每次分組與活動代碼，不另複製本機代碼設定。若要比較同一份資料的不同評閱，保留原始檔分開分析。
- **participants.csv** 每列一個匿名活動，含 sessionId、participantId、activityCode、scaffoldMode、scenarioVersion、stage、起訖時間、preScore、postScore、difference、riskPreference、eventCount、numeracy、三項任務的 allocation 與各人工分項。未評分為空白。匯出涵蓋本機全部記錄，不受清單篩選條件影響。
- **events.csv** 每列一個事件，payload 為 JSON 字串。CSV 採 UTF-8 BOM、雙引號欄位、雙寫引號與 CRLF。對可疑的公式開頭文字加單引號，計算所得負差保留數值。CSV 可讀入唯讀預覽，不能重建完整會話。
- 匯出檔含文字作答、操作紀錄、分數及評語。即使沒有姓名，這些內容仍可能辨識個人。避免寫入個資，限制備份存取。不同活動以 id 區隔，建議不要在多個分頁同時編輯同一活動。遇儲存衝突先另存 JSON，關閉過期分頁後核對，以免遺失未儲存資料。

## Session 與任務

| 欄位 | 類型或值 | 解讀 |
| --- | --- | --- |
| id、participantId、code | 字串 | 隨機活動 ID、匿名代號、研究代碼（個人練習為空） |
| version、mode | 字串 | 主情境 1.0 或 1.1，建立時固定的 A、B、C 組，分派方式見 mode_assigned |
| createdAt、updatedAt、completedAt | ISO 8601 UTC | 建立、最近變更、完成後測。含後續評閱時 updatedAt 可晚於 completedAt |
| stage | 列舉 | profile、pretest、story、explore、analysis、decision、reflection、transfer、posttest、report、dynamic |
| profile | 字串對照 | education、interest、motivation、confidence、attitude、risk。中間四題存 1 至 5 及文字，非經驗證量表 |
| pretest、posttest | 題號 → 整數 | 選項從 0 起算。preScore、postScore 為答對數 0–10，未交卷時省略 |
| main、transfer | Work | 各自的 notes、problem、needs、marks、reasons、viewed、comparison、matrix、decision。標記以來源 ID 對應文字陣列。矩陣以商品 ID 對應欄位和值 |
| original、revised、transferDecision | Decision | 原始、反思後、遷移的獨立提交快照。amounts 依商品 ID、目標 ID 兩層記整數本金，reason 記理由。沒有分配的金額不自動認領用途 |
| reflection、revisionDraft、dynamicDraft、dynamic | 文字或物件 | 反思文字、修正草稿、延伸草稿與獨立延伸結果。dynamic 包含 event 與 decision |
| review | 鍵 → {score, note} | main 下有 knowledge、information、risk、argument、reflection。transfer 使用前四項，dynamic 使用 risk、argument。以句點連接，未評為缺鍵或 null |
| events | LogEvent[] | 完整事件順序。資料結構詳見 [TypeScript 型別](../src/types.ts) |

## LogEvent

| 欄位 | 定義 |
| --- | --- |
| eventId、eventType | 隨機事件識別碼與下列事件名稱 |
| sessionId、participantId | 連到活動 id 與匿名代號 |
| scenarioId、scenarioVersion | sofie、transfer 或 dynamic，加上當次材料版本。共用問卷、測驗、報告沿用主情境，延伸事件沿用主版本 |
| scaffoldMode | 事件所在任務的模式，遷移固定為 C。原分組請讀 Session.mode |
| timestamp、sequenceNumber | UTC 字串、活動內自 1 起連續遞增的整數。以序號重建操作，同毫秒可能有多筆 |
| stage、targetId | 當下階段、材料或欄位 ID。遷移的子頁由 stage_enter 的 targetId 區分 |
| payload、schemaVersion | 變更或所見條件的物件，及整數 1。時間表示觸發操作的時刻，無法證明注意力或理解程度 |

| 活動類型 | 事件 | 常見內容 |
| --- | --- | --- |
| 開始與測驗 | session_start、mode_assigned、profile_answer、profile_submit、pretest_answer、pretest_submit、posttest_answer、posttest_submit | 代碼、指定或 random、問卷值、題號與選項、提交分數 |
| 過程 | scenario_open、stage_enter、stage_exit、message_view、news_view、product_view、product_terms_expand、chart_view | 情境、前後階段、材料、時間區間或圖表對象 |
| 探索 | information_mark、information_unmark、note_update、comparison_add、comparison_remove、matrix_update、calculator_use、hint_request、hint_view | 標記、文字、比較集合、欄位及數值、計算假設。完整引導自動展開時記 automatic，不等於主動求助 |
| 決策 | allocation_change、decision_reason_update、decision_submit、feedback_view、reflection_submit、revised_decision_submit | 目標與金額或草稿、理由、當次方案、反思文字 |
| 任務與評閱 | transfer_task_submit、session_complete、dynamic_event_view、dynamic_decision_submit、review_update | 遷移方案、完成主流程、報價變動、延伸提交及評閱快照。session_complete 後仍可有延伸或評閱事件 |

儲存與匯入只防止意外覆寫或格式錯誤，無法提供簽章、監考或研究者身分驗證。

## 嵌入式經驗取樣（EES）

Sofie 主任務在首次進入資訊評估（`explore`）、開始資金配置（`decision`）、提交原始決策並進入反思（`reflection`）時，各提供一則短訊。重整或返回該階段會沿用同一則短訊。未回答就離開會保留為「未作答」，返回後可回覆。提交或明確略過後即結束這次取樣。三種模式使用同一組訊息與量尺，遷移和動態延伸不出現這組短訊。

| eventType | targetId 與 payload |
| --- | --- |
| `ees_prompt` | `sofie-explore-v1`、`sofie-decision-v1` 或 `sofie-reflection-v1`。payload.speaker 是 Sofie |
| `ees_response` | 沿用提示 ID。difficulty、confidence 各為整數 1–5，obstacle 是最長 160 字元的選填文字，空字串表示未填 |
| `ees_skip` | 沿用提示 ID，payload 為空物件，代表學生主動略過 |

難度 1 表示一點也不難，5 表示非常難。信心 1 表示完全沒信心，5 表示非常有信心。回覆是當下自陳，不列入能力評分。沒有出現提示的舊紀錄或未造訪階段沒有 EES 記錄。

`ees.csv` 每則提示一列，含活動、匿名參與者、模式、情境版本、階段、提示 ID、狀態、提示與回覆或略過的時間和事件序號，以及回答欄位。狀態 `answered`、`skipped`、`pending` 分別代表已回覆、已略過、未作答。未回覆的量尺及文字留空。EES 完整事件也包含在 `events.csv` 和 `sessions.json`。
