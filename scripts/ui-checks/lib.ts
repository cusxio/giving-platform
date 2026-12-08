// The browser side of the checks: launch Chrome, open a React route at a phone or desk size as a
// fixture user, and the helpers the prototype harnesses shared (touch drags, the animation recorder,
// forced pseudo-classes, the eGHL pay stub).
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

import type {
  Browser,
  BrowserContext,
  BrowserContextOptions,
  CDPSession,
  Page,
} from 'playwright-core'
import { chromium } from 'playwright-core'

import type { CaseName } from './fixture-data.ts'
import type { RouteName } from './routes.ts'
import { ROUTES, receiptPath } from './routes.ts'
import { sessionCookie } from './session.ts'

export const BASE = (process.env.UI_CHECKS_URL ?? 'http://localhost:3003').replace(/\/$/u, '')

export const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

/** One check's verdict. `key` is `<reviewer>/<id>`, unique across reviewers. */
type Report = (key: string, ok: boolean, detail: string) => void

export interface Check {
  keys: readonly string[]
  run: (report: Report) => Promise<void>
}

let browser: Browser | undefined
const live = new Set<BrowserContext>()

// The prototype harness ran playwright-core 1.65.2 against this cached Chrome for Testing build;
// playwright's own default would look for a headless shell the machine may not have.
const CACHED_CHROME = join(
  homedir(),
  'Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
)

export async function launch() {
  const executablePath =
    process.env.CHROME ?? (existsSync(CACHED_CHROME) ? CACHED_CHROME : undefined)
  browser = await chromium.launch(executablePath === undefined ? {} : { executablePath })
}

// A context can hang on close (one torn down mid-navigation did), so a close waits this long at most.
const CLOSE_MS = 5000

/** Settles when `work` does or after `ms`, whichever is first, and never rejects. */
async function bounded(work: Promise<unknown>, ms: number) {
  let timer: NodeJS.Timeout | undefined
  await Promise.race([
    work.catch(() => {}),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, ms)
    }),
  ])
  clearTimeout(timer)
}

/** Closes what a check left open, so a throw mid-check never leaks a context into the next. */
export async function closeLeftovers() {
  await Promise.all([...live].map((ctx) => bounded(ctx.close(), CLOSE_MS)))
  live.clear()
}

export async function shutdown() {
  await closeLeftovers()
  await bounded(browser?.close() ?? Promise.resolve(), CLOSE_MS)
}

export interface PageOptions {
  /** Who is signed in on signed-in routes. Default demo, the staff donor. */
  as?: CaseName
  /** Extra script run before the page's own, as a string of source. */
  init?: string
  insets?: { bottom: number; left: number; right: number; top: number }
  /** CDP media features, such as prefers-contrast or prefers-reduced-transparency. */
  media?: { name: string; value: string }[]
  /** Context options for this check, as its reviewer set them (viewport, DPR, touch, motion). */
  options: BrowserContextOptions
  /** Install the animation recorder (`drain`). */
  record?: boolean
  /** The browser's default font size (CDP Page.setFontSizes). */
  fontSize?: number
}

export interface Tab {
  as: CaseName
  cdp: CDPSession
  close: () => Promise<void>
  ctx: BrowserContext
  /** Uncaught page errors, in order. */
  errors: string[]
  page: Page
}

/** A phone at the given DPR: 390x844, touch, mobile. Pass `{ reducedMotion: 'reduce' }` for reduced motion. */
export const phone = (dpr: number, extra: BrowserContextOptions = {}): BrowserContextOptions => ({
  deviceScaleFactor: dpr,
  hasTouch: true,
  isMobile: true,
  viewport: { height: 844, width: 390 },
  ...extra,
})

export const desk = (dpr = 1, extra: BrowserContextOptions = {}): BrowserContextOptions => ({
  deviceScaleFactor: dpr,
  viewport: { height: 800, width: 1280 },
  ...extra,
})

// The prototype waited 1100ms between Pay and the receipt. The stub holds Pay's server call
// (startContribution) that long, then answers every eGHL request at once with a redirect to a
// fixture receipt, so nothing reaches eGHL. Holding the eGHL navigation instead blocks
// page.evaluate while it is pending.
const PAY_HOLD_MS = 1100
const EGHL = /e-ghl\.com/u
const SERVER_FN = /\/_serverFn\/(?<id>[^/?]+)/u

/** In dev, a server function's id is base64url JSON naming its file and export. */
function isStartContribution(url: string) {
  const id = SERVER_FN.exec(url)?.groups?.id
  return (
    id !== undefined &&
    Buffer.from(id, 'base64url').toString().includes('"export":"startContribution_')
  )
}

