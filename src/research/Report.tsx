import { useState } from 'react'
import { ArrowRight, BookOpenCheck, ChartNoAxesColumn, FileDown, Sparkles } from 'lucide-react'
import { pretest, posttest } from '../assessment'
import { modeNames, type Session } from '../types'
import { Feedback } from '../decision'
import { sofie } from '../explore/data'
import { Evidence } from './Evidence'
import { dimensions, numeracy, taskNames, type Task } from './rubric'
import { downloadFile, exportSessions } from './exchange'

export function TestStats({ session: s }: { session: Session }) {
  const diff = s.postScore != null && s.preScore != null ? s.postScore - s.preScore : null
  const stats = [
    ['知識前測', s.preScore, pretest.length],
    ['知識後測', s.postScore, posttest.length],
    ['答對題數變化', diff === null ? null : (diff > 0 ? '+' : '') + diff, null],
    ['數字計算能力', numeracy(s), 2],
  ] as const
  return (
    <div className="rl-stats">
      {stats.map(([label, score, max]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>
            {score ?? '—'}
            {max != null && <small> / {max}</small>}
          </strong>
        </div>
      ))}
    </div>
  )
}

export function TestReview({ session: s }: { session: Session }) {
  const [which, setWhich] = useState<'pretest' | 'posttest'>('posttest')
  if (s.postScore === undefined) return <p className="muted">後測完成後開放完整題目與解析。</p>
  const competencies = [...new Set([...pretest, ...posttest].map((q) => q.competency))]
  const summary = (competency: string, key: 'pretest' | 'posttest') => {
    const list = (key === 'posttest' ? posttest : pretest).filter((q) => q.competency === competency)
    return list.length
      ? list.filter((q) => s[key][q.questionId] === q.correctAnswer).length + ' / ' + list.length
      : '—'
  }
  return (
    <div className="stack">
      <h3 className="row">
        <BookOpenCheck />
        各構面答對題數
      </h3>
      <div className="rl-scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>能力構面</th>
              <th>前測</th>
              <th>後測</th>
            </tr>
          </thead>
          <tbody>
            {competencies.map((c) => (
              <tr key={c}>
                <th>{c}</th>
                <td>{summary(c, 'pretest')}</td>
                <td>{summary(c, 'posttest')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rl-tabs">
        <button aria-pressed={which === 'pretest'} onClick={() => setWhich('pretest')}>
          前測解析
        </button>
        <button aria-pressed={which === 'posttest'} onClick={() => setWhich('posttest')}>
          後測解析
        </button>
      </div>
      {(which === 'pretest' ? pretest : posttest).map((q, i) => {
        const answer = s[which][q.questionId]
        return (
          <details key={q.questionId} className="rl-fold">
            <summary>
              <span className="rl-chip">{q.correctAnswer === answer ? '答對' : '答錯'}</span>
              <span>
                {i + 1}. {q.question}
              </span>
            </summary>
            <p>你的選擇 {q.options[answer] ?? '未作答'}</p>
            <p>
              <strong>正確答案 {q.options[q.correctAnswer]}</strong>
            </p>
            <p>{q.explanation}</p>
          </details>
        )
      })}
      <small className="muted">題庫為 FinLab 自編，未經信效度驗證。前後測差異僅呈現兩次作答的結果。</small>
    </div>
  )
}

export function Performance({ session, task }: { session: Session; task: Task }) {
  return (
    <div className="stack">
      <h3 className="row">
        <ChartNoAxesColumn />
        {taskNames[task]}能力表現
      </h3>
      <div className="rl-bars">
        {dimensions(session, task).map((d) => (
          <div className="rl-bar" key={d.label}>
            <span>
              {d.label}
              <small>{d.manual ? '人工' : '自動'}</small>
            </span>
            <div aria-hidden="true" className={'rl-track' + (d.score == null ? ' pending' : '')}>
              {d.score != null && <i style={{ width: (d.score / d.max) * 100 + '%' }} />}
            </div>
            <strong>{d.score !== null ? d.score + ' / ' + d.max : d.manual ? '待評閱' : '未提交'}</strong>
          </div>
        ))}
      </div>
      <small className="muted">
        配置分數依必要支出能否如期取得足額本金計算。評閱者另依開放回答給分，各構面分開呈現。
      </small>
    </div>
  )
}

type View = Task | 'overview' | 'tests'

export function Report({ session: s, onDynamic }: { session: Session; onDynamic: () => void }) {
  const [view, setView] = useState<View>('overview')
  const views: [View, string][] = [
    ['overview', '能力總覽'],
    ['tests', '測驗解析'],
    ['main', '決策歷程'],
    ['transfer', '遷移任務'],
  ]
  if (s.dynamic) views.push(['dynamic', '動態延伸'])
  return (
    <div className="rl-root stack">
      <div className="rl-split">
        <div>
          <p className="eyebrow">LEARNING REPORT</p>
          <h1>個人學習成果</h1>
          <p className="muted">
            {s.participantId} · {s.mode} 組 {modeNames[s.mode]} ·{' '}
            {s.completedAt && new Date(s.completedAt).toLocaleDateString('zh-TW')}
          </p>
        </div>
        <button className="btn" onClick={() => downloadFile('sessions.json', exportSessions([s]))}>
          <FileDown />
          匯出本次紀錄
        </button>
      </div>
      <TestStats session={s} />
      <div className="rl-tabs" aria-label="切換成果內容">
        {views.map(([key, label]) => (
          <button key={key} aria-pressed={key === view} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </div>
      {view === 'overview' ? (
        <div className="rl-overview">
          <section className="panel stack">
            <Performance session={s} task="main" />
            <p className="rl-callout">
              偏好 <strong>{s.profile.risk || '未填寫'}</strong> 自陳偏好獨立記錄，不列入評分。
            </p>
            <small className="muted">
              數字計算分數來自後測的兩道計算題。主情境的配置評分採用第一次提交的方案。
            </small>
          </section>
          <section className="panel stack">
            {s.original && <Feedback scenario={sofie} decision={s.original} />}
            <small className="muted">以上為原始配置的規則式學習回饋，與人工評分分開。</small>
            <button className="btn" onClick={() => setView('main')}>
              對照原始與修正方案 <ArrowRight />
            </button>
          </section>
        </div>
      ) : (
        <section className="panel stack" key={view}>
          {view === 'tests' ? (
            <TestReview session={s} />
          ) : (
            <>
              {view !== 'main' && <Performance session={s} task={view} />}
              <Evidence session={s} task={view} feedback={view !== 'main'} />
            </>
          )}
        </section>
      )}
      {!s.dynamic && (
        <section className="rl-split rl-callout">
          <div>
            <h3 className="row">
              <Sparkles />
              再試一次情境變化
            </h3>
            <p>若 Sofie 收到新消息，你會維持原案嗎？這項獨立練習會另存結果。</p>
          </div>
          <button className="btn primary" onClick={onDynamic}>
            {s.dynamicDraft ? '繼續動態延伸任務' : '開始動態延伸任務'} <ArrowRight />
          </button>
        </section>
      )}
    </div>
  )
}
