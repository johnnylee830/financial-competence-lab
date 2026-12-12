import { useState } from 'react'
import { ArrowUpRight, ClipboardList, Filter, HardDrive, Plus, Users } from 'lucide-react'
import { modeNames, type Activity, type Review, type Session } from '../types'
import { sofie } from '../explore/data'
import { releases } from '../scenario'
import { stageNames } from './exchange'
import { ExchangePanel, type ImportProps } from './ExchangePanel'
import { ParticipantDetail } from './Review'
import './research.css'

export { Report } from './Report'

type ActivityProps = { activities: Activity[]; onCreate: (activity: Activity) => void }
type Props = ImportProps & ActivityProps & { onReview: (id: string, review: Review) => void }
const modes = ['A', 'B', 'C'] as const

function newCode(activities: Activity[]) {
  const symbols = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    code = Array.from(bytes, (n) => symbols[n % symbols.length]).join('')
  } while (activities.some((a) => a.code === code))
  return code
}

function ActivitySetup({ activities, onCreate }: ActivityProps) {
  const [mode, setMode] = useState<Activity['mode']>('random')
  const [version, setVersion] = useState(sofie.version)
  const [latest, setLatest] = useState('')
  return (
    <section className="panel stack">
      <h3 className="row">
        <ClipboardList />
        匿名活動設定
      </h3>
      <div className="rl-controls row">
        <label>
          情境版本
          <select value={version} onChange={(e) => setVersion(e.target.value)}>
            {releases.map(({ data, label }) => (
              <option key={data.version} value={data.version}>
                Sofie {data.version} · {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          教學模式
          <select value={mode} onChange={(e) => setMode(e.target.value as Activity['mode'])}>
            <option value="random">隨機分派 A / B / C</option>
            {modes.map((k) => (
              <option key={k} value={k}>
                {k} · {modeNames[k]}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn primary"
          onClick={() => {
            const code = newCode(activities)
            onCreate({ code, mode, version })
            setLatest(code)
          }}
        >
          <Plus />
          建立活動代碼
        </button>
      </div>
      <p className="muted">
        在同一瀏覽器開始學習時輸入代碼。每次建立學習紀錄時會固定分組，後續任務沿用該組別，遷移任務統一採自主模式。
      </p>
      {latest && activities.some((a) => a.code === latest) && (
        <p role="status" className="rl-callout">
          新活動代碼 <strong className="rl-code">{latest}</strong>
        </p>
      )}
      {!!activities.length && (
        <details className="rl-fold">
          <summary>已建立的活動代碼（{activities.length}）</summary>
          {activities.map((a) => (
            <div className="rl-source row" key={a.code}>
              <strong className="rl-code">{a.code}</strong>
              <span>{a.mode === 'random' ? '隨機分派' : a.mode + ' · ' + modeNames[a.mode]}</span>
              <small className="muted">版本 {a.version}</small>
            </div>
          ))}
        </details>
      )}
    </section>
  )
}

function hasScenario(s: Session, scene: string) {
  if (!scene) return true
  if (scene === 'dynamic') return s.events.some((e) => e.stage === 'dynamic') || !!s.dynamic
  if (scene === 'transfer') return s.events.some((e) => e.scenarioId === 'transfer') || !!s.transferDecision
  return s.events.some((e) => e.eventType === 'scenario_open' && e.scenarioId === 'sofie') || !!s.original
}

export function Research({ sessions, activities, onReview, onCreate, onImport }: Props) {
  const [id, setId] = useState('')
  const [mode, setMode] = useState('')
  const [scene, setScene] = useState('')
  const [search, setSearch] = useState('')
  const participant = sessions.find((s) => s.id === id)
  const matches = sessions
    .filter(
      (s) =>
        (!mode || s.mode === mode) &&
        hasScenario(s, scene) &&
        [s.code, s.participantId].some((k) => k.toLowerCase().includes(search.trim().toLowerCase())),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  if (participant)
    return (
      <ParticipantDetail
        session={participant}
        onReview={onReview}
        goBack={() => {
          setId('')
          window.scrollTo(0, 0)
        }}
      />
    )

  return (
    <div className="rl-root stack">
      <div>
        <p className="eyebrow">RESEARCH WORKSPACE</p>
        <h1>研究者工作區</h1>
      </div>
      <div className="rl-callout rl-note">
        <HardDrive />
        <span>
          資料僅存於此瀏覽器，無跨裝置同步或身分驗證。共用裝置上，其他使用者也能檢視資料。請勿填寫個資，並妥善保管匯出檔。
        </span>
      </div>
      <div className="rl-overview">
        <ActivitySetup activities={activities} onCreate={onCreate} />
        <ExchangePanel sessions={sessions} onImport={onImport} />
      </div>
      <section className="panel stack">
        <div className="rl-split">
          <h3 className="row">
            <Users />
            參與者紀錄 {matches.length} / {sessions.length}
          </h3>
          <div className="row rl-controls">
            <Filter size={16} />
            <select aria-label="篩選教學模式" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="">所有模式</option>
              {modes.map((k) => (
                <option value={k} key={k}>
                  {k} · {modeNames[k]}
                </option>
              ))}
            </select>
            <select aria-label="篩選已進入情境" value={scene} onChange={(e) => setScene(e.target.value)}>
              <option value="">所有情境</option>
              <option value="sofie">已進入 Sofie 任務</option>
              <option value="transfer">已進入遷移任務</option>
              <option value="dynamic">已進入動態延伸</option>
            </select>
            <input
              type="search"
              aria-label="搜尋參與者或活動代碼"
              placeholder="參與者或活動代碼"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {matches.length ? (
          <div className="rl-scroll">
            <table className="rl-table rl-list">
              <thead>
                <tr>
                  {['參與者', '活動代碼', '模式', '建立日期', '目前進度', '前測', '後測', '人工評閱'].map(
                    (k) => (
                      <th key={k}>{k}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {matches.map((s) => (
                  <tr key={s.id}>
                    <th>{s.participantId}</th>
                    <td data-label="活動">{s.code || '個人練習'}</td>
                    <td data-label="模式">
                      {s.mode} · {modeNames[s.mode]}
                    </td>
                    <td data-label="建立">{new Date(s.createdAt).toLocaleDateString('zh-TW')}</td>
                    <td data-label="進度">
                      <span className="rl-chip">{s.completedAt ? '已完成' : stageNames[s.stage]}</span>
                    </td>
                    <td data-label="前測">{s.preScore ?? '—'}</td>
                    <td data-label="後測">{s.postScore ?? '—'}</td>
                    <td>
                      <button
                        className="btn"
                        onClick={() => {
                          setId(s.id)
                          window.scrollTo(0, 0)
                        }}
                      >
                        檢視與評閱 <ArrowUpRight />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rl-empty">
            {sessions.length
              ? '找不到符合篩選條件的紀錄。'
              : '尚無參與者。開始匿名學習活動或匯入 sessions.json 後，紀錄會顯示於此。'}
          </p>
        )}
      </section>
    </div>
  )
}
