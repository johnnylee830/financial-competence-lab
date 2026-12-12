import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownUp,
  Bookmark,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  FileText,
  Landmark,
  ChartNoAxesCombined,
  MessagesSquare,
  Newspaper,
  PiggyBank,
  Timer,
  WalletCards,
} from 'lucide-react'
import type { Product, WorkProps } from '../types'
import { formatMoney } from './finance'
import { Market } from './Market'
import { CompareToggle } from './comparison'

const tabs = [
  { id: 'chat', label: '親友訊息', icon: MessagesSquare },
  { id: 'news', label: '金融新聞', icon: Newspaper },
  { id: 'products', label: '商品資訊', icon: WalletCards },
  { id: 'market', label: '市場走勢', icon: ChartNoAxesCombined },
] as const
type Tab = (typeof tabs)[number]['id']
const flags = ['收藏', '與任務相關', '與任務無關', '可信度不足', '需要查證', '可能誤導', '決策依據']
const opposites: Record<string, string> = { 與任務相關: '與任務無關', 與任務無關: '與任務相關' }

function Markings({ id, work, update, log }: WorkProps & { id: string }) {
  const checked = work.marks[id] ?? []
  function toggle(flag: string) {
    const remove = checked.includes(flag)
    const clear = opposites[flag]
    if (!remove && checked.includes(clear)) log('information_unmark', id, { flag: clear, replacedBy: flag })
    const next = remove ? checked.filter((t) => t !== flag) : [...checked.filter((t) => t !== clear), flag]
    update(
      { marks: { ...work.marks, [id]: next } },
      remove ? 'information_unmark' : 'information_mark',
      id,
      { flag, marks: next },
    )
  }
  return (
    <div className="fx-mark">
      <div className="fx-heading">
        <h4>我的判斷</h4>
        <span className="fx-caption">可複選，再點一次取消</span>
      </div>
      <div className="fx-flags" role="group" aria-label="資訊標記">
        {flags.map((flag) => (
          <button
            type="button"
            key={flag}
            aria-pressed={checked.includes(flag)}
            onClick={() => toggle(flag)}
          >
            {flag === '收藏' && (
              <Bookmark size={14} fill={checked.includes(flag) ? 'currentColor' : 'none'} />
            )}
            {flag}
          </button>
        ))}
      </div>
      <textarea
        aria-label="判斷理由"
        rows={2}
        placeholder="寫下你的判斷理由…"
        value={work.reasons[id] ?? ''}
        onChange={(e) =>
          update({ reasons: { ...work.reasons, [id]: e.target.value } }, 'note_update', id, {
            field: 'informationReason',
            value: e.target.value,
          })
        }
      />
    </div>
  )
}

function ProductDetails(props: WorkProps & { product: Product }) {
  const { scenario, product, log, mode } = props
  return (
    <div className="fx-detail">
      <dl className="fx-facts">
        <dt>類型</dt>
        <dd>{product.type}</dd>
        <dt>利率或報酬</dt>
        <dd>{product.rate}</dd>
        <dt>最低投入</dt>
        <dd>{formatMoney(scenario, product.min)}</dd>
        <dt>提領或出售</dt>
        <dd>{product.exit}</dd>
        <dt>風險</dt>
        <dd>{product.risk}</dd>
      </dl>
      <details
        className="fx-terms"
        onToggle={(e) => {
          if (e.currentTarget.open) log('product_terms_expand', product.id)
        }}
      >
        <summary>
          <FileText size={16} />
          完整商品條款
          <ChevronDown size={16} />
        </summary>
        <p>{product.terms}</p>
        <p>{product.extra}</p>
      </details>
      {mode !== 'C' && scenario.id !== 'transfer' && <CompareToggle {...props} product={product} />}
      <Markings {...props} id={product.id} />
    </div>
  )
}

function OpenStatus({ work, id }: WorkProps & { id: string }) {
  if (work.marks[id]?.includes('收藏'))
    return <Bookmark size={15} aria-label="已收藏" fill="currentColor" />
  return work.viewed.includes(id) ? (
    <CheckCheck size={16} aria-label="已開啟" />
  ) : (
    <span className="fx-dot" aria-label="尚未開啟" />
  )
}

