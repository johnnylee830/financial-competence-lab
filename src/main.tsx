import { createRoot } from 'react-dom/client'
import './style.css'
import { App } from './App'
import { loadLibrary } from './storage'

const root = createRoot(document.getElementById('root')!)
loadLibrary()
  .then((data) => root.render(<App initial={data} />))
  .catch(() =>
    root.render(
      <main className="wrap compact panel stack">
        <h1>無法開啟本機學習紀錄</h1>
        <p>請確認瀏覽器允許使用 IndexedDB，並關閉占用資料庫的其他分頁。</p>
        <button className="btn" onClick={() => location.reload()}>
          重新載入
        </button>
      </main>,
    ),
  )
