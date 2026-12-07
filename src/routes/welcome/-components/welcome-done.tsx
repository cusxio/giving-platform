import { Link } from '@tanstack/react-router'

import { ArrowRightIcon, CheckIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import type { FundSearch } from '#/routes/-hooks/fund-search'
import { cx } from '#/styles/cx'

/** What the donor chose for their guest gifts. `none` when they had none. */
export type Choice = 'leave_out' | 'none' | 'show'

export function WelcomeDone(props: {
  choice: Choice
  earlier: { count: number; total: string }
  firstName: string
  gift: FundSearch
}) {
  const { choice, earlier, firstName, gift } = props

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-2 text-center">
        <span className="flex size-18 animate-pop items-center justify-center rounded-full bg-went-tint text-went">
          <CheckIcon size={34} strokeWidth={2.2} />
        </span>
        <div className="flex animate-rise flex-col gap-2 [animation-delay:120ms]">
          <h1 className="text-[30px] leading-[1.15] font-medium tracking-[-0.025em]">
            You&apos;re all set, {firstName}
          </h1>
          <p className="text-balance text-fg-secondary">{lead(choice, earlier)}</p>
        </div>
      </div>

      <div className="animate-rise pt-8 [animation-delay:220ms]">
        <Link className={cx(buttonVariants.main, 'w-full')} search={gift} to="/">
          Continue to Give
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  )
}

function lead(choice: Choice, earlier: { count: number; total: string }) {
  if (choice === 'show') {
    const gifts = earlier.count === 1 ? 'gift' : 'gifts'
    return `Your ${earlier.count.toString()} earlier ${gifts}, ${earlier.total} in all, show in your history. You can change this in You.`
  }
  if (choice === 'leave_out') {
    return 'Your history starts with your next gift. You can show your earlier gifts in You whenever you like.'
  }
  return 'Your account is ready. Gifts you make while signed in show up in your overview.'
}
