// review-animations (review/ranim/check.js). D1 to D3 audit the prototype's design-system page,
// which React does not build (ARCH section 6). D4 joins the React score, rewritten.
import { resetUser } from '../db.ts'
import type { Check } from '../lib.ts'
import { box, desk, drain, drainWhere, need, open, phone, sleep } from '../lib.ts'

const K = (id: string) => `ranim/${id}`
const PHONE = phone(2)
const REDUCE = phone(2, { reducedMotion: 'reduce' })

export const checks: Check[] = [
  {
    // Rewritten: the ring's animation is read from the recorder (a short fade may end before the
    // page hydrates), and the name is typed, since setting .value skips React's onChange.
    keys: [K('rv-V1')],
    async run(report) {
      const r = await open('receipt', { options: REDUCE, record: true, wait: 300 })
      const [ring] = await drainWhere(r.page, (m) => m.is.ring === true, { ring: '.ring' })
      await r.close()
      const y = await open('you', { options: REDUCE, record: true, wait: 300 })
      let badge = -1
      try {
        await y.page.click('#profile input')
        await y.page.keyboard.press('End')
        await y.page.keyboard.type('x')
        await drain(y.page)
        await y.page.click('[data-act="name-save"]')
        await sleep(1000)
        const [shown] = await drainWhere(y.page, (m) => m.in.badge === true, {
          badge: '.grp-top output',
        })
        badge = shown?.duration ?? -1
      } finally {
        await y.close()
        await resetUser('demo')
      }
      const ok = ring !== undefined && ring.duration >= 100 && !ring.moves && badge >= 100
      report(
        K('rv-V1'),
        ok,
        `reduce: ring ${ring ? `${ring.duration}ms${ring.moves ? ' with movement' : ''}` : 'no animation on .ring'}, Saved badge ${badge}ms (want >=100ms, opacity only)`,
      )
    },
  },
  {
    keys: [K('rv-V2')],
    async run(report) {
      const t = await open('overview', { options: PHONE, wait: 400 })
      const bars = await t.page.$$('.ov-bars button:not(:disabled)')
      const [b0, , b2] = await Promise.all(bars.slice(0, 3).map((b) => b.boundingBox()))
      if (bars.length < 3 || !b0 || !b2) {
        report(K('rv-V2'), false, `fewer than 3 month bars (${bars.length})`)
        await t.close()
        return
      }
      const y = b0.y + b0.height / 2
      await t.page.mouse.move(b0.x + b0.width / 2, y)
      await t.page.mouse.down()
      await t.page.mouse.move(b0.x + b0.width / 2 + 15, y, { steps: 3 })
      await t.page.mouse.move(b2.x + b2.width / 2, y, { steps: 5 })
      await t.page.waitForTimeout(16)
      const fading = await t.page.evaluate(
        () =>
          [...document.querySelectorAll('.ov-bars button')]
            .flatMap((x) => x.getAnimations())
            .filter((a) => Number(a.effect?.getComputedTiming().duration ?? 0) > 1).length,
      )
      await t.page.mouse.up()
      report(K('rv-V2'), fading === 0, `${fading} month-bar transitions running mid-scrub (want 0)`)
      await t.close()
    },
  },
  {
    keys: [K('rv-V3')],
    async run(report) {
      const t = await open('give', { options: PHONE, wait: 400 })
      const tab = await box(t.page, '.tabs a[aria-current="page"]')
      await t.page.mouse.move(tab.x + tab.w / 2, tab.y + tab.h / 2)
      await t.page.mouse.down()
      await t.page.waitForTimeout(200)
      const d = await t.page.evaluate(() => {
        const s = document.querySelector('.tabs a[aria-current="page"] svg')
        if (!s) {
          return null
        }
        const m = new DOMMatrix(getComputedStyle(s).transform)
        return Math.round(s.getBoundingClientRect().width * (1 - m.a) * 100) / 100
      })
      await t.page.mouse.move(1, 1)
      await t.page.mouse.up()
      report(
        K('rv-V3'),
        d !== null && (d === 0 || d >= 1),
        d === null
          ? 'no svg in the current tab'
          : `held tab icon shrinks ${d}px (want 0, or at least 1px if it is meant to be seen)`,
      )
      await t.close()
    },
  },
  {
    // The dim reads the backdrop's opacity times its ::before's, which covers the prototype's
    // ::before layer and a React backdrop that fades itself.
    keys: [K('rv-V4')],
    async run(report) {
      const t = await open('review', { options: PHONE, wait: 700 })
      await t.cdp.send('Performance.enable')
      const grab = await box(t.page, '#layer .sheet .grab')
      const metrics = async () => {
        const { metrics: list } = await t.cdp.send('Performance.getMetrics')
        return Object.fromEntries(list.map((x) => [x.name, x.value]))
      }
      await t.page.mouse.move(grab.x + 10, grab.y + 2)
      await t.page.mouse.down()
      await t.page.mouse.move(grab.x + 10, grab.y + 20, { steps: 3 })
      const a = await metrics()
      const n = 30
      for (let index = 0; index < n; index += 1) {
        await t.page.mouse.move(grab.x + 10, grab.y + 20 + index * 3)
        await t.page.evaluate(
          () =>
            new Promise((resolve) => {
              requestAnimationFrame(resolve)
            }),
        )
      }
      const z = await metrics()
      const s = await t.page.evaluate(() => {
        const scrim = document.querySelector('#layer .scrim')
        return {
          dim: scrim
            ? Number(getComputedStyle(scrim).opacity) *
              Number(getComputedStyle(scrim, '::before').opacity)
            : -1,
          leak: getComputedStyle(document.querySelector('#layer .sheet .grab') ?? document.body)
            .getPropertyValue('--dim')
            .trim(),
        }
      })
      await t.page.mouse.up()
      const per = ((z.RecalcStyleCount ?? 0) - (a.RecalcStyleCount ?? 0)) / n
      report(
        K('rv-V4'),
        s.leak === '' && per <= 1.05 && s.dim > 0 && s.dim < 1,
        `--dim inside the sheet "${s.leak}" (want none), ${per.toFixed(2)} style recalcs per drag frame (want 1), dim ${s.dim.toFixed(2)} mid-drag`,
      )
      await t.close()
    },
  },
  {
    // Rewritten: the prototype passed unless its design-system page claimed one curve while
    // Analytics pressed on another. With no such page, ARCH section 6 decides the press: transform
    // on --ease-out, so Analytics' press must run on the house curve.
    keys: [K('rv-D4')],
    async run(report) {
      const t = await open('analytics', { options: desk(1), wait: 800 })
      await need(t.page, '#main')
      const fn = await t.page.evaluate(() => {
        const p = document.querySelector('#main .press')
        return p ? getComputedStyle(p).transitionTimingFunction : 'none'
      })
      report(
        K('rv-D4'),
        fn.includes('0.22, 1, 0.36, 1'),
        `Analytics press curve ${fn === 'none' ? 'none (no #main .press)' : fn}`,
      )
      await t.close()
    },
  },
]
