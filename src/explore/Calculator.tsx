import { useState, type FormEvent } from 'react'
import { Calculator as CalculatorIcon } from 'lucide-react'
import type { WorkProps } from '../types'
import { formatMoney, interest, type InterestKind } from './finance'

const operators = {
  '＋': (a: number, b: number) => a + b,
  '－': (a: number, b: number) => a - b,
  '×': (a: number, b: number) => a * b,
  '÷': (a: number, b: number) => a / b,
}

export function Calculator({ scenario, mode, log }: WorkProps) {
  const basicOnly = mode === 'C' || scenario.id === 'transfer'
  const [basic, setBasic] = useState(basicOnly)
  const [output, setOutput] = useState('')

  function calculate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const a = Number(data.get('a'))
    const b = Number(data.get('b'))
    if (basic || basicOnly) {
      const operator = data.get('operator') as keyof typeof operators
      const value = operators[operator](a, b)
      if (!Number.isFinite(value)) {
        setOutput(!b && operator === '÷' ? '除數不可為零。' : '數值超出計算範圍。')
        return
      }
      setOutput(value.toLocaleString('zh-TW', { maximumSignificantDigits: 12 }))
      log('calculator_use', 'basic', { a, b, operator, value })
      return
    }
    const months = Number(data.get('months'))
    const kind = data.get('kind') as InterestKind
    try {
      const amount = interest(a, b, months, kind)
      setOutput(
        '利息 ' + formatMoney(scenario, amount, 2) + '　 本利和 ' + formatMoney(scenario, a + amount, 2),
      )
      log('calculator_use', 'interest', { principal: a, annualPercent: b, months, kind, interest: amount })
    } catch {
      setOutput('請確認本金、利率和月數都在計算範圍內。')
    }
  }

  return (
    <section className="fx-calc">
      <div className="fx-heading">
        <h3>
          <CalculatorIcon size={18} />
          {basic || basicOnly ? '基本計算器' : '利息計算器'}
        </h3>
        {!basicOnly && (
          <button
            type="button"
            className="fx-link"
            onClick={() => {
              setBasic(!basic)
              setOutput('')
            }}
          >
            {basic ? '利息試算' : '四則運算'}
          </button>
        )}
      </div>
      <form key={String(basic || basicOnly)} onSubmit={calculate} onChange={() => setOutput('')}>
        {basic || basicOnly ? (
          <div className="fx-numbers">
            <input name="a" type="number" step="any" required aria-label="第一個數字" placeholder="數字" />
            <select aria-label="運算符號" name="operator">
              {Object.keys(operators).map((op) => (
                <option key={op}>{op}</option>
              ))}
            </select>
            <input name="b" type="number" step="any" required aria-label="第二個數字" placeholder="數字" />
          </div>
        ) : (
          <>
            <div className="fx-inputs">
              <label>
                本金（{scenario.currency}）
                <input name="a" type="number" step="any" min="0" max="1000000000" required />
              </label>
              <label>
                年利率（%）
                <input name="b" type="number" step="any" min="-100" max="100" required />
              </label>
              <label>
                期間（月）
                <input name="months" type="number" min="1" max="600" required />
              </label>
              <label>
                計息方式
                <select name="kind">
                  <option value="simple">單利</option>
                  <option value="monthly">每月複利</option>
                </select>
              </label>
            </div>
            <p className="fx-caption">
              固定年利率除以 12
              作為月利率。單利只計本金，複利每月將利息滾入本金。未計稅費、優惠門檻或解約成本，結果顯示至小數第二位。
            </p>
          </>
        )}
        <div className="fx-result">
          <button className="btn" type="submit">
            計算
          </button>
          <output aria-live="polite">{output}</output>
        </div>
      </form>
    </section>
  )
}
