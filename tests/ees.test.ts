import { describe, expect, it } from 'vitest'
import { eesSamples, finishEes, openEes, validEesEvents } from '../src/ees'
import { start } from '../src/session'
import { eesCsv, eventsCsv, importCsv } from '../src/research/csv'
import { exportSessions, importSessions } from '../src/research/exchange'
import { pretest, score } from '../src/assessment'
import { sofie } from '../src/explore/data'
import type { Session, Stage } from '../src/types'

function at(stage: Stage): Session {
  const s = start({ code: 'EESTST', version: sofie.version, mode: 'C' })
  const answers = Object.fromEntries(pretest.map((item) => [item.questionId, item.correctAnswer]))
  return { ...s, stage, pretest: answers, preScore: score(pretest, answers) }
}

describe('Sofie 途中短訊', () => {
  it('不修改原本的非主任務流程，各節點只顯示一次', () => {
    const s = at('transfer')
    expect(openEes(s)).toBe(s)
    const explore = openEes({ ...s, stage: 'explore' })
    expect(openEes(explore)).toBe(explore)
    const decision = openEes({ ...explore, stage: 'decision' })
    expect(openEes({ ...decision, stage: 'explore' }).events).toBe(decision.events)
    expect(eesSamples(decision.events).map(({ status }) => status)).toEqual(['pending', 'pending'])
  })

  it('檢查量尺與階段，保存回答、略過及先前未回答的提示', () => {
    const explore = openEes(at('explore'))
    expect(finishEes(explore, 'decision', null)).toBe(explore)
    expect(finishEes(explore, 'explore', { difficulty: 6, confidence: 5, obstacle: '' })).toBe(explore)
    const decision = finishEes({ ...explore, stage: 'decision' }, 'decision', null)
    expect(finishEes(decision, 'decision', null)).toBe(decision)
    const reflect = finishEes({ ...decision, stage: 'reflection' }, 'reflection', {
      difficulty: 4,
      confidence: 2,
      obstacle: ' 約期不確定 ',
    })
    expect(eesSamples(reflect.events).map(({ status, answer }) => [status, answer])).toEqual([
      ['pending', undefined],
      ['skipped', undefined],
      ['answered', { difficulty: 4, confidence: 2, obstacle: '約期不確定' }],
    ])
    expect(validEesEvents(reflect.events)).toBe(true)
  })

  it('支援既有 JSON，保留新的 EES 事件和可分析的 CSV 欄位', () => {
    const previous = at('decision')
    expect(importSessions(exportSessions([previous]), []).fresh).toEqual([previous])
    const answer = finishEes(previous, 'decision', {
      difficulty: 5,
      confidence: 1,
      obstacle: '=還在看,\n期限',
    })
    expect(importSessions(exportSessions([answer]), []).fresh).toEqual([answer])
    expect(eventsCsv([answer])).toContain('ees_response')
    const csv = importCsv(eesCsv([answer]))
    expect(csv.name).toBe('ees')
    expect(csv.rows[0].slice(-3)).toEqual(['5', '1', "'=還在看,\n期限"])
    const [outcome] = answer.events.slice(-1)
    expect(validEesEvents([outcome])).toBe(false)
    expect(validEesEvents([...answer.events, outcome])).toBe(false)
    expect(
      validEesEvents([
        ...answer.events.slice(0, -1),
        { ...outcome, payload: { ...outcome.payload, difficulty: 9 } },
      ]),
    ).toBe(false)
  })
})
