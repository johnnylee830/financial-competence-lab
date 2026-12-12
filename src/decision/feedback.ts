import type { Decision, Scenario } from '../types'
import { breakdown, money, totalAssigned, whenDue } from './engine'

// Formative prompts are generated only for submitted work. They do not assign
// scores to arguments, infer understanding from clicks or assess risk preference.
export function feedbackFor(s: Scenario, d: Decision) {
  const fmt = (value: number) => money(s, value)
  const goals = s.goals
    .filter((g) => !g.flexible)
    .map((g) => {
      const { allocated, delayed, uncertain, available, covered } = breakdown(s, d, g)
      const notes: string[] = []
      if (covered) {
        notes.push(`按原訂期限可取用的本金有 ${fmt(available)}，足以支付 ${fmt(g.amount)}。`)
      } else {
        notes.push(
          `需要 ${fmt(g.amount)}，按期可取的本金為 ${fmt(available)}，相差 ${fmt(g.amount - available)}。`,
        )
        if (allocated < g.amount) notes.push(`其中 ${fmt(g.amount - allocated)} 尚未指定來源。`)
      }
      if (delayed) notes.push(`有 ${fmt(delayed)} 要到期限後才到期。若提前解約，會失去哪些利息？`)
      if (uncertain)
        notes.push(`有 ${fmt(uncertain)} 取決於賣出價格和交割時間。若價格下跌，支出會受什麼影響？`)
      return { id: g.id, title: `${g.name} · ${whenDue(g)}`, notes, covered }
    })
  const extra: string[] = []
  const remaining = s.total - totalAssigned(d)
  if (remaining > 0) extra.push(`還有 ${fmt(remaining)} 未指定用途。你希望保留這筆現金的原因是什麼？`)
  if (goals.every((g) => g.covered)) extra.push('若其中一筆支出的時間提前，你的安排會如何改變？')
  return { goals, extra }
}
