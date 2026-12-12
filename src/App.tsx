import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChartNoAxesColumn, ChevronRight, House, Menu, Microscope, X } from 'lucide-react'
import { Home, Setup, History } from './Home'
import { Lessons, Theory } from './Lessons'
import { Learning } from './Learning'
import { restrictLessons } from './scaffold'
import { Research } from './research'
import { start } from './session'
import { record } from './events'
import { persist } from './storage'
import type { Activity, Session } from './types'
import type { Change } from './Questions'

type Library = { sessions: Session[]; activities: Activity[] }
function Brand() {
  return (
    <a href="#/" className="brand">
      <img width="40" src="./brand.svg" alt="" />
      FinLab
    </a>
  )
}
const links = [
  ['', '首頁', House],
  ['lessons', '金融教室', BookOpen],
  ['history', '我的學習紀錄', ChartNoAxesColumn],
  ['theory', '理論與研究', Microscope],
] as const

export function App({ initial }: { initial: Library }) {
  const [hash, setHash] = useState(location.hash)
  const [menu, setMenu] = useState(false)
  const [failure, setFailure] = useState(false)
  const [pending, setPending] = useState(0)
  const data = useRef(initial)
  const [{ sessions, activities }, refresh] = useState(initial)
  const [, page = '', id] = hash.split('/')
  const s = page === 'learn' ? sessions.find((x) => x.id === id) : undefined
  const currentSession = s ?? sessions.find((x) => x.id === sessionStorage.getItem('finlab-current'))
  const restricted = currentSession && restrictLessons(currentSession) ? currentSession : undefined
  const recent = sessions.find((x) => !x.completedAt)
  useEffect(() => {
    const listen = () => {
      setHash(location.hash)
      setMenu(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', listen)
    return () => window.removeEventListener('hashchange', listen)
  }, [])
  useEffect(() => {
    if (page === 'modes') document.getElementById('modes')?.scrollIntoView()
    if (page === 'learn' && id) sessionStorage.setItem('finlab-current', id)
  }, [page, id])
  function save(next: Library, writes: Session[], old?: Session, activity?: Activity) {
    data.current = next
    refresh(next)
    setPending((n) => n + 1)
    persist(writes, old, activity)
      .catch(() => setFailure(true))
      .finally(() => setPending((n) => n - 1))
  }
  function edit(target: string, fn: Parameters<Change>[0]) {
    const current = data.current
    const old = current.sessions.find((x) => x.id === target)
    if (!old) return
    const updated = fn(old)
    if (updated === old) return
    save(
      { ...current, sessions: [updated, ...current.sessions.filter((x) => x.id !== target)] },
      [updated],
      old,
    )
  }
  function begin(activity: Activity) {
    const created = start(activity)
    save({ sessions: [created, ...sessions], activities }, [created])
    sessionStorage.setItem('finlab-current', created.id)
    location.hash = '/learn/' + created.id
  }
  const inTask = !!s && !s.completedAt
  const content = () => {
    if (page === 'learn' && s) return <Learning s={s} change={(fn) => edit(s.id, fn)} key={s.id} />
    if (page === 'history' || page === 'learn') return <History sessions={sessions} />
    if (page === 'research')
      return (
        <main className="wrap workspace">
          <Research
            sessions={sessions}
            activities={activities}
            onCreate={(a) => save({ sessions, activities: [a, ...activities] }, [], undefined, a)}
            onImport={async (fresh) => {
              await persist(fresh).catch(() => {
                throw new Error('本機寫入失敗。請確認儲存空間及其他分頁是否已匯入同一份資料。')
              })
              const next = { ...data.current, sessions: [...fresh, ...data.current.sessions] }
              data.current = next
              refresh(next)
            }}
            onReview={(target, review) =>
              edit(target, (old) => record({ ...old, review }, 'review_update', 'rubric', { review }))
            }
          />
        </main>
      )
    if (page === 'lessons' || page === 'theory') {
      if (restricted)
        return (
          <main className="wrap compact panel stack">
            <h2>獨立作答期間暫停教材</h2>
            <p>完成目前的測驗或自主任務後，即可再次使用教材。</p>
            <a className="btn primary" href={'#/learn/' + restricted.id}>
              回到活動 <ChevronRight size={18} />
            </a>
          </main>
        )
      return page === 'lessons' ? <Lessons /> : <Theory />
    }
    if (page === 'start' && (id === 'code' || id === 'A' || id === 'B' || id === 'C'))
      return <Setup key={id} choice={id} activities={activities} begin={begin} />
    return (
      <main>
        <Home
          recent={recent}
          choose={(mode) => {
            location.hash = '/start/' + mode
          }}
        />
      </main>
    )
  }
  return (
    <>
      <header className="site-header">
        <div className="wrap site-bar">
          <Brand />
          <button
            className="menu-toggle"
            aria-label="選單"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav
            className={menu ? 'site-nav show' : 'site-nav'}
            onClick={() => setMenu(false)}
            aria-label="主選單"
          >
            {links
              .filter(([key]) => !(inTask && restricted && (key === 'lessons' || key === 'theory')))
              .map(([key, title, Icon]) => (
                <a
                  key={key}
                  href={'#/' + key}
                  aria-current={page === key || (!key && page === 'modes') ? 'page' : undefined}
                >
                  <Icon size={18} />
                  {title}
                </a>
              ))}
            {!inTask && (
              <a className="lab-link" href="#/research">
                <Microscope size={17} />
                研究者工具
              </a>
            )}
          </nav>
        </div>
      </header>
      {failure && (
        <div role="alert" className="storage-warning">
          此頁的變更未儲存。請暫停作答，先至<a href="#/research">研究者工具匯出備份</a>
          ，再關閉其他作答分頁並確認此裝置的可用空間。
        </div>
      )}
      {!!pending && !failure && <small className="saving">儲存中…</small>}
      {content()}
      <footer>
        <div className="wrap row between">
          <span>FinLab　·　Financial Competence Learning Lab</span>
          <small>教育研究原型　｜　模擬資料，僅供學習</small>
        </div>
      </footer>
    </>
  )
}
