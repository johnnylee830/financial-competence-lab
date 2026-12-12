import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardList,
  Compass,
  Flag,
  Footprints,
  KeyRound,
  Leaf,
  LockKeyhole,
  Map,
  MoveRight,
  Route,
  Sailboat,
  Sprout,
} from 'lucide-react'
import { sofie } from './explore/data'
import { modeNames, type Mode, type Activity, type Session } from './types'
import { steps, stageNames } from './scaffold'

const modes = [
  {
    id: 'A',
    en: 'Fully Structured',
    title: '從頭開始，一步步練習',
    text: '跟著引導問題、示範與完整決策矩陣，練習把想法整理成方案。',
    icon: Map,
  },
  {
    id: 'B',
    en: 'Partially Structured',
    title: '按自己的節奏探索',
    text: '自己選擇比較項目，遇到疑問時再開啟提示，逐步建立判斷。',
    icon: Compass,
  },
  {
    id: 'C',
    en: 'Unstructured',
    title: '獨立完成一份決策',
    text: '運用原始資料、筆記和計算器，自行規劃分析流程與資金配置。',
    icon: Sailboat,
  },
] as const
const jump = (id: string) =>
  document
    .getElementById(id)
    ?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })

export function Home({ recent, choose }: { recent?: Session; choose: (mode: Mode | 'code') => void }) {
  return (
    <>
      <section className="hero">
        <img
          className="landscape"
          alt="Sofie 背著書包，在湖畔眺望小鎮和山間公路，拿著筆記本思考未來。"
          src="./sofie.png"
        />
        <div className="wrap hero-copy">
          <div className="intro">
            <Sprout size={18} />
            情境式金融能力學習與評量系統
          </div>
          <h1>
            知道金融知識，
            <br />
            就代表你會做<em>金融決策</em>嗎？
          </h1>
          <p>在貼近真實生活的金融情境中，學習分析資訊、評估風險、規劃資金，並做出有根據的金融決策。</p>
          <div className="row actions">
            {recent ? (
              <a className="btn primary" href={'#/learn/' + recent.id}>
                繼續學習 <ArrowRight size={19} />
              </a>
            ) : null}
            <button className={'btn ' + (!recent ? 'primary' : '')} onClick={() => jump('modes')}>
              開始學習 <ArrowRight size={19} />
            </button>
            {!recent && (
              <button className="btn" onClick={() => jump('flow')}>
                <Route size={18} />
                學習流程
              </button>
            )}
          </div>
          {recent && (
            <small>
              上次進度　{stageNames[recent.stage]} · {modeNames[recent.mode]}
            </small>
          )}
        </div>
      </section>
      <section className="wrap home-section" id="modes">
        <div className="section-lead">
          <div>
            <h2>選擇你的學習模式</h2>
            <p>同一個情境，三種引導程度。從 Sofie 的第一筆投資開始。</p>
          </div>
          <button className="code-link" onClick={() => choose('code')}>
            <KeyRound size={17} />
            輸入活動代碼 <ArrowRight size={16} />
          </button>
        </div>
        <div className="mode-grid">
          {modes.map(({ id, title, en, text, icon: Icon }) => (
            <button className={'mode mode-' + id} onClick={() => choose(id)} key={id}>
              <div className="mode-top">
                <span className="mode-symbol">
                  <Icon size={30} strokeWidth={1.7} />
                </span>
                <ArrowUpRight size={22} />
              </div>
              <h3>{modeNames[id]}模式</h3>
              <span className="mode-en">{en}</span>
              <b>{title}</b>
              <p>{text}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="flow" id="flow">
        <div className="wrap home-section">
          <h2>一次決策，五個思考階段</h2>
          <p>扮演 Sofie 的朋友，從 €5,000 畢業禮金出發，兼顧考照、購車和臨時開支。提交前可隨時回頭調整。</p>
          <ol>
            {steps.map(([title, , text], i) => (
              <li key={title}>
                <span>0{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <div className="row">
            <button className="btn primary" onClick={() => jump('modes')}>
              選擇模式 <ArrowRight size={16} />
            </button>
            <a href="#/theory" className="btn">
              <BookOpen size={17} />
              理論與研究基礎
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

export function Setup({
  choice,
  activities,
  begin,
}: {
  choice: Mode | 'code'
  activities: Activity[]
  begin: (a: Activity) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const selected = modes.find((m) => m.id === choice)
  const activity = activities.find((a) => a.code === code.trim().toUpperCase())
  return (
    <main className="wrap compact">
      <div className="setup panel stack">
        <img src="./sofie.png" alt="" />
        <div className="eyebrow">情境任務　 /　01</div>
        <h1>Sofie 的第一筆投資</h1>
        <p>
          16 歲的 Sofie 收到一筆畢業禮金。她想規劃接下來三年的支出，也想讓這筆錢增值。你會如何幫她做決定？
        </p>
        {selected ? (
          <div className="setup-choice">
            <selected.icon />
            <div>
              <b>{modeNames[selected.id]}模式</b>
              <p>{selected.text}</p>
            </div>
          </div>
        ) : (
          <label className="field">
            研究活動代碼
            <input
              placeholder="6 位英文字母或數字"
              autoCapitalize="characters"
              value={code}
              maxLength={6}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase())
                setError('')
              }}
            />
            <small>
              {activity
                ? '已找到活動 · ' +
                  (activity.mode === 'random' ? '開始時隨機分派' : modeNames[activity.mode])
                : '使用研究者在此裝置、此瀏覽器建立的代碼。'}
            </small>
          </label>
        )}
        <div className="row muted">
          <ClipboardList size={17} />
          問卷與前測
          <MoveRight size={15} />
          情境與反思
          <MoveRight size={15} />
          遷移與後測
          <MoveRight size={15} />
          成果
        </div>
        <small className="local-note">
          <LockKeyhole size={16} />
          匿名代號、作答和操作歷程僅儲存在此瀏覽器。同一瀏覽器的使用者可以檢視，請勿填寫真實姓名或帳戶資料。開始後即固定模式。
        </small>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button
            className="btn primary"
            onClick={() => {
              const a = selected ? { code: '', version: sofie.version, mode: selected.id } : activity
              if (!a) {
                setError('找不到活動，請核對代碼與使用的瀏覽器。')
                return
              }
              begin(a)
            }}
          >
            建立匿名活動 <ArrowRight size={18} />
          </button>
          <a className="btn" href="#/modes">
            返回選擇
          </a>
        </div>
      </div>
    </main>
  )
}

export function History({ sessions }: { sessions: Session[] }) {
  return (
    <main className="wrap compact stack">
      <h1>我的學習紀錄</h1>
      <p>此瀏覽器的匿名活動。清除網站資料前，請先至研究者工具匯出備份。</p>
      {sessions.length === 0 && (
        <div className="panel stack">
          <Footprints size={32} />
          <h2>從第一個情境開始</h2>
          <p>建立活動後，隨時可以在這裡接續進度。</p>
        </div>
      )}
      {sessions.map((s) => (
        <a key={s.id} className="panel history-item" href={'#/learn/' + s.id}>
          {s.completedAt ? <Check /> : <Flag />}
          <div>
            <b>
              {stageNames[s.stage]} · {modeNames[s.mode]}
            </b>
            <small>
              {s.participantId}　{new Date(s.updatedAt).toLocaleString('zh-TW')}
              {s.code ? '　' + s.code : ''}
            </small>
          </div>
          <ArrowRight />
        </a>
      ))}
      <div>
        <a className="btn primary" href="#/modes">
          <Leaf size={18} />
          開始新活動
        </a>
      </div>
    </main>
  )
}
