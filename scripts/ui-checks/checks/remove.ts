// remove-animations review (review/remove/check.js). R8, R9 and K1 are left out, as in score.sh.
// The prototype counted shadow-root animations and keyframe names; React has no shadow root, so
// these count animations by where they run (#main, .auth-form, .sheet, .live) and by kind.
import { FIXTURES } from '../fixture-data.ts'
import type { Check, Motion, Tab } from '../lib.ts'
import { desk, drain, drainWhere, need, open, phone, press, sleep } from '../lib.ts'
import { linkTo } from '../routes.ts'

const K = (id: string) => `remove/${id}`
const PHONE = phone(2)
const DESK = desk(2)
const isAnim = (m: Motion) => m.kind === 'CSSAnimation'
const last = (list: Motion[]) => Math.max(0, ...list.map((m) => m.delay + m.duration))
// The button's spinner says the send is busy. It is status, not an entrance.
const onForm = (m: Motion) => isAnim(m) && m.in.form === true && m.is.spin !== true
const FORM = { form: '.auth-form', spin: '.spin' }

async function analyticsSwitch(onPhone: boolean) {
  const t = await open('analytics', { options: onPhone ? PHONE : DESK, record: true, wait: 1200 })
  await need(t.page, '#main')
  await drain(t.page)
  let trans = 0
  let anims = 0
  for (let index = 0; index < 4; index += 1) {
    // The pointer arriving fades the link's hover colour. That is hover, not the switch.
    const link = t.page.locator('[data-an]:not([aria-current="page"])').first()
    await link.hover()
    await sleep(300)
    await drain(t.page)
    await link.click()
    await sleep(700)
    const list = await drainWhere(t.page, (m) => m.inMain)
    trans += list.filter((m) => m.kind === 'CSSTransition').length
    anims += list.filter((m) => isAnim(m)).length
  }
  await t.close()
  return { anims, trans }
}

/** Types the demo email and asks for a code, as a donor does. */
// The code step shows once the code is sent, and a local send can take seconds.
async function submitEmail(t: Tab) {
  await t.page.fill('.auth-form input[type=email]', FIXTURES.demo.email)
  await press(t.page, true, '.auth-form .btn.main')
  await t.page.waitForSelector('input#code', { timeout: 20_000 })
}

