import { pretest, posttest, score as countCorrect } from '../assessment'
import { stageNames } from '../scaffold'
import { dynamicEvent, dynamicScenario, validateDecision } from '../decision/engine'
import { sofie, transfer } from '../explore/data'
import type { Answers, Question, Scenario, Session, Work } from '../types'
import { releases } from '../scenario'
import { reviewKeys } from './rubric'
import { validEesEvents } from '../ees'

export { stageNames }

export function exportSessions(sessions: Session[]) {
  return JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), sessions }, null, 2)
}

export function downloadFile(filename: string, text: string) {
  const type = filename.endsWith('.csv') ? 'text/csv;charset=utf-8' : 'application/json'
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const isText = (v: unknown): v is string => typeof v === 'string'
const isDate = (v: unknown) => isText(v) && Number.isFinite(Date.parse(v))
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const isStrings = (v: unknown) => Array.isArray(v) && v.every(isText)
const isMap = (v: unknown) => isObject(v) && Object.values(v).every(isText)
const isMode = (v: unknown) => v === 'A' || v === 'B' || v === 'C'
const isStage = (v: unknown) => isText(v) && Object.hasOwn(stageNames, v)

function validWork(scene: Scenario, w: Work) {
  const sources = new Set([
    'market',
    ...[...scene.messages, ...scene.news, ...scene.products].map((item) => item.id),
  ])
  const productIds = new Set(scene.products.map((p) => p.id))
  return (
    isObject(w) &&
    isText(w.problem) &&
    isText(w.notes) &&
    isMap(w.needs) &&
    isMap(w.reasons) &&
    isObject(w.marks) &&
    Object.values(w.marks).every(isStrings) &&
    isStrings(w.viewed) &&
    isStrings(w.comparison) &&
    [...w.viewed, ...Object.keys(w.marks), ...Object.keys(w.reasons)].every((id) => sources.has(id)) &&
    w.comparison.every((id) => productIds.has(id)) &&
    isObject(w.matrix) &&
    Object.entries(w.matrix).every(
      ([id, row]) =>
        productIds.has(id) &&
        isMap(row) &&
        !Object.keys(row).some((k) => Object.hasOwn(Object.prototype, k)),
    ) &&
    validateDecision(scene, w.decision, true).length === 0
  )
}

function validAnswers(questions: Question[], answers: Answers, score?: number) {
  if (!isObject(answers)) return false
  if (
    !Object.entries(answers).every(([key, n]) => {
      const q = questions.find((q) => q.questionId === key)
      return q && Number.isInteger(n) && n >= 0 && n < q.options.length
    })
  )
    return false
  return (
    score === undefined ||
    (Object.keys(answers).length === questions.length && score === countCorrect(questions, answers))
  )
}

function validEvents(s: Session) {
  const seen = new Set<string>()
  return (
    Array.isArray(s.events) &&
    s.events.length > 0 &&
    s.events.every((e, i) => {
      if (!isObject(e) || !isText(e.eventId) || !e.eventId || seen.has(e.eventId)) return false
      seen.add(e.eventId)
      return (
        e.schemaVersion === 1 &&
        e.sessionId === s.id &&
        e.participantId === s.participantId &&
        isText(e.eventType) &&
        e.eventType &&
        isText(e.targetId) &&
        isObject(e.payload) &&
        isStage(e.stage) &&
        isDate(e.timestamp) &&
        isMode(e.scaffoldMode) &&
        e.scenarioId === (e.stage === 'transfer' || e.stage === 'dynamic' ? e.stage : sofie.id) &&
        e.scaffoldMode === (e.stage === 'transfer' ? 'C' : s.mode) &&
        e.scenarioVersion === (e.scenarioId === transfer.id ? transfer.version : s.version) &&
        e.sequenceNumber === i + 1
      )
    })
  )
}

function validSession(raw: unknown): raw is Session {
  if (!isObject(raw)) return false
  const s = raw as Session
  if (
    s.schemaVersion !== 1 ||
    !releases.some((r) => r.data.version === s.version) ||
    !isMode(s.mode) ||
    !isStage(s.stage) ||
    !isText(s.id) ||
    !/^[a-zA-Z0-9_-]+$/.test(s.id) ||
    !isText(s.participantId) ||
    !s.participantId ||
    !isText(s.code) ||
    !isDate(s.createdAt) ||
    !isDate(s.updatedAt) ||
    !isMap(s.profile) ||
    !isText(s.reflection) ||
    !validAnswers(pretest, s.pretest, s.preScore) ||
    !validAnswers(posttest, s.posttest, s.postScore) ||
    !validWork(sofie, s.main) ||
    !validWork(transfer, s.transfer) ||
    !validEvents(s) ||
    !validEesEvents(s.events)
  )
    return false

  if (s.original !== undefined && (s.preScore === undefined || validateDecision(sofie, s.original).length))
    return false
  if (s.revised !== undefined && (!s.original || validateDecision(sofie, s.revised).length)) return false
  if (
    s.transferDecision !== undefined &&
    (!s.revised || validateDecision(transfer, s.transferDecision).length)
  )
    return false
  if (s.revisionDraft !== undefined && validateDecision(sofie, s.revisionDraft, true).length) return false
  if (s.dynamicDraft !== undefined && validateDecision(dynamicScenario(), s.dynamicDraft, true).length)
    return false
  if (s.completedAt !== undefined && (!isDate(s.completedAt) || s.postScore === undefined)) return false
  if (
    s.dynamic !== undefined &&
    (!isObject(s.dynamic) ||
      s.dynamic.event !== dynamicEvent ||
      validateDecision(dynamicScenario(), s.dynamic.decision).length)
  )
    return false

  const finished = s.stage === 'report' || s.stage === 'dynamic'
  const hasTransfer = finished || s.stage === 'posttest'
  const hasRevision = hasTransfer || s.stage === 'transfer'
  const hasOriginal = hasRevision || s.stage === 'reflection'
  const hasPretest = s.stage !== 'profile' && s.stage !== 'pretest'
  if (
    (s.preScore !== undefined) !== hasPretest ||
    (s.postScore !== undefined) !== finished ||
    !!s.original !== hasOriginal ||
    !!s.revised !== hasRevision ||
    !!s.transferDecision !== hasTransfer ||
    !!s.completedAt !== finished ||
    (!!s.dynamic && !finished)
  )
    return false

  return (
    isObject(s.review) &&
    Object.entries(s.review).every(
      ([key, rating]) =>
        reviewKeys.includes(key) &&
        isObject(rating) &&
        isText(rating.note) &&
        (rating.score === null ||
          (Number.isInteger(rating.score) && rating.score >= 0 && rating.score <= 3)),
    )
  )
}

// Validate the entire bundle first. Never merge nested objects from an import
// into a local session. The storage layer only receives new, complete records.
export function importSessions(raw: string, local: Session[]) {
  let data: unknown
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, ''), (key, value) => {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('invalid key')
      return value
    })
  } catch {
    throw new Error('無法解析資料，請選擇原始 sessions.json。')
  }
  if (!isObject(data) || data.schemaVersion !== 1 || !Array.isArray(data.sessions)) {
    throw new Error('檔案結構或版本不符，請使用本版 FinLab 匯出的 sessions.json。')
  }
  const seen = new Set(local.map((s) => s.id))
  const fresh: Session[] = []
  for (const [index, candidate] of data.sessions.entries()) {
    if (!validSession(candidate))
      throw new Error('第 ' + (index + 1) + ' 筆活動的資料不完整、版本不符或無法核對。未匯入任何資料。')
    if (seen.has(candidate.id)) continue
    seen.add(candidate.id)
    fresh.push(candidate)
  }
  return { fresh, skipped: data.sessions.length - fresh.length }
}
