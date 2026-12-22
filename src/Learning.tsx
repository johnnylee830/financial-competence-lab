import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Calculator as CalcIcon,
  ChevronRight,
  ChevronDown,
  CircleHelp,
  Lightbulb,
  LockKeyhole,
  NotebookPen,
  PiggyBank,
  ShieldCheck,
} from 'lucide-react'
import { modeNames, type Decision, type Log, type Session, type Stage, type WorkProps } from './types'
import { record } from './events'
import { navigate, submit } from './session'
import { scaffold, stages, stageNames, steps } from './scaffold'
import { Questions, type Change } from './Questions'
import { Report } from './research'
import { sourceTitle } from './explore/data'
import { scenarioFor } from './scenario'
import { Analysis, Exploration, Calculator } from './explore'
import { Allocation, Reflection, Dynamic } from './decision'
import { money, totalAssigned, whenDue } from './decision/engine'
import { EesCheckIn } from './EesCheckIn'
import { promptFor } from './ees'

function Story({ scenario, work, mode, update }: WorkProps) {
  const main = scenario.id === 'sofie'
  return (
    <div className="stack">
      <section className={'panel story ' + (main ? 'with-portrait' : '')}>
        {main && <img src="./sofie.png" alt="Sofie 的家鄉" />}
        <div className="eyebrow">{main ? '畢業禮物　/　歐元' : '大學生活　/　新臺幣'}</div>
        <h2>{scenario.title}</h2>
        <p>{scenario.story}</p>
        {main && mode === 'C' && (
          <p>
            {scenario.goals
              .filter((g) => !g.flexible)
              .map((g) => g.name + ' ' + money(scenario, g.amount) + '（' + whenDue(g) + '）')
              .join('、')}
            。
          </p>
        )}
      </section>
      {mode !== 'C' && (
        <section className="panel stack">
          <div className="row between">
            <h2>整理財務需求</h2>
            <small>標記你認為重要的條件</small>
          </div>
          {scenario.goals.map((g) => (
            <div className="need" key={g.id}>
              <label>
                <input
                  type="checkbox"
                  checked={work.needs['flag-' + g.id] === 'yes'}
                  onChange={(e) => {
                    const checked = e.target.checked
                    update(
                      { needs: { ...work.needs, ['flag-' + g.id]: checked ? 'yes' : '' } },
                      checked ? 'information_mark' : 'information_unmark',
                      g.id,
                      { flag: '需求' },
                    )
                  }}
                />
                {g.name}
              </label>
              <span>{whenDue(g)}</span>
              <strong>{money(scenario, g.amount)}</strong>
              {mode === 'A' && (
                <input
                  aria-label={g.name + '規劃'}
                  value={work.needs[g.id] ?? ''}
                  placeholder="記下限制或優先順序"
                  onChange={(e) =>
                    update({ needs: { ...work.needs, [g.id]: e.target.value } }, 'note_update', g.id, {
                      value: e.target.value,
                    })
                  }
                />
              )}
            </div>
          ))}
          <label className="field">
            Sofie 面臨什麼問題？
            {mode === 'A' && (
              <small>哪些錢要預留？哪些用途有明確期限？把全部資金長期投入，會影響哪些目標？</small>
            )}
            <textarea
              rows={4}
              value={work.problem}
              onChange={(e) =>
                update({ problem: e.target.value }, 'note_update', 'problem', { value: e.target.value })
              }
              placeholder="用自己的話描述你要解決的問題…"
            />
          </label>
        </section>
      )}
    </div>
  )
}

