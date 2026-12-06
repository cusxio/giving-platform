import { useState } from 'react'

import { FundDot } from '#/components/fund-mark'
import { buttonVariants } from '#/components/ui/button'
import { BusyRing } from '#/components/ui/spinner'
import { funds } from '#/core/brand/funds'
import { createCurrencyFormatter, createDateFormatter } from '#/core/formatters'
import type { EarlierGift } from '#/modules/account'
import { useUpdateUserMutation } from '#/modules/account'
import { cx } from '#/styles/cx'

import type { Choice } from './welcome-done'

const ringgit = createCurrencyFormatter({ showSymbol: true })
const day = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })
const fundOf = (name: string) => funds.find((fund) => fund === name.toLowerCase())

export function totalOf(gifts: readonly EarlierGift[]) {
  return ringgit.format(gifts.reduce((sum, gift) => sum + Math.round(gift.amount * 100), 0) / 100)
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

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="flex flex-col gap-2 px-1 pt-8 pb-6">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">
          Show your earlier gifts?
        </h1>
        <p className="text-pretty text-fg-secondary">
          We found {gifts.length} {gifts.length === 1 ? 'gift' : 'gifts'} you made as a guest with{' '}
          <span className="text-fg">{email}</span>, {total} in all.
        </p>
      </div>

      <section
        aria-label="Gifts made as a guest"
        className="overflow-hidden rounded-card border border-hairline bg-surface"
      >
        <ul>
          {gifts.map((gift) => (
            <li
              className="flex items-center gap-3 border-hairline px-4 py-3.5 not-first:border-t"
              key={gift.id}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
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
              <span className="font-medium">{ringgit.format(gift.amount)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between bg-well px-4 py-3.5">
          <span className="text-label text-fg-label uppercase">Total</span>
          <span className="text-title">{total}</span>
        </div>
      </section>

      <p className="mx-1 mt-4 text-small text-pretty text-fg-secondary">
        Show them and they count in your history and yearly totals. Leave them out and your history
        begins with your next gift. Nothing is moved or deleted either way, and you can change this
        whenever you like in You, with the switch{' '}
        <span className="text-fg">Show gifts I made before I had an account</span>.
      </p>

      {failed && (
        <p
          className="mt-4 animate-rise rounded-input bg-missed-tint px-3.5 py-3 text-small text-missed"
          role="alert"
        >
          We couldn&apos;t save your choice. Try again in a moment.
        </p>
      )}

      <div className="mt-auto flex flex-col gap-2 pt-7">
        <button
          aria-busy={saving === 'show'}
          className={cx(buttonVariants.main, 'w-full', saving === 'show' && 'opacity-85')}
          onClick={() => void choose('show')}
          type="button"
        >
          {saving === 'show' && <BusyRing />}
          Show my {gifts.length} earlier {gifts.length === 1 ? 'gift' : 'gifts'}
        </button>
        <button
          aria-busy={saving === 'leave_out'}
          className={cx(buttonVariants.second, 'w-full', saving === 'leave_out' && 'opacity-85')}
          onClick={() => void choose('leave_out')}
          type="button"
        >
          {saving === 'leave_out' && <BusyRing />}
          Leave them out
        </button>
      </div>
    </div>
  )
}
