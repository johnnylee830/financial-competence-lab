import { describe, expect, it } from 'vitest'
import { pretest, posttest } from '../src/assessment'
import { sofie, transfer } from '../src/explore/data'
import { navigate, start, submit } from '../src/session'
import { exportSessions, importSessions } from '../src/research/exchange'
import { encodeCsv, eventsCsv, importCsv, parseCsv, participantsCsv } from '../src/research/csv'
import { dimensions, manualCriteria, numeracy } from '../src/research/rubric'
import type { Question, Session } from '../src/types'

const begin = () => start({ mode: 'B', code: 'B00001', version: sofie.version })
const correct = (questions: Question[]) =>
  Object.fromEntries(questions.map((q) => [q.questionId, q.correctAnswer]))
function finish() {
  let s = begin()
  s.profile = { risk: '多項目標的平衡' }
  s = submit(s)
  s = submit({ ...s, pretest: correct(pretest) })
  s = navigate(s, 'decision')
  s.main.decision = { amounts: { cash: { emergency: 500 } }, reason: '緊急時急用，其他支出還沒分配。' }
  s = submit(s)
  s = submit({
    ...s,
    reflection: '我上次只保留了備用金。',
    revisionDraft: {
      amounts: { cash: { emergency: 500, car: 2300, license: 1200 } },
      reason: '考慮每個目標的期限。',
    },
  })
  s.transfer.decision = {
    amounts: { [transfer.products[0].id]: { [transfer.goals[0].id]: transfer.total } },
    reason: '保留彈性。',
  }
  s = submit(s)
  s = submit({ ...s, posttest: correct(posttest) })
  s = navigate(s, 'dynamic')
  return submit({
    ...s,
    dynamicDraft: {
      amounts: { cash: { license: 1500 } },
      reason: '報價提高，增加預算。',
    },
  })
}

describe('研究資料交換', () => {
  it('CSV 帶有 UTF-8 BOM，保留中文、逗號、雙引號和多行文字', () => {
    const rows = [['甲', '美元,歐元', '他說"好"\r\n再來']]
    const text = encodeCsv(rows)
    expect(text.charCodeAt(0)).toBe(0xfeff)
    expect(parseCsv(text)).toEqual(rows)
    expect(() => parseCsv('"缺少引號')).toThrow()
    expect(() => importCsv('無效,欄位')).toThrow()
  })

  it('處理試算表公式開頭，數字負值仍可分析', () => {
    const fields = ['=1+2', '+2', '-5', '@hidden', '  =1', '\r1', '\t2', '＝3', '\n @4']
    expect(parseCsv(encodeCsv([[...fields, -2]]))[0]).toEqual([...fields.map((v) => "'" + v), '-2'])
  })

  it('兩種 CSV 的標題可辨識，事件 payload 可以還原', () => {
    const s = finish()
    s.events[0].targetId = '+1, "開始"'
    const events = importCsv(eventsCsv([s]))
    expect(events.name).toBe('events')
    expect(events.rows.length).toBe(s.events.length)
    expect(JSON.parse(events.rows[0][events.headers.indexOf('payload')])).toEqual(s.events[0].payload)
    expect(events.rows[0][events.headers.indexOf('targetId')]).toBe('\'+1, "開始"')
    const people = importCsv(participantsCsv([s]))
    expect(people.name).toBe('participants')
    expect(people.rows[0][people.headers.indexOf('postScore')]).toBe('10')
    expect(people.rows[0][people.headers.indexOf('main.reflection')]).toBe('')
  })

  it('完整往返未完成和已完成的活動，重複紀錄不會覆寫本機決策與人工評閱', () => {
    const draft = begin()
    const s = finish()
    expect(s.stage).toBe('report')
    expect(s.dynamic).toBeDefined()
    s.review['main.argument'] = { score: 0, note: '理由有待補充\n請檢視' }
    const json = exportSessions([draft, s, s])
    expect(importSessions(json, [])).toEqual({ fresh: [draft, s], skipped: 1 })
    const local = { ...s, review: {} }
    expect(importSessions(json, [local])).toEqual({ fresh: [draft], skipped: 2 })
    expect(local.review).toEqual({})
  })

  it('拒收不支援的版本、偽造鍵及內容不完整的資料', () => {
    expect(() => importSessions('{"schemaVersion":2,"sessions":[]}', [])).toThrow()
    expect(() => importSessions('{"schemaVersion":1,"sessions":[],"__proto__":{}}', [])).toThrow()
    const invalid: ((s: Session) => void)[] = [
      (s) => {
        s.main.marks['chat-sofie'] = [{} as string]
      },
      (s) => {
        s.main.viewed.push('toString')
      },
      (s) => {
        s.events[0].sequenceNumber++
      },
      (s) => {
        s.events[0].sessionId = '錯誤活動'
      },
      (s) => {
        s.main.decision.amounts.cash.emergency = 99999
      },
      (s) => {
        s.review['main.risk'] = { score: 4, note: '' }
      },
      (s) => {
        s.preScore = 1
      },
      (s) => {
        s.stage = 'story'
      },
    ]
    for (const change of invalid) {
      const s = finish()
      change(s)
      expect(() => importSessions(exportSessions([begin(), s]), [])).toThrow('第 2 筆')
    }
  })
})

describe('獨立構面評量', () => {
  it('數字題依兩次客觀作答給分，未知值以 null 保留', () => {
    expect(numeracy(begin())).toBeNull()
    const s = finish()
    expect(numeracy(s)).toBe(2)
    s.posttest[posttest[0].questionId] = (posttest[0].correctAnswer + 1) % posttest[0].options.length
    expect(numeracy(s)).toBe(1)
  })

  it('採用原始方案，保留人工零分、未評閱與任務之間的界線，不以偏好加減分', () => {
    const s = finish()
    s.review = { 'main.risk': { score: 0, note: '' } }
    const scores = dimensions(s, 'main')
    expect(scores[0].score).toBe(1)
    expect(scores.find((d) => d.label === '風險評估')?.score).toBe(0)
    expect(dimensions(s, 'transfer').find((d) => d.label === '風險評估')?.score).toBeNull()
    s.profile.risk = '報酬性'
    expect(dimensions(s, 'main')).toEqual(scores)
    expect(manualCriteria('main')).toHaveLength(5)
    expect(manualCriteria('transfer')).toHaveLength(4)
    expect(manualCriteria('dynamic')).toHaveLength(2)
  })
})