const prompts = [
  '哪些資金需要在短期內使用？沒有工作收入會帶來什麼限制？',
  '這則消息是事實還是預測？誰能提供原始紀錄？',
  '商品的利率與可取用時間有什麼關係？逐項比較後，寫下取捨。',
  '若市場下跌，哪些計畫會受影響？你的方案如何因應？',
  '檢視第一次的決定，哪些判斷有資料支持？',
]
function Hint({ stage, mode, log }: { stage: Stage; mode: 'A' | 'B'; log: Log }) {
  const [expanded, setExpanded] = useState(mode === 'A')
  const shown = useRef(false)
  useEffect(() => {
    if (mode === 'A' && !shown.current) {
      shown.current = true
      log('hint_view', stage, { automatic: true })
    }
  }, [mode, stage, log])
  const i = stages.indexOf(stage)
  return (
    <section className="helper">
      <button
        aria-expanded={expanded}
        onClick={() => {
          if (!expanded) {
            log('hint_request', stage)
            log('hint_view', stage)
          }
          setExpanded(!expanded)
        }}
      >
        {mode === 'A' ? <Lightbulb size={18} /> : <CircleHelp size={18} />}
        {mode === 'A' ? '思考方向' : '查看提示'}
        <ChevronDown size={16} />
      </button>
      {expanded && (
        <div>
          <p>{prompts[i]}</p>
          <details
            onToggle={(e) => {
              if (e.currentTarget.open) {
                log('hint_request', 'glossary')
                log('hint_view', 'glossary')
              }
            }}
          >
            <summary>金融名詞解釋</summary>
            <p>
              流動性 Liquidity 是資產換成可用現金的容易程度。安全性 Security 關乎本金損失的可能。報酬性
              Profitability 描述可能的收益。
            </p>
          </details>
          {mode === 'A' && (
            <details
              onToggle={(e) => {
                if (e.currentTarget.open) {
                  log('hint_request', 'example')
                  log('hint_view', 'example')
                }
              }}
            >
              <summary>看另一個案例</summary>
              <p>
                阿承下個月要付 3,000
                元社團場租。他先查付款日，再核對帳戶的提款規則。即使某筆款項利率較高，若兩個月後才能領，他就得另外安排場租來源。
              </p>
            </details>
          )}
        </div>
      )}
    </section>
  )
}

function Notes(props: WorkProps) {
  const { scenario, work, mode, update } = props
  const saved = Object.entries(work.marks).filter(([, v]) => v.includes('收藏'))
  return (
    <aside className="stack notebook">
      <section className="panel stack">
        <label className="field">
          <strong className="row">
            <NotebookPen size={18} />
            我的筆記
          </strong>
          <textarea
            aria-label="我的筆記"
            rows={5}
            placeholder="記下你的觀察與想法…"
            value={work.notes}
            onChange={(e) =>
              update({ notes: e.target.value }, 'note_update', 'notes', { value: e.target.value })
            }
          />
        </label>
        <div className="saved">
          <h4 className="row">
            <Bookmark size={17} />
            已收藏資訊 <span>{saved.length}</span>
          </h4>
          {!saved.length && <small>在資訊中點選「收藏」，即可在這裡回顧。</small>}
          {saved.map(([id]) => (
            <details key={id}>
              <summary>{sourceTitle(scenario, id)}</summary>
              <p>
                {[...scenario.messages, ...scenario.news].find((m) => m.id === id)?.body ??
                  (id === 'market'
                    ? '在資訊中心查看市場走勢與新聞。'
                    : scenario.products.find((p) => p.id === id)?.rate + '（詳見商品資訊）')}
              </p>
              {work.reasons[id] && <p>我的判斷　{work.reasons[id]}</p>}
            </details>
          ))}
        </div>
        {mode !== 'C' && (
          <div className="saved">
            <h4 className="row">
              <PiggyBank size={18} />
              已配置資金
            </h4>
            <b>
              {money(scenario, totalAssigned(work.decision))} / {money(scenario, scenario.total)}
            </b>
            {!!work.comparison.length && (
              <small>比較中　{work.comparison.map((id) => sourceTitle(scenario, id)).join('、')}</small>
            )}
          </div>
        )}
      </section>
      {mode === 'C' && (
        <details className="panel basic">
          <summary>
            <CalcIcon size={16} /> 基本計算器
          </summary>
          <Calculator {...props} />
        </details>
      )}
    </aside>
  )
}

