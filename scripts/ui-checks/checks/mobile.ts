// mobile review: one check per finding at 390x844, DPR 3, touch (review/mobile/check.js).
import type { BrowserContextOptions } from 'playwright-core'

import type { Check, PageOptions } from '../lib.ts'
import { forcePseudo, open, phone } from '../lib.ts'
import type { RouteName } from '../routes.ts'

const K = (id: string) => `mobile/${id}`
const MOBILE = phone(3)

const fresh = (route: RouteName, extra: Partial<PageOptions> & { wait?: number } = {}) =>
  open(route, { options: MOBILE, ...extra })

export const checks: Check[] = [
  {
    keys: [K('MN-01')],
    async run(report) {
      const sizes: string[] = []
      let email = 'no Change email row (prototype-only, ARCH 6)'
      for (const route of ['signin', 'code', 'overview', 'gifts', 'you'] as const) {
        const t = await fresh(route)
        sizes.push(
          ...(await t.page.evaluate(
            (r) =>
              [
                ...document.querySelectorAll(
                  'input:not([type=radio], [aria-hidden=true]), select, textarea, .pick',
                ),
              ].map(
                (el) =>
                  `${r}:${el.id === '' ? (el.getAttribute('name') ?? el.getAttribute('type')) : el.id}=${getComputedStyle(el).fontSize}`,
              ),
            route,
          )),
        )
        if (route === 'you' && (await t.page.$('[data-act="email"]'))) {
          await t.page.tap('[data-act="email"]')
          await t.page.waitForTimeout(500)
          const sheet = await t.page.evaluate(() =>
            [...document.querySelectorAll('.sheet input')].map(
              (el) =>
                `you>change-email:${el.getAttribute('type')}=${getComputedStyle(el).fontSize}`,
            ),
          )
          sizes.push(...sheet)
          email = `email sheet ${sheet.length} fields`
        }
        await t.close()
      }
      const bad = sizes.filter((s) => Number.parseFloat(s.split('=')[1] ?? '0') < 16)
      report(
        K('MN-01'),
        sizes.length > 0 && bad.length === 0,
        `fields under 16px: ${bad.join(', ') || 'none'} (${sizes.length} fields; ${email})`,
      )
    },
  },
  {
    keys: [K('MN-06')],
    async run(report) {
      const out: string[] = []
      let stuck = false
      for (const [route, sel] of [
        ['give', '.fund[data-id="tithe"]'],
        ['gifts', '.g-row'],
      ] as const) {
        const t = await fresh(route)
        const read = () =>
          t.page.evaluate((s) => {
            const el = document.querySelector(s)
            if (!el) {
              throw new Error(`no ${s}`)
            }
            el.scrollIntoView({ block: 'center' })
            return getComputedStyle(el).backgroundColor
          }, sel)
        const rest = await read()
        await t.page.tap(sel)
        await t.page.waitForTimeout(500)
        await t.page.keyboard.press('Escape')
        await t.page.waitForTimeout(500)
        const after = await read()
        stuck ||= rest !== after
        out.push(`${sel} rest ${rest} after tap ${after}`)
        await t.close()
      }
      report(K('MN-06'), !stuck, out.join(' | '))
    },
  },
  {
    keys: [K('MN-04')],
    async run(report) {
      const targets: [RouteName, string][] = [
        ['give', '.fund'],
        ['give', '.lr'],
        ['gifts', '.g-row'],
        ['gifts', '.filter button:not([aria-pressed="true"])'],
        ['gifts', '.pick'],
        ['overview', '.eye'],
        ['overview', '.seg button:not([aria-pressed="true"])'],
        ['you', 'a.srow, button.srow'],
        ['amount', '.xbtn'],
        ['amount', '.quick button'],
        ['signin', '.btn.main'],
      ]
      const none: string[] = []
      const some: string[] = []
      for (const [route, sel] of targets) {
        const t = await fresh(route)
        const read = () =>
          t.page.evaluate((s) => {
            const el = document.querySelector(s)
            if (!el) {
              return null
            }
            const cs = getComputedStyle(el)
            return [cs.backgroundColor, cs.transform, cs.opacity, cs.color].join(' ')
          }, sel)
        const rest = await read()
        if (rest === null) {
          none.push(`${route} ${sel} (missing)`)
          await t.close()
          continue
        }
        await forcePseudo(t.cdp, sel, ['active'])
        await t.page.waitForTimeout(300)
        const held = await read()
        ;(rest === held ? none : some).push(`${route} ${sel}`)
        await t.close()
      }
      report(
        K('MN-04'),
        none.length === 0,
        `no press state: ${none.join('; ') || 'none'} || has one: ${some.join('; ')}`,
      )
    },
  },
  {
    keys: [K('MN-02')],
    async run(report) {
      const portrait = { bottom: 34, left: 0, right: 0, top: 59 }
      const rows = []
      for (const route of ['give', 'signin'] as const) {
        const t = await fresh(route, { insets: portrait })
        rows.push(
          await t.page.evaluate(() => {
            const q = (s: string) => {
              const el = document.querySelector(s) as HTMLElement | null
              return el && el.offsetParent !== null
                ? Math.round(el.getBoundingClientRect().top)
                : null
            }
            const tab = document.querySelector('.tabs a')
            return {
              ava: q('.top .ava'),
              close: q('.auth-bar .xbtn'),
              tabLabelBottom: tab ? Math.round(tab.getBoundingClientRect().bottom) : null,
              word: q('.top .word'),
            }
          }),
        )
        await t.close()
      }
      const landscape: BrowserContextOptions = { ...MOBILE, viewport: { height: 390, width: 844 } }
      const t = await open('gifts', {
        insets: { bottom: 21, left: 59, right: 59, top: 0 },
        options: landscape,
      })
      const land = await t.page.evaluate(() => {
        const r = (s: string) => document.querySelector(s)?.getBoundingClientRect() ?? null
        return {
          avaRight: Math.round(r('.top .ava')?.right ?? 9999),
          headLeft: Math.round(r('main .head')?.left ?? -1),
          w: innerWidth,
          wordLeft: Math.round(r('.top .word')?.left ?? -1),
        }
      })
      await t.close()
      const [give, signin] = rows
      const ok =
        (give?.word ?? 0) >= 59 &&
        (give?.ava ?? 0) >= 59 &&
        (signin?.close ?? 0) >= 59 &&
        land.headLeft >= 59 &&
        land.wordLeft >= 59 &&
        land.avaRight <= land.w - 59
      report(
        K('MN-02'),
        ok,
        `portrait give ${JSON.stringify(give)} signin ${JSON.stringify(signin)} landscape gifts ${JSON.stringify(land)} (insets t59 b34; l/r 59)`,
      )
    },
  },
  {
    keys: [K('MN-07')],
    async run(report) {
      const t = await fresh('give')
      const v = await t.page.evaluate(() =>
        ['.fund', '.lr', '.tabs a', '.top .word'].map((s) => {
          const el = document.querySelector(s)
          return `${s}=${el ? getComputedStyle(el).userSelect : 'missing'}`
        }),
      )
      report(
        K('MN-07'),
        v.every((x) => x.endsWith('none')),
        `user-select ${v.join(', ')}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('MN-05')],
    async run(report) {
      const t = await open('review', { options: phone(3, { reducedMotion: 'reduce' }), wait: 800 })
      await t.page.tap('[data-act="pay"]')
      const angles: string[] = []
      for (let index = 0; index < 4; index += 1) {
        await t.page.waitForTimeout(150)
        angles.push(
          await t.page.evaluate(() => {
            const s = document.querySelector('.spin')
            return s ? getComputedStyle(s).transform : 'gone'
          }),
        )
      }
      report(
        K('MN-05'),
        new Set(angles).size > 1,
        `spinner transform over 600ms: ${angles.join(' / ')}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('MN-03')],
    async run(report) {
      const t = await fresh('review')
      const v = await t.page.evaluate(() => {
        const sheet = document.querySelector('.sheet')
        return {
          body: getComputedStyle(document.body).overscrollBehaviorY,
          html: getComputedStyle(document.documentElement).overscrollBehaviorY,
          sheet: sheet ? getComputedStyle(sheet).overscrollBehaviorY : 'no .sheet',
        }
      })
      await t.close()
      // Information only: what a reload costs the amounts on Give.
      const g = await fresh('give')
      let totals = 'no .lr to fill the total'
      if (await g.page.$('.lr')) {
        await g.page.tap('.lr')
        await g.page.waitForTimeout(300)
        const before = await g.page.textContent('.totalbar .t').catch(() => null)
        await g.page.reload()
        await g.page.waitForTimeout(500)
        const after = await g.page.textContent('.totalbar .t').catch(() => null)
        totals = `total before reload ${before}, after ${after}`
      }
      await g.close()
      report(
        K('MN-03'),
        v.html === 'contain' && v.sheet === 'contain',
        `${JSON.stringify(v)}; ${totals}`,
      )
    },
  },
  {
    keys: [K('MN-10')],
    async run(report) {
      const out: string[] = []
      for (const [route, sel] of [
        ['amount', '#amt'],
        ['signin', 'input[type=email]'],
        // The code step may be one field or one input per digit; every one needs the hint.
        ['code', 'input#code, #code input'],
        ['you', 'input[name=first]'],
      ] as const) {
        const t = await fresh(route)
        const hints = await t.page.evaluate(
          (s) => [...document.querySelectorAll(s)].map((el) => el.getAttribute('enterkeyhint')),
          sel,
        )
        out.push(`${route} ${sel} enterkeyhint=${hints.length > 0 ? hints.join('|') : 'missing'}`)
        await t.close()
      }
      report(
        K('MN-10'),
        out.every((o) => !/null|missing/u.test(o)),
        out.join(', '),
      )
    },
  },
  {
    keys: [K('MN-09'), K('MN-12')],
    async run(report) {
      const t = await fresh('give')
      const v = await t.page.evaluate(() => {
        const ta = (s: string) => {
          const el = document.querySelector(s)
          return el ? getComputedStyle(el).touchAction : 'missing'
        }
        const root = getComputedStyle(document.documentElement)
        const prefixed = root.getPropertyValue('-webkit-text-size-adjust')
        const tsa = prefixed === '' ? root.getPropertyValue('text-size-adjust') : prefixed
        return { fund: ta('.fund'), tab: ta('.tabs a'), tsa }
      })
      report(
        K('MN-09'),
        v.fund === 'manipulation' && v.tab === 'manipulation',
        `touch-action fund ${v.fund}, tab ${v.tab}`,
      )
      report(K('MN-12'), v.tsa === '100%', `text-size-adjust ${v.tsa}`)
      await t.close()
    },
  },
  {
    keys: [K('MN-11')],
    async run(report) {
      const t = await fresh('overview')
      const v = await t.page.evaluate(() => {
        const bars = [...document.querySelectorAll('[data-act="ov-month"]')]
        const [first] = bars
        const lastBar = bars.at(-1)
        if (!first || !lastBar) {
          return null
        }
        first.scrollIntoView({ block: 'center' })
        const a = first.getBoundingClientRect()
        const z = lastBar.getBoundingClientRect()
        const y = a.top + a.height / 2
        let hits = 0
        let n = 0
        for (let x = Math.ceil(a.left); x < z.right; x += 1) {
          n += 1
          if (document.elementFromPoint(x, y)?.closest('[data-act="ov-month"]')) {
            hits += 1
          }
        }
        return { live: Math.round((hits / n) * 100), width: Math.round(a.width * 10) / 10 }
      })
      report(
        K('MN-11'),
        v !== null && v.live >= 99,
        v
          ? `bar width ${v.width}px, ${v.live}% of the row answers a tap`
          : 'no [data-act="ov-month"] bars',
      )
      await t.close()
    },
  },
  {
    // C2 to C4 read the served page, not the prototype's files.
    keys: [K('C1'), K('C2'), K('C3'), K('C4')],
    async run(report) {
      const t = await fresh('give')
      const v = await t.page.evaluate(() => {
        const css = [...document.styleSheets]
          .flatMap((sheet) => {
            try {
              return [...sheet.cssRules].map((rule) => rule.cssText)
            } catch {
              return []
            }
          })
          .join('\n')
        return {
          buttons: [...document.querySelectorAll('.btn')].map(
            (b) => getComputedStyle(b).transitionProperty,
          ),
          theme:
            document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
          vh: css.match(/\b\d+(?:vh|lvh)\b/gu) ?? [],
          viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '',
        }
      })
      report(
        K('C1'),
        v.buttons.length > 0 && v.buttons.every((p) => p.includes('transform')),
        `.btn transition-property: ${v.buttons.join(' | ') || 'no .btn'}`,
      )
      report(
        K('C2'),
        v.vh.length === 0,
        `vh/lvh in the page's CSS: ${[...new Set(v.vh)].join(',') || 'none'}`,
      )
      report(K('C3'), v.viewport.includes('viewport-fit=cover'), `viewport meta "${v.viewport}"`)
      report(K('C4'), v.theme !== null, `theme-color meta ${v.theme ?? 'missing'}`)
      await t.close()
    },
  },
]
