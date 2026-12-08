// motion review (review/motion/check.js). M4 and M7 are left out of the score, as in score.sh.
import type { Page } from 'playwright-core'

import type { Check } from '../lib.ts'
import { contrast, desk, need, open, phone, raf, rgb } from '../lib.ts'

const K = (id: string) => `motion/${id}`

/** Finite running animations, with the target's class for the M8 exception. */
const running = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter(
        (a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity,
      )
      .map((a) => {
        const t = a.effect?.getComputedTiming()
        const el = (a.effect as KeyframeEffect | null)?.target ?? null
        return {
          cls: el && typeof el.className === 'string' ? el.className : '',
          delay: t?.delay ?? 0,
          dur: Number(t?.duration ?? 0),
          name:
            (a as CSSAnimation).animationName ||
            (a as CSSTransition).transitionProperty ||
            'script',
          sheetOrRing: el?.matches('.ring, .sheet') ?? false,
        }
      }),
  )

export const checks: Check[] = [
  {
    // Rewritten: the prototype filtered shadow-root animations named rise, pop or swap. React has no
    // shadow root, so every finite running CSS animation in the analytics page counts.
    keys: [K('M1')],
    async run(report) {
      const t = await open('analytics', { options: desk(2), wait: 1200 })
      await need(t.page, '#main')
      await t.page.click('[data-an="period"]')
      await raf(t.page)
      const anims = await t.page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a instanceof CSSAnimation && a.playState === 'running')
          .filter((a) => ((a.effect as KeyframeEffect).target?.closest('#main') ?? null) !== null)
          .map((a) => {
            const timing = a.effect?.getComputedTiming()
            return Number(timing?.duration ?? 0) + (timing?.delay ?? 0)
          }),
      )
      report(
        K('M1'),
        anims.length === 0,
        `${anims.length} entrance animations in #main after the view switch, last ends at ${Math.max(0, ...anims)}ms`,
      )
      await t.close()
    },
  },
  {
    keys: [K('M2'), K('M3')],
    async run(report) {
      for (const reduced of [false, true]) {
        const t = await open('review', {
          options: phone(2, { isMobile: false, ...(reduced ? { reducedMotion: 'reduce' } : {}) }),
          wait: 600,
        })
        await t.page.click('[data-act="pay"]')
        const angle = () =>
          t.page.evaluate(() => {
            const spin = document.querySelector('.spin')
            if (!spin) {
              return null
            }
            const m = new DOMMatrix(getComputedStyle(spin).transform)
            return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI)
          })
        if (reduced) {
          const a1 = await angle()
          await t.page.waitForTimeout(250)
          const a2 = await angle()
          report(K('M2'), a1 !== null && a1 !== a2, `angle ${a1 ?? 'no .spin'} -> ${a2} over 250ms`)
        } else {
          const c = await t.page.evaluate(() => {
            const spin = document.querySelector('.spin')
            const pay = document.querySelector('[data-act="pay"]')
            return spin && pay
              ? {
                  bg: getComputedStyle(pay).backgroundColor,
                  s: getComputedStyle(spin).borderTopColor,
                }
              : null
          })
          const r = c ? contrast(rgb(c.s), rgb(c.bg)) : 0
          report(
            K('M3'),
            r >= 3,
            c
              ? `${r.toFixed(2)}:1 (${c.s} on ${c.bg})`
              : 'no .spin on the waiting [data-act="pay"]',
          )
        }
        await t.close()
      }
    },
  },
  {
    keys: [K('M5')],
    async run(report) {
      const t = await open('overview', { options: desk(2), wait: 600 })
      const jump = await t.page.evaluate(async () => {
        const q = (v: string) =>
          document.querySelector<HTMLElement>(`[data-act="ov-view"][data-v="${v}"]`)
        const pill = document.querySelector('.seg i')
        const running = q('running')
        const months = q('months')
        if (!pill || !running || !months) {
          return null
        }
        const x = () => Math.round(new DOMMatrix(getComputedStyle(pill).transform).m41)
        running.click()
        await new Promise((resolve) => {
          setTimeout(resolve, 30)
        })
        await new Promise((resolve) => {
          requestAnimationFrame(resolve)
        })
        const before = x()
        months.click()
        return { after: x(), before }
      })
      report(
        K('M5'),
        jump !== null && Math.abs(jump.after - jump.before) <= 2,
        jump
          ? `x before 2nd click=${jump.before}px, right after=${jump.after}px`
          : 'no .seg i with [data-act="ov-view"][data-v=running|months]',
      )
      await t.close()
    },
  },
  {
    keys: [K('M6')],
    async run(report) {
      const t = await open('analytics', { options: desk(2), wait: 1200 })
      const target = t.page.locator('button.press').first()
      const b = await target.boundingBox()
      if (!b) {
        throw new Error('no button.press on Analytics')
      }
      await t.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
      await t.page.mouse.down()
      const anims = await target.evaluate((el) =>
        el
          .getAnimations()
          .map(
            (a) =>
              `${(a as CSSTransition).transitionProperty}@${String(a.effect?.getComputedTiming().duration)}`,
          ),
      )
      await t.page.mouse.move(0, 0)
      await t.page.mouse.up()
      report(
        K('M6'),
        anims.some((a) => a.startsWith('transform@')),
        `transitions on press: ${JSON.stringify(anims)}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('M8')],
    async run(report) {
      const over: string[] = []
      for (const route of [
        'give',
        'receipt',
        'overview',
        'gifts',
        'you',
        'signin',
        'code',
      ] as const) {
        const r = await open(route, { options: phone(2, { isMobile: false }), wait: 0 })
        for (const a of await running(r.page)) {
          if (a.dur + a.delay > 300 && !a.sheetOrRing) {
            over.push(`${route}:${a.name}@${a.dur}+${a.delay} .${a.cls.split(' ')[0]}`)
          }
        }
        await r.close()
      }
      report(K('M8'), over.length === 0, over.length > 0 ? over.join(', ') : 'none over 300ms')
    },
  },
]
