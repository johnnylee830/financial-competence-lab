import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { eesSamples, finishEes, obstacleLimit, openEes, promptFor } from './ees'
import type { Change } from './Questions'
import type { Session } from './types'

const ratings = [1, 2, 3, 4, 5]
export function EesCheckIn({ session, change }: { session: Session; change: Change }) {
  const stage = session.stage
  const prompt = promptFor(stage)
  const sample = prompt && eesSamples(session.events).find((entry) => entry.prompt.targetId === prompt.id)
  const opened = Boolean(sample)
  const [difficulty, setDifficulty] = useState('')
  const [confidence, setConfidence] = useState('')
  const [obstacle, setObstacle] = useState('')
  useEffect(() => {
    if (prompt && !opened) change((old) => (old.stage === stage ? openEes(old) : old))
  }, [change, opened, prompt, stage])

  if (!prompt) return null
  return (
    <section className="panel ees-panel" aria-label="Sofie 的途中短訊">
      <h3 className="row">
        <MessageCircle size={18} aria-hidden="true" /> Sofie 的途中短訊
      </h3>
      {sample && sample.status !== 'pending' ? (
        <p role="status">{sample.status === 'answered' ? 'Sofie 收到你的回覆了。' : '已略過這則短訊。'}</p>
      ) : (
        <>
          <p>{prompt.message}</p>
          <form
            className="ees-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (!difficulty || !confidence) return
              change((old) =>
                finishEes(old, stage, {
                  difficulty: Number(difficulty),
                  confidence: Number(confidence),
                  obstacle,
                }),
              )
            }}
          >
            <div className="ees-ratings">
              <label className="field">
                目前覺得有多難？
                <select required value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">選擇難度</option>
                  {ratings.map((n) => (
                    <option key={n} value={n}>
                      {n}
                      {n === 1 ? ' · 一點也不難' : n === 5 ? ' · 非常難' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                目前有多少信心？
                <select required value={confidence} onChange={(e) => setConfidence(e.target.value)}>
                  <option value="">選擇信心</option>
                  {ratings.map((n) => (
                    <option key={n} value={n}>
                      {n}
                      {n === 1 ? ' · 完全沒信心' : n === 5 ? ' · 非常有信心' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              目前卡在哪裡？（選填）
              <textarea
                rows={2}
                maxLength={obstacleLimit}
                value={obstacle}
                onChange={(e) => setObstacle(e.target.value)}
                placeholder="用一句話描述，請勿填寫個資"
              />
            </label>
            <small className="muted">短訊回覆會記入學習歷程，可略過，回覆不列入評分。</small>
            <div className="row">
              <button type="submit" className="btn primary">
                回覆 Sofie
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => change((old) => finishEes(old, stage, null))}
              >
                略過短訊
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  )
}
