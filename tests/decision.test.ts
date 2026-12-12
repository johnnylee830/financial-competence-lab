import { describe, expect, it } from 'vitest'
import type { Decision } from '../src/types'
import { sofie, transfer } from '../src/explore/data'
import {
  breakdown,
  changeAmount,
  dynamicScenario,
  productTotal,
  scoreAllocation,
  totalAssigned,
  validateDecision,
} from '../src/decision/engine'
import { feedbackFor } from '../src/decision/feedback'

const plan = (amounts: Decision['amounts'], reason = '說明'): Decision => ({ amounts, reason })
const main = plan({ cash: { emergency: 500, license: 1200 }, fixed24: { car: 2300 }, nord: { flex: 1000 } })

describe('Allocation constraints', () => {
  it('uses one budget across every goal and product, including the exact upper bound', () => {
    expect(totalAssigned(main)).toBe(5000)
    expect(validateDecision(sofie, main)).toEqual([])
    const invalid = changeAmount(sofie, main, 'saver', 'car', 1)
    expect(invalid.error).toContain('5,000')
    expect(invalid.decision).toBe(main)
    const next = changeAmount(sofie, main, 'cash', 'license', 900)
    expect(next.error).toBeUndefined()
    expect(totalAssigned(next.decision)).toBe(4700)
    expect(next.decision.amounts.cash.emergency).toBe(500)
    expect(totalAssigned(main)).toBe(5000)
    expect(main.amounts.cash.license).toBe(1200)
  })

  it.each([-10, 12.5, NaN, Infinity, 5001])('rejects %s before updating a draft', (value) => {
    const draft = plan({})
    expect(changeAmount(sofie, draft, 'cash', 'car', value).error).toBeTruthy()
  })

  it('rejects invalid product or goal identifiers, malformed rows and missing reasons', () => {
    for (const d of [
      plan({ foo: { car: 1 } }),
      plan({ cash: { nope: 1 } }),
      plan({ cash: [] as unknown as Record<string, number> }),
      plan({}),
    ]) {
      expect(validateDecision(sofie, d).length).toBeGreaterThan(0)
    }
    expect(validateDecision(sofie, plan(main.amounts, '  '))).toContain('請寫下決策理由。')
  })

  it('applies minimums per product across all purposes only on submission', () => {
    const draft = plan({ fixed24: { car: 480 } })
    expect(validateDecision(sofie, draft, true)).toEqual([])
    expect(validateDecision(sofie, draft).join()).toContain('€500')
    const filled = changeAmount(sofie, draft, 'fixed24', 'flex', 20).decision
    expect(validateDecision(sofie, filled)).toEqual([])
    expect(productTotal(filled, 'fixed24')).toBe(500)
  })
})

describe('Deadline coverage', () => {
  it('includes deposits maturing on the deadline and excludes early liquidation and volatile holdings', () => {
    const d = plan({ fixed12: { license: 900 }, nord: { license: 100 }, saver: { license: 200 } })
    const [, license, car] = sofie.goals
    expect(breakdown(sofie, d, license)).toMatchObject({
      allocated: 1200,
      delayed: 900,
      uncertain: 100,
      available: 200,
      covered: false,
    })
    expect(breakdown(sofie, main, car)).toMatchObject({ available: 2300, covered: true })
    const notes = feedbackFor(sofie, d).goals[1].notes.join()
    expect(notes).toContain('€900')
    expect(notes).toContain('€100')
    expect(notes).toContain('€1,000')
  })

  it('only counts earmarked, on-time principal and ignores flexible risk preference', () => {
    const safe = plan({ ...main.amounts, nord: {}, saver: { flex: 1000 } })
    expect(scoreAllocation(sofie, main)).toBe(3)
    expect(scoreAllocation(sofie, safe)).toBe(3)
    expect(scoreAllocation(sofie, plan({ cash: { emergency: 5000 } }))).toBe(1)
    expect(
      scoreAllocation(sofie, plan({ cash: { emergency: 500, license: 1200, car: 2300, flex: 1001 } })),
    ).toBe(0)
  })

  it('supports a new currency, additional deadlines and different products', () => {
    const d = plan({
      sight: { emergency: 9000, rent: 12000 },
      fixed3: { tuition: 18000 },
      fixed9: { laptop: 12000 },
      cloud: { flex: 9000 },
    })
    expect(totalAssigned(d)).toBe(60000)
    expect(validateDecision(transfer, d)).toEqual([])
    expect(scoreAllocation(transfer, d)).toBe(3)
    expect(changeAmount(transfer, d, 'sight', 'rent', 12001).error).toBeTruthy()
    expect(validateDecision(sofie, d).length).toBeGreaterThan(0)
  })

  it('preserves the original goal and decision when applying a reproducible extension', () => {
    const event = dynamicScenario()
    expect(event).toEqual(dynamicScenario())
    expect(event.goals.map((g) => g.amount)).toEqual([500, 1500, 2300, 700])
    expect(sofie.goals.map((g) => g.amount)).toEqual([500, 1200, 2300, 1000])
    expect(scoreAllocation(event, main)).toBe(2)
    const step = changeAmount(event, main, 'nord', 'flex', 700).decision
    const revised = changeAmount(event, step, 'cash', 'license', 1500).decision
    expect(scoreAllocation(event, revised)).toBe(3)
    expect(main.amounts.nord.flex).toBe(1000)
    expect(main.amounts.cash.license).toBe(1200)
  })
})
