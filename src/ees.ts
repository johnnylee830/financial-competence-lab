import { record } from './events'
import type { LogEvent, Session, Stage } from './types'

export const eesPrompts = {
  explore: { id: 'sofie-explore-v1', message: '你開始查看我收集的資料了。到目前為止，感覺怎麼樣？' },
  decision: { id: 'sofie-decision-v1', message: '準備安排資金了。到目前為止，你有多大把握做出決定？' },
  reflection: {
    id: 'sofie-reflection-v1',
    message: '謝謝你交出第一份方案！回頭想想，這次作答到目前為止感覺怎麼樣？',
  },
} as const
type EesStage = keyof typeof eesPrompts
type EesAnswer = { difficulty: number; confidence: number; obstacle: string }
export const obstacleLimit = 160
export const eesStatus = { pending: '未作答', answered: '已回答', skipped: '已略過' } as const

export function promptFor(stage: Stage) {
  return Object.hasOwn(eesPrompts, stage) ? eesPrompts[stage as EesStage] : undefined
}

function isRating(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5
}

function isAnswer(payload: Record<string, unknown>): payload is EesAnswer {
  return (
    isRating(payload.difficulty) &&
    isRating(payload.confidence) &&
    typeof payload.obstacle === 'string' &&
    payload.obstacle.length <= obstacleLimit
  )
}

function isEesEvent(event: LogEvent) {
  return ['ees_prompt', 'ees_response', 'ees_skip'].includes(event.eventType)
}

export function validEesEvents(events: LogEvent[]) {
  const status = new Map<string, 'pending' | 'closed'>()
  for (const event of events) {
    if (!isEesEvent(event)) continue
    if (event.scenarioId !== 'sofie' || promptFor(event.stage)?.id !== event.targetId) return false
    if (event.eventType === 'ees_prompt') {
      if (status.has(event.targetId)) return false
      status.set(event.targetId, 'pending')
      continue
    }
    if (status.get(event.targetId) !== 'pending') return false
    if (event.eventType === 'ees_response' && !isAnswer(event.payload)) return false
    status.set(event.targetId, 'closed')
  }
  return true
}

export function openEes(s: Session): Session {
  const prompt = promptFor(s.stage)
  if (!prompt || s.events.some((e) => e.eventType === 'ees_prompt' && e.targetId === prompt.id)) return s
  return record(s, 'ees_prompt', prompt.id, { speaker: 'Sofie' })
}

export function finishEes(s: Session, stage: Stage, answer: EesAnswer | null): Session {
  const prompt = promptFor(stage)
  if (!prompt || s.stage !== stage || (answer && !isAnswer(answer))) return s
  if (
    s.events.some((e) => e.targetId === prompt.id && ['ees_response', 'ees_skip'].includes(e.eventType))
  ) {
    return s
  }
  return answer
    ? record(openEes(s), 'ees_response', prompt.id, { ...answer, obstacle: answer.obstacle.trim() })
    : record(openEes(s), 'ees_skip', prompt.id)
}

export function eesSamples(events: LogEvent[]) {
  const outcomes = new Map(
    events
      .filter((e) => e.eventType === 'ees_response' || e.eventType === 'ees_skip')
      .map((e) => [e.targetId, e]),
  )
  return events
    .filter((e) => e.eventType === 'ees_prompt')
    .map((prompt) => {
      const outcome = outcomes.get(prompt.targetId)
      const status =
        outcome?.eventType === 'ees_response'
          ? ('answered' as const)
          : outcome?.eventType === 'ees_skip'
            ? ('skipped' as const)
            : ('pending' as const)
      const answer =
        status === 'answered' && outcome && isAnswer(outcome.payload) ? outcome.payload : undefined
      return { prompt, outcome, status, answer }
    })
}
