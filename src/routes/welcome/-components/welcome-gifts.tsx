import { useState } from 'react'

import { FundDot } from '#/components/fund-mark'
import { Button } from '#/components/ui/button'
import { funds } from '#/core/brand/funds'
import { createCurrencyFormatter, createDateFormatter } from '#/core/formatters'
import type { EarlierGift } from '#/modules/account'
import { earlierTotal, useUpdateUserMutation } from '#/modules/account'

import type { Choice } from './welcome-done'

const ringgit = createCurrencyFormatter({ showSymbol: true })
const day = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })
const fundOf = (name: string) => funds.find((fund) => fund === name.toLowerCase())

export function totalOf(gifts: readonly EarlierGift[]) {
  return ringgit.format(earlierTotal(gifts))
}

/** Shows the gifts the donor made as a guest, and asks whether their history counts them. */
export function WelcomeGifts(props: {
  email: string
  gifts: readonly EarlierGift[]
  onChosen: (choice: Exclude<Choice, 'none'>) => void
}) {
  const { email, gifts, onChosen } = props
  const [saving, setSaving] = useState<Exclude<Choice, 'none'> | null>(null)
  const [failed, setFailed] = useState(false)
  const updateUser = useUpdateUserMutation()
  const total = totalOf(gifts)

  const choose = async (choice: Exclude<Choice, 'none'>) => {
    if (saving !== null) {
      return
    }
    setSaving(choice)
    setFailed(false)
    const res = await updateUser
      .mutateAsync({ journey: choice === 'show' ? 'migrate' : 'start_fresh' })
      .catch(() => null)
    setSaving(null)
    // A signed-out caller is already on its way to login.
    if (res === undefined) {
      return
    }
    if (res?.type === 'SUCCESS') {
      onChosen(choice)
    } else {
      setFailed(true)
    }
  }

  const count = `${gifts.length.toString()} ${gifts.length === 1 ? 'gift' : 'gifts'}`
  const show = `Show my ${gifts.length.toString()} earlier ${gifts.length === 1 ? 'gift' : 'gifts'}`

  return (
    <>
      <h1 className="text-display text-balance">Show your earlier gifts?</h1>
      <p className="sub lead">
        We found {count} you made as a guest with <b>{email}</b>, {total} in all.
      </p>

      <section aria-label="Gifts made as a guest" className="card rows px-4">
        {gifts.map((gift) => (
          <div className="flex items-center gap-3 py-3" key={gift.id}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-medium">{day.format(gift.createdAt)}</span>
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                {gift.items.map((item) => {
                  const fund = fundOf(item.fundName)
                  return (
                    <span
                      className="flex items-center gap-1.5 text-small text-fg-secondary"
                      key={item.fundName}
                    >
                      {fund !== undefined && <FundDot fund={fund} />}
                      {item.fundName} {ringgit.format(item.amount)}
                    </span>
                  )
                })}
              </span>
            </div>
            <span className="font-medium whitespace-nowrap">{ringgit.format(gift.amount)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="font-medium">Total</span>
          <span className="text-title whitespace-nowrap">{total}</span>
        </div>
      </section>

      <p className="mt-4 text-small text-pretty text-fg-secondary">
        Show them and they count in your history and yearly totals. Leave them out and your history
        begins with your next gift. Nothing is moved or deleted either way.
      </p>

      {failed && (
        <p className="mt-4 text-small text-error" role="alert">
          We couldn’t save your choice. Try again in a moment.
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2">
        <Button
          block
          onClick={() => void choose('show')}
          variant="main"
          waiting={saving === 'show' && show}
        >
          {show}
        </Button>
        <Button
          block
          onClick={() => void choose('leave_out')}
          variant="second"
          waiting={saving === 'leave_out' && 'Leave them out'}
        >
          Leave them out
        </Button>
      </div>
    </>
  )
}
