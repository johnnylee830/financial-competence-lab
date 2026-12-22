import type { LogEvent, Session } from '../types'
import { eesSamples } from '../ees'
import { allocationScore, numeracy, reviewKeys } from './rubric'

const participantHeaders = [
  'sessionId',
  'participantId',
  'activityCode',
  'scaffoldMode',
  'scenarioVersion',
  'stage',
  'createdAt',
  'updatedAt',
  'completedAt',
  'preScore',
  'postScore',
  'difference',
  'riskPreference',
  'eventCount',
  'numeracy',
  'main.allocation',
  'transfer.allocation',
  'dynamic.allocation',
  ...reviewKeys,
]
const eventHeaders: (keyof LogEvent)[] = [
  'eventId',
  'eventType',
  'sessionId',
  'participantId',
  'scenarioId',
  'scenarioVersion',
  'scaffoldMode',
  'timestamp',
  'stage',
  'targetId',
  'payload',
  'sequenceNumber',
  'schemaVersion',
]

const eesHeaders = [
  'sessionId',
  'participantId',
  'activityCode',
  'scaffoldMode',
  'scenarioVersion',
  'stage',
  'promptId',
  'status',
  'promptTimestamp',
  'outcomeTimestamp',
  'promptSequenceNumber',
  'outcomeSequenceNumber',
  'difficulty',
  'confidence',
  'obstacle',
]

export function eesCsv(sessions: Session[]) {
  return encodeCsv([
    eesHeaders,
    ...sessions.flatMap((s) =>
      eesSamples(s.events).map(({ prompt, outcome, status, answer }) => [
        s.id,
        s.participantId,
        s.code,
        prompt.scaffoldMode,
        prompt.scenarioVersion,
        prompt.stage,
        prompt.targetId,
        status,
        prompt.timestamp,
        outcome?.timestamp,
        prompt.sequenceNumber,
        outcome?.sequenceNumber,
        answer?.difficulty,
        answer?.confidence,
        answer?.obstacle,
      ]),
    ),
  ])
}

type Cell = number | string | null | undefined
function quote(value: Cell) {
  let text = String(value ?? '')
  // Protect free text even when a spreadsheet strips leading whitespace.
  // Numeric cells are typed by our own code, so negative deltas stay numeric.
  if (typeof value === 'string' && /^(?:[\t\r\n]|[\s\u200B-\u200F]*[=+\-@＝＋－＠])/u.test(text))
    text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function encodeCsv(rows: Cell[][]) {
  return '\uFEFF' + rows.map((row) => row.map(quote).join(',')).join('\r\n') + '\r\n'
}

export function participantsCsv(sessions: Session[]) {
  return encodeCsv([
    participantHeaders,
    ...sessions.map((s) => [
      s.id,
      s.participantId,
      s.code,
      s.mode,
      s.version,
      s.stage,
      s.createdAt,
      s.updatedAt,
      s.completedAt,
      s.preScore,
      s.postScore,
      s.preScore != null && s.postScore != null ? s.postScore - s.preScore : null,
      s.profile.risk,
      s.events.length,
      numeracy(s),
      allocationScore(s, 'main'),
      allocationScore(s, 'transfer'),
      allocationScore(s, 'dynamic'),
      ...reviewKeys.map((key) => s.review[key]?.score),
    ]),
  ])
}

export function eventsCsv(sessions: Session[]) {
  return encodeCsv([
    eventHeaders,
    ...sessions.flatMap((s) =>
      s.events.map((e) =>
        eventHeaders.map((key) => (key === 'payload' ? JSON.stringify(e.payload) : e[key])),
      ),
    ),
  ])
}

// CSV files are views of the original data. Keep all cells as text on import,
// including the formula-escape prefix, so a preview cannot execute content.
export function parseCsv(raw: string): string[][] {
  const input = raw.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let state: 'start' | 'quoted' | 'text' | 'closed' = 'start'
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (state === 'quoted') {
      if (c !== '"') field += c
      else if (input[i + 1] === '"') {
        field += '"'
        i++
      } else state = 'closed'
      continue
    }
    if (c === ',' || c === '\n' || c === '\r') {
      row.push(field)
      field = ''
      state = 'start'
      if (c === ',') continue
      if (c === '\r' && input[i + 1] === '\n') i++
      rows.push(row)
      row = []
    } else if (c === '"' && state === 'start') state = 'quoted'
    else if (state === 'closed' || c === '"') throw new Error('CSV 欄位的引號格式錯誤。')
    else {
      state = 'text'
      field += c
    }
  }
  if (state === 'quoted') throw new Error('CSV 結尾缺少引號。')
  if (row.length || field || state === 'closed') rows.push([...row, field])
  return rows
}

export function importCsv(raw: string) {
  const [headers, ...rows] = parseCsv(raw)
  const headerByType = { participants: participantHeaders, events: eventHeaders, ees: eesHeaders }
  const name = (['participants', 'events', 'ees'] as const).find((type) => {
    const expected = headerByType[type]
    return headers?.length === expected.length && headers.every((h, i) => h === expected[i])
  })
  if (!name) throw new Error('請選擇由本版 FinLab 匯出的 participants.csv、events.csv 或 ees.csv。')
  if (rows.some((row) => row.length !== headers.length)) throw new Error('CSV 資料的欄位數與標題不符。')
  return { name, headers, rows }
}
