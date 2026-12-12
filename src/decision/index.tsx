import { LockKeyhole, MessageSquareText, Megaphone } from 'lucide-react'
import type { Decision, Log, Session, WorkProps } from '../types'
import { sofie } from '../explore/data'
import { dynamicEvent, dynamicScenario } from './engine'
import { DecisionSummary, Feedback } from './Charts'
import { Editor } from './Editor'
import './decision.css'

export { DecisionSummary, Feedback }

export function Allocation({
  scenario,
  work,
  mode,
  update,
  log,
  onSubmit,
}: WorkProps & { onSubmit: () => void }) {
  const transfer = scenario.id === 'transfer'
  return (
    <Editor
      context={transfer ? 'transfer' : 'original'}
      scenario={scenario}
      decision={work.decision}
      mode={transfer ? 'C' : mode}
      log={log}
      onSubmit={onSubmit}
      onChange={(decision, type, target, payload) => update({ decision }, type, target, payload)}
    />
  )
}

type Followup = {
  session: Session
  log: Log
  onDraft: (decision: Decision) => void
  onReflect: (text: string) => void
  onSubmit: () => void
}

function Original({ decision }: { decision: Decision }) {
  return (
    <section className="panel dc-original">
      <h2>
        <LockKeyhole size={19} /> 原始決策
      </h2>
      <DecisionSummary scenario={sofie} decision={decision} />
    </section>
  )
}

export function Reflection({ session, log, onDraft, onReflect, onSubmit }: Followup) {
  if (!session.original) return null
  const decision = session.revisionDraft ?? { amounts: session.original.amounts, reason: '' }
  return (
    <div className="stack">
      <Original decision={session.original} />
      <div className="panel">
        <Feedback scenario={sofie} decision={session.original} />
      </div>
      <section className="panel dc-reflection">
        <label className="dc-prompt">
          <span>
            <MessageSquareText size={19} />
            反思紀錄
          </span>
          <small>
            哪些需求已安排妥當？哪些資金可能無法及時取用？回顧商品條款與親友的建議，你曾忽略什麼、或過度依賴哪些資訊？
          </small>
          <textarea
            rows={4}
            aria-label="反思紀錄"
            placeholder="回顧原始決策與你的判斷…"
            value={session.reflection}
            onChange={(event) => onReflect(event.target.value)}
          />
        </label>
      </section>
      <Editor
        context="revision"
        scenario={sofie}
        mode={session.mode}
        decision={decision}
        log={log}
        onChange={onDraft}
        onSubmit={onSubmit}
        reflection={session.reflection}
      />
    </div>
  )
}

export function Dynamic({ session, log, onDraft, onSubmit }: Followup) {
  if (!session.original) return null
  const scenario = dynamicScenario()
  const decision = session.dynamicDraft ?? { amounts: session.original.amounts, reason: '' }
  return (
    <div className="stack">
      <section className="panel dc-event">
        <small className="eyebrow">數位延伸任務 · 固定模擬事件</small>
        <h2>
          <Megaphone size={21} />
          {scenario.title}
        </h2>
        <p>{session.dynamic?.event ?? dynamicEvent}</p>
        <p>從原始方案出發，重新檢視時程、資金來源與可用金額。這次調整單獨儲存，不影響先前的評量。</p>
      </section>
      <Original decision={session.original} />
      {session.dynamic ? (
        <section className="panel dc-original">
          <h2>
            <LockKeyhole size={19} />
            事件後方案
          </h2>
          <DecisionSummary scenario={scenario} decision={session.dynamic.decision} />
          <Feedback scenario={scenario} decision={session.dynamic.decision} />
        </section>
      ) : (
        <Editor
          context="dynamic"
          scenario={scenario}
          mode={session.mode}
          decision={decision}
          log={log}
          onChange={onDraft}
          onSubmit={onSubmit}
        />
      )}
    </div>
  )
}
