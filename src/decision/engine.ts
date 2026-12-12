import type { Decision, Goal, Product, Scenario } from '../types'
export { dynamicScenario, dynamicEvent } from './extension'

export const money = (scenario: Scenario, amount: number) =>
  scenario.currency + amount.toLocaleString('zh-TW')

export const whenDue = (goal: Goal) =>
  goal.flexible ? '彈性安排' : goal.month ? `第 ${goal.month} 個月` : '隨時'

export const availability = (product: Product) =>
  product.volatile ? '賣出後交割' : product.months ? `${product.months} 個月到期` : '隨時可取'

const sum = (amounts: number[]) => amounts.reduce((total, n) => total + n, 0)
export const amountFor = (d: Decision, product: string, goal: string) => d.amounts[product]?.[goal] ?? 0
export const productTotal = (d: Decision, id: string) => sum(Object.values(d.amounts[id] ?? {}))
export const totalAssigned = (d: Decision) => sum(Object.keys(d.amounts).map((id) => productTotal(d, id)))

export function breakdown(s: Scenario, d: Decision, g: Goal) {
  const sources = s.products
    .map((p) => ({ product: p, amount: amountFor(d, p.id, g.id) }))
    .filter((item) => item.amount > 0)
  const allocated = sum(sources.map((x) => x.amount))
  const delayed = sum(
    sources
      .filter((x) => !x.product.volatile && x.product.months > g.month && !g.flexible)
      .map((x) => x.amount),
  )
  const uncertain = sum(sources.filter((x) => x.product.volatile).map((x) => x.amount))
  const available = allocated - delayed - uncertain
  return { goal: g, sources, allocated, delayed, uncertain, available, covered: available >= g.amount }
}

// Drafts can be incomplete, but each cell must be a whole, non-negative unit.
// Only the sum deposited in a product across goals must meet its minimum.
export function validateDecision(s: Scenario, d: Decision, draft = false): string[] {
  const isMap = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
  if (!isMap(d) || !isMap(d.amounts) || typeof d.reason !== 'string') return ['方案格式無法讀取。']
  const errors: string[] = []
  for (const [key, row] of Object.entries(d.amounts)) {
    const product = s.products.find((p) => p.id === key)
    if (!product || !isMap(row)) return ['請檢查商品代碼與欄位。']
    for (const [id, amount] of Object.entries(row)) {
      if (!s.goals.some((g) => g.id === id)) return ['請檢查財務目標代碼。']
      if (!Number.isSafeInteger(amount) || amount < 0) return ['請使用零或正整數。']
    }
    const amount = productTotal(d, key)
    if (!draft && amount > 0 && amount < product.min) {
      errors.push(
        `${product.name}的最低投入金額為 ${money(s, product.min)}，目前合計 ${money(s, amount)}。`,
      )
    }
  }
  const total = totalAssigned(d)
  if (total > s.total) errors.push(`配置總額不能超過 ${money(s, s.total)}。`)
  if (!draft && !total) errors.push('請至少填入一筆配置。')
  if (!draft && !d.reason.trim()) errors.push('請寫下決策理由。')
  return errors
}

export function changeAmount(
  s: Scenario,
  d: Decision,
  product: string,
  goal: string,
  amount: number,
): { decision: Decision; error?: string } {
  const next = { ...d, amounts: { ...d.amounts, [product]: { ...d.amounts[product], [goal]: amount } } }
  const [error] = validateDecision(s, next, true)
  return error ? { decision: d, error } : { decision: next }
}

// Only principal designated for the particular goal counts. Never include hypothetical
// returns or sale prices. Discretionary funds play no role in this objective measure.
export function scoreAllocation(s: Scenario, d: Decision): number {
  if (validateDecision(s, { ...d, reason: '—' }).length) return 0
  const required = s.goals.filter((g) => !g.flexible)
  const met = required.filter((g) => breakdown(s, d, g).covered).length
  return required.length ? Math.round((3 * met) / required.length) : 0
}
