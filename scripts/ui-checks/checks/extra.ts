// The gesture and design reviews' probes as PASS or FAIL, plus the regression gate (review/climb/extra.js).
import type { Check, PageOptions, Tab } from '../lib.ts'
import {
  box,
  desk as deskSize,
  drag,
  go,
  hasSheet,
  open,
  phone as phoneSize,
  rect,
  sleep,
  touch,
} from '../lib.ts'
import type { RouteName } from '../routes.ts'
import { ROUTE_NAMES, linkTo } from '../routes.ts'

const K = (id: string) => `extra/${id}`
const phone = (route: RouteName, extra: Partial<PageOptions> & { wait?: number } = {}) =>
  open(route, { options: phoneSize(3), ...extra })
const desk = (route: RouteName, extra: Partial<PageOptions> & { wait?: number } = {}) =>
  open(route, { options: deskSize(), ...extra })
const at = (onPhone: boolean, route: RouteName) => (onPhone ? phone(route) : desk(route))
const focusIs = (t: Tab, sel: string) =>
  t.page.evaluate((s) => document.activeElement?.matches(s) ?? false, sel)

/** G1 on one sheet route: a long drag closes the sheet, a short one springs back. */
const g1 = (route: 'amount' | 'gift' | 'review'): Check => ({
  keys: [K(`G1-${route}`)],
  async run(report) {
    const t = await phone(route)
    const s0 = await box(t.page, '.sheet')
    const g = await box(t.page, '.grab')
    const from = { x: g.x + g.w / 2, y: g.y + 6 }
    let mid = 0
    await drag(t.cdp, from, { x: from.x, y: from.y + s0.h * 0.6 }, 16, 480, async (step) => {
      if (step === 6) {
        const now = await rect(t.page, '.sheet')
        mid = (now?.y ?? s0.y) - s0.y
      }
    })
    await touch(t.cdp, 'touchEnd')
    await sleep(700)
    const closed = !(await hasSheet(t.page))
    await go(t, route)
    const s1 = await box(t.page, '.sheet')
    await drag(t.cdp, from, { x: from.x, y: from.y + 40 }, 8, 400)
    await touch(t.cdp, 'touchEnd')
    await sleep(700)
    const back = await rect(t.page, '.sheet')
    report(
      K(`G1-${route}`),
      mid > s0.h * 0.15 && closed && back !== null && Math.abs(back.y - s1.y) < 2,
      `moved ${Math.round(mid)}px mid-drag, closed=${closed}, after short drag y ${back ? Math.round(back.y - s1.y) : 'gone'}`,
    )
    await t.close()
  },
})

