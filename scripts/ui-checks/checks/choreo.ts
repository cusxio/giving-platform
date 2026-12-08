// choreograph review (review/choreo/check.js). C2 is left out by choice, as in score.sh.
// The prototype matched transitions by signature strings (div.scrim, div.sheet, button[ov-view);
// here the recorder tests each target against the same prototype selectors.
import type { Page } from 'playwright-core'

import { resetUser } from '../db.ts'
import type { Check, Motion } from '../lib.ts'
import { clientNav, desk, drain, drainWhere, need, open, phone, press, sleep } from '../lib.ts'
import { HREF } from '../routes.ts'

const K = (id: string) => `choreo/${id}`
const PHONE = phone(2)
const DESK = desk(2)

interface Seen {
  own: number
  seen: number
}
/** The sheet's opacity as seen (its own times every ancestor's) and its own alone, for n frames. */
const frames = (page: Page, n: number) =>
  page.evaluate(async (count) => {
    const out: (Seen | null)[] = []
    for (let index = 0; index < count; index += 1) {
      await new Promise((resolve) => {
        requestAnimationFrame(resolve)
      })
      const sheet = document.querySelector('#layer .sheet')
      if (sheet) {
        let seen = 1
        for (let el: Element | null = sheet; el; el = el.parentElement) {
          seen *= Number(getComputedStyle(el).opacity)
        }
        out.push({ own: Number(getComputedStyle(sheet).opacity), seen })
      } else {
        out.push(null)
      }
    }
    return out
  }, n)

const SHEET_PARTS = { scrim: '.scrim', sheet: '.sheet' }
const dimOf = (list: Motion[]) =>
  list.find((m) => m.kind === 'CSSTransition' && m.name === 'opacity' && m.is.scrim === true)
const slideOf = (list: Motion[]) =>
  list.find(
    (m) =>
      m.kind === 'CSSTransition' &&
      m.is.sheet === true &&
      (m.name === 'transform' || m.name === 'opacity'),
  )

