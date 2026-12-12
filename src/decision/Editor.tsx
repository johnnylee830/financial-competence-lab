import { useRef, useState } from 'react'
import { ArrowRight, CalendarDays, ChevronDown, LockKeyhole, PencilLine, Wallet, X } from 'lucide-react'
import type { Decision, Goal, Log, Mode, Product, Scenario } from '../types'
import {
  amountFor,
  availability,
  breakdown,
  changeAmount,
  money,
  productTotal,
  totalAssigned,
  validateDecision,
  whenDue,
} from './engine'
import { DecisionSummary, Distribution, Totals } from './Charts'

export type Context = 'original' | 'transfer' | 'revision' | 'dynamic'
type EditorProps = {
  context: Context
  scenario: Scenario
  decision: Decision
  mode: Mode
  log: Log
  onChange: (next: Decision, type: string, target: string, payload: Record<string, unknown>) => void
  onSubmit: () => void
  reflection?: string
}
const contextLabels = {
  original: ['資金配置', '決策理由', '提交決策報告'],
  transfer: ['資金配置', '決策理由', '提交遷移任務'],
  revision: ['修正方案', '修改或維持原方案的理由', '提交反思與修正'],
  dynamic: ['事件後的配置', '調整或維持策略的理由', '提交事件後方案'],
}

function reasonPrompt(context: Context, mode: Mode) {
  if (context === 'dynamic')
    return '原方案是否還能支付新費用？哪些資金可立即動用？請說明受影響的資產，以及你保留或改動配置的原因。'
  if (context !== 'original' || mode === 'C') return null
  return mode === 'A'
    ? '說明你選擇與排除哪些商品、如何安排每筆支出，再引用資料解釋風險。若市場走勢不利，你的安排會受什麼影響？'
    : '如果未來股價下跌，哪些財務目標會受影響？'
}

