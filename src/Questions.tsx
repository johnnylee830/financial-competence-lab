import { ArrowRight, CircleCheck, ShieldCheck } from 'lucide-react'
import { pretest, posttest } from './assessment'
import type { Session } from './types'
import { record } from './events'
import { modeNames } from './types'
export type Change = (fn: (s: Session) => Session) => void
type Props = { s: Session; change: Change; finish: () => void }
const scale = ['1　非常不同意', '2　不同意', '3　普通', '4　同意', '5　非常同意']
const questions: [string, string, string[]][] = [
  ['education', '目前的學習階段', ['國中或以下', '高中職', '大專以上', '已就業或其他', '不透露']],
  ['interest', '我對日常的金融議題感興趣。', scale],
  ['motivation', '我願意花時間了解金融商品的條款。', scale],
  ['confidence', '我有信心獨立安排一筆資金。', scale],
  ['attitude', '做決定前，我會思考未來的支出。', scale],
  ['risk', '安排資金時，我通常最在意哪一點？', ['安全性', '流動性', '報酬性', '多項目標的平衡']],
]
export function Questions({ s, change, finish }: Props) {
  const profile = s.stage === 'profile'
  const key = s.stage === 'pretest' ? 'pretest' : 'posttest'
  const isPre = key === 'pretest'
  const bank = isPre ? pretest : posttest
  const count = Object.keys(profile ? s.profile : s[key]).length
  const n = profile ? questions.length : bank.length
  return (
    <main className="wrap compact stack">
      <div className="row between">
        <span className="eyebrow">
          {modeNames[s.mode]}模式　/　{s.participantId}
        </span>
        <small className="save-info">
          <ShieldCheck size={16} /> 本機自動儲存
        </small>
      </div>
      <div>
        <h1>{profile ? '先認識你的學習起點' : isPre ? '金融知識前測' : '金融知識後測'}</h1>
        <p>
          {profile
            ? '依照現在的想法填答，沒有標準答案。風險偏好會單獨呈現，不計入分數。'
            : isPre
              ? '每題單選。請獨立作答，前後測解析會在完成後測後一起開放。'
              : '每題單選。送出後即可查看兩次測驗的差異、解析與你的決策歷程。'}
        </p>
      </div>
      <div className="progress-line">
        <progress value={count} max={n} />
        <b>
          {count} / {n}
        </b>
      </div>
      <form
        id={profile ? 'profile' : 'test'}
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (count === n) finish()
        }}
      >
        {profile ? (
          <div className="panel stack">
            {questions.map(([id, label, options], i) => (
              <label key={id} className="field">
                {i + 1}. {label}
                <select
                  value={s.profile[id] || ''}
                  required
                  onChange={(e) => {
                    const value = e.target.value
                    change((old) =>
                      record({ ...old, profile: { ...old.profile, [id]: value } }, 'profile_answer', id, {
                        value,
                      }),
                    )
                  }}
                >
                  <option value="" disabled>
                    請選擇
                  </option>
                  {options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : (
          bank.map((q, i) => (
            <fieldset key={q.questionId} className="panel quiz">
              <legend>第 {i + 1} 題</legend>
              <strong>{q.question}</strong>
              {q.options.map((o, j) => (
                <label key={o}>
                  <input
                    required
                    type="radio"
                    name={q.questionId}
                    value={j}
                    checked={s[key][q.questionId] === j}
                    onChange={() =>
                      change((old) =>
                        record(
                          { ...old, [key]: { ...old[key], [q.questionId]: j } },
                          key + '_answer',
                          q.questionId,
                          { option: j },
                        ),
                      )
                    }
                  />
                  <span>{o}</span>
                  {s[key][q.questionId] === j && <CircleCheck size={18} />}
                </label>
              ))}
            </fieldset>
          ))
        )}
        <div className="row between">
          <small>{count === n ? '送出後即鎖定答案。' : '還有 ' + (n - count) + ' 題未完成。'}</small>
          <button className="btn primary">
            {profile ? '開始前測' : isPre ? '提交前測' : '提交後測'} <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </main>
  )
}
