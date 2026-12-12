import type { Scenario } from '../types'
import { europeanProducts, taiwanProducts } from './products'

export const sofie: Scenario = {
  id: 'sofie',
  version: '1.0',
  title: 'Sofie 的第一筆投資',
  total: 5000,
  currency: '€',
  story:
    '16 歲的 Sofie 畢業了。祖父母送給她 €5,000，她想拿這筆錢實現幾個心願，也好奇能不能讓存款多長一點。接下來三年，她會繼續就學、和父母同住，沒有額外工作收入。她把家人的訊息和幾份金融資料傳給你。身為她的朋友，你會怎麼安排這筆錢？',
  goals: [
    { id: 'emergency', name: '緊急備用金', amount: 500, month: 0 },
    { id: 'license', name: '考取駕照', amount: 1200, month: 6 },
    { id: 'car', name: '購買哥哥的二手車', amount: 2300, month: 24 },
    { id: 'flex', name: '彈性配置', amount: 1000, month: 0, flexible: true },
  ],
  products: europeanProducts,
  messages: [
    {
      id: 'chat-sofie',
      source: 'Sofie',
      title: '畢業禮物',
      time: '09:12',
      body: '欸，還記得爺爺奶奶送我的 €5,000 嗎？駕訓班半年後要一次付清 €1,200，哥哥也答應兩年後用 €2,300 把車賣給我。\n接下來三年都還要念書，住家裡、不打工。我想留 €500 應急，剩下的還沒決定。你能幫我看一下嗎？',
    },
    {
      id: 'chat-dad',
      source: '爸爸',
      title: '我看好的能源股',
      time: '09:18',
      body: '我看盤很多年了。北灣能源這四週從 €40 漲到 €48，我上個月買的那幾股現在都賺錢！\n大家都要用電，照這個走勢，等妳買車時應該能多賺一筆。',
    },
    {
      id: 'chat-mom',
      source: '媽媽',
      title: '銀行的傳單',
      time: '09:31',
      body: '路過銀行拿了張傳單，兩年定存寫固定年利率 2.1%，到期可以拿回本金。\n比妳原本那個帳戶多好多！乾脆整筆一起存，妳也不用每天看盤。',
    },
    {
      id: 'chat-aunt',
      source: '阿姨',
      title: '去年我也辦過',
      time: '09:33',
      body: '定存我也辦過，錢放著就不會忘記存。印象中如果中途要用，跑一趟銀行解約就好了。\n我當時辦的是一年期，現在的規定妳問問看。',
    },
    {
      id: 'chat-grandma',
      source: '奶奶',
      title: '有備無患',
      time: '10:05',
      body: '那次腳踏車壞掉，當天就得付修理費，還記得嗎？\n我習慣另外留一筆隨時拿得到的錢。妳爸媽平常會照顧妳，不過偶爾也會有臨時開銷。',
    },
    {
      id: 'chat-lina',
      source: '好友 Lina',
      title: '群組都在傳',
      time: '10:46',
      body: '同學群有人貼圖說瑞風綠電下個月就會拿到大單，聽說要翻倍了！原文剛剛被刪了，我找不到連結。\n對了，妳有看到那個 2.5% 的儲蓄廣告嗎？我也有點想開戶。',
    },
    {
      id: 'chat-max',
      source: '同學 Max',
      title: '我的開戶經驗',
      time: '11:02',
      body: '我上次只看了廣告就開戶，後來利息比想像中少。客服說我的帳戶已經過了優惠期。\n我辦的可能是別家，妳拿到的說明有寫多久嗎？',
    },
  ],
  news: [
    {
      id: 'news-rally',
      title: '北灣能源連四週收高，週五來到 €48',
      time: '2025/06/27 18:10',
      source: '河岸財經報',
      company: '北灣能源',
      body: '北灣能源本週五以 €48 收盤。四週前的收盤價為 €40，期間漲幅 20%。交易所週報顯示，近期買盤集中在傳統電力類股。公司尚未更新全年營收預估。',
    },
    {
      id: 'news-rumor',
      title: '下一個翻倍機會？風場供應鏈傳出大單',
      time: '2025/06/26 21:16',
      source: '投資放大鏡・社群專欄',
      company: '瑞風綠電',
      body: '一張流傳於投資討論區的截圖寫著「七月簽約」，貼文作者認為瑞風綠電即將獨得新合約，股價有望翻倍。截圖上沒有標案名稱，作者表示消息來自一名熟悉採購的人士。',
    },
    {
      id: 'news-ops',
      title: '瑞風綠電首座北岸風場啟用',
      time: '2025/06/13 11:00',
      source: '瑞風綠電・投資人關係室',
      company: '瑞風綠電',
      body: '北岸一期首批風機已併網供電。公司預計下季陸續啟用其餘機組，實際發電量視風速及電網調度而定。本次公告未提供個別風場獲利數字。',
    },
    {
      id: 'news-cost',
      title: '燃料進口報價震盪，電力業者面臨成本變數',
      time: '2025/05/30 08:40',
      source: '港都產業週刊',
      company: '北灣能源',
      body: '進口燃料現貨價格近月上下震盪，電力業者與客戶的固定售電合約卻未必能同步調價。北灣能源表示，部分庫存已預先議價，尚未披露下半年採購成本。',
    },
    {
      id: 'news-shop',
      title: '老城車站新商場開幕，首週推出聯名杯',
      time: '2025/05/23 12:30',
      source: '城市生活誌',
      company: '晴天百貨',
      body: '晴天百貨將在車站二樓開設新店，規劃十家餐廳和期間限定的手作市集。開幕首週，會員憑消費收據可兌換紀念杯，數量有限。',
    },
    {
      id: 'news-delay',
      title: '海上施工暫停，北岸計畫調整進度',
      time: '2025/03/07 16:25',
      source: '海港工程通訊',
      company: '瑞風綠電',
      body: '持續強風使工程船無法靠泊。承包商瑞風綠電宣布延後試運轉，待天候穩定後復工。工程團隊仍以第二季開始供電為目標。',
    },
  ],
}

