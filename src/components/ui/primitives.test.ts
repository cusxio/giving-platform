import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FundDots, Track } from '../fund-mark'

import { Avatar, initialOf } from './avatar'
import { Badge } from './badge'
import { CloseButton } from './close-button'
import { FilterChips } from './filter-chips'
import { Masked } from './privacy-eye'
import { Segmented } from './segmented'
import { SwitchRow } from './switch-row'
import { YearPicker } from './year-picker'

const noop = () => {}

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(element)

describe("a donor's initial", () => {
  it('takes the first letter as a whole grapheme, upper-cased', () => {
    expect.hasAssertions()
    expect(initialOf('daniel Tan')).toBe('D')
    expect(initialOf('  émile')).toBe('É')
    expect(initialOf('𝒜da')).toBe('𝒜')
    expect(initialOf('👋 Wei')).toBe('W')
  })

  it('is empty for a name with no letter', () => {
    expect.hasAssertions()
    expect(initialOf('')).toBe('')
    expect(initialOf('1234')).toBe('')
  })
})

describe('the avatar', () => {
  it('shows the person glyph when the name has no letter', () => {
    expect.hasAssertions()
    expect(html(createElement(Avatar, { name: '' }))).toContain('<svg')
    expect(html(createElement(Avatar, { name: 'Daniel', size: 'big' }))).toBe(
      '<span aria-hidden="true" class="ava big">D</span>',
    )
  })
})

describe('a status badge', () => {
  it.each([
    ['success', 'went', 'Went through'],
    ['pending', 'confirming', 'Being confirmed'],
    ['held', 'confirming', 'Being confirmed'],
    ['failed', 'missed', 'Didn’t go through'],
    ['cancelled', 'missed', 'Didn’t go through'],
    ['refunded', 'quiet', 'Refunded'],
  ] as const)('reads %s as %s, "%s"', (status, tone, label) => {
    expect.hasAssertions()
    const markup = html(createElement(Badge, { status }))
    expect(markup).toContain(`class="badge ${tone}"`)
    expect(markup).toContain(label)
    expect(markup.includes('class="live"')).toBe(tone === 'confirming')
  })
})

describe('the segmented control', () => {
  it('presses the chosen option and moves the pill under it', () => {
    expect.hasAssertions()
    const markup = html(
      createElement(Segmented, {
        act: 'ov-view',
        label: 'View',
        onChange: noop,
        options: [
          { label: 'Each month', value: 'months' },
          { label: 'Running total', value: 'running' },
        ],
        value: 'running',
      }),
    )
    expect(markup).toContain('<fieldset aria-label="View" class="seg">')
    expect(markup).toContain('transform:translateX(100%);width:calc((100% - 4px) / 2)')
    expect(markup).toContain('aria-pressed="true" data-act="ov-view" data-v="running"')
    expect(markup).toContain('aria-pressed="false" data-act="ov-view" data-v="months"')
  })
})

describe('a switch row', () => {
  it('is one switch button with the track inside', () => {
    expect.hasAssertions()
    const markup = html(
      createElement(SwitchRow, {
        act: 'hide-switch',
        checked: true,
        hint: 'Shows RM ••• in place of every amount.',
        label: 'Hide amounts',
        onCheckedChange: noop,
      }),
    )
    expect(markup).toMatch(
      /^<button aria-checked="true" class="srow" data-act="hide-switch" role="switch"/u,
    )
    expect(markup).toContain('<small>Shows RM ••• in place of every amount.</small>')
    expect(markup).toContain('<span aria-hidden="true" class="switch"></span>')
  })
})

describe('the filter chips', () => {
  it('presses only the chosen chip', () => {
    expect.hasAssertions()
    const markup = html(
      createElement(FilterChips, {
        label: 'Fund',
        onChange: noop,
        options: [
          { label: 'All funds', value: 'all' },
          { label: 'Tithe', value: 'tithe' },
        ],
        value: 'tithe',
      }),
    )
    expect(markup).toContain('<fieldset aria-label="Fund" class="filter">')
    expect(markup.match(/aria-pressed="true"/gu)).toHaveLength(1)
    expect(markup).toContain('aria-pressed="true" data-v="tithe"')
  })
})

describe('the year picker', () => {
  it('is a combobox named by its label that shows the chosen option', () => {
    expect.hasAssertions()
    const markup = html(
      createElement(YearPicker, {
        label: 'Year',
        onChange: noop,
        options: [
          { label: 'All years', value: 'all' },
          { label: '2025', value: '2025' },
        ],
        value: 'all',
      }),
    )
    const trigger = markup.slice(0, markup.indexOf('>') + 1)
    expect(trigger).toMatch(/^<button /u)
    expect(trigger).toContain('role="combobox"')
    expect(trigger).toContain('aria-label="Year"')
    expect(markup).toContain('<span>All years</span>')
  })
})

describe('the close button', () => {
  it('names what it closes', () => {
    expect.hasAssertions()
    expect(html(createElement(CloseButton, { label: 'Close' }))).toMatch(
      /^<button aria-label="Close" class="xbtn" type="button">/u,
    )
  })
})

describe('a masked amount', () => {
  it('shows RM ••• while amounts are hidden', () => {
    expect.hasAssertions()
    expect(html(createElement(Masked, { children: 'RM 1,934.50', hidden: true }))).toBe(
      'RM\u00A0•••',
    )
    expect(html(createElement(Masked, { children: 'RM 1,934.50', hidden: false }))).toBe(
      'RM 1,934.50',
    )
  })
})

describe('fund marks', () => {
  it('overlaps a gift’s dots and fills a track to its share', () => {
    expect.hasAssertions()
    expect(html(createElement(FundDots, { funds: ['offering', 'tithe'] }))).toBe(
      '<span aria-hidden="true" class="dots"><span aria-hidden="true" class="dot bg-fund-offering"></span><span aria-hidden="true" class="dot bg-fund-tithe"></span></span>',
    )
    expect(html(createElement(Track, { fund: 'mission', share: 0.02 }))).toContain('width:2%')
  })
})
