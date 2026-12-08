// find-animation-opportunities step 4 (review/opps/check.js).
import type { Page } from 'playwright-core'

import { resetUser } from '../db.ts'
import type { Check } from '../lib.ts'
import { clientNav, desk, open, phone } from '../lib.ts'
import { HREF } from '../routes.ts'

const K = (id: string) => `opps/${id}`
const frame = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(resolve)
        })
      }),
  )
const focused = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement
    return a ? `${a.tagName}${a.id ? `#${a.id}` : ''}` : 'none'
  })
const savebarRuns = (page: Page) =>
  page.evaluate(() =>
    (document.querySelector('#savebar')?.getAnimations() ?? []).map(
      (a) => `${(a as CSSTransition).transitionProperty} ${String(a.effect?.getTiming().duration)}`,
    ),
  )

export const checks: Check[] = [
  {
    keys: [K('O1'), K('O2'), K('O3')],
    async run(report) {
      const t = await open('give', { options: phone(1) })
      const p = t.page
      await p.evaluate(() => {
        ;(globalThis as unknown as { chkRow: Element | null }).chkRow =
          document.querySelector('.lr')
      })
      await p.click('.lr')
      await frame(p)
      const r = await p.evaluate(() => {
        const row = document.querySelector('.lr')
        if (!row) {
          return null
        }
        const runs = document
          .getAnimations()
          .filter((a) => {
            const target = (a.effect as KeyframeEffect | null)?.target
            return target !== null && target !== undefined && row.contains(target) && target !== row
          })
          .map(
            (a) =>
              `${(a as CSSTransition).transitionProperty} ${String(a.effect?.getTiming().duration)}`,
          )
        const shown = [...row.querySelectorAll('.title > span')].find(
          (s) => !s.hasAttribute('aria-hidden'),
        )
        return {
          name: (shown ?? row.querySelector('.title'))?.textContent ?? '',
          pressed: row.getAttribute('aria-pressed'),
          runs,
          same: row === (globalThis as unknown as { chkRow: Element | null }).chkRow,
        }
      })
      report(
        K('O1'),
        r !== null &&
          r.same &&
          r.runs.some((x) => x.startsWith('opacity 220')) &&
          r.runs.some((x) => x.startsWith('transform 220')) &&
          r.name === 'Filled in below' &&
          r.pressed === 'true',
        r
          ? `row kept ${r.same}, pressed ${r.pressed}, read as "${r.name}", running: ${r.runs.join(', ') || 'none'}`
          : 'no .lr',
      )

      // Rewritten: the prototype compared its patched Give page with a full repaint. React has no
      // patch path, so the filled Give page must come back the same after a round trip to Gifts.
      await p.waitForTimeout(400)
      // A canonical walk of #main: tag, sorted attributes, and each run of text trimmed. The server
      // render and the client render differ only in React's <!-- --> text separators and in
      // attribute order, so comments are dropped and the text around them joined.
      const norm = () =>
        p.evaluate(() => {
          const walk = (el: Element): string => {
            const attrs = [...el.attributes]
              .filter((a) => a.name !== 'style' && !(a.name === 'tabindex' && a.value === '-1'))
              .map((a) => `${a.name}="${a.value}"`)
              // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
              .sort()
            const parts: string[] = []
            let text = ''
            const flush = () => {
              const trimmed = text.replaceAll(/\s+/gu, ' ').trim()
              if (trimmed !== '') {
                parts.push(trimmed)
              }
              text = ''
            }
            for (const node of el.childNodes) {
              if (node instanceof Element) {
                flush()
                parts.push(walk(node))
              } else if (node.nodeType === Node.TEXT_NODE) {
                text += node.textContent ?? ''
              }
            }
            flush()
            const tag = el.tagName.toLowerCase()
            return `<${[tag, ...attrs].join(' ')}>${parts.join('')}</${tag}>`
          }
          const main = document.querySelector('#main')
          return main ? walk(main) : ''
        })
      const before = await norm()
      await clientNav(p, HREF.gifts)
      await p.waitForTimeout(300)
      await clientNav(p, HREF.give)
      await p.waitForTimeout(500)
      const after = await norm()
      report(
        K('O2'),
        before !== '' && before === after,
        `Give after a round trip to Gifts ${before === after ? 'matches' : 'differs from'} Give before it (${before.length} / ${after.length} chars of canonical #main)`,
      )

      await p.focus('[data-act="clear"]')
      await p.keyboard.press('Enter')
      await p.waitForTimeout(100)
      const f = await p.evaluate(() => {
        const a = document.activeElement
        return a ? `${a.tagName}.${a.className.split(' ').join('.')}` : ''
      })
      report(K('O3'), f.includes('lr'), `focus after Clear: ${f}`)
      await t.close()
    },
  },
  {
    keys: [K('O4'), K('O5'), K('O8'), K('O6')],
    async run(report) {
      const t = await open('you', { options: desk() })
      const p = t.page
      try {
        await p.click('input[name=first]')
        await p.keyboard.type('x')
        await frame(p)
        const enter = await savebarRuns(p)
        await p.click('[data-act="name-discard"]')
        await frame(p)
        const exit = await savebarRuns(p)
        report(
          K('O4'),
          enter.includes('opacity 220') &&
            enter.includes('transform 220') &&
            exit.includes('opacity 160') &&
            exit.includes('transform 160'),
          `enter: ${enter.join(', ') || 'none'} | exit: ${exit.join(', ') || 'none'}`,
        )
        await p.waitForTimeout(300)
        const afterDiscard = await focused(p)
        await p.click('input[name=last]')
        await p.keyboard.type('y')
        await p.click('[data-act="name-save"]')
        await p.waitForTimeout(300)
        const afterSave = await focused(p)
        report(
          K('O5'),
          afterDiscard !== 'BODY' && afterSave !== 'BODY',
          `focus after Discard: ${afterDiscard}, after Save changes: ${afterSave}`,
        )
        const ease = await p.evaluate(() => {
          const el = document.querySelector('.grp-top .badge')
          return el ? getComputedStyle(el).animationTimingFunction : 'no badge'
        })
        report(K('O8'), ease === 'cubic-bezier(0.22, 1, 0.36, 1)', `Saved fade curve: ${ease}`)
        await p.click('input[name=first]')
        await p.keyboard.press('End')
        await p.keyboard.type('z')
        await p.keyboard.press('Enter')
        await p.waitForTimeout(300)
        const r = await p.evaluate(() => ({
          bar: document.querySelector<HTMLElement>('#savebar')?.hidden ?? null,
          name: document.querySelector<HTMLInputElement>('input[name=first]')?.value ?? '',
          saved: document.querySelector('.grp-top .badge') !== null,
        }))
        report(
          K('O6'),
          r.bar === true && r.saved && r.name.includes('z'),
          `Enter in First name: bar closed ${r.bar ?? 'no #savebar'}, Saved shown ${r.saved}, name "${r.name}"`,
        )
      } finally {
        await t.close()
        await resetUser('demo')
      }
    },
  },
  {
    keys: [K('O7')],
    async run(report) {
      const t = await open('code', { options: desk() })
      const n = await t.page.evaluate(() => {
        const a = [...document.querySelectorAll('a.linkish, button.linkish')].find(
          (x) => x.textContent?.trim() === 'Change email',
        )
        return a ? a.getClientRects().length : -1
      })
      report(
        K('O7'),
        n === 1,
        `Change email line boxes on desk: ${n === -1 ? 'no a.linkish "Change email"' : n}`,
      )
      await t.close()
    },
  },
]
