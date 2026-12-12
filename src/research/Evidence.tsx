import { BookMarked, FileCheck, PencilLine, TableProperties } from 'lucide-react'
import type { Session, Scenario, Work } from '../types'
import { DecisionSummary, Feedback } from '../decision'
import { dynamicScenario } from '../decision/engine'
import { sofie, sourceTitle, transfer } from '../explore/data'
import type { Task } from './rubric'

function Information({ scene, work }: { scene: Scenario; work: Work }) {
  const ids = [...new Set([...work.viewed, ...Object.keys(work.marks), ...Object.keys(work.reasons)])]
  return (
    <details className="rl-fold">
      <summary>
        <BookMarked />
        開啟的資料與標記（{ids.length}）
      </summary>
      {!ids.length && <p className="muted">尚未開啟資料。</p>}
      {ids.map((id) => {
        const article = [...scene.news, ...scene.messages].find((m) => m.id === id)
        const product = scene.products.find((p) => p.id === id)
        return (
          <div className="rl-source" key={id}>
            <strong>{sourceTitle(scene, id) || id}</strong>
            <div className="row">
              {work.marks[id]?.map((mark) => (
                <span className="rl-chip" key={mark}>
                  {mark}
                </span>
              ))}
            </div>
            {work.reasons[id] && <p className="rl-copy">{work.reasons[id]}</p>}
            {article && (
              <details className="rl-anchors">
                <summary>檢視原文</summary>
                <small>
                  {article.source} · {article.time}
                </small>
                <p className="rl-copy">{article.body}</p>
              </details>
            )}
            {product && (
              <details className="rl-anchors">
                <summary>檢視商品條款</summary>
                <p>
                  {product.rate}。{product.terms}
                  {product.exit}
                </p>
              </details>
            )}
          </div>
        )
      })}
      <small className="muted">開啟紀錄僅代表曾接觸這份資料，無法判斷理解程度或注意力。</small>
    </details>
  )
}

function AnalysisRecord({ scene, work }: { scene: Scenario; work: Work }) {
  const fields = [...new Set(Object.values(work.matrix).flatMap((v) => Object.keys(v)))]
  const compared = scene.products.filter((p) => work.comparison.includes(p.id))
  const filled = scene.products.filter((p) => Object.hasOwn(work.matrix, p.id))
  return (
    <details className="rl-fold">
      <summary>
        <TableProperties />
        商品比較與決策矩陣
      </summary>
      {compared.length ? (
        <div className="rl-scroll">
          <table className="rl-table rl-matrix">
            <thead>
              <tr>
                <th>比較清單</th>
                <th>利率或報酬</th>
                <th>取用規則</th>
              </tr>
            </thead>
            <tbody>
              {compared.map((p) => (
                <tr key={p.id}>
                  <th>{p.name}</th>
                  <td>{p.rate}</td>
                  <td>{p.exit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>未保留比較清單。</p>
      )}
      {fields.length && filled.length ? (
        <div className="rl-scroll">
          <table className="rl-table rl-matrix">
            <thead>
              <tr>
                <th>商品</th>
                {fields.map((f) => (
                  <th key={f}>{f}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filled.map((p) => (
                <tr key={p.id}>
                  <th>{p.name}</th>
                  {fields.map((f) => (
                    <td className="rl-copy" key={f}>
                      {work.matrix[p.id][f] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">尚無矩陣紀錄。</p>
      )}
    </details>
  )
}

export function Evidence({
  session: s,
  task,
  feedback = false,
}: {
  session: Session
  task: Task
  feedback?: boolean
}) {
  const main = task === 'main'
  const scene = main ? sofie : task === 'transfer' ? transfer : dynamicScenario()
  const work = main ? s.main : s.transfer
  const submitted = main ? s.original : task === 'transfer' ? s.transferDecision : s.dynamic?.decision
  if (task === 'dynamic' && !s.dynamic) return <p className="muted">尚未提交動態延伸任務。</p>
  return (
    <div className="stack">
      {task === 'dynamic' && s.dynamic && <p className="rl-callout">{s.dynamic.event}</p>}
      {task === 'dynamic' && s.original && (
        <details className="rl-fold">
          <summary>
            <FileCheck />
            事件前的原始方案
          </summary>
          <DecisionSummary scenario={sofie} decision={s.original} />
        </details>
      )}
      {submitted ? (
        <>
          <h3>{main ? '原始決策' : task === 'transfer' ? scene.title : '事件後的調整方案'}</h3>
          <DecisionSummary scenario={scene} decision={submitted} />
          {feedback && <Feedback scenario={scene} decision={submitted} />}
        </>
      ) : (
        <p className="muted">尚未提交決策。</p>
      )}
      {main && s.revised && (
        <>
          <h3>反思與修正方案</h3>
          <p className="rl-copy rl-callout">{s.reflection || '未填寫反思。'}</p>
          <DecisionSummary scenario={scene} decision={s.revised} />
        </>
      )}
      {task !== 'dynamic' && (
        <>
          <details className="rl-fold">
            <summary>
              <PencilLine />
              {main && s.mode !== 'C' ? '問題察覺與個人筆記' : '個人筆記'}
            </summary>
            {work.problem && <p className="rl-copy">{work.problem}</p>}
            {scene.goals.map((g) => {
              const flagged = work.needs['flag-' + g.id] === 'yes'
              if (!flagged && !work.needs[g.id]) return null
              return (
                <p className="rl-copy" key={g.id}>
                  <strong>{g.name} </strong>
                  {flagged && <span className="rl-chip">標記為重要</span>} {work.needs[g.id]}
                </p>
              )
            })}
            <p className="rl-copy">{work.notes || '未留下筆記。'}</p>
          </details>
          <Information scene={scene} work={work} />
          {main && s.mode !== 'C' && <AnalysisRecord scene={scene} work={work} />}
        </>
      )}
    </div>
  )
}
