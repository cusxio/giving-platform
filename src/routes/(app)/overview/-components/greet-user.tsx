import { useMemo } from 'react'

import { clientTz, now } from '#/core/date'
import type { User } from '#/modules/account'
import { cx } from '#/styles/cx'

interface GreetUserProps {
  className?: string
  user: Pick<User, 'firstName'>
}

export function GreetUser(props: GreetUserProps) {
  const { className, user } = props

  const greeting = useMemo(() => {
    const date = now(clientTz)
    const hour = date.getHours()

    if (hour >= 6 && hour < 12) {
      return 'Good morning'
    }
    if (hour >= 12 && hour < 17) {
      return 'Good afternoon'
    }
    if (hour >= 17 && hour < 20) {
      return 'Good evening'
    }
    if (hour >= 20 || hour < 6) {
      return 'Good night'
    }

    return 'Welcome back'
  }, [])

  return (
    <div className={cx('flex flex-col gap-1 lg:gap-1.5', className)}>
      <h1 className="text-display tracking-[-0.025em]">
        {(user.firstName ?? '') === '' ? greeting : `${greeting}, ${user.firstName}`}
      </h1>
      <p className="text-fg-secondary">Here is your giving at a glance.</p>
    </div>
  )
}
