import { useState } from 'react'
import { Check, ChevronDown, Columns2, Plus, X } from 'lucide-react'
import type { Product, WorkProps } from '../types'
import { formatMoney } from './finance'

export function CompareToggle({
  product,
  work,
  update,
  compact,
}: WorkProps & { product: Product; compact?: boolean }) {
  const active = work.comparison.includes(product.id)
  const Icon = active ? Check : Plus
  function toggle() {
    const comparison = active
      ? work.comparison.filter((id) => id !== product.id)
      : [...work.comparison, product.id]
    update({ comparison }, active ? 'comparison_remove' : 'comparison_add', product.id, { comparison })
  }
  return (
    <button type="button" className={compact ? 'fx-choice' : 'btn'} onClick={toggle} aria-pressed={active}>
      <Icon size={15} />
      {compact ? product.name : active ? '移除比較' : '加入比較'}
    </button>
  )
}

export function Comparison(props: WorkProps) {
  const { scenario, work, update } = props
  const selected = scenario.products.filter((p) => work.comparison.includes(p.id))
  const cells: [string, (product: Product) => string][] = [
    ['利率或報酬', (p) => p.rate],
    ['最低投入', (p) => formatMoney(scenario, p.min)],
    ['退出規則', (p) => p.exit],
    ['風險說明', (p) => p.risk],
  ]
  return (
    <section className="panel fx-comparison">
      <div className="fx-heading">
        <h3>
          <Columns2 size={18} />
          商品比較
        </h3>
        <span className="fx-caption">
          已選 {selected.length} / {scenario.products.length}
        </span>
      </div>
      <div className="fx-flags">
        {scenario.products.map((p) => (
          <CompareToggle key={p.id} {...props} product={p} compact />
        ))}
      </div>
      {selected.length === 0 ? (
        <p className="fx-empty">選擇商品以並排檢視原始資料。</p>
      ) : (
        <div className="fx-sheet" tabIndex={0} role="region" aria-label="商品比較表，可左右捲動">
          <table>
            <thead>
              <tr>
                <th scope="col">商品</th>
                {selected.map((p) => (
                  <th key={p.id} scope="col">
                    <button
                      type="button"
                      aria-label={'移除比較 ' + p.name}
                      onClick={() => {
                        const comparison = work.comparison.filter((id) => id !== p.id)
                        update({ comparison }, 'comparison_remove', p.id, { comparison })
                      }}
                    >
                      {p.name}
                      <X size={15} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cells.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {selected.map((p) => (
                    <td key={p.id}>{value(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected.length > 0 && (
        <p className="fx-caption">
          本表只列商品摘要，完整條款請到「商品資訊」展開。可左右捲動查看其他商品。
        </p>
      )}
    </section>
  )
}

const dimensions = ['安全性', '報酬性', '流動性']
const extra = ['限制', '適合的財務需求', '我的理由']

export function Matrix(props: WorkProps) {
  const { scenario, work, update, mode } = props
  const full = mode === 'A'
  const rows = scenario.products.filter((p) => full || work.comparison.includes(p.id))
  const [collapsed, setCollapsed] = useState<string[]>([])
  const [optional, setOptional] = useState(() =>
    dimensions.some((field) => rows.some((p) => work.matrix[p.id]?.[field])),
  )
  const ratings = full || optional

  function edit(product: string, field: string, value: string) {
    const row = { ...work.matrix[product], [field]: value }
    update({ matrix: { ...work.matrix, [product]: row } }, 'matrix_update', product, { field, value })
  }

  if (!rows.length) return null
  return (
    <section className="panel fx-matrix">
      <div className="fx-heading">
        <h3>{full ? '決策矩陣' : '我的比較紀錄'}</h3>
        {!full && (
          <button
            className="fx-link"
            type="button"
            aria-pressed={optional}
            onClick={() => setOptional(!optional)}
          >
            {ratings ? '收合評級欄' : '新增評級欄'}
          </button>
        )}
      </div>
      <p className="fx-caption">
        {full
          ? '依你對條款的理解填寫。這些欄位不會自動帶入示意評級。'
          : '這項商品的報酬附帶哪些條件？可自行增加評級欄，移除比較後仍保留紀錄。'}
      </p>
      {ratings && (
        <div className="fx-dimension fx-header" aria-hidden="true">
          <span>商品</span>
          {dimensions.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
      )}
      {rows.map((p) => {
        const row = work.matrix[p.id] ?? {}
        const open = !collapsed.includes(p.id)
        const selected = row[extra[1]]?.split('、').filter(Boolean) ?? []
        return (
          <div className="fx-matrix-row" key={p.id}>
            <div className={ratings ? 'fx-dimension' : ''}>
              <button
                type="button"
                className="fx-expand"
                aria-expanded={open}
                onClick={() =>
                  setCollapsed(open ? [...collapsed, p.id] : collapsed.filter((id) => id !== p.id))
                }
              >
                <ChevronDown size={15} />
                {p.name}
              </button>
              {ratings &&
                dimensions.map((field) => (
                  <label key={field}>
                    <span>{field}</span>
                    <select
                      aria-label={p.name + ' ' + field}
                      value={row[field] ?? ''}
                      onChange={(e) => edit(p.id, field, e.target.value)}
                    >
                      <option value="">—</option>
                      {['高', '中', '低', '待查'].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}
            </div>
            {open && (
              <div className="fx-matrix-extra">
                {full && (
                  <label>
                    {extra[0]}
                    <textarea
                      rows={2}
                      aria-label={p.name + ' ' + extra[0]}
                      placeholder="記下商品限制"
                      value={row[extra[0]] ?? ''}
                      onChange={(e) => edit(p.id, extra[0], e.target.value)}
                    />
                  </label>
                )}
                <label>
                  {extra[2]}
                  <textarea
                    rows={2}
                    aria-label={p.name + ' ' + extra[2]}
                    placeholder="寫下你的考量"
                    value={row[extra[2]] ?? ''}
                    onChange={(e) => edit(p.id, extra[2], e.target.value)}
                  />
                </label>
                {full && (
                  <div className="fx-match" role="group" aria-label={p.name + ' ' + extra[1]}>
                    <span>{extra[1]}</span>
                    {scenario.goals.map((goal) => {
                      const checked = selected.includes(goal.name)
                      return (
                        <label key={goal.id}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              edit(
                                p.id,
                                extra[1],
                                (checked
                                  ? selected.filter((g) => g !== goal.name)
                                  : [...selected, goal.name]
                                ).join('、'),
                              )
                            }
                          />
                          {goal.name}
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}
