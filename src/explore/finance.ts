import type { Scenario } from '../types'

export type InterestKind = 'simple' | 'monthly'

/** Nominal annual percentage, in whole months. Returns unrounded interest. */
export function interest(
  principal: number,
  annualPercent: number,
  months: number,
  kind: InterestKind,
): number {
  if (
    ![principal, annualPercent, months].every(Number.isFinite) ||
    principal < 0 ||
    !Number.isInteger(months) ||
    months < 0 ||
    annualPercent < -100
  ) {
    throw new RangeError('請輸入有效本金、利率與整數月數。')
  }
  const monthlyRate = annualPercent / 1200
  const result =
    principal * (kind === 'simple' ? months * monthlyRate : Math.expm1(months * Math.log1p(monthlyRate)))
  if (!Number.isFinite(result)) throw new RangeError('數值超出可計算範圍。')
  return result
}

export function formatMoney(scenario: Scenario, amount: number, decimals = 0) {
  return (
    scenario.currency +
    amount.toLocaleString('zh-TW', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  )
}

// Closing prices from 2024/06/28 to 2025/06/27, one point per Friday.
// Source ids in events come from the related scenario's news.
const closes: Record<string, number[]> = {
  nord: [
    34, 33, 35, 37, 36, 38, 41, 40, 39, 42, 41, 40, 38, 40, 42, 44, 41, 39, 38, 35, 33, 37, 36, 39, 40, 43,
    44, 42, 45, 46, 47, 44, 42, 44, 41, 42, 39, 36, 35, 37, 41, 39, 44, 46, 45, 42, 44, 41, 40, 41, 43, 45,
    48,
  ],
  vento: [
    30, 29, 31, 33, 30, 35, 39, 40, 39, 37, 38, 37, 36, 38, 35, 31, 29, 27, 29, 30, 26, 28, 32, 33, 35, 37,
    40, 39, 36, 34, 37, 38, 41, 40, 37, 36, 31, 29, 30, 27, 28, 32, 35, 33, 31, 35, 34, 36, 32, 34, 38, 36,
    37,
  ],
  cloud: [
    95, 93, 97, 96, 94, 97, 100, 101, 108, 111, 115, 113, 108, 104, 101, 99, 96, 104, 110, 112, 115, 114,
    121, 119, 123, 115, 114, 115, 110, 104, 103, 106, 109, 111, 115, 120, 117, 118, 112, 107, 102, 111, 114,
    120, 125, 127, 122, 115, 120, 119, 125, 121, 126,
  ],
  sea: [
    110, 108, 111, 115, 120, 125, 122, 127, 125, 121, 115, 113, 111, 108, 107, 103, 101, 99, 98, 102, 108,
    109, 113, 110, 112, 115, 112, 108, 109, 111, 108, 115, 112, 113, 103, 100, 97, 99, 95, 90, 92, 96, 99,
    98, 97, 98, 104, 101, 105, 109, 107, 113, 112,
  ],
}
const marketEvents = new Set([
  'news-delay',
  'news-cost',
  'news-ops',
  'news-rally',
  'news-sea',
  'news-power',
  'news-test',
  'news-cloud',
])

export function series(scenario: Scenario, weeks: number) {
  return scenario.products
    .filter((p) => p.volatile)
    .map((stock) => {
      const data = closes[stock.id].slice(-weeks - 1)
      const points = data.map((value, index) => {
        const time = new Date(Date.UTC(2025, 5, 27 - (data.length - index - 1) * 7))
          .toISOString()
          .slice(0, 10)
          .replaceAll('-', '/')
        const news = scenario.news.find(
          (n) => marketEvents.has(n.id) && n.company === stock.name && n.time.startsWith(time),
        )
        return { value, time, news }
      })
      const last = data[data.length - 1]
      return { stock, points, last, change: (last / data[0] - 1) * 100 }
    })
}
