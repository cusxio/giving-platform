import { Link } from '@tanstack/react-router'

import { ArrowRightIcon, CheckIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import type { FundSearch } from '#/routes/-hooks/fund-search'

/** What the donor chose for their guest gifts. `none` when they had none. */
export type Choice = 'leave_out' | 'none' | 'show'

/** The end of the welcome steps, drawn like the receipt: the ring, the title, the way on. */
export function WelcomeDone(props: {
  choice: Choice
  earlier: { count: number; total: string }
  firstName: string
  gift: FundSearch
}) {
  const { choice, earlier, firstName, gift } = props

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span aria-hidden className="done-mark">
        <CheckIcon />
      </span>
      <h1 className="text-display text-balance">You’re all set, {firstName}</h1>
      <p className="max-w-full text-pretty wrap-anywhere text-fg-secondary">
        {lead(choice, earlier)}
      </p>
      <Link className={`${buttonVariants.main} mt-3 w-full`} search={gift} to="/">
        Continue to Give
        <ArrowRightIcon />
      </Link>
    </div>
  )
}

function lead(choice: Choice, earlier: { count: number; total: string }) {
  if (choice === 'show') {
    const gifts = earlier.count === 1 ? 'gift' : 'gifts'
    return `Your ${earlier.count.toString()} earlier ${gifts}, ${earlier.total} in all, show in your history.`
  }
  if (choice === 'leave_out') {
    return 'Your history starts with your next gift.'
  }
  return 'Your account is ready. Gifts you make while signed in show up in your overview.'
}