function Workspace({
  s,
  change,
  log,
  go,
  finish,
}: {
  s: Session
  change: Change
  log: Log
  go: (stage: Stage) => void
  finish: () => void
}) {
  const isTransfer = s.stage === 'transfer'
  const [view, setView] = useState<Stage>(() => {
    const last = isTransfer
      ? [...s.events].reverse().find((e) => e.stage === 'transfer' && e.eventType === 'stage_enter')
          ?.targetId
      : 'story'
    return last === 'decision' || last === 'explore' ? last : 'story'
  })
  const stage = isTransfer ? view : s.stage
  const config = scaffold(s.mode, s.stage)
  const key = isTransfer ? 'transfer' : 'main'
  const scenario = scenarioFor(s.version, isTransfer)
  const props: WorkProps = {
    work: s[key],
    mode: config.mode,
    scenario,
    log,
    update: (patch, type, target, payload) =>
      change((old) => record({ ...old, [key]: { ...old[key], ...patch } }, type, target, payload)),
  }
  function open(to: Stage) {
    if (isTransfer) {
      log('stage_exit', stage, { to })
      log('stage_enter', to, { from: stage })
      setView(to)
      window.scrollTo(0, 0)
    } else go(to)
  }
  const simpleLabels: Partial<Record<Stage, string>> = {
    story: '情境資料',
    explore: '資訊中心',
    decision: '資金配置',
  }
  const label = (v: Stage) => (config.matrix ? stageNames[v] : simpleLabels[v])
  const next = config.stages[config.stages.indexOf(stage) + 1]
  const isReflection = stage === 'reflection'
  return (
    <>
      <header className="work-title row between">
        <div>
          <div className="eyebrow">
            {isTransfer ? '遷移任務　 /　 自主決策' : modeNames[s.mode] + '模式　 /　 ' + s.participantId}
          </div>
          <h1>{scenario.title}</h1>
        </div>
        <small className="save-info">
          <ShieldCheck size={16} /> 本機自動儲存
        </small>
      </header>
      {!isReflection && (
        <nav className={'stage-menu ' + (isTransfer ? 'transfer-nav' : '')} aria-label="工作區">
          {config.stages.map((to, i) => (
            <button
              key={to}
              disabled={to === 'reflection'}
              aria-current={stage === to ? 'step' : undefined}
              onClick={() => open(to)}
            >
              {to === 'reflection' ? <LockKeyhole size={16} /> : config.matrix ? <i>{i + 1}</i> : null}
              {label(to)}
            </button>
          ))}
        </nav>
      )}
      {isReflection ? (
        <>
          <h2>反思與修正</h2>
          <EesCheckIn key={stage} session={s} change={change} />
          <Followup s={s} change={change} log={log} finish={finish} />
        </>
      ) : (
        <div className="work-columns">
          {!isTransfer && promptFor(stage) && <EesCheckIn key={stage} session={s} change={change} />}
          <div className="stack work-primary">
            {config.mode !== 'C' && (
              <div className="row between">
                <div>
                  <span className="eyebrow">{steps[stages.indexOf(stage)][1]}</span>
                  <h2>{stageNames[stage]}</h2>
                </div>
                <div className="small-pager">{stages.indexOf(stage) + 1} / 5</div>
              </div>
            )}
            {stage === 'story' ? (
              <Story {...props} />
            ) : stage === 'explore' ? (
              <Exploration {...props} />
            ) : stage === 'analysis' ? (
              <Analysis {...props} />
            ) : (
              <Allocation {...props} onSubmit={finish} />
            )}
            {next && next !== 'reflection' && (
              <div className="row next-line">
                <button className="btn primary" onClick={() => open(next)}>
                  {config.matrix ? '前往' : ''}
                  {label(next)}
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
          <div className="stack support">
            {config.mode !== 'C' && <Hint key={stage} stage={stage} mode={config.mode} log={log} />}
            <Notes {...props} />
          </div>
        </div>
      )}
    </>
  )
}
function Followup({
  s,
  change,
  log,
  finish,
}: {
  s: Session
  change: Change
  log: Log
  finish: () => void
}) {
  const dynamic = s.stage === 'dynamic'
  const key = dynamic ? 'dynamicDraft' : 'revisionDraft'
  const Component = dynamic ? Dynamic : Reflection
  return (
    <Component
      session={s}
      log={log}
      onSubmit={finish}
      onReflect={(text) =>
        change((old) => record({ ...old, reflection: text }, 'note_update', 'reflection', { text }))
      }
      onDraft={(decision: Decision) =>
        change((old) => {
          const reason = decision.reason !== old[key]?.reason
          return record(
            { ...old, [key]: decision },
            reason ? 'decision_reason_update' : 'allocation_change',
            key,
            reason ? { reason: decision.reason } : { amounts: decision.amounts },
          )
        })
      }
    />
  )
}
export function Learning({ s, change }: { s: Session; change: Change }) {
  const log: Log = (...args) => change((old) => record(old, ...args))
  const go = (stage: Stage) => {
    change((old) => navigate(old, stage))
    window.scrollTo(0, 0)
  }
  const finish = () => {
    change(submit)
    window.scrollTo(0, 0)
  }
  if (['profile', 'pretest', 'posttest'].includes(s.stage))
    return <Questions s={s} change={change} finish={finish} />
  return (
    <main className="wrap workspace stack">
      {s.stage === 'report' ? (
        <Report session={s} onDynamic={() => go('dynamic')} />
      ) : s.stage === 'dynamic' ? (
        <>
          <div>
            <button className="btn" onClick={() => go('report')}>
              返回成果報告 <ArrowRight size={16} />
            </button>
          </div>
          <Followup s={s} change={change} log={log} finish={finish} />
        </>
      ) : (
        <Workspace key={s.stage} s={s} log={log} go={go} finish={finish} change={change} />
      )}
    </main>
  )
}