export const checks: Check[] = [
  {
    keys: [K('ch-H1')],
    async run(report) {
      const parts: string[] = []
      let ok = true
      for (const view of ['phone', 'desk'] as const) {
        const t = await open('give', {
          options: view === 'phone' ? PHONE : DESK,
          record: true,
          wait: 900,
        })
        await drain(t.page)
        await t.page.evaluate(() =>
          document.querySelector<HTMLElement>('.fund[data-id="tithe"]')?.click(),
        )
        const opening = await frames(t.page, 12)
        await sleep(600)
        const inList = await drain(t.page, SHEET_PARTS)
        let dragged: Seen | null = null
        if (view === 'phone') {
          const grab = await t.page.locator('.sheet .grab').boundingBox()
          if (!grab) {
            throw new Error('no .sheet .grab')
          }
          const h = await t.page.evaluate(
            () => document.querySelector<HTMLElement>('#layer .sheet')?.offsetHeight ?? 0,
          )
          const tp = (type: 'touchEnd' | 'touchMove' | 'touchStart', y: number) =>
            t.cdp.send('Input.dispatchTouchEvent', {
              touchPoints: type === 'touchEnd' ? [] : [{ x: grab.x + 18, y }],
              type,
            })
          await tp('touchStart', grab.y + 2)
          for (let index = 1; index <= 10; index += 1) {
            await tp('touchMove', grab.y + 2 + (index * (h * 0.35)) / 10)
            await sleep(30)
          }
          const [first] = await frames(t.page, 1)
          dragged = first ?? null
          await tp('touchEnd', 0)
          await sleep(700)
          await drain(t.page)
        }
        await t.page.keyboard.press('Escape')
        const closing = await frames(t.page, 12)
        await sleep(400)
        const outList = await drain(t.page, SHEET_PARTS)
        const gap = (list: (Seen | null)[]) =>
          Math.max(0, ...list.filter((f): f is Seen => f !== null).map((f) => f.own - f.seen))
        const worst = Math.max(gap(opening), gap(closing), dragged ? dragged.own - dragged.seen : 0)
        const [dIn, dOut, sIn, sOut] = [
          dimOf(inList),
          dimOf(outList),
          slideOf(inList),
          slideOf(outList),
        ]
        const want = view === 'phone' ? [500, 500] : [220, 160]
        const clock =
          dIn !== undefined &&
          dOut !== undefined &&
          sIn !== undefined &&
          sOut !== undefined &&
          dIn.duration === want[0] &&
          dOut.duration === want[1] &&
          sIn.duration === want[0] &&
          sOut.duration === want[1] &&
          dIn.ease === sIn.ease &&
          Math.abs(dIn.start - sIn.start) <= 1
        ok &&= worst <= 0.01 && clock && opening.some((f) => f !== null)
        parts.push(
          `${view}: sheet loses up to ${Math.round(worst * 100)}% of its own opacity to the scrim${dragged ? `, dragged 35% it shows at ${Math.round(dragged.seen * 100)}%` : ''}, mid-close (frame 8) ${Math.round((closing[8]?.seen ?? 0) * 100)}%; dim ${dIn?.duration ?? '-'}/${dOut?.duration ?? '-'}ms ${dIn?.ease ?? ''}, sheet ${sIn?.duration ?? '-'}/${sOut?.duration ?? '-'}ms`,
        )
        await t.close()
      }
      report(K('ch-H1'), ok, parts.join(' | '))
    },
  },
  {
    // Rewritten: the prototype set location.hash and read the Analytics shadow root. React moves
    // through its router, and the transitions counted are those inside #main.
    keys: [K('ch-H2')],
    async run(report) {
      let trans = 0
      let unstyled = 0
      let arrivals = 0
      const arrive = async (page: Page) => {
        await clientNav(page, HREF.analytics)
        unstyled += await page.evaluate(async () => {
          let n = 0
          for (let f = 0; f < 20; f += 1) {
            const a = document.querySelector('#main [data-an]')
            if (a) {
              const c = getComputedStyle(a).color
              if (c === 'rgb(0, 0, 238)' || c === 'rgb(158, 158, 255)') {
                n += 1
              }
            }
            await new Promise((resolve) => {
              requestAnimationFrame(resolve)
            })
          }
          return n
        })
        await sleep(500)
        await need(page, '#main [data-an]')
        const moved = await drainWhere(page, (m) => m.inMain && m.duration > 1)
        trans += moved.length
        arrivals += 1
      }
      for (const view of ['phone', 'desk'] as const) {
        for (let index = 0; index < 3; index += 1) {
          const t = await open('give', {
            options: view === 'phone' ? PHONE : DESK,
            record: true,
            wait: 600,
          })
          await drain(t.page)
          await arrive(t.page)
          await clientNav(t.page, HREF.you)
          await sleep(300)
          await drain(t.page)
          await arrive(t.page)
          await t.close()
        }
      }
      report(
        K('ch-H2'),
        trans === 0 && unstyled === 0,
        `${arrivals} Analytics arrivals: ${trans} transitions in #main, ${unstyled} frames with unstyled links`,
      )
    },
  },
  {
    // Rewritten: the prototype matched the keyframe name fade; here, any animation on .page.
    keys: [K('ch-H3')],
    async run(report) {
      const got: Record<string, Motion[]> = {}
      for (const route of ['analytics', 'give'] as const) {
        const t = await open(route, {
          options: phone(2, { reducedMotion: 'reduce' }),
          record: true,
          wait: 700,
        })
        await need(t.page, '.page')
        got[route] = await drainWhere(t.page, (m) => m.is.page === true && m.duration > 1, {
          page: '.page',
        })
        await t.close()
      }
      const show = (list: Motion[] = []) =>
        list.map((m) => `${m.kind} ${m.name} ${m.duration}ms`).join(', ') || 'none'
      const give = got.give ?? []
      report(
        K('ch-H3'),
        (got.analytics ?? []).length === 0 &&
          give.length === 1 &&
          give[0]?.kind === 'CSSAnimation' &&
          give[0].duration === 160,
        `reduced motion: Analytics page ${show(got.analytics)}; Give page ${show(give)}`,
      )
    },
  },
  {
    keys: [K('ch-H4')],
    async run(report) {
      const parts: string[] = []
      let ok = true
      for (const view of ['phone', 'desk'] as const) {
        const t = await open('overview', {
          options: view === 'phone' ? PHONE : DESK,
          record: true,
          wait: 800,
        })
        await drain(t.page)
        await press(t.page, view === 'phone', '[data-act="ov-view"][aria-pressed="false"]')
        await sleep(400)
        const list = await drain(t.page, { label: '[data-act="ov-view"]', pill: '.seg i' })
        const pill = list.find((m) => m.is.pill === true && m.name === 'transform')
        const ink = list.filter((m) => m.is.label === true && m.name === 'color')
        const same =
          pill !== undefined &&
          ink.length === 2 &&
          ink.every(
            (m) =>
              m.duration === pill.duration &&
              m.ease === pill.ease &&
              Math.abs(m.start - pill.start) <= 1,
          )
        parts.push(
          `${view} Overview: pill ${pill ? `${pill.duration}ms` : 'none'}, labels ${ink.map((m) => `${m.duration}ms ${m.ease}`).join(' / ') || 'snap at 0ms'}`,
        )
        ok &&= same
        await t.close()
      }
      const t = await open('you', { options: DESK, record: true, wait: 800 })
      try {
        await drain(t.page)
        await t.page.locator('[data-act="hide-switch"]').click()
        await sleep(400)
        const thumb = await drainWhere(
          t.page,
          (m) => m.is.thumb === true && m.pseudo === '::before',
          { thumb: '.switch, [data-act="hide-switch"]' },
        )
        const eases = new Set(thumb.map((m) => m.ease))
        ok &&= thumb.length === 2 && eases.size === 1
        parts.push(`switch thumb: ${thumb.map((m) => `${m.name} ${m.ease}`).join(', ') || 'none'}`)
      } finally {
        await t.close()
        await resetUser('demo')
      }
      report(K('ch-H4'), ok, parts.join(' | '))
    },
  },
  {
    keys: [K('ch-C1')],
    async run(report) {
      const t = await open('receipt', { options: PHONE, record: true, wait: 700 })
      const list = await drainWhere(t.page, (m) => m.kind === 'CSSAnimation')
      report(
        K('ch-C1'),
        list.length <= 1,
        `fresh receipt: ${list.map((m) => `${m.sig} ${m.name} ${m.duration}ms`).join(' + ') || 'no animation'}`,
      )
      await t.close()
    },
  },
]
