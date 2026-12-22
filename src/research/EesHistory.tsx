import { MessageCircle } from 'lucide-react'
import { eesSamples, eesStatus } from '../ees'
import { stageNames } from '../scaffold'
import type { Session } from '../types'
import { eesCsv } from './csv'
import { downloadFile } from './exchange'

export function EesHistory({ session }: { session: Session }) {
  const samples = eesSamples(session.events)
  return (
    <section className="panel stack">
      <div className="rl-split">
        <h3 className="row">
          <MessageCircle aria-hidden="true" />
          途中經驗取樣（EES）
        </h3>
        <button
          className="btn"
          disabled={!samples.length}
          onClick={() => downloadFile('ees.csv', eesCsv([session]))}
        >
          匯出本次 EES
        </button>
      </div>
      <p className="muted">
        難度 1 代表一點也不難，5 代表非常難。信心 1 代表完全沒信心，5 代表非常有信心。
      </p>
      {samples.length ? (
        <div className="rl-scroll">
          <table className="rl-table rl-matrix">
            <thead>
              <tr>
                {['階段', '狀態', '難度', '信心', '卡點', '提示時間', '回覆或略過時間'].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {samples.map(({ prompt, outcome, status, answer }) => (
                <tr key={prompt.eventId}>
                  <th scope="row">{stageNames[prompt.stage]}</th>
                  <td>{eesStatus[status]}</td>
                  <td>{answer?.difficulty ?? '—'}</td>
                  <td>{answer?.confidence ?? '—'}</td>
                  <td className="rl-copy">{answer?.obstacle || '—'}</td>
                  <td>{new Date(prompt.timestamp).toLocaleString('zh-TW')}</td>
                  <td>{outcome ? new Date(outcome.timestamp).toLocaleString('zh-TW') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>這筆活動沒有 EES 短訊紀錄。</p>
      )}
    </section>
  )
}
