import { complete, pretest, posttest, score } from './assessment'
import { dynamicEvent, dynamicScenario, validateDecision } from './decision/engine'
import { sofie, transfer } from './explore/data'
import { assignMode, scaffold, stages } from './scaffold'
import { record, uid } from './events'
import type { Activity, Session, Stage, Work } from './types'

const emptyWork = (): Work => ({
  notes: '',
  problem: '',
  needs: {},
  marks: {},
  reasons: {},
  viewed: [],
  comparison: [],
  matrix: {},
  decision: { amounts: {}, reason: '' },
})
export function start(activity: Activity): Session {
  const time = new Date().toISOString()
  let s: Session = {
    schemaVersion: 1,
    id: uid(),
    participantId: 'P-' + uid().slice(0, 8).toUpperCase(),
    createdAt: time,
    updatedAt: time,
    stage: 'profile',
    mode: assignMode(activity.mode),
    version: activity.version,
    code: activity.code,
    profile: {},
    pretest: {},
    posttest: {},
    main: emptyWork(),
    transfer: emptyWork(),
    reflection: '',
    events: [],
    review: {},
  }
  s = record(s, 'session_start', s.id, { code: s.code })
  s = record(s, 'mode_assigned', s.mode, { assignment: activity.mode })
  return record(s, 'stage_enter', s.stage)
}

function move(s: Session, to: Stage): Session {
  if (s.stage === to) return s
  const past = record(s, 'stage_exit', s.stage, { to })
  let next = record({ ...past, stage: to }, 'stage_enter', to, { from: s.stage })
  if (to === 'story' || to === 'transfer')
    next = record(next, 'scenario_open', to === 'story' ? 'sofie' : 'transfer')
  if (to === 'reflection') next = record(next, 'feedback_view', 'original')
  if (to === 'dynamic') next = record(next, 'dynamic_event_view', 'license', { event: dynamicEvent })
  return next
}
export function navigate(s: Session, to: Stage): Session {
  if (
    !s.original &&
    stages.includes(s.stage) &&
    scaffold(s.mode, s.stage).stages.includes(to) &&
    to !== 'reflection'
  )
    return move(s, to)
  if (s.completedAt && s.original && to === 'dynamic' && s.stage === 'report') {
    return move(
      {
        ...s,
        dynamicDraft: s.dynamicDraft ?? { amounts: structuredClone(s.original.amounts), reason: '' },
      },
      to,
    )
  }
  return s.stage === 'dynamic' && to === 'report' ? move(s, to) : s
}
export function submit(s: Session): Session {
  switch (s.stage) {
    case 'profile':
      return move(record(s, 'profile_submit', 'profile', s.profile), 'pretest')
    case 'pretest': {
      if (!complete(pretest, s.pretest) || s.preScore !== undefined) return s
      const preScore = score(pretest, s.pretest)
      return move(record({ ...s, preScore }, 'pretest_submit', 'pretest', { preScore }), 'story')
    }
    case 'decision': {
      if (s.original || validateDecision(sofie, s.main.decision).length) return s
      const original = structuredClone(s.main.decision)
      return move(
        record(
          { ...s, original, revisionDraft: { amounts: structuredClone(original.amounts), reason: '' } },
          'decision_submit',
          'original',
          { original },
        ),
        'reflection',
      )
    }
    case 'reflection': {
      if (
        !s.original ||
        s.revised ||
        !s.reflection.trim() ||
        !s.revisionDraft ||
        validateDecision(sofie, s.revisionDraft).length
      )
        return s
      const revised = structuredClone(s.revisionDraft)
      const reflected = record({ ...s, revised }, 'reflection_submit', 'reflection', { text: s.reflection })
      return move(record(reflected, 'revised_decision_submit', 'revised', { revised }), 'transfer')
    }
    case 'transfer': {
      if (s.transferDecision || validateDecision(transfer, s.transfer.decision).length) return s
      const transferDecision = structuredClone(s.transfer.decision)
      return move(
        record({ ...s, transferDecision }, 'transfer_task_submit', 'transfer', { transferDecision }),
        'posttest',
      )
    }
    case 'posttest': {
      if (!complete(posttest, s.posttest) || s.postScore !== undefined) return s
      const postScore = score(posttest, s.posttest)
      const done = move(
        record({ ...s, postScore, completedAt: new Date().toISOString() }, 'posttest_submit', 'posttest', {
          postScore,
        }),
        'report',
      )
      return record(done, 'session_complete', s.id)
    }
    case 'dynamic': {
      if (s.dynamic || !s.dynamicDraft || validateDecision(dynamicScenario(), s.dynamicDraft).length)
        return s
      const dynamic = { event: dynamicEvent, decision: structuredClone(s.dynamicDraft) }
      return move(record({ ...s, dynamic }, 'dynamic_decision_submit', 'dynamic', dynamic), 'report')
    }
    default:
      return s
  }
}
