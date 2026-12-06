import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, TH } from './card'
import { groupCount, isSmall } from './format'
import { BAND_LABELS, giftSizesTakeaway } from './period-readouts'

export function GiftSizesPanel(props: { giftSizes: Analytics['giftSizes'] }) {
  const { giftSizes } = props
  return (
    <Card aria-labelledby="sizes-title" className="flex flex-col overflow-hidden" delay={280}>
      <div className="flex flex-col gap-1.5 px-6 pt-5.5 pb-2.5">
        <h2 className="text-title" id="sizes-title">
          Gift sizes
        </h2>
        <p className="text-pretty text-fg-secondary">{giftSizesTakeaway(giftSizes)}</p>
      </div>
      <div className="px-2">
        <table className="w-full border-collapse tabular-nums">
          <thead>
            <tr className="text-right">
              <th className={cx(TH, 'text-left')} scope="col">
                Size
              </th>
              <th className={TH} scope="col">
                Gifts
              </th>
              <th className={TH} scope="col">
                Same days last year
              </th>
            </tr>
          </thead>
          <tbody>
            {giftSizes.map((size) => (
              <tr className="border-t border-hairline text-right" key={size.band}>
                <th
                  className="px-4 py-3 text-left font-normal whitespace-nowrap text-fg-chip"
                  scope="row"
                >
                  {BAND_LABELS[size.band]}
                </th>
                <td
                  className={cx(
                    'px-4 py-3 whitespace-nowrap',
                    isSmall(size.gifts) ? 'text-fg-label' : 'font-medium',
                  )}
                >
                  {groupCount(size.gifts)}
                </td>
                <td
                  className={cx(
                    'px-4 py-3 whitespace-nowrap',
                    isSmall(size.priorGifts) ? 'text-fg-label' : 'text-fg-chip',
                  )}
                >
                  {groupCount(size.priorGifts)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CardNote>
        A band with fewer than 10 gifts shows a dash. The same rule holds for every table on this
        page. A percent needs at least 10 behind it too.
      </CardNote>
    </Card>
  )
}