export const checks: Check[] = [
  // One check per route, so a route without a sheet fails only its own row.
  g1('review'),
  g1('gift'),
  g1('amount'),
  {
    // Rewritten: the prototype read location.hash; React lands on the receipt's pathname.
    keys: [K('G2')],
    async run(report) {
      const t = await phone('review')
      await t.page.click('[data-act="pay"]')
      await sleep(200)
      await t.page.keyboard.press('Escape')
      await t.page.mouse.click(195, 20)
      const g = await rect(t.page, '.grab')
      if (g) {
        await drag(t.cdp, { x: g.x + 18, y: g.y + 6 }, { x: g.x + 18, y: g.y + 306 }, 10, 200)
        await touch(t.cdp, 'touchEnd')
      }
      await sleep(400)
      const stillOpen = await hasSheet(t.page)
      const xDisabled = await t.page.evaluate(
        () => document.querySelector<HTMLButtonElement>('.sheet .xbtn')?.disabled ?? false,
      )
      await sleep(900)
      const path = await t.page.evaluate(() => location.pathname)
      report(
        K('G2'),
        stillOpen && xDisabled && path.startsWith('/transaction/receipt/'),
        `open at 800ms=${stillOpen}, close disabled=${xDisabled}, then at ${path}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('G3-give'), K('G3-gifts')],
    async run(report) {
      for (const route of ['give', 'gifts'] as const) {
        const t = await phone(route)
        const r = await box(t.page, route === 'give' ? '.fund' : '.g-row')
        const p = { x: r.x + r.w / 2, y: r.y + r.h / 2 }
        await touch(t.cdp, 'touchStart', p.x, p.y)
        await touch(t.cdp, 'touchEnd')
        await sleep(120)
        await touch(t.cdp, 'touchStart', p.x, p.y)
        await touch(t.cdp, 'touchEnd')
        await sleep(600)
        const isOpen = await hasSheet(t.page)
        report(K(`G3-${route}`), isOpen, `open=${isOpen}`)
        await t.close()
      }
    },
  },
  {
    keys: [K('G4-phone'), K('G4-desk')],
    async run(report) {
      for (const [kind, max] of [
        ['phone', 650],
        ['desk', 300],
      ] as const) {
        const t = await at(kind === 'phone', 'give')
        await t.page.click('.fund')
        await sleep(700)
        await t.page.click('.sheet .xbtn')
        await sleep(60)
        const during = await t.page.evaluate(() => ({
          moving: document.getAnimations().filter((a) => a.playState === 'running').length,
          there: document.querySelector('#layer .sheet') !== null,
        }))
        await sleep(max)
        const gone = !(await hasSheet(t.page))
        const focus = await focusIs(t, '.fund')
        report(
          K(`G4-${kind}`),
          during.there && during.moving > 0 && gone && focus,
          `at 60ms there=${during.there} running=${during.moving}, gone by ${60 + max}ms=${gone}, focus on row=${focus}`,
        )
        await t.close()
      }
    },
  },
  {
    keys: [K('G5')],
    async run(report) {
      const t = await desk('gift')
      const m = await box(t.page, '.sheet .mono')
      const s = await box(t.page, '.sheet')
      await t.page.mouse.move(m.x + 4, m.y + m.h / 2)
      await t.page.mouse.down()
      await t.page.mouse.move(s.x + s.w + 60, m.y + m.h / 2, { steps: 6 })
      await t.page.mouse.up()
      await sleep(300)
      const isOpen = await hasSheet(t.page)
      report(K('G5'), isOpen, `open=${isOpen}`)
      await t.close()
    },
  },
  {
    keys: [K('G6-phone'), K('G6-desk')],
    async run(report) {
      for (const kind of ['phone', 'desk'] as const) {
        const t = await at(kind === 'phone', 'review')
        if ((await t.page.$('.sheet')) === null) {
          report(K(`G6-${kind}`), false, 'no .sheet on review')
          await t.close()
          continue
        }
        const trail: boolean[] = []
        for (let index = 0; index < 10; index += 1) {
          await t.page.keyboard.press('Tab')
          trail.push(
            await t.page.evaluate(
              () => (document.activeElement?.closest('.sheet') ?? null) !== null,
            ),
          )
        }
        report(
          K(`G6-${kind}`),
          trail.every(Boolean),
          `focus after each of 10 Tabs, in or OUT of .sheet: ${trail.map((x) => (x ? 'in' : 'OUT')).join(' ')}`,
        )
        await t.close()
      }
    },
  },
  {
    // The dim is the backdrop's opacity times its ::before's: the prototype drew it on ::before,
    // a React backdrop draws it on itself (::before then reads 1). Same reading, either build.
    keys: [K('G7')],
    async run(report) {
      const t = await phone('give')
      await t.page.click('.fund')
      const t0 = Date.now()
      const v: { scrim: number; travel: number }[] = []
      for (const when of [60, 160, 260]) {
        await sleep(Math.max(0, when - (Date.now() - t0)))
        v.push(
          await t.page.evaluate(() => {
            const s = document.querySelector<HTMLElement>('.sheet')
            const c = document.querySelector('.scrim')
            if (!s || !c) {
              throw new Error('no .sheet and .scrim')
            }
            const ty = new DOMMatrix(getComputedStyle(s).transform).m42
            return {
              scrim:
                Number(getComputedStyle(c).opacity) *
                Number(getComputedStyle(c, '::before').opacity),
              travel: 1 - ty / s.offsetHeight,
            }
          }),
        )
      }
      const worst = Math.max(...v.map((x) => Math.abs(x.travel - x.scrim)))
      report(
        K('G7'),
        worst <= 0.1,
        v
          .map((x) => `sheet ${Math.round(x.travel * 100)}% / scrim ${Math.round(x.scrim * 100)}%`)
          .join(', '),
      )
      await t.close()
    },
  },
  {
    keys: [K('G8a'), K('G8b')],
    async run(report) {
      const t = await phone('overview')
      const r = await box(t.page, '.ov-bars')
      const y0 = await t.page.evaluate(() => scrollY)
      const seen = new Set<string>()
      await drag(
        t.cdp,
        { x: r.x + 8, y: r.y + r.h / 2 },
        { x: r.x + r.w - 8, y: r.y + r.h / 2 },
        16,
        640,
        async () => {
          const p = await t.page.evaluate(
            () =>
              document.querySelector<HTMLElement>('.ov-bars [aria-pressed="true"]')?.dataset.v ??
              null,
          )
          if (p !== null) {
            seen.add(p)
          }
        },
      )
      await touch(t.cdp, 'touchEnd')
      const dy = (await t.page.evaluate(() => scrollY)) - y0
      report(K('G8a'), seen.size >= 8 && dy === 0, `${seen.size} months read, scroll moved ${dy}px`)
      await t.page.click('[data-act="ov-view"][data-v="running"]')
      await sleep(300)
      const c = await box(t.page, '.ov-chart')
      await drag(
        t.cdp,
        { x: c.x + c.w * 0.3, y: c.y + c.h / 2 },
        { x: c.x + c.w * 0.5, y: c.y + c.h / 2 },
        6,
        240,
      )
      const tip = await t.page.evaluate(() => {
        const el = document.querySelector<HTMLElement>('.ov-tip')
        return el !== null && el.hidden === false && getComputedStyle(el).display !== 'none'
          ? (el.textContent ?? '').replaceAll(/\s+/gu, ' ')
          : null
      })
      await touch(t.cdp, 'touchEnd')
      report(K('G8b'), tip !== null && tip.includes('RM'), String(tip))
      await t.close()
    },
  },
  {
    keys: [K('G9')],
    async run(report) {
      const t = await phone('gifts')
      await t.page.evaluate(() => {
        const filter = document.querySelector('.filter')
        if (!filter) {
          throw new Error('no .filter')
        }
        filter.scrollLeft = 136
      })
      await sleep(100)
      await t.page.click('[data-act="filter"][data-v="future"]')
      await sleep(200)
      const v = await t.page.evaluate(() => {
        const f = document.querySelector('.filter')
        const p = f?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect()
        return {
          left: f?.scrollLeft ?? 0,
          visible: p !== undefined && p.left >= 0 && p.right <= innerWidth,
        }
      })
      report(K('G9'), v.left > 0 && v.visible, `scrollLeft ${v.left}, Future visible=${v.visible}`)
      await t.close()
    },
  },
  {
    keys: [K('G10')],
    async run(report) {
      const t = await phone('gifts')
      // A held touch through CDP never sets :active in headless Chrome, so the press is held with the mouse.
      const current = '.tabs a[aria-current="page"]'
      const r = await box(t.page, current)
      await t.page.mouse.move(r.x + r.w / 2, r.y + r.h / 2)
      await t.page.mouse.down()
      await sleep(150)
      const held = await t.page.evaluate((sel) => {
        const a = document.querySelector(sel)
        const svg = a?.querySelector('svg')
        return {
          o: a ? Number(getComputedStyle(a).opacity) : 1,
          t: svg ? getComputedStyle(svg).transform : 'no svg',
        }
      }, current)
      await t.page.mouse.move(r.x + r.w / 2, r.y - 200)
      await t.page.mouse.up()
      await sleep(200)
      await t.page.evaluate(() => {
        scrollTo(0, 1400)
      })
      await sleep(100)
      const before = await t.page.evaluate(() => scrollY)
      await t.page.tap(current)
      await sleep(700)
      const after = await t.page.evaluate(() => scrollY)
      report(
        K('G10'),
        ((held.t !== 'none' && held.t !== 'no svg') || held.o < 1) && before > 0 && after === 0,
        `held transform ${held.t}, opacity ${held.o}, scrollY ${before} -> ${after}`,
      )
      await t.close()
    },
  },
  {
    keys: [K('F2')],
    async run(report) {
      const t = await desk('give')
      const tithe = '.fund[data-id="tithe"]'
      await t.page.click(tithe)
      await sleep(400)
      await t.page.fill('#amt', '50')
      await t.page.click('#amt-done')
      await sleep(600)
      const a = await focusIs(t, tithe)
      await t.page.click(tithe)
      await sleep(400)
      await t.page.click('[data-act="amt-remove"]')
      await sleep(600)
      const b = await focusIs(t, tithe)
      await go(t, 'gift', 600)
      await t.page.click('.sheet [data-act="again"]')
      await sleep(600)
      const c = await focusIs(t, '.lr')
      report(K('F2'), a && b && c, `${a} / ${b} / ${c}`)
      await t.close()
    },
  },
  {
    keys: [K('F4-phone'), K('F4-desk')],
    async run(report) {
      for (const kind of ['phone', 'desk'] as const) {
        const t = await at(kind === 'phone', 'gifts')
        const f = await box(t.page, '.filter')
        const b = await box(t.page, '.filter button')
        const top = b.y - f.y
        const bottom = f.y + f.h - (b.y + b.h)
        report(K(`F4-${kind}`), top >= 4 && bottom >= 4, `top ${top}px, bottom ${bottom}px`)
        await t.close()
      }
    },
  },
  {
    keys: [K('F6')],
    async run(report) {
      const t = await phone('amount')
      const offs: number[] = []
      for (const value of ['', '50', '800', '12000', '5000000.00']) {
        await t.page.fill('#amt', value)
        await sleep(80)
        offs.push(
          await t.page.evaluate(() => {
            const i = document.querySelector<HTMLInputElement>('#amt')
            const rm = i?.previousElementSibling
            const sheet = document.querySelector('.sheet')
            if (!i || !rm || !sheet) {
              throw new Error('no #amt with a previous sibling inside .sheet')
            }
            const sh = sheet.getBoundingClientRect()
            // The drawn text, measured in a span with the field's own font, tracking and numerals.
            const s = getComputedStyle(i)
            const m = document.createElement('span')
            m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'
            for (const k of [
              'fontFamily',
              'fontSize',
              'fontWeight',
              'letterSpacing',
              'fontVariantNumeric',
              'fontFeatureSettings',
            ] as const) {
              m.style[k] = s[k]
            }
            m.textContent = i.value || i.placeholder
            document.body.append(m)
            const text = m.getBoundingClientRect().width
            m.remove()
            const ir = i.getBoundingClientRect()
            const { left } = rm.getBoundingClientRect()
            return Math.round(((left + ir.left + text) / 2 - (sh.left + sh.width / 2)) * 10) / 10
          }),
        )
      }
      report(
        K('F6'),
        offs.every((o) => Math.abs(o) <= 2),
        offs.join(', '),
      )
      await t.close()
    },
  },
  {
    keys: [K('F11')],
    async run(report) {
      const t = await desk('gifts')
      const xs = await t.page.evaluate(() => [
        ...new Set(
          [...document.querySelectorAll('.g-what .grow')].map((g) =>
            Math.round(g.getBoundingClientRect().left),
          ),
        ),
      ])
      report(K('F11'), xs.length === 1, xs.join(', ') || 'no .g-what .grow')
      await t.close()
    },
  },
  {
    keys: [K('F12')],
    async run(report) {
      const t = await desk('overview')
      const hs = await t.page.evaluate(() =>
        [...document.querySelectorAll('.ov-grid .sec')].map(
          (s) => s.getBoundingClientRect().height,
        ),
      )
      report(K('F12'), hs.length > 1 && new Set(hs).size === 1, hs.join(', ') || 'no .ov-grid .sec')
      await t.close()
    },
  },
  {
    keys: [K('F14')],
    async run(report) {
      const t = await desk('give')
      const ls = await t.page.evaluate(() => {
        const b = document.querySelector('.btn')
        return b ? getComputedStyle(b).letterSpacing : 'no .btn'
      })
      report(K('F14'), ls !== 'normal' && Number.parseFloat(ls) < 0, ls)
      await t.close()
    },
  },
  {
    keys: [K('F15')],
    async run(report) {
      const t = await phone('give')
      await t.page.tap(linkTo('.tabs', 'overview'))
      await sleep(30)
      const op = await t.page.evaluate(() => {
        const p = document.querySelector('#main > .page')
        return p ? getComputedStyle(p).opacity : 'no #main > .page'
      })
      report(K('F15'), op === '1', `opacity at 30ms ${op}`)
      await t.close()
    },
  },
  {
    // The React app loads Analytics' data before it paints the page, so the read waits for the
    // page to arrive (or it would pass on an empty page), then reads at once.
    keys: [K('MF8')],
    async run(report) {
      const t = await desk('give')
      await t.page.click(linkTo('.side', 'analytics'))
      await t.page.waitForFunction(
        () =>
          location.pathname.startsWith('/analytics') &&
          document.querySelector('[data-an]') !== null,
        null,
        { timeout: 8000 },
      )
      await sleep(20)
      const last = await t.page.evaluate(() =>
        Math.max(
          0,
          ...document
            .getAnimations()
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => {
              const timing = a.effect?.getComputedTiming()
              return Number(timing?.duration ?? 0) + (timing?.delay ?? 0)
            }),
        ),
      )
      report(K('MF8'), last <= 320, `last ends at ${Math.round(last)}ms`)
      await t.close()
    },
  },
  {
    // The probes use the prototype's class names, which the React CSS keeps (ARCH section 1).
    keys: [K('MF10'), K('MF11')],
    async run(report) {
      const t = await desk('gifts')
      const v = await t.page.evaluate(() => {
        const probe = (html: string, sel: string) => {
          const d = document.createElement('div')
          d.innerHTML = html
          document.body.append(d)
          const el = d.querySelector(sel)
          // A computed style reads empty once its element leaves the document, so read it first.
          const s = el ? getComputedStyle(el) : null
          const read = s ? `${s.transitionProperty} ${s.transitionDuration}` : ''
          d.remove()
          return read
        }
        const tab = document.querySelector('.tabs a')
        const lives = [...document.querySelectorAll('.live')]
        return {
          code: probe('<span class="code"><span></span></span>', 'span span'),
          lives: lives.length,
          loops: lives
            .map(
              (l) =>
                `${getComputedStyle(l, '::after').animationName} ${getComputedStyle(l, '::after').animationIterationCount} / ${getComputedStyle(l).animationName} ${getComputedStyle(l).animationIterationCount}`,
            )
            .join(', '),
          tabs: tab ? getComputedStyle(tab).transitionDuration : 'no .tabs a',
          track: probe('<span class="track"><i></i></span>', 'i'),
        }
      })
      const dead = v.track.includes('width') || v.code.includes('box-shadow') || v.tabs !== '0s'
      report(
        K('MF10'),
        !dead,
        `transitions: .track i "${v.track}" (want no width), .code span "${v.code}" (want no box-shadow), .tabs a ${v.tabs} (want 0s)`,
      )
      report(
        K('MF11'),
        v.lives > 0 && !v.loops.includes('infinite'),
        v.lives > 0 ? v.loops : 'no .live on Gifts (the demo has a pending gift)',
      )
      await t.close()
    },
  },
  {
    keys: [K('W1')],
    async run(report) {
      const t = await phone('review')
      const bg = () =>
        t.page.evaluate(() => {
          const pay = document.querySelector('[data-act="pay"]')
          return pay ? getComputedStyle(pay).backgroundColor : 'no [data-act="pay"]'
        })
      const before = await bg()
      await t.page.click('[data-act="pay"]')
      await sleep(100)
      const after = await bg()
      report(K('W1'), before === after, `${before} -> ${after}`)
      await t.close()
    },
  },
  {
    // Rewritten: the React route table (no system page), both widths.
    keys: [K('R1')],
    async run(report) {
      const bad: string[] = []
      let n = 0
      for (const route of ROUTE_NAMES) {
        for (const kind of ['phone', 'desk'] as const) {
          const t =
            kind === 'phone' ? await phone(route, { wait: 500 }) : await desk(route, { wait: 500 })
          const empty = await t.page.evaluate(
            () => (document.querySelector('#main')?.children.length ?? 0) === 0,
          )
          if (t.errors.length > 0 || empty) {
            bad.push(`${route}@${kind}:${t.errors[0] ?? 'empty #main'}`)
          }
          n += 1
          await t.close()
        }
      }
      report(K('R1'), bad.length === 0, bad.join(' | ') || `${n} of ${n}`)
    },
  },
]
