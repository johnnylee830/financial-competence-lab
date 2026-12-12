export type Mode = 'A' | 'B' | 'C'
export const modeNames = { A: '完整引導', B: '部分引導', C: '自主決策' }
export type Stage =
  | 'profile'
  | 'pretest'
  | 'story'
  | 'explore'
  | 'analysis'
  | 'decision'
  | 'reflection'
  | 'transfer'
  | 'posttest'
  | 'report'
  | 'dynamic'
export type Goal = { id: string; name: string; amount: number; month: number; flexible?: boolean }
export type Product = {
  id: string
  name: string
  type: string
  rate: string
  min: number
  months: number
  volatile: boolean
  risk: string
  exit: string
  terms: string
  extra: string
  ratings: [number, number, number]
  [key: string]: unknown
}
export type Material = {
  id: string
  title: string
  body: string
  source: string
  time: string
  company?: string
  [key: string]: unknown
}
export type Scenario = {
  id: 'sofie' | 'transfer'
  version: string
  title: string
  story: string
  total: number
  currency: '€' | 'NT$'
  goals: Goal[]
  products: Product[]
  messages: Material[]
  news: Material[]
  [key: string]: unknown
}
export type Decision = {
  amounts: Record<string, Record<string, number>> // productId -> goalId -> amount
  reason: string
  [key: string]: unknown
}
export type Work = {
  notes: string
  problem: string
  needs: Record<string, string>
  marks: Record<string, string[]>
  reasons: Record<string, string>
  viewed: string[]
  comparison: string[]
  matrix: Record<string, Record<string, string>>
  decision: Decision
}
export type Log = (type: string, targetId?: string, payload?: Record<string, unknown>) => void
export type WorkProps = {
  scenario: Scenario
  work: Work
  mode: Mode
  update: (patch: Partial<Work>, type: string, targetId?: string, payload?: Record<string, unknown>) => void
  log: Log
}
export type LogEvent = {
  eventId: string
  eventType: string
  sessionId: string
  participantId: string
  scenarioId: string
  scenarioVersion: string
  scaffoldMode: Mode
  timestamp: string
  stage: Stage
  targetId: string
  payload: Record<string, unknown>
  sequenceNumber: number
  schemaVersion: 1
}
export type Review = Record<string, { score: number | null; note: string }>
export type Activity = { code: string; mode: Mode | 'random'; version: string }
export type Answers = Record<string, number>
export type Session = {
  schemaVersion: 1
  id: string
  participantId: string
  createdAt: string
  updatedAt: string
  stage: Stage
  mode: Mode
  version: string
  code: string
  profile: Record<string, string>
  pretest: Answers
  posttest: Answers
  preScore?: number
  postScore?: number
  main: Work
  transfer: Work
  original?: Decision
  revised?: Decision
  transferDecision?: Decision
  reflection: string
  revisionDraft?: Decision
  dynamicDraft?: Decision
  dynamic?: { event: string; decision: Decision }
  completedAt?: string
  events: LogEvent[]
  review: Review
}
export type Question = {
  questionId: string
  assessmentType: 'pretest' | 'posttest'
  competency: string
  difficulty: string
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}
