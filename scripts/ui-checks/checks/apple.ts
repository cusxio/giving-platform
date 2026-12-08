// apple-design review (review/apple/check.js). A7 is left out as in score.sh; A12 reads the
// prototype's design-system page, which React does not build (ARCH section 6).
import type { Page } from 'playwright-core'

import type { Check } from '../lib.ts'
import { contrast, desk, go, open, phone, sleep, tab, touch } from '../lib.ts'
import type { RouteName } from '../routes.ts'
import { HREF, linkTo } from '../routes.ts'

const K = (id: string) => `apple/${id}`
const PHONE = phone(2)
const DESK = desk(2)

const sheetTop = (page: Page) =>
  page.evaluate(() => {
    const s = document.querySelector('#layer .sheet')
    return s ? Math.round(s.getBoundingClientRect().top) : null
  })

// The controls the probe found with nothing changing while held.
const A1: [RouteName, string, 'desk' | 'phone'][] = [
  ['give', '.top > a.ava', 'phone'],
  ['give', '.top > a.word', 'phone'],
  ['review', '.pay label', 'phone'],
  ['overview', '.sec > a.linkish', 'phone'],
  ['overview', '.ov-print button.linkish', 'phone'],
  ['you', '.srow > button.linkish', 'phone'],
  ['signin', '.auth-alt a.linkish', 'phone'],
  ['signin', '.auth-foot a', 'phone'],
  ['code', '.sub a.linkish', 'phone'],
  ['signin', '.auth-bar a.word', 'phone'],
  ['give', '#side-nav a:not([aria-current])', 'desk'],
  ['give', '.side a.me', 'desk'],
  ['give', '.side a.word', 'desk'],
]
const snap = (sel: string) => {
  const el = document.querySelector(sel)
  if (!el) {
    return ''
  }
  return [el, ...el.querySelectorAll('*')]
    .slice(0, 12)
    .map((e) => {
      const c = getComputedStyle(e)
      return [c.transform, c.backgroundColor, c.color, c.boxShadow, c.opacity, c.scale].join('|')
    })
    .join('#')
}