export async function tab(opts: PageOptions): Promise<Tab> {
  if (browser === undefined) {
    throw new Error('launch() first')
  }
  const ctx = await browser.newContext(opts.options)
  live.add(ctx)
  const as = opts.as ?? 'demo'
  if (opts.record === true) {
    await ctx.addInitScript(RECORDER)
  }
  if (opts.init !== undefined) {
    await ctx.addInitScript(opts.init)
  }
  const page = await ctx.newPage()
  page.setDefaultTimeout(4000)
  page.setDefaultNavigationTimeout(30_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  // A check may close its tab while the call is held; then there is nothing left to answer.
  await ctx.route(
    (url) => isStartContribution(url.href),
    async (route) => {
      const response = await route.fetch().catch(() => null)
      if (response === null) {
        await route.abort().catch(() => {})
        return
      }
      await sleep(PAY_HOLD_MS)
      await route.fulfill({ response }).catch(() => {})
    },
  )
  await ctx.route(EGHL, (route) =>
    route.fulfill({ headers: { location: BASE + receiptPath(as) }, status: 302 }),
  )

  const cdp = await ctx.newCDPSession(page)
  if (opts.insets) {
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: opts.insets })
  }
  if (opts.media) {
    const motion = opts.options.reducedMotion === 'reduce'
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [
        ...opts.media,
        ...(motion ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : []),
      ],
    })
  }
  if (opts.fontSize !== undefined) {
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: opts.fontSize } })
  }
  const close = async () => {
    live.delete(ctx)
    await bounded(ctx.close(), CLOSE_MS)
  }
  return { as, cdp, close, ctx, errors, page }
}

/**
 * Opens a prototype route in the tab: signs the context in or out as the route needs, loads the
 * React URL, waits for hydration and fonts, then `settle` ms (the prototype checks' own wait).
 */
export async function go(t: Tab, route: RouteName, settle = 700) {
  const entry = ROUTES[route]
  await goto(t, entry.path(t.as), settle, entry.signedOut !== true)
}

/** Loads a path signed in as the tab's user (or signed out), then waits as `go` does. */
export async function goto(t: Tab, path: string, settle = 700, signedIn = true) {
  await (signedIn
    ? t.ctx.addCookies([await sessionCookie(t.as, BASE)])
    : t.ctx.clearCookies({ name: '__session' }))
  await t.page.goto(BASE + path, { waitUntil: 'load' })
  await hydrated(t.page)
  await sleep(settle)
}

/** Waits until React owns the document and the fonts are in (at most 3s for the fonts). */
async function hydrated(page: Page) {
  await page
    .waitForFunction(
      () => Object.keys(document.body).some((key) => key.startsWith('__reactFiber')),
      null,
      { timeout: 15_000 },
    )
    .catch(() => {})
  await page.evaluate(() =>
    Promise.race([
      document.fonts.ready,
      new Promise((resolve) => {
        setTimeout(resolve, 3000)
      }),
    ]),
  )
}

export async function open(route: RouteName, opts: PageOptions & { wait?: number }) {
  const t = await tab(opts)
  await go(t, route, opts.wait)
  return t
}

/**
 * Moves the app to `path` the way a link would, without a document load: the router listens for
 * popstate. The prototype checks set `location.hash` for the same effect.
 */
export async function clientNav(page: Page, path: string) {
  await page.evaluate((to) => {
    // TanStack history numbers its entries under this key; a forward step is the last one plus one.
    const key = '__TSR_index'
    const state = history.state as null | Record<string, number | undefined>
    const index = state?.[key] ?? 0
    history.pushState({ [key]: index + 1 }, '', to)
    dispatchEvent(new PopStateEvent('popstate', { state: { [key]: index + 1 } }))
  }, path)
}

export const raf = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(resolve)
      }),
  )

export interface Box {
  h: number
  w: number
  x: number
  y: number
}

export const rect = (page: Page, selector: string) =>
  page.evaluate((sel): Box | null => {
    const el = document.querySelector(sel)
    if (!el) {
      return null
    }
    const r = el.getBoundingClientRect()
    return { h: r.height, w: r.width, x: r.x, y: r.y }
  }, selector)

/** Like `rect`, but a missing element throws with its selector, so the check fails with a reason. */
export async function box(page: Page, selector: string): Promise<Box> {
  const r = await rect(page, selector)
  if (r === null) {
    throw new Error(`no ${selector}`)
  }
  return r
}

/** Throws `no <selector>` when nothing matches, so a check that would pass on an empty page fails. */
export async function need(page: Page, selector: string) {
  if ((await page.$(selector)) === null) {
    throw new Error(`no ${selector}`)
  }
}

export const hasSheet = (page: Page) =>
  page.evaluate(() => document.querySelector('#layer .sheet') !== null)

// A touch through CDP, so the page sees pointerType touch.
export const touch = (
  cdp: CDPSession,
  type: 'touchEnd' | 'touchMove' | 'touchStart',
  x = 0,
  y = 0,
) =>
  cdp.send('Input.dispatchTouchEvent', { touchPoints: type === 'touchEnd' ? [] : [{ x, y }], type })

export async function drag(
  cdp: CDPSession,
  from: { x: number; y: number },
  to: { x: number; y: number },
  steps: number,
  ms: number,
  each?: (step: number) => Promise<void>,
) {
  await touch(cdp, 'touchStart', from.x, from.y)
  for (let index = 1; index <= steps; index += 1) {
    await touch(
      cdp,
      'touchMove',
      from.x + ((to.x - from.x) * index) / steps,
      from.y + ((to.y - from.y) * index) / steps,
    )
    await sleep(ms / steps)
    if (each) {
      await each(index)
    }
  }
}

