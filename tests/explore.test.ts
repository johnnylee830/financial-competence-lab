import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Mode, Scenario, WorkProps } from '../src/types'
import { Analysis, Exploration } from '../src/explore'
import { sofie, sourceTitle, transfer } from '../src/explore/data'
import { interest, series } from '../src/explore/finance'

describe('Interest calculations', () => {
  it('uses annual nominal rates for whole monthly periods', () => {
    expect(interest(1500, 2.5, 6, 'simple')).toBeCloseTo(18.75)
    expect(interest(1000, 2.1, 24, 'simple')).toBeCloseTo(42)
    expect(interest(1000, 12, 2, 'monthly')).toBeCloseTo(20.1)
    expect(interest(1000, 0, 6, 'monthly')).toBe(0)
  })
  it('rejects non-finite input, negative principal and fractional months', () => {
    expect(() => interest(800, NaN, 12, 'monthly')).toThrow()
    expect(() => interest(-5, 3, 12, 'simple')).toThrow()
    expect(() => interest(800, 2.5, 1.5, 'simple')).toThrow()
  })
})

describe.each([sofie, transfer])('Scenario $id', (scenario) => {
  it('reconciles all goals and resolves unique source references', () => {
    expect(scenario.goals.reduce((sum, g) => sum + g.amount, 0)).toBe(scenario.total)
    const sources = [...scenario.messages, ...scenario.news, ...scenario.products]
    expect(new Set(sources.map((s) => s.id)).size).toBe(sources.length)
    for (const item of sources) expect(sourceTitle(scenario, item.id)).not.toBe(item.id)
    expect(scenario.products.length).toBeGreaterThanOrEqual(6)
    for (const stock of scenario.products) {
      expect(stock.ratings.every((v) => v >= 1 && v <= 5)).toBe(true)
      expect(stock.terms && stock.risk && stock.exit && stock.extra).toBeTruthy()
    }
  })
  it('keeps market ranges reproducible and aligned with company news', () => {
    const history = series(scenario, 52)
    expect(history).toHaveLength(2)
    expect(history).toEqual(series(scenario, 52))
    expect(history.flatMap((s) => s.points.filter((p) => p.news))).toHaveLength(4)
    for (const line of history) {
      expect(line.points).toHaveLength(53)
      expect(line.points[0].time).toBe('2024/06/28')
      expect(line.points[52].time).toBe('2025/06/27')
      for (const point of line.points.filter((p) => p.news)) {
        expect(point.news?.time.startsWith(point.time)).toBe(true)
        expect(point.news?.company).toBe(line.stock.name)
      }
    }
    expect(series(scenario, 4)[0].change).toBeCloseTo(scenario.id === 'sofie' ? 20 : 5)
  })
})

function props(mode: Mode, scenario: Scenario): WorkProps {
  return {
    scenario,
    mode,
    update() {},
    log() {},
    work: {
      notes: '',
      needs: {},
      problem: '',
      viewed: [],
      marks: {},
      reasons: {},
      matrix: {},
      comparison: ['cash'],
      decision: { amounts: {}, reason: '' },
    },
  }
}

it('keeps the original material and varies only the guided analysis controls', () => {
  const chat = (mode: Mode) => renderToStaticMarkup(createElement(Exploration, props(mode, sofie)))
  expect(chat('A')).toBe(chat('C'))
  const analyze = (mode: Mode, scenario: Scenario) =>
    renderToStaticMarkup(createElement(Analysis, props(mode, scenario)))
  expect(analyze('A', sofie)).toContain('一般活期存款 安全性')
  expect(analyze('A', sofie)).toContain('北灣能源 我的理由')
  expect(analyze('B', sofie)).toContain('新增評級欄')
  expect(analyze('B', sofie)).not.toContain('北灣能源 我的理由')
  for (const output of [analyze('C', sofie), analyze('A', transfer), analyze('B', transfer)]) {
    expect(output).toContain('基本計算器')
    expect(output).not.toMatch(/決策矩陣|投資魔法三角形|利息計算器|商品比較/)
  }
})
