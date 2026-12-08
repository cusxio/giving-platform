// emil-design-eng review (review/emil/check.js). R3 and C1 stay out of the score; R1 and R2 join it
// (ARCH section 6), rewritten for an Analytics page with no shadow root.
import type { Page } from 'playwright-core'

import type { Check } from '../lib.ts'
import { desk, forcePseudo, go, goto, need, phone, sleep, tab } from '../lib.ts'
import type { RouteName } from '../routes.ts'

const K = (id: string) => `emil/${id}`

// Helpers the prototype check put in every page: synthetic touch pointers and a translateY read.
const IN_PAGE = `(() => {
  window.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.fire = (type, el, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
  window.ty = (el) => new DOMMatrix(getComputedStyle(el).transform).m42;
})()`
interface InPage {
  fire: (type: string, el: Element, id: number, x: number, y: number) => void
  sleep: (ms: number) => Promise<void>
  ty: (el: Element) => number
}

export const checks: Check[] = [
  {
    // Rewritten: a drag was .scrim.dragging in the prototype; Base UI Drawer marks .sheet[data-swiping].
    // Real touches through CDP: Base UI drags on touch events, which synthetic pointer events never send.
    keys: [K('em-E1')],
    async run(report) {
      const t = await tab({ options: phone(1) })
      await go(t, 'amount')
      await t.page.reload()
      await sleep(700)
      const grab = await t.page.locator('.sheet .grab').boundingBox()
      const sheetY = () =>
        t.page.evaluate(() => {
          const sh = document.querySelector('.sheet')
          return sh ? Math.round(new DOMMatrix(getComputedStyle(sh).transform).m42) : null
        })
      let e1 = null
      if (grab) {
        const cdp = await t.page.context().newCDPSession(t.page)
        const x = grab.x + 10
        const y = grab.y + grab.height / 2
        const send = (
          type: 'touchEnd' | 'touchMove' | 'touchStart',
          touchPoints: { id: number; x: number; y: number }[],
        ) => cdp.send('Input.dispatchTouchEvent', { touchPoints, type })
        await send('touchStart', [{ id: 1, x, y }])
        for (let d = 4; d <= 80; d += 4) {
          await send('touchMove', [{ id: 1, x, y: y + d }])
          await sleep(16)
        }
        const during = await sheetY()
        const second = { id: 2, x: x + 100, y: y + 200 }
        await send('touchStart', [{ id: 1, x, y: y + 80 }, second])
        for (let d = 4; d <= 40; d += 4) {
          await send('touchMove', [{ id: 1, x, y: y + 80 + d }, second])
          await sleep(16)
        }
        const follows = await sheetY()
        await send('touchEnd', [{ id: 1, x, y: y + 120 }])
        await sleep(40)
        await send('touchEnd', [])
        await sleep(700)
        const after = await sheetY()
        e1 = {
          after: after ?? 'gone',
          dragging: await t.page.evaluate(
            () => document.querySelector('.sheet[data-swiping]') !== null,
          ),
          during: during ?? 0,
          follows: follows ?? 0,
        }
      }
      report(
        K('em-E1'),
        e1 !== null &&
          e1.follows >= e1.during + 30 &&
          typeof e1.after === 'number' &&
          Math.abs(e1.after) < 1 &&
          !e1.dragging,
        e1
          ? `second finger mid-drag: sheet at ${e1.during}px, first finger +40px -> ${e1.follows}px, after both lift ${e1.after}px, dragging=${e1.dragging}`
          : 'no .sheet with a .grab',
      )
      await t.close()
    },
  },
  {
    keys: [K('em-E2')],
    async run(report) {
      const t = await tab({ init: IN_PAGE, options: phone(1) })
      await go(t, 'overview')
      await t.page.reload()
      await sleep(700)
      const e2 = await t.page.evaluate(async () => {
        const { fire, sleep: wait } = globalThis as unknown as InPage
        const bars = [...document.querySelectorAll('.ov-bars button:not(:disabled)')]
        if (bars.length < 4) {
          return null
        }
        const c = (b: Element) => b.getBoundingClientRect()
        const [first] = bars as [Element]
        const y = c(first).y + 60
        fire('pointerdown', first, 5, c(first).x + c(first).width / 2, y)
        for (const bar of bars.slice(1, 4)) {
          fire('pointermove', bar, 5, c(bar).x + c(bar).width / 2, y)
          await wait(16)
        }
        await wait(16)
        const lit = bars.find((b) => b.getAttribute('aria-pressed') === 'true')
        const early = lit ? getComputedStyle(lit).backgroundColor : 'none lit'
        await wait(300)
        const settled = lit ? getComputedStyle(lit).backgroundColor : 'none lit'
        fire('pointerup', bars[3] as Element, 5, c(bars[3] as Element).x, y)
        await wait(20)
        return { early, idle: getComputedStyle(first).transitionDuration, settled }
      })
      report(
        K('em-E2'),
        e2 !== null && e2.early !== 'none lit' && e2.early === e2.settled && e2.idle !== '0s',
        e2
          ? `scrubbed month 32ms after arrival ${e2.early}, settled ${e2.settled}, bar transition when idle ${e2.idle}`
          : 'fewer than 4 enabled .ov-bars buttons',
      )
      await t.close()
    },
  },
  {
    keys: [K('em-E3')],
    async run(report) {
      const t = await tab({ options: desk(1) })
      const hoverChanges = async (page: Page, sel: string) => {
        await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' })
        const read = () =>
          page.evaluate((s) => {
            const e = document.querySelector(s)
            return e
              ? [e, ...e.querySelectorAll('*')]
                  .map((n) => getComputedStyle(n).color + getComputedStyle(n).backgroundColor)
                  .join(',')
              : null
          }, sel)
        const before = await read()
        if (before === null) {
          return 'missing'
        }
        const release = await forcePseudo(t.cdp, sel, ['hover'])
        const after = await read()
        await release()
        return before !== after
      }
      const open = async (route: RouteName) => {
        await go(t, route)
        await t.page.reload()
        await sleep(700)
      }
      await open('overview')
      const eye = await hoverChanges(t.page, '.eye')
      const seg = await hoverChanges(t.page, '.seg button[aria-pressed="false"]')
      const link = await hoverChanges(t.page, 'a.linkish')
      const pick = await hoverChanges(t.page, '.pick')
      const cursor = await t.page.evaluate(() => {
        const s = document.querySelector('.pick select')
        return s ? getComputedStyle(s).cursor : 'missing'
      })
      await open('gifts')
      const chip = await hoverChanges(t.page, '.filter button[aria-pressed="false"]')
      report(
        K('em-E3'),
        [eye, seg, link, pick, chip].every((x) => x === true) && cursor === 'pointer',
        `hover changes: eye=${eye} segment=${seg} text link=${link} year picker=${pick} filter chip=${chip}; year picker cursor=${cursor}`,
      )
      await t.close()
    },
  },
  {
    // Rewritten: native title tooltips on Analytics buttons, counted in #main instead of a shadow root.
    keys: [K('em-R1'), K('em-R2')],
    async run(report) {
      const t = await tab({ options: desk(1) })
      await go(t, 'analytics', 1300)
      await need(t.page, '#main')
      const titled = await t.page.evaluate(
        () => document.querySelectorAll('#main button[title]').length,
      )
      report(K('em-R1'), titled === 0, `${titled} Analytics buttons carry a native title tooltip`)
      // The date-range trigger, built as a popover, must grow from the trigger. It lives on the
      // Period view, where the prototype's Analytics lands.
      await goto(t, '/analytics/period', 1300)
      const r2 = await t.page.evaluate(async () => {
        const trigger = [...document.querySelectorAll<HTMLElement>('#main button')].find(
          (x) => /\d{4}/u.test(x.textContent ?? '') && /–/u.test(x.textContent ?? ''),
        )
        if (!trigger) {
          return 'no trigger'
        }
        const n = document.body.innerHTML.length
        trigger.click()
        await new Promise((resolve) => {
          setTimeout(resolve, 300)
        })
        // The popup, not Base UI's positioner around it, which also carries data-side.
        const pop =
          document.querySelector('[role="dialog"]') ??
          document.querySelector('[popover]:popover-open, [data-side]')
        if (document.body.innerHTML.length === n) {
          return 'opens nothing'
        }
        return pop ? `origin ${getComputedStyle(pop).transformOrigin}` : 'changes, no popover found'
      })
      report(
        K('em-R2'),
        /^origin (?!50% 50%)/u.test(r2) && !r2.includes('center'),
        `date-range trigger: ${r2}`,
      )
      await t.close()
    },
  },
]