export const checks: Check[] = [
  {
    // The prototype also counted frames painted before the shadow root's stylesheets; React has none.
    keys: [K('R1')],
    async run(report) {
      const a = await analyticsSwitch(true)
      const b = await analyticsSwitch(false)
      const trans = a.trans + b.trans
      const anims = a.anims + b.anims
      report(
        K('R1'),
        trans === 0 && anims === 0,
        `8 switches: ${trans} transitions, ${anims} animations in #main`,
      )
    },
  },
  {
    keys: [K('R2'), K('R3')],
    async run(report) {
      const t = await open('analytics', { options: DESK, record: true, wait: 1200 })
      await need(t.page, '#main')
      await t.page.locator('[data-an="years"]').first().click()
      await sleep(900)
      await t.page.locator(linkTo('.side', 'overview')).click()
      await sleep(600)
      await drain(t.page)
      await t.page.locator(linkTo('.side', 'analytics')).first().click()
      await sleep(1200)
      const list = await drainWhere(t.page, (m) => m.inMain && isAnim(m), { pop: '.animate-pop' })
      report(
        K('R2'),
        list.length === 0,
        `${list.length} animations in #main on return, last ends ${last(list)}ms`,
      )
      // The prototype dropped .settled to replay the dot's mount; here the return is that mount.
      const dot = await t.page.evaluate(() => {
        const el = document.querySelector('#main .animate-pop')
        return el
          ? `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDelay}`
          : 'no .animate-pop'
      })
      const popped = list.filter((m) => m.in.pop === true)
      report(
        K('R3'),
        popped.length === 0 && (dot === 'no .animate-pop' || dot.startsWith('none')),
        `on mount: ${dot}; ${popped.length} animations on the dot`,
      )
      await t.close()
    },
  },
  {
    keys: [K('R4'), K('R6')],
    async run(report) {
      const t = await open('analytics', { options: DESK, record: true, wait: 1200 })
      await need(t.page, '#main')
      const list = await drainWhere(t.page, (m) => m.inMain && isAnim(m), {
        chart: 'svg, [data-chart], .chart',
      })
      const swap = list.filter((m) => m.in.chart === true)
      report(
        K('R4'),
        swap.length === 0,
        `${swap.length} chart entrances (${swap.map((m) => m.name).join(',') || 'none'})`,
      )
      report(
        K('R6'),
        list.length === 0,
        `${list.length} entrances on first load, last ends ${last(list)}ms`,
      )
      await t.close()
    },
  },
  {
    keys: [K('R5'), K('K2')],
    async run(report) {
      const t = await open('signin', { options: PHONE, record: true, wait: 600 })
      const deep = await drainWhere(t.page, onForm, FORM)
      report(K('K2'), deep.length === 1, `${deep.length} entrance on the deep-linked .auth-form`)
      await submitEmail(t)
      await sleep(600)
      const inApp = await drainWhere(t.page, onForm, FORM)
      await t.page
        .locator('a.linkish, button.linkish, .lead a', { hasText: 'Change email' })
        .first()
        .tap()
      await sleep(600)
      const back = await drainWhere(t.page, onForm, FORM)
      const step = await t.page.evaluate(() => location.search)
      report(
        K('R5'),
        inApp.length === 0 && back.length === 0,
        `code step ${inApp.length}, back ${back.length} animations on .auth-form (${step || 'no search'})`,
      )
      await t.close()
    },
  },
  {
    keys: [K('R5r')],
    async run(report) {
      const t = await open('signin', {
        options: phone(2, { reducedMotion: 'reduce' }),
        record: true,
        wait: 400,
      })
      await drain(t.page)
      await submitEmail(t)
      await sleep(400)
      const list = await drainWhere(t.page, (m) => onForm(m) && m.duration > 1, FORM)
      report(K('R5r'), list.length === 0, `${list.length} animations on the code step`)
      await t.close()
    },
  },
  {
    keys: [K('C1'), K('K3'), K('K4'), K('R7')],
    async run(report) {
      const t = await open('give', { options: PHONE, record: true, wait: 600 })
      await drain(t.page)
      const btn = await t.page.evaluate(() => {
        const b = document.querySelector('.btn')
        return b ? getComputedStyle(b).transitionProperty : null
      })
      report(
        K('C1'),
        btn !== null && !btn.includes('opacity'),
        `.btn transition-property: ${btn ?? 'no .btn'}`,
      )
      await press(t.page, true, '.fund')
      await sleep(700)
      const sheet = await drainWhere(t.page, (m) => m.is.sheet === true && m.name === 'transform', {
        sheet: '.sheet',
      })
      report(
        K('K3'),
        sheet.some((m) => m.duration === 500),
        `${sheet.map((m) => m.duration).join(',') || 'no'} ms`,
      )
      await press(t.page, true, '.quick button')
      await sleep(300)
      const presses = await drainWhere(t.page, (m) => m.name === 'transform' && m.duration === 120)
      report(K('K4'), presses.length > 0, `${presses.length} press transitions`)
      await press(t.page, true, '#amt-done')
      await sleep(700)
      await press(t.page, true, '[data-act="review"]')
      await sleep(700)
      await press(t.page, true, '[data-act="pay"]')
      await t.page.waitForURL(/\/transaction\/receipt\//u, { timeout: 8000 })
      await sleep(600)
      await press(t.page, true, '.ring ~ a.btn.main')
      await sleep(600)
      const live = await drainWhere(
        t.page,
        (m) => isAnim(m) && m.iterations === Infinity && m.in.live === true,
        { live: '.live' },
      )
      const path = await t.page.evaluate(() => location.pathname)
      report(K('R7'), live.length === 0, `${live.length} infinite pulses on ${path}`)
      await t.close()
    },
  },
  {
    // Rewritten: the prototype ran this at the end of the R7 flow; here it opens Overview.
    keys: [K('K5')],
    async run(report) {
      const t = await open('overview', { options: PHONE, record: true, wait: 600 })
      await drain(t.page)
      await press(t.page, true, '[data-act="ov-view"][aria-pressed="false"]')
      await sleep(400)
      const glide = await drainWhere(
        t.page,
        (m) => m.kind === 'CSSTransition' && m.name === 'transform' && m.duration === 220,
      )
      report(K('K5'), glide.length === 1, `${glide.length} glide`)
      await t.close()
    },
  },
]
