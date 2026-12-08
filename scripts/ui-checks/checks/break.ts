// break-ui: one check per finding, each against a worst-case data set (review/break/checks.mjs).
import { resetUser } from '../db.ts'
import type { CaseName } from '../fixture-data.ts'
import { giftWithoutMethod } from '../fixture-data.ts'
import type { Check } from '../lib.ts'
import { goto, open, tab } from '../lib.ts'
import type { RouteName } from '../routes.ts'

const K = (id: string) => `break/${id}`
const at = (width: number, height: number) => ({
  deviceScaleFactor: 2,
  reducedMotion: 'reduce' as const,
  viewport: { height, width },
})
const PHONE = at(390, 844)
const DESK = at(1280, 800)

const openAs = (as: CaseName, route: RouteName, options: typeof PHONE) =>
  open(route, { as, options, wait: 250 })

const pageWidth = async (as: CaseName, route: RouteName) => {
  const t = await openAs(as, route, PHONE)
  const width = await t.page.evaluate(() => document.documentElement.scrollWidth)
  await t.close()
  return width
}

export const checks: Check[] = [
  {
    keys: [K('B01')],
    async run(report) {
      const w = await pageWidth('nonlatin', 'code')
      report(K('B01'), w <= 390, `code page width at 390: scrollWidth ${w}`)
    },
  },
  {
    keys: [K('B02')],
    async run(report) {
      const t = await openAs('demo', 'amount', PHONE)
      await t.page.click('#amt')
      await t.page.keyboard.type('5000000.00')
      await t.page.waitForTimeout(200)
      const o = await t.page.evaluate(() => {
        const input = document.querySelector('#amt')
        return input ? input.scrollWidth - input.clientWidth : null
      })
      report(K('B02'), o !== null && o <= 0, `amount input hidden width ${o}px`)
      await t.close()
    },
  },
  {
    keys: [K('B03')],
    async run(report) {
      const t = await openAs('worst', 'gifts', DESK)
      const r = await t.page.evaluate(() => {
        const rows = [...document.querySelectorAll('#g-body .g-row')]
        const overlap = rows.filter((row) => {
          const ref = row.querySelector('.g-ref')
          const amt = row.querySelector('.g-amt')
          if (!ref || !amt) {
            return true
          }
          const range = document.createRange()
          range.selectNodeContents(ref)
          return range.getBoundingClientRect().right > amt.getBoundingClientRect().left
        }).length
        const wrapped = rows.filter(
          (row) => (row.querySelector('.g-amt')?.getBoundingClientRect().height ?? 99) > 24,
        ).length
        return { overlap, rows: rows.length, wrapped }
      })
      report(
        K('B03'),
        r.rows > 0 && r.overlap === 0 && r.wrapped === 0,
        `gifts ID overlap / wrapped amounts ${r.overlap} / ${r.wrapped} of ${r.rows} rows`,
      )
      await t.close()
    },
  },
  {
    keys: [K('B04')],
    async run(report) {
      const w = await pageWidth('nonlatin', 'you')
      report(K('B04'), w <= 390, `you page width at 390: scrollWidth ${w}`)
    },
  },
  {
    keys: [K('B05a')],
    async run(report) {
      const t = await openAs('nonlatin', 'review', PHONE)
      const o = await t.page.evaluate(() => {
        const sheet = document.querySelector('.sheet')
        return sheet ? sheet.scrollWidth - sheet.clientWidth : null
      })
      report(
        K('B05a'),
        o !== null && o <= 0,
        o === null ? 'no .sheet' : `review sheet sideways scroll ${o}px`,
      )
      await t.close()
    },
  },
  {
    keys: [K('B05b')],
    async run(report) {
      const w = await pageWidth('nonlatin', 'receipt')
      report(K('B05b'), w <= 390, `receipt page width at 390: scrollWidth ${w}`)
    },
  },
  {
    // Rewritten: the prototype read the gift from window.YEARS; React opens it by URL.
    keys: [K('B06')],
    async run(report) {
      const gift = giftWithoutMethod()
      const t = await tab({ as: 'worst', options: PHONE })
      await goto(t, `/transactions/${gift?.id}`, 250)
      const text = await t.page.evaluate(
        () => document.querySelector('.detail')?.textContent ?? null,
      )
      report(
        K('B06'),
        text !== null && !text.includes('undefined'),
        text === null
          ? 'no .detail in the gift sheet'
          : `detail shows "undefined": ${text.includes('undefined')}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('B07')],
    async run(report) {
      const t = await openAs('worst', 'give', PHONE)
      const r = await t.page.evaluate(() => {
        const grow = document.querySelector('.lr > .grow')
        const lbl = grow?.querySelector('.lbl')
        const bd = grow?.querySelector('.bd')
        if (!lbl || !bd) {
          return null
        }
        return {
          lbl: Math.round(lbl.getBoundingClientRect().height / 16),
          over: bd.scrollWidth - bd.clientWidth,
        }
      })
      report(
        K('B07'),
        r !== null && r.lbl === 1 && r.over <= 0,
        r
          ? `again label lines / fund overflow ${r.lbl} / ${r.over}px`
          : 'no .lr > .grow with .lbl and .bd',
      )
      await t.close()
    },
  },
  {
    keys: [K('B08')],
    async run(report) {
      const t = await openAs('worst', 'overview', PHONE)
      await t.page.click('#ov-year')
      await t.page.getByRole('option', { name: 'All years' }).click()
      await t.page.waitForTimeout(200)
      const r = await t.page.evaluate(() => {
        const totals = [...document.querySelectorAll('.yrs .row b')]
        return {
          n: totals.length,
          tall: totals.filter((b) => b.getBoundingClientRect().height > 24).length,
        }
      })
      report(K('B08'), r.n > 0 && r.tall === 0, `year totals on two lines ${r.tall} of ${r.n}`)
      await t.close()
    },
  },
  {
    keys: [K('B09')],
    async run(report) {
      const t = await openAs('worst', 'overview', DESK)
      const r = await t.page.evaluate(() => {
        const amts = [...document.querySelectorAll('.compact .g-amt')]
        return {
          amt: amts.filter(
            (a) => a.scrollWidth > a.clientWidth || a.getBoundingClientRect().height > 24,
          ).length,
          cut: [...document.querySelectorAll('.compact .g-what b')].filter(
            (b) => b.scrollWidth > b.clientWidth,
          ).length,
          n: amts.length,
        }
      })
      report(
        K('B09'),
        r.n > 0 && r.amt === 0 && r.cut === 0,
        `recent amounts broken / names cut ${r.amt} / ${r.cut} of ${r.n}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('B10')],
    async run(report) {
      const t = await openAs('worst', 'overview', PHONE)
      const r = await t.page.evaluate(() => {
        const names = [...document.querySelectorAll('.g-what b')]
        return {
          cut: names.filter(
            (b) => b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight + 1,
          ).length,
          n: names.length,
        }
      })
      report(K('B10'), r.n > 0 && r.cut === 0, `fund names cut at 390: ${r.cut} of ${r.n}`)
      await t.close()
    },
  },
  {
    keys: [K('B11')],
    async run(report) {
      const t = await openAs('worst', 'you', PHONE)
      const r = await t.page.evaluate(() => {
        const h = document.querySelector('.you-head h1')
        const e = document.querySelector('.you-head p')
        if (!h || !e) {
          return null
        }
        return {
          emailHidden: e.scrollWidth - e.clientWidth + (e.scrollHeight - e.clientHeight),
          lines: Math.round(h.getBoundingClientRect().height / 38),
        }
      })
      report(
        K('B11'),
        r !== null && r.lines >= 2 && r.emailHidden <= 0,
        r
          ? `you name lines / email hidden ${r.lines} / ${r.emailHidden}px`
          : 'no .you-head h1 and p',
      )
      await t.close()
    },
  },
  {
    keys: [K('B12')],
    async run(report) {
      const t = await openAs('worst', 'give', DESK)
      const h = await t.page.evaluate(() => {
        const me = document.querySelector('#side-me')
        return me ? Math.round(me.getBoundingClientRect().height) : null
      })
      report(
        K('B12'),
        h !== null && h <= 56,
        h === null ? 'no #side-me' : `sidebar identity height ${h}px (demo 56)`,
      )
      await t.close()
    },
  },
  {
    keys: [K('B13')],
    async run(report) {
      const t = await openAs('demo', 'you', PHONE)
      try {
        await t.page.fill('input[name="first"]', '🦊 Fox')
        await t.page.click('#name-save')
        await t.page.waitForTimeout(200)
        const text = await t.page.evaluate(
          () => document.querySelector('.you-head .ava')?.textContent ?? null,
        )
        const lone = text !== null && /[\uD800-\uDFFF]/u.test(text) && text.length === 1
        report(
          K('B13'),
          text !== null && !lone,
          `initial after saving "🦊 Fox": ${JSON.stringify(text)}`,
        )
      } finally {
        await t.close()
        await resetUser('demo')
      }
    },
  },
  {
    keys: [K('B14')],
    async run(report) {
      const t = await openAs('one', 'overview', PHONE)
      await t.page.click('[data-act="ov-print"]')
      await t.page.waitForTimeout(200)
      const text = await t.page.evaluate(
        () => document.querySelector('.sheet h3.lbl')?.textContent ?? null,
      )
      report(K('B14'), text !== null && !/^1 gifts$/iu.test(text), `one-gift count "${text}"`)
      await t.close()
    },
  },
  {
    keys: [K('B15')],
    async run(report) {
      const t = await openAs('worst', 'overview', PHONE)
      const xs = await t.page.evaluate(() => [
        ...new Set(
          [...document.querySelectorAll('.ov-grid .g-what .grow')].map((g) =>
            Math.round(g.getBoundingClientRect().left),
          ),
        ),
      ])
      report(K('B15'), xs.length === 1, `name start positions ${xs.join(', ') || 'none'}`)
      await t.close()
    },
  },
]