export function Editor({
  scenario: s,
  decision,
  context,
  mode,
  onChange,
  onSubmit,
  log,
  reflection,
}: EditorProps) {
  const [goalId, setGoalId] = useState(s.goals[0].id)
  const [inputError, setInputError] = useState({ id: '', message: '' })
  const [attempted, setAttempted] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const goal = s.goals.find((g) => g.id === goalId) ?? s.goals[0]
  const [title, reasonLabel, submitLabel] = contextLabels[context]
  const prompt = reasonPrompt(context, mode)
  // In open tasks, avoid revealing the residual budget learners must derive.
  const showTargets = context === 'revision' || context === 'dynamic' || mode !== 'C'
  const errors = validateDecision(s, decision)
  if (context === 'revision' && !reflection?.trim()) errors.unshift('請填寫反思紀錄。')

  function edit(product: Product, value: string) {
    const oldValue = amountFor(decision, product.id, goal.id)
    const result = changeAmount(s, decision, product.id, goal.id, /^\d*$/.test(value) ? Number(value) : NaN)
    if (result.error) {
      const max = s.total - totalAssigned(decision) + oldValue
      setInputError({
        id: product.id,
        message: `${result.error} 此欄可填 0 至 ${money(s, max)}。未變更原金額。`,
      })
      return
    }
    setInputError({ id: '', message: '' })
    onChange(result.decision, 'allocation_change', product.id, {
      context,
      goalId: goal.id,
      previous: oldValue,
      amount: Number(value),
    })
  }

  function selectGoal(g: Goal) {
    setGoalId(g.id)
    setInputError({ id: '', message: '' })
    log('chart_view', 'timeline', { context, goalId: g.id })
  }

  function review() {
    setAttempted(true)
    if (!errors.length) dialog.current?.showModal()
  }

  return (
    <div className="dc-editor stack">
      <section className="panel">
        <h2>
          <Wallet size={21} />
          {title}
        </h2>
        {(context === 'revision' || context === 'dynamic') && (
          <p className="muted">起始金額沿用原始決策。可直接修改或保留原配置，並在下方寫下理由。</p>
        )}
        <Totals scenario={s} decision={decision} />
        <Distribution scenario={s} decision={decision} log={log} />
        <small className="dc-tip">點選圖表查看各商品占初始資金的比例。未配置現金不屬於任何目標。</small>
      </section>

      <section className="panel">
        <h3>
          <CalendarDays size={19} />
          資金使用時間軸
        </h3>
        <p className="muted">選擇用途，再填入各商品的金額。每一筆只歸入該用途，切換時已填的內容會保留。</p>
        <div className="dc-timeline" role="group" aria-label="選擇資金用途">
          {s.goals.map((g) => {
            const { allocated } = breakdown(s, decision, g)
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={g.id === goal.id}
                onClick={() => selectGoal(g)}
              >
                <small>{whenDue(g)}</small>
                <b>{g.name}</b>
                <span>
                  {money(s, allocated)} {showTargets && <small>/ {money(s, g.amount)}</small>}
                </span>
              </button>
            )
          })}
        </div>
        <div className="dc-cells" key={goal.id}>
          <div className="dc-current">
            <b>{goal.name}</b>
            <span>已配置 {money(s, breakdown(s, decision, goal).allocated)}</span>
          </div>
          {s.products.map((product) => {
            const amount = amountFor(decision, product.id, goal.id)
            const subtotal = productTotal(decision, product.id)
            const error = product.id === inputError.id ? inputError.message : ''
            return (
              <div key={product.id} className="dc-entry">
                <details
                  onToggle={(e) => {
                    if (e.currentTarget.open)
                      log('product_terms_expand', product.id, { context, goalId: goal.id })
                  }}
                >
                  <summary>
                    <strong>
                      {product.name} <ChevronDown size={14} />
                    </strong>
                    <small>
                      {availability(product)} · 最低 {money(s, product.min)}
                    </small>
                  </summary>
                  <div>
                    <p>{product.exit}</p>
                    <p>{product.terms}</p>
                    <b>各用途合計 {money(s, subtotal)}</b>
                  </div>
                </details>
                <label className="dc-amount">
                  {s.currency}
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    aria-label={`${goal.name}／${product.name}金額`}
                    aria-invalid={!!error}
                    aria-describedby={error ? 'dc-error' : undefined}
                    value={amount || ''}
                    onChange={(e) => edit(product, e.target.value)}
                  />
                </label>
                {error && (
                  <div id="dc-error" role="alert" className="dc-error">
                    {error}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <div className="dc-remaining" aria-live="polite">
          未配置現金 <b>{money(s, s.total - totalAssigned(decision))}</b>
        </div>
        <small className="dc-tip">
          金額以整數輸入，最低投入按各用途合計。點選商品名稱可看解約或出售規則，圖表只顯示本金。
        </small>
      </section>

      <section className="panel">
        <label className="dc-prompt">
          <span>
            <PencilLine size={19} />
            {reasonLabel}
          </span>
          {prompt && <small>{prompt}</small>}
          <textarea
            rows={4}
            aria-label={reasonLabel}
            value={decision.reason}
            placeholder="寫下你的理由…"
            onChange={(e) =>
              onChange({ ...decision, reason: e.target.value }, 'decision_reason_update', context, {
                reason: e.target.value,
              })
            }
          />
        </label>
        {attempted && errors.length > 0 && (
          <div className="dc-error" role="alert">
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}
        <div className="dc-actions">
          <small>
            <LockKeyhole size={15} />
            確認後鎖定本次作答
          </small>
          <button className="btn primary" type="button" onClick={review}>
            {submitLabel}
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      <dialog className="dc-dialog" ref={dialog} aria-label="送出前確認">
        <div className="dc-dialog-head">
          <h2>送出前確認</h2>
          <button type="button" className="btn" aria-label="關閉" onClick={() => dialog.current?.close()}>
            <X size={17} />
          </button>
        </div>
        {reflection && (
          <div>
            <b>反思紀錄</b>
            <p className="dc-long">{reflection}</p>
          </div>
        )}
        <DecisionSummary scenario={s} decision={decision} showTargets={showTargets} />
        <p className="muted">
          確認後將鎖定本次作答，無法覆寫。{context === 'original' && '接下來可在反思時另存修正方案。'}
        </p>
        <div className="dc-actions">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>
            返回修改
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              if (errors.length) return
              dialog.current?.close()
              onSubmit()
            }}
          >
            <LockKeyhole size={16} />
            確認提交
          </button>
        </div>
      </dialog>
    </div>
  )
}
