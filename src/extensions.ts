import type { Activity, LogEvent, Mode, Scenario, Session, Stage } from './types'

// Type-only boundaries. No remote provider or automatic rater is connected.
export type LearningContext = Readonly<{
  scenario: Scenario
  stage: Stage
  mode: Mode
  events: readonly LogEvent[]
}>

export interface LessonSource {
  search(topic: string, language: string): Promise<{ excerpt: string; source: string }[]>
}

export interface GuidanceProvider {
  suggest(context: LearningContext, resources: LessonSource): Promise<string | null>
}

export interface SessionRepository {
  loadLibrary(): Promise<{ sessions: Session[]; activities: Activity[] }>
  persist(sessions: Session[], previous?: Session, activity?: Activity): Promise<void>
}

export interface ExperimentalRater {
  // Deliberately separate from the official review field.
  evaluate(
    answer: string,
    criterion: string,
  ): Promise<{ proposal: number; evidence: string[]; model: string }>
}
