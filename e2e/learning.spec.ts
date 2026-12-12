import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Session } from '../src/types'

const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
const stage = (p: Page, label: string) => p.locator('.stage-menu button').filter({ hasText: label }).click()
const goal = (p: Page, label: string) => p.locator('.dc-timeline button').filter({ hasText: label }).click()
const cell = (p: Page, name: string) =>
  p
    .locator('.dc-amount input')
    .filter({ visible: true })
    .and(p.getByLabel(new RegExp('／' + name + '金額$')))

async function capture(p: Page, name: string) {
  await p.mouse.move(0, 0)
  await p.evaluate(async () => {
    await document.fonts.ready
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await p.screenshot({ path: 'docs/screenshots/' + name + '.png', animations: 'disabled' })
}

async function assessment(p: Page, answers: number[], label: string) {
  const fields = p.locator('#test fieldset')
  await expect(fields).toHaveCount(answers.length)
  for (const [i, j] of answers.entries()) {
    await fields.nth(i).locator('label').nth(j).click()
    await expect(fields.nth(i).locator('input[type=radio]').nth(j)).toBeChecked()
  }
  await click(p, label)
}

async function confirmDecision(p: Page, label: string) {
  await click(p, label)
  const dialog = p.getByRole('dialog', { name: '送出前確認' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '確認提交' }).click()
}

async function download(p: Page, name: string) {
  const waiting = p.waitForEvent('download')
  await click(p, name)
  const file = await waiting
  expect(file.suggestedFilename()).toBe(name)
  return readFile(await file.path())
}

test('完整引導組從建立活動到動態延伸、評閱與跨裝置匯入', async ({ page, browser }, info) => {
  test.skip(!!info.project.use.isMobile, '此流程使用桌面版面')
  test.setTimeout(120_000)
  const exceptions: string[] = []
  page.on('pageerror', (e) => exceptions.push(e.message))

  await test.step('匿名活動與知識前測', async () => {
    await page.goto('./')
    await expect(page.locator('h1').first()).toContainText('知道金融知識')
    await page
      .getByRole('button', { name: /開始學習/ })
      .first()
      .click()
    await page
      .getByRole('button', { name: /完整引導/ })
      .first()
      .click()
    await click(page, '建立匿名活動')
    const fields = page.locator('#profile select')
    await expect(fields).toHaveCount(6)
    for (const select of await fields.all()) await select.selectOption({ index: 1 })
    await click(page, '開始前測')
    await assessment(page, [1, 0, 0, 1, 1, 2, 0, 1, 1, 0], '提交前測')
    await expect(page.getByText('前測解析', { exact: true })).toHaveCount(0)
    await page.locator('.need').first().locator('input[type=checkbox]').check()
    await page.getByLabel('緊急備用金規劃').fill('這筆錢可能今天就需要。')
    await page
      .getByPlaceholder('用自己的話描述你要解決的問題…')
      .fill('沒有額外收入，必須讓手上的錢能負擔不同時間的支出。')
  })

  await test.step('資料查證、標記、商品條款及市場圖表', async () => {
    await stage(page, '資訊評估')
    await page.locator('.fx-contacts button').filter({ hasText: '爸爸' }).click()
    const flags = page.locator('.fx-flags')
    await flags.getByText('收藏', { exact: true }).click()
    await flags.getByText('需要查證').click()
    await flags.getByText('需要查證').click()
    await flags.getByText('可能誤導').click()
    await page.getByLabel('判斷理由').fill('過去四週的漲幅，還需要對照成本與未來的營運狀況。')
    await page.getByLabel('我的筆記').fill('爸爸提到過去四週的漲幅。若買車前股價下跌，這筆錢還夠嗎？')
    await click(page, '金融新聞')
    await page.locator('.fx-open').filter({ hasText: '北灣能源連四週收高' }).click()
    await flags.getByText('與任務相關').click()
    await click(page, '商品資訊')
    await page.locator('.fx-open').filter({ hasText: '優惠儲蓄帳戶' }).click()
    await page.locator('.fx-terms summary').click()
    await expect(page.locator('.fx-terms')).toContainText('€1,500')
    await page
      .locator('.fx-detail')
      .getByRole('button', { name: /加入比較/ })
      .click()
    await click(page, '市場走勢')
    await click(page, '26 週')
    await expect(page.locator('.fx-plot polyline')).toHaveCount(2)
    await page.locator('.fx-plot').hover()
    await expect(page.locator('.fx-tooltip')).toBeVisible()
    await capture(page, 'explore')
  })

  await test.step('矩陣、三角形、利息試算與重整還原', async () => {
    await stage(page, '分析與整合')
    const compare = page.locator('.fx-comparison .fx-choice').filter({ hasText: '一般活期存款' })
    await compare.click()
    await expect(page.locator('.fx-sheet thead th')).toHaveCount(3)
    await compare.click()
    await expect(page.locator('.fx-sheet thead th')).toHaveCount(2)
    await compare.click()
    const safety = page.getByLabel('一般活期存款 安全性', { exact: true })
    await safety.selectOption({ label: '高' })
    await page.getByLabel('一般活期存款 我的理由', { exact: true }).fill('本金可隨時提領。')
    await page.reload()
    await expect(safety.locator('option:checked')).toHaveText('高')
    const calculator = page.locator('.fx-calc').first()
    await calculator.locator('input[name=a]').fill('1000')
    await calculator.locator('input[name=b]').fill('2')
    await calculator.locator('input[name=months]').fill('6')
    await calculator.getByRole('button', { name: '計算', exact: true }).click()
    await expect(calculator.locator('output')).toContainText('10.00')
    await page
      .getByRole('button', { name: /投資魔法三角形/ })
      .first()
      .click()
    await page.getByLabel('查看示意評級的商品').selectOption('saver')
    await expect(page.locator('.fx-radar svg')).toHaveAttribute('aria-label', /優惠儲蓄帳戶/)
  })

  await test.step('目標配置、上限檢核與決策鎖定', async () => {
    await stage(page, '資金配置與決策')
    const cash = cell(page, '一般活期存款')
    await cash.fill('5001')
    await expect(page.locator('#dc-error')).toContainText('不能超過')
    await expect(cash).toHaveValue('')
    await cash.fill('500')
    await goal(page, '考取駕照')
    await cell(page, '優惠儲蓄帳戶').fill('750')
    await cell(page, '12 個月定期存款').fill('450')
    await goal(page, '購買哥哥的二手車')
    await cell(page, '24 個月定期存款').fill('2300')
    await capture(page, 'allocation')
    await goal(page, '彈性配置')
    await cell(page, '北灣能源').fill('1000')
    await expect(page.locator('.dc-remaining b')).toHaveText('€0')
    await page
      .getByLabel('決策理由', { exact: true })
      .fill('先留應急資金，購車按兩年規劃。部分駕訓費放一年期定存。能源股可能跌價，因此只動用彈性資金。')
    await click(page, '提交決策報告')
    await click(page, '返回修改')
    await confirmDecision(page, '提交決策報告')
    await expect(page.locator('.dc-feedback')).toContainText('€450')
    await expect(page.locator('.dc-original')).toContainText('一年期定存')
  })

  await test.step('反思後調整部分金額並保留原始資料', async () => {
    await page
      .getByLabel('反思紀錄', { exact: true })
      .fill('我忽略了駕訓費的付款日。若要提前解約，原本期待的利息就拿不到了。')
    await goal(page, '考取駕照')
    await cell(page, '12 個月定期存款').fill('')
    await cell(page, '優惠儲蓄帳戶').fill('1200')
    await expect(page.locator('.dc-original')).toContainText('€450')
    await page.getByLabel('修改或維持原方案的理由').fill('調整駕照預算，以免半年後必須解約。')
    await confirmDecision(page, '提交反思與修正')
  })

  await test.step('無鷹架遷移、後測與學習成果', async () => {
    await page.locator('.transfer-nav button').filter({ hasText: '資金配置' }).click()
    await expect(page.getByText('決策矩陣', { exact: true })).toHaveCount(0)
    await cell(page, '校園活存').fill('9000')
    await page.reload()
    await expect(cell(page, '校園活存')).toHaveValue('9000')
    await goal(page, '一季房租')
    await cell(page, '校園活存').fill('12000')
    await goal(page, '實作課學費')
    await cell(page, '季存專案').fill('18000')
    await goal(page, '更換筆電')
    await cell(page, '九月期學習存單').fill('12000')
    await goal(page, '彈性配置')
    await cell(page, '兆雲系統').fill('9000')
    await page
      .getByLabel('決策理由', { exact: true })
      .fill('房租與備用金可以隨時提領，其他支出分別核對繳款與到期日。')
    await confirmDecision(page, '提交遷移任務')
    await assessment(page, [2, 1, 0, 3, 2, 0, 0, 1, 2, 1], '提交後測')
    await expect(page.getByRole('heading', { name: '個人學習成果' })).toBeVisible()
    await expect(page.locator('.rl-bar').filter({ hasText: '金融知識應用' })).toContainText('待評閱')
    await capture(page, 'report')
    await click(page, '測驗解析')
    await click(page, '前測解析')
    await expect(page.locator('.rl-fold')).toHaveCount(10)
  })

  await test.step('動態任務從首次配置開始，另存調整後的理由與金額', async () => {
    await click(page, '開始動態延伸任務')
    await expect(page.locator('.dc-event')).toContainText('€1,500')
    await goal(page, '彈性配置')
    await cell(page, '北灣能源').fill('700')
    await goal(page, '考取駕照')
    await expect(cell(page, '12 個月定期存款')).toHaveValue('450')
    await cell(page, '優惠儲蓄帳戶').fill('1050')
    await page.getByLabel('調整或維持策略的理由').fill('從彈性預算轉出三百歐元，以支付新增費用。')
    await confirmDecision(page, '提交事件後方案')
    await expect(page.getByRole('button', { name: '動態延伸', exact: true })).toBeVisible()
  })

  await test.step('研究者篩選、評閱與檢查時間軸', async () => {
    await page.locator('a,button').filter({ hasText: '研究者工具', visible: true }).first().click()
    await page.getByLabel('篩選教學模式').selectOption('B')
    await expect(page.locator('.rl-empty')).toBeVisible()
    await page.getByLabel('篩選教學模式').selectOption('A')
    await page.getByLabel('篩選已進入情境').selectOption('dynamic')
    await click(page, '檢視與評閱')
    await page.getByLabel('金融知識應用評分').selectOption('2')
    await page.getByLabel('金融知識應用備註').fill('有連結期限與波動，仍可補充條款。')
    await click(page, '操作時間軸')
    await page.getByLabel('篩選事件').selectOption('decision_submit')
    await expect(page.locator('.rl-timeline details')).toHaveCount(1)
    await click(page, '參與者清單')
    await page.reload()
    await click(page, '檢視與評閱')
    await expect(page.getByLabel('金融知識應用評分')).toHaveValue('2')
    await click(page, '參與者清單')
  })

  await test.step('核對所有匯出檔，於隔離瀏覽器匯入並驗證去重', async () => {
    for (const name of ['events.csv', 'participants.csv']) {
      const buffer = await download(page, name)
      expect(buffer.toString('utf8').charCodeAt(0)).toBe(0xfeff)
      await page.getByLabel('選擇匯入資料').setInputFiles({ name, mimeType: 'text/csv', buffer })
      await expect(page.locator('.rl-preview')).toContainText(name)
      await click(page, '關閉預覽')
    }
    const buffer = await download(page, 'sessions.json')
    const s: Session = JSON.parse(buffer.toString('utf8')).sessions[0]
    expect([s.mode, s.preScore, s.postScore]).toEqual(['A', 6, 8])
    expect(s.original?.amounts.fixed12.license).toBe(450)
    expect(s.revised?.amounts.fixed12.license).toBe(0)
    expect(s.dynamic?.decision.amounts.nord.flex).toBe(700)
    expect(s.transferDecision?.amounts.sight.rent).toBe(12000)
    expect(s.review['main.knowledge'].score).toBe(2)
    expect(s.events.every((e, i) => e.sequenceNumber === i + 1 && e.sessionId === s.id)).toBe(true)
    const events = s.events.map((e) => e.eventType)
    expect(events).toEqual(
      expect.arrayContaining([
        'session_start',
        'profile_submit',
        'mode_assigned',
        'pretest_answer',
        'pretest_submit',
        'scenario_open',
        'stage_enter',
        'stage_exit',
        'message_view',
        'news_view',
        'product_view',
        'product_terms_expand',
        'information_mark',
        'information_unmark',
        'note_update',
        'chart_view',
        'comparison_add',
        'comparison_remove',
        'matrix_update',
        'calculator_use',
        'hint_request',
        'hint_view',
        'allocation_change',
        'decision_reason_update',
        'decision_submit',
        'feedback_view',
        'reflection_submit',
        'revised_decision_submit',
        'transfer_task_submit',
        'posttest_answer',
        'posttest_submit',
        'session_complete',
        'dynamic_event_view',
        'dynamic_decision_submit',
      ]),
    )

    const other = await browser.newPage()
    try {
      await other.goto(page.url())
      const payload = { name: 'sessions.json', mimeType: 'application/json', buffer }
      const input = other.getByLabel('選擇匯入資料')
      await input.setInputFiles(payload)
      await expect(other.locator('.rl-exchange [role=status]')).toContainText('新增 1 筆活動')
      await expect(other.locator('.rl-list')).toContainText(s.participantId)
      await input.setInputFiles(payload)
      await expect(other.locator('.rl-exchange [role=status]')).toContainText('略過 1 筆重複紀錄')
      await click(other, '檢視與評閱')
      await expect(other.getByLabel('金融知識應用評分')).toHaveValue('2')
    } finally {
      await other.close()
    }
  })
  expect(exceptions).toEqual([])
})
