import { useState } from 'react'
import { ChevronDown, Triangle as TriangleIcon } from 'lucide-react'
import type { WorkProps } from '../types'

const axes = [
  { name: '安全性', english: 'Security', x: 160, y: 44, labelY: 21 },
  { name: '報酬性', english: 'Profitability', x: 55, y: 224, labelY: 246 },
  { name: '流動性', english: 'Liquidity', x: 265, y: 224, labelY: 246 },
]

function coord(i: number, rating: number) {
  const x = 160 + ((axes[i].x - 160) * rating) / 5
  const y = 164 + ((axes[i].y - 164) * rating) / 5
  return { x, y }
}

function polygon(values: number[]) {
  return values
    .map((rating, i) => {
      const { x, y } = coord(i, rating)
      return x + ',' + y
    })
    .join(' ')
}

export function Triangle({ scenario, log }: WorkProps) {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState(scenario.products[0].id)
  const item = scenario.products.find((p) => p.id === choice)!
  return (
    <div className="panel fx-triangle">
      <button
        type="button"
        className="fx-heading"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            log('hint_request', 'triangle')
            log('hint_view', 'triangle', { product: choice })
            log('chart_view', 'triangle', { product: choice })
          }
          setOpen(!open)
        }}
      >
        <span>
          <TriangleIcon size={18} />
          投資魔法三角形
        </span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <>
          <p className="fx-caption">
            Magic Triangle · 1–5 為教學示意評級。數字越高代表該特性越明顯，無法用來預測未來報酬或實際風險。
          </p>
          <select
            aria-label="查看示意評級的商品"
            value={choice}
            onChange={(e) => {
              setChoice(e.target.value)
              log('chart_view', 'triangle', { product: e.target.value })
            }}
          >
            {scenario.products.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="fx-radar">
            <svg
              viewBox="0 0 320 274"
              role="img"
              aria-label={
                item.name + '教學示意，' + axes.map((axis, i) => axis.name + item.ratings[i]).join('、')
              }
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <polygon key={n} points={polygon([n, n, n])} fill="none" stroke="#c9d8d0" />
              ))}
              {axes.map((axis) => (
                <line key={axis.name} x1={160} y1={164} x2={axis.x} y2={axis.y} stroke="#acc3b7" />
              ))}
              <polygon
                points={polygon(item.ratings)}
                fill="#99dcc7"
                fillOpacity={0.55}
                stroke="#146452"
                strokeWidth={2.5}
              />
              {axes.map((axis, i) => {
                const { x, y } = coord(i, item.ratings[i])
                return (
                  <g key={axis.name}>
                    <circle cx={x} cy={y} fill="#146452" r="5" stroke="white" strokeWidth="1.5" />
                    <text textAnchor="middle" x={axis.x} y={axis.labelY} fontWeight={700}>
                      {axis.name} {item.ratings[i]}
                    </text>
                    <text textAnchor="middle" x={axis.x} y={axis.labelY + 15} fontSize={12}>
                      {axis.english}
                    </text>
                  </g>
                )
              })}
            </svg>
            <div>
              <h4>你願意交換什麼？</h4>
              <p>安全性反映保住本金的可能性。報酬性看的是獲利潛力，潛力高通常也伴隨較大的損失風險。</p>
              <p>
                流動性看能否及時換成現金。能保本的商品未必收益高，即使收益可觀，也不見得能在需要時取回。不同用途會改變你對三者的排序。
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
