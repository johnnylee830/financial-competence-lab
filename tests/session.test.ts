import { describe, it, expect } from 'vitest'
import { complete, pretest, posttest, score } from '../src/assessment'
import { assignMode, scaffold, restrictLessons } from '../src/scaffold'
import { start, navigate, submit } from '../src/session'
import { record } from '../src/events'
import type { Session, Question } from '../src/types'
import { sofie } from '../src/explore/data'
const answer = (bank: Question[]) => Object.fromEntries(bank.map((q) => [q.questionId, q.correctAnswer]))
const create = () => start({ code: '', mode: 'A', version: sofie.version })

describe('獨立活動及作答流程', () => {
  it('新題情境與構面相符，計分依各題正解，未答完不得提交', () => {
    expect(pretest.length).toBeGreaterThanOrEqual(10)
    expect(pretest.map((q) => q.competency)).toEqual(posttest.map((q) => q.competency))
    expect(new Set([...pretest, ...posttest].map((q) => q.question)).size).toBe(
      pretest.length + posttest.length,
    )
    for (const bank of [pretest, posttest]) {
      expect(complete(bank, {})).toBe(false)
      expect(score(bank, answer(bank))).toBe(bank.length)
      expect(score(bank, { ...answer(bank), [bank[0].questionId]: -1 })).toBe(bank.length - 1)
    }
    const s = submit(create())
    expect(s.stage).toBe('pretest')
    expect(submit(s)).toBe(s)
    expect(submit({ ...s, pretest: answer(pretest) }).preScore).toBe(10)
  })
  it('自主組與遷移任務都移除鷹架，指定模式固定，隨機模式落在有效範圍', () => {
    expect(scaffold('A', 'analysis').example).toBe(true)
    expect(scaffold('B', 'analysis')).toMatchObject({ example: false, matrix: true })
    expect(scaffold('C', 'story').stages).not.toContain('analysis')
    for (const mode of ['A', 'B', 'C'] as const) {
      expect(scaffold(mode, 'transfer')).toMatchObject({ mode: 'C', matrix: false, example: false })
      expect(assignMode(mode)).toBe(mode)
    }
    expect(['A', 'B', 'C']).toContain(assignMode('random'))
    const s: Session = { ...create(), mode: 'C', stage: 'explore' }
    expect(navigate(s, 'analysis')).toBe(s)
    expect(restrictLessons(s)).toBe(true)
    expect(restrictLessons({ ...s, mode: 'A', stage: 'transfer' })).toBe(true)
  })
  it('事件版本、活動關聯與序號固定，內容為當時的快照', () => {
    const s = create()
    const payload = { values: [1] }
    const updated = record({ ...s, stage: 'transfer' }, 'calculator_use', 'math', payload)
    payload.values[0] = 2
    const last = updated.events.at(-1)!
    expect(last).toMatchObject({
      schemaVersion: 1,
      scenarioId: 'transfer',
      scenarioVersion: '1.0',
      sessionId: s.id,
      participantId: s.participantId,
      eventType: 'calculator_use',
      targetId: 'math',
      sequenceNumber: 4,
      scaffoldMode: 'C',
      stage: 'transfer',
      payload: { values: [1] },
    })
    expect(Date.parse(last.timestamp)).toBeGreaterThan(0)
    expect(last.eventId).toBeTruthy()
  })
  it('可往返，正式決策、反思與延伸方案皆分離，序列化後不覆蓋原始作答', () => {
    const open = submit({ ...submit(create()), pretest: answer(pretest) })
    const s = navigate(navigate(navigate(open, 'decision'), 'explore'), 'decision')
    expect(s.stage).toBe('decision')
    const id = sofie.products[0].id
    s.main.decision = { amounts: { [id]: { emergency: 500 } }, reason: '備用' }
    const locked = submit(s)
    expect(locked.stage).toBe('reflection')
    expect(navigate(locked, 'story')).toBe(locked)
    locked.revisionDraft!.amounts[id].emergency = 650
    locked.revisionDraft!.reason = '增加備用'
    const saved: Session = JSON.parse(JSON.stringify(submit({ ...locked, reflection: '需要更大彈性' })))
    expect(saved.original?.amounts[id].emergency).toBe(500)
    expect(saved.revised?.amounts[id].emergency).toBe(650)
    expect(saved.stage).toBe('transfer')
    const extra = navigate({ ...saved, stage: 'report', completedAt: new Date().toISOString() }, 'dynamic')
    expect(extra.dynamicDraft?.amounts[id].emergency).toBe(500)
    extra.dynamicDraft!.amounts[id].emergency = 550
    extra.dynamicDraft!.reason = '保留'
    expect(submit(extra).dynamic?.decision.amounts[id].emergency).toBe(550)
    expect(extra.original?.amounts[id].emergency).toBe(500)
  })
})