export function Exploration(props: WorkProps) {
  const { scenario, mode, work, update } = props
  const [tab, setTab] = useState<Tab>('chat')
  const [chatId, setChatId] = useState(scenario.messages[0].id)
  const [entry, setEntry] = useState('')
  const [reverse, setReverse] = useState(false)
  const chat = scenario.messages.find((c) => c.id === chatId) ?? scenario.messages[0]
  const activeId = tab === 'chat' ? chat.id : tab === 'market' ? 'market' : entry
  const opened = useRef('')
  const newsTarget = useRef('')
  const article = useRef<HTMLElement>(null)

  useEffect(() => {
    const viewKey = scenario.id + '/' + tab + '/' + activeId
    if (opened.current === viewKey) return
    opened.current = viewKey
    if (activeId) {
      const event = {
        chat: 'message_view',
        news: 'news_view',
        products: 'product_view',
        market: 'chart_view',
      }[tab]
      const viewed = work.viewed.includes(activeId) ? work.viewed : [...work.viewed, activeId]
      update({ viewed }, event, activeId, tab === 'market' ? { weeks: 13 } : { tab })
      if (activeId === newsTarget.current) {
        article.current?.scrollIntoView({ block: 'start' })
        newsTarget.current = ''
      }
    }
  }, [activeId, scenario.id, tab, work.viewed, update])

  const news = reverse ? [...scenario.news].reverse() : scenario.news
  return (
    <section className="panel fx-explore">
      <div role="group" aria-label="資訊來源" className="fx-tabs">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              if (id !== tab) {
                setEntry('')
                setTab(id)
              }
            }}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="fx-heading fx-intro">
        <span className="fx-caption">人物對話、新聞、公司與行情皆為教學模擬。</span>
        <span className="fx-caption">
          已開啟 {work.viewed.length} /{' '}
          {scenario.news.length + scenario.messages.length + scenario.products.length + 1}
        </span>
      </div>
      {tab === 'chat' && (
        <div className="fx-chat">
          <div role="group" aria-label="聯絡人" className="fx-contacts">
            {scenario.messages.map((m, i) => (
              <button
                type="button"
                key={m.id}
                aria-pressed={m.id === chat.id}
                onClick={() => setChatId(m.id)}
              >
                <span className={'fx-avatar fx-a' + i} aria-hidden="true">
                  {m.source.at(0)}
                </span>
                <span className="fx-sender">
                  {m.source}
                  <small>{m.title}</small>
                </span>
                <OpenStatus {...props} id={m.id} />
              </button>
            ))}
          </div>
          <div className="fx-conversation">
            <div className="fx-bubbles">
              <div className="fx-heading">
                <strong>{chat.source}</strong>
                <time>{chat.time}</time>
              </div>
              {chat.body.split('\n').map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
            <Markings {...props} id={chat.id} />
          </div>
        </div>
      )}
      {tab === 'news' && (
        <>
          <div className="fx-heading">
            <h3>財經快訊</h3>
            <button className="fx-link" type="button" onClick={() => setReverse(!reverse)}>
              <ArrowDownUp size={15} />
              {reverse ? '最早優先' : '最新優先'}
            </button>
          </div>
          {news.map((n) => (
            <article key={n.id} className="fx-item" ref={entry === n.id ? article : null}>
              <button
                type="button"
                className="fx-open"
                aria-expanded={entry === n.id}
                onClick={() => setEntry(entry === n.id ? '' : n.id)}
              >
                <span className="fx-headline">
                  <small>
                    {n.source} · <time>{n.time}</time>
                  </small>
                  <strong>{n.title}</strong>
                </span>
                <OpenStatus {...props} id={n.id} />
                <ChevronRight size={18} />
              </button>
              {entry === n.id && (
                <div className="fx-detail">
                  <p>{n.body}</p>
                  <span className="fx-caption">相關公司 · {n.company}</span>
                  <Markings {...props} id={n.id} />
                </div>
              )}
            </article>
          ))}
        </>
      )}
      {tab === 'products' && (
        <>
          <div className="fx-heading">
            <h3>金融商品</h3>
            {mode !== 'C' && scenario.id !== 'transfer' && (
              <span className="fx-caption">已加入比較 {work.comparison.length} 項</span>
            )}
          </div>
          {scenario.products.map((p) => {
            const Icon = p.volatile
              ? ChartNoAxesCombined
              : p.months
                ? Timer
                : ['saver', 'youth'].includes(p.id)
                  ? PiggyBank
                  : Landmark
            return (
              <article key={p.id} className="fx-item">
                <button
                  type="button"
                  className="fx-open"
                  aria-expanded={entry === p.id}
                  onClick={() => setEntry(entry === p.id ? '' : p.id)}
                >
                  <span className={p.volatile ? 'fx-kind fx-equity' : 'fx-kind'}>
                    <Icon size={20} />
                  </span>
                  <span className="fx-product">
                    <strong>{p.name}</strong>
                    <small>{p.rate}</small>
                  </span>
                  <OpenStatus {...props} id={p.id} />
                  <ChevronRight size={18} />
                </button>
                {entry === p.id && <ProductDetails {...props} product={p} />}
              </article>
            )
          })}
        </>
      )}
      {tab === 'market' && (
        <>
          <Market
            {...props}
            onRead={(id) => {
              newsTarget.current = id
              setTab('news')
              setEntry(id)
            }}
          />
          <Markings {...props} id="market" />
        </>
      )}
    </section>
  )
}
