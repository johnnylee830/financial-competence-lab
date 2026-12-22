import { useRef, useState } from 'react'
import { Download, Upload, X } from 'lucide-react'
import type { Session } from '../types'
import { eventsCsv, participantsCsv, importCsv, eesCsv } from './csv'
import { downloadFile, exportSessions, importSessions } from './exchange'

export type ImportProps = { sessions: Session[]; onImport: (newSessions: Session[]) => Promise<void> }

function Preview({ data, close }: { data: ReturnType<typeof importCsv>; close: () => void }) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(data.rows.length / 25))
  return (
    <section className="rl-preview stack">
      <div className="rl-split">
        <strong>
          {data.name}.csv 唯讀預覽 · 共 {data.rows.length} 筆
        </strong>
        <button className="btn" onClick={close}>
          <X />
          關閉預覽
        </button>
      </div>
      <div className="rl-scroll">
        <table className="rl-table">
          <thead>
            <tr>
              {data.headers.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.slice(page * 25, (page + 1) * 25).map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="row">
          <button className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
            上一頁
          </button>
          {page + 1} / {pages}
          <button className="btn" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>
            下一頁
          </button>
        </div>
      )}
    </section>
  )
}

export function ExchangePanel({ sessions, onImport }: ImportProps) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ReturnType<typeof importCsv>>()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadFile(file: File) {
    setBusy(true)
    setMessage('')
    setError('')
    setPreview(undefined)
    try {
      const raw = await file.text()
      if (file.name.toLowerCase().endsWith('.csv')) {
        setPreview(importCsv(raw))
      } else {
        const { fresh, skipped } = importSessions(raw, sessions)
        if (fresh.length) await onImport(fresh)
        setMessage('新增 ' + fresh.length + ' 筆活動，略過 ' + skipped + ' 筆重複紀錄。')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '檔案無法讀取，請確認內容。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel stack rl-exchange">
      <div className="rl-split">
        <h3>研究資料</h3>
        <input
          hidden
          type="file"
          accept=".json,.csv"
          ref={input}
          aria-label="選擇匯入資料"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void loadFile(file)
            e.target.value = ''
          }}
        />
        <button className="btn" disabled={busy} onClick={() => input.current?.click()}>
          <Upload />
          {busy ? '讀取中…' : '匯入資料'}
        </button>
      </div>
      <p className="muted">
        匯出本機全部活動，含未完成的紀錄。CSV 可匯入預覽。跨裝置移轉請使用
        JSON，會保留巢狀資料及評閱，並略過同一活動 ID。EES 專用 CSV 每則提示一列，含已回答、略過及未作答。
      </p>
      <div className="row">
        <button
          className="btn"
          disabled={!sessions.length}
          onClick={() => downloadFile('participants.csv', participantsCsv(sessions))}
        >
          <Download />
          participants.csv
        </button>
        <button
          className="btn"
          disabled={!sessions.length}
          onClick={() => downloadFile('events.csv', eventsCsv(sessions))}
        >
          <Download />
          events.csv
        </button>
        <button
          className="btn"
          disabled={!sessions.some((s) => s.events.some((e) => e.eventType === 'ees_prompt'))}
          onClick={() => downloadFile('ees.csv', eesCsv(sessions))}
        >
          <Download />
          ees.csv
        </button>
        <button
          className="btn"
          disabled={!sessions.length}
          onClick={() => downloadFile('sessions.json', exportSessions(sessions))}
        >
          <Download />
          sessions.json
        </button>
      </div>
      {error && (
        <p className="rl-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="rl-callout" role="status">
          {message}
        </p>
      )}
      {preview && <Preview data={preview} close={() => setPreview(undefined)} />}
    </section>
  )
}