export const checks: Check[] = [
  {
    keys: [K('A1')],
    async run(report) {
      const dead: string[] = []
      for (const [route, sel, view] of A1) {
        const t = await open(route, { options: view === 'phone' ? PHONE : DESK, wait: 900 })
        const loc = t.page.locator(sel).last()
        if ((await loc.count()) === 0) {
          dead.push(`${view}:${sel} (missing)`)
          await t.close()
          continue
        }
        await loc.scrollIntoViewIfNeeded()
        await loc.evaluate((el) => {
          el.dataset.chk = '1'
        })
        const b = await loc.boundingBox()
        if (b) {
          await t.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
        }
        await sleep(260)
        const rest = await t.page.evaluate(snap, '[data-chk]')
        await t.page.mouse.down()
        await sleep(200)
        const held = await t.page.evaluate(snap, '[data-chk]')
        await t.page.mouse.move(1, 1)
        await t.page.mouse.up()
        if (rest === held) {
          dead.push(`${view}:${sel}`)
        }
        await t.close()
      }
      report(
        K('A1'),
        dead.length === 0,
        `controls with no press state: ${dead.length} of ${A1.length}${dead.length > 0 ? ` (${dead.join(', ')})` : ''}`,
      )
    },
  },
  {
    // Rewritten: setting the field's value skips React's onChange, so the digits are typed, and the
    // time runs from the sixth key to "Signing in".
    keys: [K('A2')],
    async run(report) {
      const t = await open('code', { options: PHONE })
      const field = t.page.locator('input#code, #code input').first()
      if ((await field.count()) === 0) {
        throw new Error('no code field (input#code or #code input)')
      }
      await field.focus()
      await t.page.evaluate(() => {
        const w = globalThis as unknown as { chkSigning: Promise<number> }
        let keys = 0
        let sixth = 0
        addEventListener(
          'keydown',
          (event) => {
            if (/^\d$/u.test(event.key)) {
              keys += 1
              if (keys === 6) {
                sixth = performance.now()
              }
            }
          },
          true,
        )
        w.chkSigning = new Promise((resolve) => {
          const poll = () => {
            const btn = document.querySelector('#code-go')
            if (sixth > 0 && btn && /Signing/u.test(btn.textContent ?? '')) {
              resolve(Math.round(performance.now() - sixth))
            } else if (sixth > 0 && performance.now() - sixth > 2000) {
              resolve(9999)
            } else {
              requestAnimationFrame(poll)
            }
          }
          poll()
        })
      })
      await t.page.keyboard.type('123456')
      const ms = await t.page.evaluate(
        () => (globalThis as unknown as { chkSigning: Promise<number> }).chkSigning,
      )
      report(K('A2'), ms <= 50, `sixth code digit to "Signing in" ${ms}ms (target <= 50)`)
      await t.close()
    },
  },
  {
    keys: [K('A3')],
    async run(report) {
      const r: Record<string, { live: number[]; next: number[] }> = {}
      for (const view of ['phone', 'desk'] as const) {
        const t = await open('give', { options: view === 'phone' ? PHONE : DESK })
        await t.page.evaluate(() =>
          document.querySelector<HTMLElement>('.fund[data-id="tithe"]')?.click(),
        )
        await sleep(800)
        await t.page.evaluate(() => document.querySelector<HTMLElement>('#layer .xbtn')?.click())
        await sleep(40)
        r[view] = await t.page.evaluate(
          () =>
            new Promise<{ live: number[]; next: number[] }>((resolve, reject) => {
              const read = () => {
                const s = document.querySelector('#layer .sheet')
                if (!s) {
                  reject(new Error('no #layer .sheet while it closes'))
                  return [0, 0]
                }
                return [s.getBoundingClientRect().top, Number(getComputedStyle(s).opacity)]
              }
              const round = (v: number[]) => v.map((x) => Math.round(x * 100) / 100)
              const live = read()
              document.querySelector<HTMLElement>('.fund[data-id="tithe"]')?.click()
              requestAnimationFrame(() => {
                resolve({ live: round(live), next: round(read()) })
              })
            }),
        )
        await t.close()
      }
      const ph = r.phone ?? { live: [0, 0], next: [0, 0] }
      const dk = r.desk ?? { live: [0, 0], next: [0, 0] }
      const dy = Math.abs((ph.next[0] ?? 0) - (ph.live[0] ?? 0))
      const dop = Math.abs((dk.next[1] ?? 0) - (dk.live[1] ?? 0))
      report(
        K('A3'),
        dy <= 24 && dop <= 0.2,
        `phone: closing sheet at top ${ph.live[0]}, next frame ${ph.next[0]} (${Math.round(dy)}px jump, target <= 24); desk opacity ${dk.live[1]} -> ${dk.next[1]}`,
      )
    },
  },
  {
    // Rewritten: the prototype marked a drag with .scrim.dragging; Base UI Drawer marks its popup
    // [data-swiping]. Either counts.
    keys: [K('A4')],
    async run(report) {
      const t = await open('give', { options: PHONE })
      await t.page.locator('.fund[data-id="tithe"]').tap()
      await t.page.evaluate(() => {
        const w = globalThis as unknown as { chkRec: [null | number, boolean][] }
        w.chkRec = []
        const f = () => {
          const s = document.querySelector('#layer .sheet')
          w.chkRec.push([
            s ? s.getBoundingClientRect().top : null,
            document.querySelector('#layer .scrim.dragging, #layer .sheet[data-swiping]') !== null,
          ])
          if (w.chkRec.length < 300) {
            requestAnimationFrame(f)
          }
        }
        requestAnimationFrame(f)
      })
      await sleep(60)
      const t0 = await sheetTop(t.page)
      if (t0 === null) {
        throw new Error('no #layer .sheet after tapping the tithe row')
      }
      await touch(t.cdp, 'touchStart', 195, t0 + 24)
      for (let index = 1; index <= 4; index += 1) {
        await touch(t.cdp, 'touchMove', 195, t0 + 24 + index * 4)
        await sleep(20)
      }
      await sleep(60)
      const j = await t.page.evaluate(() => {
        const rec = (globalThis as unknown as { chkRec: [null | number, boolean][] }).chkRec
        const i = rec.findIndex((x) => x[1])
        const before = rec[i - 1]
        const after = rec[i]
        return i < 1 || !before || !after
          ? null
          : { landed: Math.round(after[0] ?? 0), live: Math.round(before[0] ?? 0) }
      })
      await touch(t.cdp, 'touchEnd')
      await sleep(800)
      const settled = await sheetTop(t.page)
      const jump = j ? j.landed - j.live : null
      report(
        K('A4'),
        j !== null && jump !== null && Math.abs(jump) <= 12 && settled !== null,
        j
          ? `rising sheet grabbed at top ${j.live}, first dragged frame ${j.landed} (${jump}px, target within 12); after release top ${settled}`
          : 'drag never started (no .scrim.dragging or .sheet[data-swiping])',
      )
      await t.close()
    },
  },
  {
    keys: [K('A5')],
    async run(report) {
      const t = await tab({ fontSize: 24, options: PHONE })
      const over: string[] = []
      let fs = 0
      for (const route of [
        'give',
        'review',
        'receipt',
        'overview',
        'gifts',
        'gift',
        'you',
        'signin',
      ] as const) {
        await go(t, route, 600)
        if (route === 'give') {
          fs = await t.page.evaluate(() => {
            const sub = document.querySelector('.head .sub')
            return sub ? Number.parseFloat(getComputedStyle(sub).fontSize) : 0
          })
        }
        const w = await t.page.evaluate(() =>
          Math.max(
            document.documentElement.scrollWidth,
            ...[...document.querySelectorAll('#layer .sheet')].map(
              (s) => s.scrollWidth + (innerWidth - s.clientWidth),
            ),
          ),
        )
        if (w > 391) {
          over.push(`${route} ${w}`)
        }
      }
      report(
        K('A5'),
        fs >= 22 && over.length === 0,
        `browser text 24px (default 16): body copy ${fs || 'no .head .sub'}px (target >= 22); sideways overflow at 390: ${over.join(', ') || 'none'}`,
      )
      await t.close()
    },
  },
  {
    // Rewritten: hash -> pathname; #layer and #shell keep their ids (ARCH section 2).
    keys: [K('A6')],
    async run(report) {
      const t = await open('gifts', { options: PHONE })
      await t.page.evaluate(() => {
        const row = document.querySelector<HTMLElement>('.g-row.went')
        if (!row) {
          throw new Error('no .g-row.went')
        }
        row.click()
      })
      await sleep(800)
      const frames = await t.page.evaluate(
        () =>
          new Promise<number[]>((resolve) => {
            const n: number[] = []
            const again = document.querySelector<HTMLElement>('#layer [data-act="again"]')
            if (!again) {
              resolve([])
              return
            }
            again.click()
            const f = () => {
              const s = document.querySelector('#layer .sheet')
              n.push(s && s.getBoundingClientRect().top < innerHeight - 1 ? 1 : 0)
              if (n.length < 40) {
                requestAnimationFrame(f)
              } else {
                resolve(n)
              }
            }
            requestAnimationFrame(f)
          }),
      )
      await sleep(700)
      const end = await t.page.evaluate(() => ({
        amounts: document.querySelectorAll('.fund .amt').length,
        inert: document.querySelector<HTMLElement>('#shell')?.inert ?? null,
        layer: document.querySelector('#layer')?.children.length ?? null,
        path: location.pathname,
      }))
      const shown = frames.reduce((a, c) => a + c, 0)
      report(
        K('A6'),
        shown >= 8 &&
          end.path === HREF.give &&
          end.amounts > 0 &&
          end.layer === 0 &&
          end.inert === false,
        `frames the gift sheet stays on screen after the press: ${frames.length > 0 ? shown : 'no #layer [data-act="again"]'} (target >= 8); then ${end.path} with ${end.amounts} amounts, #layer children ${end.layer}, #shell inert ${end.inert}`,
      )
      await t.close()
    },
  },
  {
    // Rewritten: hash -> pathname; the tab bar links by URL.
    keys: [K('A8')],
    async run(report) {
      const t = await open('analytics', { options: PHONE, wait: 1200 })
      const lit = await t.page.evaluate(() =>
        [...document.querySelectorAll('.tabs a')]
          .filter((a) => getComputedStyle(a).color === getComputedStyle(document.body).color)
          .map((a) => a.textContent?.trim() ?? ''),
      )
      await t.page.locator(linkTo('.tabs', 'you')).tap()
      await sleep(500)
      const path = await t.page.evaluate(() => location.pathname)
      report(
        K('A8'),
        lit.length === 1 && lit[0] === 'You' && path === HREF.you,
        `tabs lit on Analytics: ${lit.join(',') || 'none'}; You tab goes to ${path}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('A9')],
    async run(report) {
      const t = await open('give', {
        media: [{ name: 'prefers-contrast', value: 'more' }],
        options: PHONE,
      })
      const v = await t.page.evaluate(() => {
        const card = document.querySelector('.card')
        return {
          edge: card
            ? (/rgba?\((?<color>[^)]+)\)/u.exec(getComputedStyle(card).boxShadow)?.groups?.color ??
              null)
            : null,
          faint: getComputedStyle(document.documentElement).getPropertyValue('--faint').trim(),
        }
      })
      await t.close()
      if (v.edge === null) {
        report(K('A9'), false, 'no .card with a box-shadow edge')
        return
      }
      const parts = v.edge.split(',').map(Number)
      const alpha = parts[3] ?? 1
      const edge = parts.slice(0, 3).map((x) => x * alpha)
      const hex = v.faint.replace('#', '')
      const faint = [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
      const re = contrast(edge, [0, 0, 0])
      const rf = /^[\da-f]{6}$/iu.test(hex) ? contrast(faint, [0, 0, 0]) : 0
      report(
        K('A9'),
        re >= 3 && rf >= 4.5,
        `prefers-contrast more: card edge ${re.toFixed(2)}:1 on the page (target 3), --faint "${v.faint}" ${rf.toFixed(2)}:1 (target 4.5)`,
      )
    },
  },
  {
    keys: [K('A10')],
    async run(report) {
      const t = await tab({
        media: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
        options: PHONE,
      })
      const read = (sel: string) =>
        t.page.evaluate((s) => {
          const el = document.querySelector(s)
          if (!el) {
            return null
          }
          const c = getComputedStyle(el)
          return [c.backdropFilter, c.backgroundColor]
        }, sel)
      await go(t, 'give')
      const tabs = await read('.tabs')
      await go(t, 'signin')
      const x = await read('.xbtn.glass')
      const solid = (p: null | string[]) =>
        p !== null && p[0] === 'none' && !/rgba\(.*,\s*0?\.\d+\)$/u.test(p[1] ?? '')
      report(
        K('A10'),
        solid(tabs) && solid(x),
        `prefers-reduced-transparency: tab bar ${tabs?.join(' ') ?? 'missing'}; sign-in close ${x?.join(' ') ?? 'no .xbtn.glass'}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('A11')],
    async run(report) {
      const t = await open('review', { options: PHONE, wait: 900 })
      const lh = await t.page.evaluate(() =>
        [...document.querySelectorAll('.pay small')].map(
          (s) =>
            `${Number.parseFloat(getComputedStyle(s).fontSize)}/${Number.parseFloat(getComputedStyle(s).lineHeight)}`,
        ),
      )
      report(
        K('A11'),
        lh.length > 0 &&
          lh.every((x) => {
            const [f = 1, l = 99] = x.split('/').map(Number)
            return l / f <= 1.45
          }),
        `Pay with notes size/leading: ${lh.join(', ') || 'no .pay small'} (target leading <= 1.45 x size)`,
      )
      await t.close()
    },
  },
]