/** A tap on a phone, a click on a desk. */
export async function press(page: Page, onPhone: boolean, selector: string) {
  const loc = page.locator(selector).first()
  await (onPhone ? loc.tap() : loc.click())
}

/** Forces a pseudo-class (`active`, `hover`) on the first match through CDP. Returns a release. */
export async function forcePseudo(cdp: CDPSession, selector: string, classes: string[]) {
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector })
  if (nodeId === 0) {
    throw new Error(`no ${selector}`)
  }
  await cdp.send('CSS.forcePseudoState', { forcedPseudoClasses: classes, nodeId })
  return () => cdp.send('CSS.forcePseudoState', { forcedPseudoClasses: [], nodeId })
}

/** WCAG contrast of two rgb() strings or [r, g, b] triples. */
export function contrast(a: number[], b: number[]) {
  const channel = (value: number) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const lum = ([r = 0, g = 0, b2 = 0]: number[]) =>
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b2)
  const x = Math.max(lum(a), lum(b))
  const y = Math.min(lum(a), lum(b))
  return (x + 0.05) / (y + 0.05)
}

export const rgb = (css: string) => (css.match(/[\d.]+/gu) ?? []).slice(0, 3).map(Number)

// The recorder: one init script that polls document.getAnimations() every frame and logs each new
// Animation once, with its timing as the engine resolved it. It merges the remove, choreo and opps
// harnesses' recorders. The prototype's shadow-root patch is gone (React has no shadow root).
const RECORDER = `(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const seen = new WeakSet();
  window.chkMotion = [];
  window.chkMotionEls = [];
  const poll = () => {
    const now = performance.now();
    document.getAnimations().forEach((a) => {
      if (seen.has(a)) return;
      seen.add(a);
      const eff = a.effect, tm = eff.getComputedTiming(), kf = eff.getKeyframes ? eff.getKeyframes() : [];
      const skip = ['offset', 'computedOffset', 'easing', 'composite'];
      const props = [...new Set(kf.flatMap((k) => Object.keys(k).filter((p) => !skip.includes(p))))];
      const ease = a.transitionProperty ? eff.getTiming().easing : (kf.map((k) => k.easing).find((e) => e && e !== 'linear') || eff.getTiming().easing);
      const start = a.startTime != null ? a.startTime : now;
      window.chkMotionEls.push(eff.target);
      window.chkMotion.push({
        kind: a.constructor.name,
        name: a.animationName || a.transitionProperty || a.id || '',
        pseudo: eff.pseudoElement || '',
        start: Math.round(start), delay: Math.round(tm.delay), duration: Math.round(tm.duration),
        iterations: tm.iterations,
        ease, props,
        moves: kf.some((k) => k.transform && k.transform !== 'none'),
      });
    });
    raf(poll);
  };
  raf(poll);
})()`

export interface Motion {
  delay: number
  duration: number
  ease: string
  /** For each selector given to drain: the target matches it. */
  is: Record<string, boolean>
  /** For each selector given to drain: the target or an ancestor matches it. */
  in: Record<string, boolean>
  /** The target sits in the page's #main. */
  inMain: boolean
  iterations: number
  kind: string
  /** A keyframe sets a transform other than none. */
  moves: boolean
  name: string
  props: string[]
  pseudo: string
  /** A short signature, tag.class[data-act=v], for the detail line. */
  sig: string
  start: number
}

/** The logged animations that pass `keep`. */
export async function drainWhere(
  page: Page,
  keep: (motion: Motion) => boolean,
  selectors: Record<string, string> = {},
) {
  const list = await drain(page, selectors)
  return list.filter((motion) => keep(motion))
}

/** Every animation logged since the last drain, with its target tested against `selectors`. */
export function drain(page: Page, selectors: Record<string, string> = {}): Promise<Motion[]> {
  return page.evaluate((sels) => {
    const w = globalThis as unknown as {
      chkMotion: Omit<Motion, 'in' | 'inMain' | 'is' | 'sig'>[]
      chkMotionEls: (Element | null)[]
    }
    const out = w.chkMotion.map((record, index) => {
      const el = w.chkMotionEls[index] ?? null
      const is: Record<string, boolean> = {}
      const within: Record<string, boolean> = {}
      for (const [key, sel] of Object.entries(sels)) {
        is[key] = el?.matches(sel) ?? false
        within[key] = el?.closest(sel) !== null && el !== null
      }
      const cls =
        el && typeof el.className === 'string' ? el.className.trim().split(/\s+/u).slice(0, 3) : []
      const act =
        el instanceof HTMLElement && el.dataset.act !== undefined ? `[${el.dataset.act}]` : ''
      const sig = el
        ? `${el.tagName.toLowerCase()}${cls.length > 0 ? `.${cls.join('.')}` : ''}${act}`
        : '?'
      return { ...record, in: within, inMain: (el?.closest('#main') ?? null) !== null, is, sig }
    })
    w.chkMotion.length = 0
    w.chkMotionEls.length = 0
    return out
  }, selectors)
}
