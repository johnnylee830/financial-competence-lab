import { useState } from 'react'
import { Check, CircleDashed, Clock3 } from 'lucide-react'
import type { Decision, Scenario, Log } from '../types'
import { availability, breakdown, money, productTotal, totalAssigned, whenDue } from './engine'
import { feedbackFor } from './feedback'

type Snapshot = { scenario: Scenario; decision: Decision }
const palette = ['#1b776c', '#c97d3b', '#728cbd', '#9c6d91', '#799758', '#927644']

export function Totals({ scenario, decision }: Snapshot) {
  const total = totalAssigned(decision)
  return (
    <div className="dc-totals">
      {(
        [
          ['初始資金', scenario.total],
          ['已配置', total],
          ['未配置現金', scenario.total - total],
        ] as const
      ).map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{money(scenario, value)}</strong>
        </div>
      ))}
    </div>
  )
}

export function Distribution({ scenario: s, decision: d, log }: Snapshot & { log: Log }) {
  const [selected, setSelected] = useState('')
  const amounts = s.products.map((p) => ({ id: p.id, name: p.name, amount: productTotal(d, p.id) }))
  amounts.push({ id: 'remainder', name: '未配置現金', amount: s.total - totalAssigned(d) })
  const shares = amounts.map((row, i) => ({
    ...row,
    percent: (row.amount / s.total) * 100,
    offset: (amounts.slice(0, i).reduce((n, a) => n + a.amount, 0) / s.total) * 100,
    color: palette[i] || '#c7d3ce',
  }))
  const active = shares.find((row) => row.id === selected)
  const choose = (id: string) => {
    setSelected(id === selected ? '' : id)
    log('chart_view', 'allocation', { product: id })
  }
  return (
    <div className="dc-distribution">
      <div className="dc-donut">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {shares
            .filter((row) => row.amount > 0)
            .map((row) => (
              <circle
                key={row.id}
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke={row.color}
                pathLength="100"
                transform="rotate(-90 60 60)"
                strokeDasharray={`${row.percent} ${100 - row.percent}`}
                strokeDashoffset={-row.offset}
                strokeWidth={row.id === selected ? 19 : 14}
                onClick={() => choose(row.id)}
                opacity={active && row.id !== selected ? 0.45 : 1}
              >
                <title>
                  {row.name} · {money(s, row.amount)}
                </title>
              </circle>
            ))}
        </svg>
        <span aria-live="polite">
          <strong>{Number((active?.percent ?? (totalAssigned(d) / s.total) * 100).toFixed(2))}%</strong>
          <small>{active?.name ?? '已配置'}</small>
        </span>
      </div>
      <div className="dc-bars" role="group" aria-label="點選商品查看占初始資金的比例">
        {shares.map((row) => (
          <button
            type="button"
            key={row.id}
            onClick={() => choose(row.id)}
            aria-pressed={row.id === selected}
          >
            <span>{row.name}</span>
            <span className="dc-track">
              <i style={{ width: row.percent + '%', background: row.color }} />
            </span>
            <b>{money(s, row.amount)}</b>
          </button>
        ))}
      </div>
    </div>
  )
}

export function DecisionSummary({
  scenario: s,
  decision: d,
  showTargets = true,
}: Snapshot & { showTargets?: boolean }) {
  return (
    <div className="dc-summary">
      <Totals scenario={s} decision={d} />
      {s.goals.map((g) => {
        const { sources, allocated } = breakdown(s, d, g)
        return (
          <div key={g.id} className="dc-source">
            <div>
              <b>{g.name}</b>
              <small>
                {whenDue(g)}
                {showTargets && ' · 目標 ' + money(s, g.amount)}
              </small>
            </div>
            <div>
              {sources.length
                ? sources.map(({ product, amount }) => (
                    <span key={product.id}>
                      {product.name} {money(s, amount)}
                      <small>（{availability(product)}）</small>
                    </span>
                  ))
                : '未指定'}
            </div>
            <b>{money(s, allocated)}</b>
          </div>
        )
      })}
      <div>
        <b>決策理由</b>
        <p className="dc-long">{d.reason}</p>
      </div>
    </div>
  )
}

export function Feedback({ scenario, decision }: Snapshot) {
  const { goals, extra } = feedbackFor(scenario, decision)
  return (
    <section className="dc-feedback">
      <h3>
        <Clock3 size={19} /> 依期限檢視方案
      </h3>
      <p className="muted">
        形成性回饋只計入指定用途、到時可直接取用的本金。需提前解約、賣出變現或尚未指定用途的金額另列，未計利息或費用。
      </p>
      {goals.map((g) => (
        <div key={g.id}>
          {g.covered ? <Check size={18} /> : <CircleDashed size={18} />}
          <div>
            <strong>{g.title}</strong>
            <p>{g.notes.join('')}</p>
          </div>
        </div>
      ))}
      {extra.map((note) => (
        <p key={note}>{note}</p>
      ))}
    </section>
  )
}
