import { useState } from 'react'
import { BookOpen, ArrowRight, ChevronRight, RefreshCcw } from 'lucide-react'
import { steps } from './scaffold'

type Lesson = [string, string, string, string, string, string, string, string, number, string]
const lessons: Lesson[] = [
  [
    '金融知識與金融能力',
    'Financial competence',
    '知道名詞和公式只是起點。面對有限資源，還要找出需求、查核資料，選擇可行方案並說明理由。',
    '小晴能背出利率定義，卻忘了下週要繳社費。',
    '看看她如何調整',
    '她把帳單依日期排列，先核對存款何時能領，再說明為何保留 800 元。這些動作讓知識轉化成可觀察的表現。',
    '哪個行動最能展現情境中的金融能力？',
    '默寫所有名詞｜說明所選方案如何符合付款期限',
    1,
    '能把條件與後果連起來，才看得到知識如何用在眼前的問題上。',
  ],
  [
    '儲蓄與投資',
    'Saving & investing',
    '儲蓄常用來保存可動用的資金。投資是用資金取得資產，期待未來收益，也須承擔價值下降的可能。',
    '文文把 1,000 元分為下週的交通費和未指定用途的錢。',
    '模擬價格變化',
    '若把 400 元換成股票，價格下跌 20% 後只值 320 元，未投入的 600 元不受這次跌價影響。此例不計利息、稅費與股息。',
    '如果下週要用到 900 元，最該再確認什麼？',
    '到時能否取回足額現金｜商品名稱是否好記',
    0,
    '股票賣價和入帳時間都有可能影響可用金額。',
  ],
  [
    '單利與複利',
    'Simple & compound interest',
    '單利以原本金計息，複利會把已產生的利息併入下一期本金。比較前要確認利率與計息期長度一致。',
    '存入 10,000 元，年利率 5%，每年計息一次，兩年都不提領且無費用。',
    '比較第二年的餘額',
    '單利為 10,000 × (1 + 5% × 2) = 11,000 元。複利為 10,000 × 1.05² = 11,025 元，多出的 25 元來自第一年利息的再計息。',
    '年複利下，第一年產生的 500 元會怎樣？',
    '第二年不計息｜加入下一年計息本金',
    1,
    '把利息留在帳戶，且契約採複利計息，才會產生利息的利息。',
  ],
  [
    '投資報酬率',
    'Return on investment',
    '持有期間報酬率 =（期末價值 + 期間收入 − 相關成本 − 原始投入）÷ 原始投入。比較不同期間時不能直接當成年報酬率。',
    '小宇花 1,000 元買進，三個月後以 1,080 元賣出，沒有其他收入。',
    '加入交易費 20 元',
    '不計稅，淨收益為 80 − 20 = 60 元，這三個月的報酬率是 6%。',
    '如果總費用增加，其他條件不變呢？',
    '淨報酬率下降｜淨報酬率不變',
    0,
    '計入費用才知道實際保留的收益。',
  ],
  [
    '股票與價格波動',
    'Stocks & volatility',
    '股票代表對公司的部分所有權。市場會因營運、利率或預期改變而重新定價，出售時可能損失本金。',
    '一股的價格從 100 元跌到 80 元。小蓉覺得只要再漲 20% 就能回本。',
    '模擬上漲 20%',
    '80 × 1.2 = 96 元。漲跌使用不同基準，回到 100 元需要從 80 元上漲 25%。此例忽略股息與費用。',
    '若急需用錢，能否保證以買入價賣出？',
    '可以｜無法保證',
    1,
    '市場決定成交價格，持有人的成本不保證能夠收回。',
  ],
  [
    '風險與報酬',
    'Risk & return',
    '期待較高的報酬，通常需要承擔較大的不確定性。承擔更大風險也可能只得到更大的損失。',
    '假設投入 2,000 元，情境甲上漲 15%，情境乙下跌 25%。',
    '查看兩種結果',
    '甲為 2,300 元，乙只剩 1,500 元。兩個數字都只是情境假設，沒有提供發生機率，也未計稅費。',
    '單看最好的可能結果，可以算出預期收益嗎？',
    '不行，還要知道其他結果與機率｜可以，直接用最高值',
    0,
    '最佳情境只是可能結果之一，也要思考不利結果能否承受。',
  ],
  [
    '資產流動性',
    'Liquidity',
    '流動性反映資產能多快在不大幅減價的情況下換成現金。到期日、解約規則與交割時間都會影響取用。',
    '阿斌星期三要付旅費，星期一賣出資產，契約寫成交後第三個工作日才入帳。',
    '展開付款時間軸',
    '星期一成交 → 星期二第 1 日 → 星期三付款日 → 星期四第 3 日入帳。即使沒有假日也會晚一天。',
    '資產總價值夠，就一定能準時付錢嗎？',
    '一定｜要再比對可動用日期',
    1,
    '有價值的資產可能暫時無法支付帳單。',
  ],
  [
    '緊急備用金',
    'Emergency fund',
    '緊急備用金為無法預料的必要支出保留。金額取決於收入穩定性、支出與可獲得的支持。',
    '小悠留了 6,000 元，其中 4,500 元是已確定要付的房租。',
    '計算可應急餘額',
    '6,000 − 4,500 = 1,500 元。若還有 2,000 元臨時維修費，會有 500 元缺口。',
    '已指定付房租的 4,500 元能再整筆算成備用金嗎？',
    '不能，這樣會重複計算｜可以，因為還在帳戶裡',
    0,
    '規劃不同用途時，要追蹤同一筆資金有沒有被重複承諾。',
  ],
  [
    '投資分散',
    'Diversification',
    '分散能減少單一公司或產業事件對整體的衝擊。不同資產仍可能同時受景氣影響。',
    '兩家公司各投入 500 元，其中一家公司股價下跌 20%，另一家持平。',
    '比較集中與分散',
    '各半持有時剩 400 + 500 = 900 元。若 1,000 元全投入下跌的公司，則剩 800 元。忽略費用與股息，這次結果不代表每次都一樣。',
    '透過三個平台買進同一家公司的股票，能分散該公司風險嗎？',
    '可以｜不能，風險來源仍相同',
    1,
    '要看實際持有的資產與風險來源。',
  ],
  [
    '金融資訊與可信度',
    'Information credibility',
    '分開看待事實、推論和宣傳。檢查作者、日期、原始證據、利益關係與獨立來源。',
    '朋友傳來「這家公司拿到訂單，營收一定翻倍」。',
    '核對公告',
    '公司公告只說已送出投標文件。投標、得標、實際營收是三件不同的事。轉發者沒有提供估算依據。',
    '下一步哪個做法較合理？',
    '查閱決標結果及合約金額｜只比較不同貼文的按讚數',
    0,
    '回到可查核資料，確認消息內容與推論之間是否有足夠證據。',
  ],
]
export function Lessons() {
  const [unit, pick] = useState(0)
  const [answers, set] = useState<Record<number, number>>({})
  const [name, en, concept, story, action, result, q, choices, correct, why] = lessons[unit]
  const active = answers[unit]
  return (
    <main className="wrap workspace stack">
      <div>
        <div className="eyebrow">Financial literacy</div>
        <h1>金融教室</h1>
        <p>用 10 個生活案例練習判斷，點開示例後再試試理解檢核。此處練習不列入正式評量。</p>
      </div>
      <div className="lesson-grid">
        <nav className="panel" aria-label="單元">
          {lessons.map(([title], i) => (
            <button key={title} aria-current={unit === i ? 'page' : undefined} onClick={() => pick(i)}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {title}
              <ChevronRight size={15} />
            </button>
          ))}
        </nav>
        <article key={name} className="panel stack lesson">
          <div>
            <div className="eyebrow">{en}</div>
            <h2>{name}</h2>
          </div>
          <p>{concept}</p>
          <div className="case stack">
            <b className="row">
              <BookOpen size={18} />
              生活練習
            </b>
            <p>{story}</p>
            <details>
              <summary>{action}</summary>
              <p>{result}</p>
            </details>
          </div>
          <div>
            <h3>理解檢核</h3>
            <p>{q}</p>
          </div>
          <div className="row">
            {choices.split('｜').map((v, i) => (
              <button
                key={v}
                aria-pressed={active === i}
                className="btn"
                onClick={() => set({ ...answers, [unit]: i })}
              >
                {v}
              </button>
            ))}
          </div>
          {active !== undefined && (
            <p role="status">
              <b>{active === correct ? '答對了！' : '再想想。'}</b>
              {why}
            </p>
          )}
          <div className="row between">
            <button className="btn" onClick={() => set({})}>
              <RefreshCcw size={15} />
              重置練習
            </button>
            {unit === 9 ? (
              <a className="btn primary" href="#/modes">
                挑戰情境任務 <ArrowRight size={16} />
              </a>
            ) : (
              <button className="btn primary" onClick={() => pick(unit + 1)}>
                下一單元 <ArrowRight size={16} />
              </button>
            )}
          </div>
        </article>
      </div>
      <small>
        概念參考　
        <a href="https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks">
          Investor.gov 股票
        </a>
        　
        <a href="https://www.investor.gov/introduction-investing/investing-basics/glossary/diversification">
          分散風險
        </a>
        　
        <a href="https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator">
          複利試算
        </a>
        　
        <a href="https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/">
          CFPB 緊急備用金
        </a>
      </small>
    </main>
  )
}
export function Theory() {
  return (
    <main className="wrap compact stack theory">
      <span className="eyebrow">Research framework</span>
      <h1>理論與研究基礎</h1>
      <p>
        金融能力（Financial
        Competence）要在情境裡觀察。當資源有限、消息眾多而未來又不確定時，一個人如何作出有根據的選擇？
      </p>
      <section className="panel stack">
        <h2>從先備條件到表現</h2>
        <p>
          依據能力連續體（Competence as a Continuum）與個人情境交互作用（Person–Situation
          Interaction），FinLab 將問卷、知識測驗和任務活動串起來，同時記錄思考過程與可觀察的成果。
        </p>
        <h3>複雜問題解決 · Complex Problem-solving</h3>
        {steps.map(([zh, en, text], i) => (
          <div key={zh}>
            <b>
              {i + 1}　{zh} · {en}
            </b>
            <p>{text}</p>
          </div>
        ))}
        <p>
          這些階段可以反覆往返。投資魔法三角形（Magic Triangle of Financial
          Investment）則協助討論安全性、流動性與報酬性之間的取捨。
        </p>
      </section>
      <section className="panel stack">
        <h2>學習支援與評量</h2>
        <p>
          教學鷹架（Instructional Scaffolding）與認知學徒制（Cognitive
          Apprenticeship）啟發我們設計示範、提示與逐步撤除支援的任務。結構化的工具也可能改變原有難度，研究時須區分各組。
        </p>
        <p>
          表現評量（Performance Assessment）重視實際行動和理由。BEAR Assessment System
          的四個部分為構念圖、試題設計、成果空間及測量模型。本原型建立對應的任務與初步規準，尚未校準測量模型。
        </p>
        <p>
          自動計分限於可核對的作答和限制。開放回答由人員評閱，風險偏好獨立記錄。單一情境無法代表所有金融能力。
        </p>
      </section>
      <section className="panel stack">
        <h2>來源與改編範圍</h2>
        <p>
          Kraitzek, A., &amp; Förster, M. (2023).{' '}
          <a href="https://doi.org/10.3390/jrfm16040223">
            Measurement of Financial Competence—Designing a Complex Framework Model for a Complex Assessment
            Instrument.
          </a>{' '}
          Journal of Risk and Financial Management, 16(4), 223.{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
        <p>
          FinLab 將 Figure 1、Sofie 故事和附錄 Table A1
          的概念改編為繁體中文數位任務。具體支出、商品、新聞、教材、題庫、評分規準、遷移及動態任務均為本專案設計。原型未經信效度或學習成效驗證，測驗不屬於
          TFK、TFL 正式量表。
        </p>
      </section>
    </main>
  )
}
