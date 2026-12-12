import type { Session } from '../types'
import { posttest } from '../assessment'
import { scoreAllocation, dynamicScenario } from '../decision/engine'
import { sofie, transfer } from '../explore/data'

export type Task = 'main' | 'transfer' | 'dynamic'
export const taskNames = { main: 'Sofie 主任務', transfer: '遷移任務', dynamic: '動態延伸' }

type Criterion = {
  id: string
  label: string
  anchors: [definition: string, example: string][]
}

// Original anchor responses for a fictitious camp payment case. A score must
// always be assigned by a human, independently of the learner's preferences.
export const criteria: Criterion[] = [
  {
    id: 'knowledge',
    label: '金融知識應用',
    anchors: [
      ['未展現相關金融知識', '我選這項，因為感覺不錯。'],
      ['能辨識個別概念', '定存有固定期限。'],
      ['能合理應用多項概念', '我比較年利率與期限，發現提早解約會少領利息。'],
      [
        '整合概念、條款及情境來決策',
        '營費四個月後要交。計入優惠額度、計息期間與解約成本後，我才比較各方案屆時可取的總額。',
      ],
    ],
  },
  {
    id: 'information',
    label: '資訊辨識與整合',
    anchors: [
      ['沒有列出可判斷的證據', '大家都說會漲。'],
      ['辨識與任務有關的訊息', '報名通知有繳費日期。'],
      ['交叉核對資料，辨別可信度或相關性', '轉傳訊息沒有來源，銀行條款和廣告對優惠期限的說明也不同。'],
      [
        '整合不同來源並說明取捨如何影響決策',
        '先用報名通知確認期限，再依合約試算可領利息。傳聞沒提供可核對的資料，未採計預測獲利。',
      ],
    ],
  },
  {
    id: 'risk',
    label: '風險評估',
    anchors: [
      ['未考量風險或誤認報酬確定', '上月漲了，下月就一定漲。'],
      ['辨認一種風險', '股價可能下跌。'],
      ['把損失或流動性限制連結到具體需求', '如果繳費時股價下跌，賣出後可能付不出營費。'],
      [
        '比較多重風險、代價及因應方式',
        '我比較跌價與提前解約的損失。即使股價跌兩成，也能用隨時可提的資金付營費，但存款利息可能較低。',
      ],
    ],
  },
  {
    id: 'argument',
    label: '問題解決與決策論證',
    anchors: [
      ['缺乏問題描述及決策理由', '就照原來的辦法。'],
      ['指出目標或限制，理由仍單薄', '我要保留營費，所以選了存款。'],
      ['比較兩種方案並解釋選擇', '兩個帳戶都能在繳費前提款，我選免手續費的帳戶。'],
      [
        '以證據說明取捨，並預想後果',
        '依通知和明細算出缺口，排除提款費過高的方案。若繳費提前，會先暫緩可延後的採購。',
      ],
    ],
  },
  {
    id: 'reflection',
    label: '反思與修正',
    anchors: [
      ['未回顧決策或未說明原因', '沒什麼想法。'],
      ['指出一處要檢查的假設', '我漏看了到期日。'],
      ['能以新資訊解釋修正或維持原案', '我核對條款才發現不能提前支取，因此把營費改放到另一個帳戶。'],
      [
        '對照前後安排，說明證據、影響及保留的限制',
        '原本誤讀繳費日。調整後可準時繳費，但少領利息。我複查了提款上限，仍須分兩次提領。',
      ],
    ],
  },
]

export function manualCriteria(task: Task) {
  return criteria
    .filter(
      (c) =>
        task === 'main' ||
        (task === 'transfer' ? c.id !== 'reflection' : c.id === 'risk' || c.id === 'argument'),
    )
    .map((c) => ({ ...c, id: task + '.' + c.id }))
}

export function decisionOf(session: Session, task: Task) {
  if (task === 'dynamic') return session.dynamic?.decision
  return task === 'main' ? session.original : session.transferDecision
}

export function canReview(s: Session, task: Task, id: string) {
  return !!decisionOf(s, task) && (id !== 'main.reflection' || !!s.revised)
}

// The two numerical post-test items measure the learner once, independently
// from the task-specific ratings. No inference from calculator clicks.
export function numeracy(s: Session) {
  if (s.postScore === undefined) return null
  return posttest.slice(0, 2).filter((q) => s.posttest[q.questionId] === q.correctAnswer).length
}

export function allocationScore(s: Session, task: Task) {
  const d = decisionOf(s, task)
  if (!d) return null
  const scene = task === 'main' ? sofie : task === 'transfer' ? transfer : dynamicScenario(sofie)
  return scoreAllocation(scene, d)
}

export function dimensions(s: Session, task: Task) {
  return [
    { label: '資金配置合理性', score: allocationScore(s, task), max: 3, manual: false },
    ...manualCriteria(task).map((c) => ({
      label: c.label,
      score: canReview(s, task, c.id) ? (s.review[c.id]?.score ?? null) : null,
      max: 3,
      manual: true,
    })),
  ]
}

export const reviewKeys = (['main', 'transfer', 'dynamic'] as const).flatMap((task) =>
  manualCriteria(task).map((c) => c.id),
)
