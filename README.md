# FinLab ｜ 情境式金融能力學習與評量系統

**Financial Competence Learning Lab** 是以繁體中文設計的教育研究原型。學生扮演 Sofie 的朋友，為 €5,000 的畢業禮金安排考照、購車、應急與彈性資金。系統保留資訊判斷、推理與修正歷程，讓研究者能追溯學生如何面對期限、風險與彼此衝突的資訊。

[開啟線上展示](https://johnnylee830.github.io/financial-competence-lab/) · [金融教室](https://johnnylee830.github.io/financial-competence-lab/#/lessons) · [研究者工具](https://johnnylee830.github.io/financial-competence-lab/#/research)

![FinLab 首頁，選擇引導程度](docs/screenshots/home.png)

## 學習目標與理論

知道公式，仍可能忽略資金到期日。依 Kraitzek 與 Förster（2023）的整合架構，FinLab 將個人先備條件、情境中的問題解決和可觀察表現連結起來，練習辨識需求、核對來源、整合商品條款、配置有限資金與論證決策。五個階段為問題察覺、資訊評估、分析與整合、決策、反思與重組，正式提交前可往返修改。

| 模式 | 可使用的學習支援 |
| --- | --- |
| A 完整引導 | 整理表、引導問題、不同案例示範、空白矩陣、利息試算、魔法三角形 |
| B 部分引導 | 自選提示、商品比較、選填評級與分析工具 |
| C 自主決策 | 原始材料、自由筆記、基本計算器、配置與決策報告 |

三種模式使用相同資料。研究者可用本機活動代碼指定或隨機分派，建立後固定。Sofie 1.0 為預設順序，1.1 保留開場訊息並反轉其他親友的順序。

## 如何體驗

1. 選擇模式或輸入活動代碼，建立匿名活動，填寫六題背景問卷與十題知識前測。
2. 閱讀故事與聊天內容，標記重要或待查證的資訊，核對模擬新聞、走勢與商品條款。引導組可將選項加入比較，自填矩陣。
3. 按資金使用時間軸選擇用途，輸入各商品本金並寫下理由。確認提交後原始回答鎖定。閱讀回饋，提交反思與修正或維持原案的理由。
4. 所有組別獨立完成小安的 NT$60,000 獎學金任務及十題後測。成果頁提供測驗解析、能力分項與決策對照。可另做「駕訓費調漲」延伸任務。
5. 「我的學習紀錄」可續作。「金融教室」提供十個生活案例與理解檢核。測驗、自主作答與遷移期間限制教材使用。

| 查看市場走勢與筆記 | 按用途檢查配置 |
| --- | --- |
| ![選擇週數、對照新聞與走勢](docs/screenshots/explore.png) | ![圓環、長條與用途時間軸](docs/screenshots/allocation.png) |

![成果報告中的前後測、可用本金與待評閱構面](docs/screenshots/report.png)

[手機首頁截圖](docs/screenshots/mobile.png) · 截圖中的紀錄均由瀏覽器測試產生。

## 本機執行與部署

建議使用 Node.js 24 LTS 和 npm。無須 API 金鑰。

```sh
npm ci
npm run dev
```

開啟終端機顯示的網址，預設為 [localhost:5173/financial-competence-lab/](http://localhost:5173/financial-competence-lab/)。執行下列指令檢查正式版本。

```sh
npm run lint
npm test
npm run build
npm run test:e2e
```

端對端測試會以 Playwright 開啟剛建置的 dist，並更新 docs/screenshots。Windows 預設使用 Chrome，其他平台可先執行 `npx playwright install chromium`。可用 `PW_CHANNEL` 選擇已安裝的瀏覽器通道。正式部署用 Vite 子路徑和雜湊路由，在 GitHub Pages 選擇 GitHub Actions 後，推送 main 會執行[驗證及發佈流程](.github/workflows/pages.yml)。

前端採 React、TypeScript、Vite、CSS、Lucide 和互動 SVG。情境與鷹架由 [scenario](src/scenario.ts) 和 [scaffold](src/scaffold.ts) 控制。[測驗](src/assessment.ts)、[學習流程](src/session.ts)、[金融試算](src/explore/finance.ts)、[資金規則](src/decision/engine.ts)、[教學回饋](src/decision/feedback.ts)、[評量規準](src/research/rubric.ts)、[事件](src/events.ts)、[本機儲存](src/storage.ts)與[資料交換](src/research/exchange.ts)分開維護。

## 研究使用與限制

- 研究者工具可篩選、評閱、匯出 participants.csv、events.csv、sessions.json。CSV 支援試算表閱讀及唯讀匯入預覽。跨裝置要移轉完整紀錄，請匯入 JSON。重複 ID 不會覆蓋既有紀錄。
- Sofie 在資訊評估、資金配置和反思各發一則 EES 短訊。三種引導模式的提問一致，可略過，回覆不列入評分。研究者在「檢視與評閱」的「EES 回覆」頁籤查看單筆活動，或在研究者工作區匯出全部活動的 `ees.csv`。
- 資料只在目前瀏覽器的 IndexedDB。無帳號驗證或中央同步，共用裝置的其他使用者也可檢視。請勿輸入個資，請在清除網站資料前備份。開放式題目由人員評閱，未評分顯示「待評閱」。風險偏好獨立呈現。
- 商品與行情均為虛構，僅供教學。題庫、問卷、規準未經信效度驗證。這套原型未證實具學習成效，亦未使用 TFK 或 TFL 標準化測驗。

[理論對應](docs/research-framework.md) · [情境與資金規則](docs/scenario-design.md) · [評量指南](docs/assessment-rubric.md) · [資料字典](docs/data-dictionary.md)

## 參考文獻

Kraitzek, A., & Förster, M. (2023). [Measurement of Financial Competence—Designing a Complex Framework Model for a Complex Assessment Instrument](https://doi.org/10.3390/jrfm16040223). *Journal of Risk and Financial Management, 16*(4), 223. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本專案將理論、Sofie 故事與規準構想轉寫為繁體中文數位活動，自訂金額、期限、教材、題庫、遷移及延伸任務。詳見 [LICENSE](LICENSE)。
