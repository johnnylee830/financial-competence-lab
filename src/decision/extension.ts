import { sofie } from '../explore/data'
import type { Scenario } from '../types'

// A fixed repricing before execution, evaluated separately from both tasks.
const change = { title: '新報價來了', goalId: 'license', increase: 300 }

export function dynamicScenario(base: Scenario = sofie): Scenario {
  const expense = base.goals.find((g) => g.id === change.goalId)
  const flexible = base.goals.find((g) => g.flexible)
  if (!expense || !flexible || flexible.amount < change.increase) {
    throw new RangeError('此延伸情境需要 Sofie 的駕訓費與足夠的彈性預算。')
  }
  const fmt = (n: number) => base.currency + n.toLocaleString('zh-TW')
  return {
    ...base,
    title: change.title,
    story: `在 Sofie 執行原方案前，駕訓班更新了報價。第 ${expense.month} 個月的費用多了 ${fmt(change.increase)}，從 ${fmt(expense.amount)} 調高到 ${fmt(expense.amount + change.increase)}。畢業禮金仍是 ${fmt(base.total)}，購車和緊急需求都沒有改變。`,
    goals: base.goals.map((g) => ({
      ...g,
      amount:
        g.amount + (g.id === expense.id ? change.increase : g.id === flexible.id ? -change.increase : 0),
    })),
  }
}

export const dynamicEvent = dynamicScenario().story
