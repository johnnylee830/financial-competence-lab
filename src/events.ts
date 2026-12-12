import type { LogEvent, Session } from './types'
import { transfer } from './explore/data'

export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')

export function record(
  s: Session,
  eventType: string,
  targetId = '',
  payload: Record<string, unknown> = {},
): Session {
  const timestamp = new Date().toISOString()
  const scenarioId = s.stage === 'transfer' ? 'transfer' : s.stage === 'dynamic' ? 'dynamic' : 'sofie'
  const e: LogEvent = {
    eventId: uid(),
    eventType,
    targetId,
    payload: structuredClone(payload),
    timestamp,
    schemaVersion: 1,
    sessionId: s.id,
    participantId: s.participantId,
    stage: s.stage,
    scenarioId,
    scenarioVersion: scenarioId === 'transfer' ? transfer.version : s.version,
    scaffoldMode: s.stage === 'transfer' ? 'C' : s.mode,
    sequenceNumber: s.events.length + 1,
  }
  return { ...s, updatedAt: timestamp, events: [...s.events, e] }
}
