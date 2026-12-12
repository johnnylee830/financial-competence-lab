import type { Mode, Session, Stage } from './types'

export const stages: Stage[] = ['story', 'explore', 'analysis', 'decision', 'reflection']
export const stageNames: Record<Stage, string> = {
  profile: '背景與先備調查',
  pretest: '金融知識前測',
  story: '問題察覺',
  explore: '資訊評估',
  analysis: '分析與整合',
  decision: '資金配置與決策',
  reflection: '反思與修正',
  transfer: '無鷹架遷移任務',
  posttest: '金融知識後測',
  report: '學習成果',
  dynamic: '動態延伸任務',
}
export const steps = [
  ['問題察覺', 'Perception', '讀懂情境，找出要處理的問題與限制。'],
  ['資訊評估', 'Appraisal', '核對來源，判斷哪些資料值得採用。'],
  ['分析與整合', 'Analysis and Synthesis', '比較各項條件，整理彼此衝突的需求。'],
  ['做出決策', 'Decision-making', '安排每一筆錢，說明你的取捨。'],
  ['反思與重組', 'Reflection and Re-organizing', '檢視結果，提出修正或維持的理由。'],
]
export function scaffold(mode: Mode, stage: Stage) {
  const independent = mode === 'C' || stage === 'transfer'
  return {
    mode: independent ? ('C' as const) : mode,
    matrix: !independent,
    example: !independent && mode === 'A',
    stages: independent ? (['story', 'explore', 'decision'] as Stage[]) : stages,
  }
}
export function restrictLessons(s: Session) {
  return (
    s.stage === 'transfer' ||
    s.stage === 'pretest' ||
    s.stage === 'posttest' ||
    (s.mode === 'C' && !s.original)
  )
}
export function assignMode(mode: Mode | 'random'): Mode {
  if (mode !== 'random') return mode
  const bytes = new Uint8Array(1)
  do {
    crypto.getRandomValues(bytes)
  } while (bytes[0] === 255)
  return (['A', 'B', 'C'] as const)[bytes[0] % 3]
}
