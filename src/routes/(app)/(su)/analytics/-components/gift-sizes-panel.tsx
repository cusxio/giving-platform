import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, TH } from './card'
import { groupCount, isSmall } from './format'
import { BAND_LABELS, giftSizesTakeaway } from './period-readouts'

export function GiftSizesPanel(props: { giftSizes: Analytics['giftSizes'] }) {
  const { giftSizes } = props
  const empty = giftSizes.every((size) => size.gifts === 0)
  return (
    <Card aria-labelledby="sizes-title" className="flex flex-col overflow-hidden">
      <div className="flex flex-col gap-1.5 px-6 pt-6 pb-3">
        <h2 className="text-title" id="sizes-title">
          Gift sizes
        </h2>
        {!empty && <p className="text-pretty text-fg-secondary">{giftSizesTakeaway(giftSizes)}</p>}
      </div>
      {empty ? (
        <p className="px-6 py-8 text-center text-fg-secondary">No gifts in this period.</p>
      ) : (
        <div className="overflow-x-auto px-2">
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
                <tr className="text-right rule-t" key={size.band}>
                  <th
                    className="px-4 py-3 text-left font-normal whitespace-nowrap text-fg"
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
                      isSmall(size.priorGifts) ? 'text-fg-label' : 'text-fg',
                    )}
                  >
                    {groupCount(size.priorGifts)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <CardNote>
        A band with fewer than 10 gifts shows a dash. The same rule holds for every table on this
        page. A percent needs at least 10 behind it too.
      </CardNote>
    </Card>
  )
}
