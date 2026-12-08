import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Card, Page, PageHead, Section, Well } from './page'

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(element)

describe('the page parts', () => {
  it('draw the prototype classes the browser checks select', () => {
    expect.hasAssertions()
    expect(html(createElement(Page, { children: 'x', width: 'mid' }))).toBe(
      '<div class="page mid">x</div>',
    )
    expect(html(createElement(PageHead, { title: 'Gifts' }))).toBe(
      '<div class="head"><h1 class="text-display text-balance">Gifts</h1></div>',
    )
    expect(
      html(
        createElement(Section, {
          action: createElement('a', { className: 'linkish' }, 'See all'),
          children: 'rows',
          label: 'Recent gifts',
        }),
      ),
    ).toBe(
      '<section aria-label="Recent gifts"><div class="sec"><h2 class="text-label text-fg-label uppercase">Recent gifts</h2><a class="linkish">See all</a></div>rows</section>',
    )
    expect(html(createElement(Card, { rows: true }))).toBe('<div class="card rows"></div>')
    expect(html(createElement(Well))).toBe('<div class="well"></div>')
  })
})
