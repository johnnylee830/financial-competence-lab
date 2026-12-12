import { useEffect, useRef, useState } from 'react'
import type { WorkProps } from '../types'
import { formatMoney, series } from './finance'

const colors = ['#146452', '#ae591b']
const ranges = [4, 13, 26, 52]

export function Market({ scenario, log, onRead }: WorkProps & { onRead: (id: string) => void }) {
  const [weeks, setWeeks] = useState(13)
  const [hidden, setHidden] = useState('')
  const [cursor, setCursor] = useState<number | null>(null)
  const [width, setWidth] = useState(540)
  const plot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new ResizeObserver(([rect]) => setWidth(Math.max(192, rect.contentRect.width)))
    observer.observe(plot.current!)
    return () => observer.disconnect()
  }, [])

  const all = series(scenario, weeks).map((line, i) => ({ ...line, color: colors[i], dashed: i === 1 }))
  const active = all.filter((l) => l.stock.id !== hidden)
  const values = active.flatMap((l) => l.points.map((p) => p.value))
  const step = Math.max(1, Math.ceil((Math.max(...values) - Math.min(...values)) / 4))
  const low = Math.floor(Math.min(...values)) - step
  const high = low + step * 6
  const x = (index: number) => 36 + (index * (width - 56)) / weeks
  const y = (value: number) => 16 + (200 * (high - value)) / (high - low)
  const events = active
    .flatMap((l) => l.points.flatMap((p, i) => (p.news ? [{ i, news: p.news }] : [])))
    .sort((a, b) => b.i - a.i)
  const index = cursor ?? weeks
  const date = active[0].points[index].time
  const indices =
    width < 400
      ? [0, Math.round(weeks / 2), weeks]
      : [0, 1, 2, 3, 4].map((tick) => Math.round((weeks * tick) / 4))

  function show(nextWeeks: number, nextHidden: string) {
    setWeeks(nextWeeks)
    setHidden(nextHidden)
    setCursor(null)
    log('chart_view', 'market', {
      weeks: nextWeeks,
      visible: all.filter((l) => l.stock.id !== nextHidden).map((l) => l.stock.id),
    })
  }

  return (
    <div className="fx-market">
      <div className="fx-heading">
        <h3>每週收盤價 · {scenario.currency}</h3>
        <div role="group" aria-label="走勢區間" className="fx-period">
          {ranges.map((n) => (
            <button key={n} type="button" aria-pressed={weeks === n} onClick={() => show(n, hidden)}>
              {n} 週
            </button>
          ))}
        </div>
      </div>
      <div className="fx-stocks">
        {all.map((l) => {
          const off = hidden === l.stock.id
          return (
            <button
              key={l.stock.id}
              type="button"
              aria-pressed={!off}
              disabled={!off && active.length === 1}
              onClick={() => show(weeks, off ? '' : l.stock.id)}
            >
              <span>
                <i style={{ borderTop: '3px ' + (l.dashed ? 'dashed ' : 'solid ') + l.color }} />
                {l.stock.name}
              </span>
              <b>{formatMoney(scenario, l.last, 2)}</b>
              <small>
                {l.change > 0 ? '+' : ''}
                {l.change.toFixed(1)}%
              </small>
            </button>
          )
        })}
      </div>
      <p className="fx-caption">點公司切換顯示。數字為期末價格與區間漲跌幅，圓點表示有相關報導。</p>
      <div
        ref={plot}
        className="fx-plot"
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left
          setCursor(Math.max(0, Math.min(weeks, Math.round(((px - 36) * weeks) / (width - 56)))))
        }}
        onPointerLeave={() => setCursor(null)}
      >
        <svg width="100%" height="248" role="img" aria-label="模擬股價折線圖，可用下方滑桿查看各週收盤價">
          {[0, 1, 2, 3, 4, 5, 6].map((t) => {
            const tick = low + t * step
            return (
              <g key={tick}>
                <line x1={32} y1={y(tick)} x2={width - 12} y2={y(tick)} stroke="#dfe7e1" />
                <text x={25} y={y(tick) + 4} textAnchor="end">
                  {tick}
                </text>
              </g>
            )
          })}
          {indices.map((i) => (
            <text x={x(i)} y="237" key={i} textAnchor="middle">
              {active[0].points[i].time.slice(5)}
            </text>
          ))}
          {active.map((l) => (
            <g key={l.stock.id}>
              <polyline
                points={l.points.map((p, i) => x(i) + ',' + y(p.value)).join(' ')}
                fill="none"
                stroke={l.color}
                strokeDasharray={l.dashed ? '7 4' : undefined}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {l.points.map(
                (p, i) =>
                  p.news && (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(p.value)}
                      r="4"
                      stroke={l.color}
                      strokeWidth="2"
                      fill="#fff"
                    >
                      <title>{p.news.title}</title>
                    </circle>
                  ),
              )}
            </g>
          ))}
          <line x1={x(index)} y1="10" x2={x(index)} y2="216" stroke="#60796e" strokeDasharray="3 3" />
          {active.map((l) => (
            <circle
              key={l.stock.id}
              cx={x(index)}
              cy={y(l.points[index].value)}
              r="5"
              fill={l.color}
              stroke="white"
              strokeWidth="1.5"
            />
          ))}
        </svg>
        {cursor !== null && (
          <div
            className="fx-tooltip"
            style={index < weeks / 2 ? { left: x(index) + 6 } : { right: width - x(index) + 6 }}
          >
            <b>{date}</b>
            {active.map((l) => (
              <span key={l.stock.id}>
                {l.stock.name} {formatMoney(scenario, l.points[index].value)}
              </span>
            ))}
          </div>
        )}
      </div>
      <input
        className="fx-slider"
        type="range"
        min="0"
        max={weeks}
        aria-label="選擇收盤日期"
        aria-valuetext={date}
        value={index}
        onChange={(e) => setCursor(Number(e.target.value))}
      />
      <div className="fx-quotes">
        <strong>{date}</strong>
        {active.map((l) => (
          <span key={l.stock.id}>
            {l.stock.name} {formatMoney(scenario, l.points[index].value, 2)}
          </span>
        ))}
      </div>
      <h4>區間新聞</h4>
      {events.map(({ i, news }) => (
        <button
          className="fx-event"
          key={news.id}
          type="button"
          onFocus={() => setCursor(i)}
          onPointerEnter={() => setCursor(i)}
          onClick={() => onRead(news.id)}
        >
          <time>{news.time.slice(5, 10)}</time>
          <span>{news.title}</span>
        </button>
      ))}
      <p className="fx-caption">
        資料固定於 {active[0].points[0].time} 至 {active[0].points[weeks].time}{' '}
        之間。模擬歷史價格不代表未來報酬，新聞時間與漲跌不代表因果關係。
      </p>
    </div>
  )
}
