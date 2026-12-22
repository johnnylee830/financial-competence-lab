import { useState } from 'react'
import { ArrowLeft, ClipboardCheck, History } from 'lucide-react'
import { modeNames, type Review, type Session } from '../types'
import { stageNames } from './exchange'
import { Evidence } from './Evidence'
import { EesHistory } from './EesHistory'
import { Performance, TestReview, TestStats } from './Report'
import { canReview, decisionOf, manualCriteria, taskNames, type Task } from './rubric'

type ReviewProps = {
  session: Session
  onReview: (id: string, review: Review) => void
}

function Scorecard({ session: s, task, onReview }: ReviewProps & { task: Task }) {
  const setRating = (key: string, patch: Partial<Review[string]>) => {
    const value = s.review[key] ?? { score: null, note: '' }
    onReview(s.id, { ...s.review, [key]: { ...value, ...patch } })
  }
  return (
    <section className="panel stack">
      <h3 className="row">
        <ClipboardCheck />
        人工評閱
      </h3>
      <p className="muted">
        分數與備註會隨編輯儲存。以下營隊案例僅供校準，請就本次回答的證據評分。空白分數代表待評閱。
      </p>
      {manualCriteria(task).map((c) => {
        const value = s.review[c.id]
        if (!canReview(s, task, c.id)) return <p key={c.id}>{c.label}尚未提交。</p>
        return (
          <div key={c.id} className="rl-score">
            <label className="rl-split">
              <strong>{c.label}</strong>
              <select
                aria-label={c.label + '評分'}
                value={value?.score ?? ''}
                onChange={(e) => setRating(c.id, { score: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">待評閱</option>
                {c.anchors.map((a, i) => (
                  <option value={i} key={a[0]}>
                    {i} 分
                  </option>
                ))}
              </select>
            </label>
            <details className="rl-anchors">
              <summary>查看各級定義與示例</summary>
              {c.anchors.map(([definition, example], i) => (
                <div key={definition}>
                  <strong>
                    {i} 分 {definition}
                  </strong>
                  <p className="muted">「{example}」</p>
                </div>
              ))}
            </details>
            <textarea
              rows={2}
              placeholder="評分備註與作答證據"
              aria-label={c.label + '備註'}
              value={value?.note ?? ''}
              onChange={(e) => setRating(c.id, { note: e.target.value })}
            />
          </div>
        )
      })}
      <small className="muted">
        規準為自編研究原型，尚未完成信效度驗證。備註會一併寫入 JSON，請勿填入可辨識身分的資訊。
      </small>
    </section>
  )
}

function Timeline({ session }: { session: Session }) {
  const [stage, setStage] = useState('')
  const [type, setType] = useState('')
  const events = session.events.filter(
    (e) => (!stage || e.stage === stage) && (!type || e.eventType === type),
  )
  return (
    <section className="panel stack">
      <h3 className="row">
        <History />
        操作時間軸（{events.length}）
      </h3>
      <p className="muted">依事件序號排序。停留時間僅能表示接觸資訊的時長，無法推論理解或注意程度。</p>
      <div className="row rl-controls">
        <select aria-label="篩選階段" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">全部階段</option>
          {[...new Set(session.events.map((e) => e.stage))].map((k) => (
            <option key={k} value={k}>
              {stageNames[k]}
            </option>
          ))}
        </select>
        <select aria-label="篩選事件" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">全部事件</option>
          {[...new Set(session.events.map((e) => e.eventType))].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="rl-timeline">
        {events.map((e) => (
          <details key={e.eventId}>
            <summary>
              <b>#{e.sequenceNumber}</b>
              <time>{new Date(e.timestamp).toLocaleString('zh-TW', { hour12: false })}</time>
              <span>{stageNames[e.stage]}</span>
              <strong>{e.eventType}</strong>
              <span>{e.targetId}</span>
            </summary>
            <pre>{JSON.stringify(e, null, 2)}</pre>
          </details>
        ))}
        {!events.length && <p>沒有符合條件的事件。</p>}
      </div>
    </section>
  )
}

type DetailView = Task | 'tests' | 'timeline' | 'profile' | 'ees'
const labels: Record<DetailView, string> = {
  ...taskNames,
  tests: '測驗結果',
  timeline: '操作時間軸',
  profile: '問卷資料',
  ees: 'EES 回覆',
}
const profileLabels: Record<string, string> = {
  education: '學習階段',
  interest: '對金融議題感興趣',
  motivation: '願意了解商品條款',
  confidence: '有信心安排資金',
  attitude: '決策前會考慮未來支出',
  risk: '資金安排偏好',
}

export function ParticipantDetail({ session: s, onReview, goBack }: ReviewProps & { goBack: () => void }) {
  const [view, setView] = useState<DetailView>('main')
  return (
    <div className="rl-root stack">
      <div>
        <button className="btn" onClick={goBack}>
          <ArrowLeft />
          參與者清單
        </button>
      </div>
      <div>
        <p className="eyebrow">PARTICIPANT</p>
        <h1>{s.participantId}</h1>
        <p className="muted">
          {s.code || '個人練習'} · {s.mode} 組 {modeNames[s.mode]} · 版本 {s.version} ·{' '}
          {stageNames[s.stage]}
        </p>
      </div>
      <TestStats session={s} />
      <div className="rl-tabs">
        {(Object.keys(labels) as DetailView[]).map((key) => (
          <button key={key} aria-pressed={key === view} onClick={() => setView(key)}>
            {labels[key]}
          </button>
        ))}
      </div>
      {view === 'tests' ? (
        <section className="panel">
          <TestReview session={s} />
        </section>
      ) : view === 'timeline' ? (
        <Timeline session={s} />
      ) : view === 'ees' ? (
        <EesHistory session={s} />
      ) : view === 'profile' ? (
        <section className="panel stack">
          <h3>匿名背景與先備條件</h3>
          <dl className="rl-profile">
            {Object.entries(s.profile).map(([key, val]) => (
              <div key={key}>
                <dt>{Object.hasOwn(profileLabels, key) ? profileLabels[key] : key}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
          {!Object.keys(s.profile).length && <p className="muted">無問卷紀錄。</p>}
          <p className="muted">偏好與態度獨立記錄，不列入表現評分。</p>
        </section>
      ) : (
        <div className="rl-review" key={view}>
          <section className="panel stack">
            {decisionOf(s, view) && <Performance session={s} task={view} />}
            <Evidence session={s} task={view} />
          </section>
          {decisionOf(s, view) ? (
            <Scorecard session={s} task={view} onReview={onReview} />
          ) : (
            <p className="rl-callout">提交方案後才開放這項任務的評閱。</p>
          )}
        </div>
      )}
    </div>
  )
}