export const transfer: Scenario = {
  id: 'transfer',
  version: '1.0',
  title: '小安的獎學金',
  total: 60000,
  currency: 'NT$',
  story:
    '大一的林予安剛領到一次性的 NT$60,000 獎學金。下個月要繳一季房租 NT$12,000，四個月後要繳實作課學費 NT$18,000，九個月後還要花 NT$12,000 換筆電。日常餐費由家人負擔，但家中無法臨時匯款，予安想保留 NT$9,000 應急。其餘款項用途未定。請為予安提出資金安排並寫下你的決定。',
  goals: [
    { id: 'emergency', name: '緊急備用金', amount: 9000, month: 0 },
    { id: 'rent', name: '一季房租', amount: 12000, month: 1 },
    { id: 'tuition', name: '實作課學費', amount: 18000, month: 4 },
    { id: 'laptop', name: '更換筆電', amount: 12000, month: 9 },
    { id: 'flex', name: '彈性配置', amount: 9000, month: 0, flexible: true },
  ],
  products: taiwanProducts,
  messages: [
    {
      id: 'chat-an',
      source: '予安',
      title: '獎學金入帳了',
      time: '08:20',
      body: '剛收到六萬，房東說下個月就得先繳一季房租。一個月四千，這次要先付一萬二。\n家裡每月給的生活費剛好吃飯，我想另外留九千臨時用，接下來沒其他收入。',
    },
    {
      id: 'chat-lab',
      source: '系辦助教',
      title: '實作課繳費公告',
      time: '08:54',
      body: '實作課費用共一萬八千元，四個月後開放繳費，請於期限內一次付清。今年度沒有分期方案。',
    },
    {
      id: 'chat-room',
      source: '室友',
      title: '數位帳戶',
      time: '11:46',
      body: '我看到有家銀行年利率 1.8%，存多少都一樣吧？我的帳戶一直放三萬，利息還不錯。',
    },
    {
      id: 'chat-coach',
      source: '學長',
      title: '專題設備',
      time: '12:10',
      body: '我們實驗室九個月後要跑新的軟體，二手筆電報價一萬二。學校有租借設備，但只有兩週，不能保證續借。',
    },
    {
      id: 'chat-club',
      source: '社團夥伴',
      title: '校園雲端',
      time: '14:37',
      body: '我看這次校園雲端標案一定是兆雲拿走啦，全校都用他們的服務耶。聽說隔壁學校也在談，現在進場應該還來得及！',
    },
  ],
  news: [
    {
      id: 'news-cloud',
      title: '兆雲系統收在 126 元，四週漲幅 5%',
      time: '2025/06/27 17:00',
      source: '數位商報',
      company: '兆雲系統',
      body: '兆雲系統週五以 126 元收盤，四週前為 120 元。同期間，資訊服務業者相繼推出校園方案。近期兩所大學的採購案仍在招標中。',
    },
    {
      id: 'news-bid',
      title: '雲端合約傳已拍板，學生社團熱議',
      time: '2025/06/24 15:15',
      source: '社團快訊・匿名投稿',
      company: '兆雲系統',
      body: '一名參與校園資訊展的學生稱，攤位人員暗示合約就要續簽。貼文預測兆雲即將成為多校指定廠商，未附會議紀錄。',
    },
    {
      id: 'news-test',
      title: '海角生技擴增試劑產線',
      time: '2025/06/20 10:00',
      source: '海角生技・公司公告',
      company: '海角生技',
      body: '新產線完成驗收，預定第三季提供樣品。量產仍需取得當地許可，公司尚未公布接單時程。',
    },
    {
      id: 'news-power',
      title: '機房電力支出上升，新訂單成本待估',
      time: '2025/05/23 18:00',
      source: '島嶼產業新聞',
      company: '兆雲系統',
      body: '新一季機房電力報價上調。兆雲系統表示，現有合約中部分採固定費率，新增成本無法直接轉由客戶負擔。',
    },
    {
      id: 'news-ball',
      title: '校際盃球衣公布，限量版採海洋配色',
      time: '2025/05/08 07:50',
      source: '校園體育報',
      company: '橙日運動',
      body: '本屆大專聯賽紀念球衣由橙日運動設計。球迷票選的三款配色將在決賽當天開放預購。',
    },
    {
      id: 'news-sea',
      title: '水產檢測試劑審查要求補件',
      time: '2025/02/21 12:00',
      source: '沿岸觀察',
      company: '海角生技',
      body: '海角生技證實，送審文件中有一批樣品的穩定性紀錄需要更新，公司將重新安排檢測。',
    },
  ],
}

export function sourceTitle(scenario: Scenario, id: string): string {
  const chat = scenario.messages.find((m) => m.id === id)
  return chat
    ? chat.source + ' · ' + chat.title
    : (scenario.news.find((n) => n.id === id)?.title ??
        scenario.products.find((p) => p.id === id)?.name ??
        (id === 'market' ? '市場走勢' : id))
}
