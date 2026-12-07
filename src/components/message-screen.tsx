import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { cx } from '#/styles/cx'

import { FooterCopyright } from './footer-copyright'
import { HeaderLogo } from './header-logo'
import { buttonVariants } from './ui/button'

const badgeTones = {
  confirming: 'bg-confirming-tint text-confirming',
  missed: 'bg-missed-tint text-missed',
  neutral: 'bg-raised text-fg',
}

interface MessageProps {
  badge: ReactNode
  lead: ReactNode
  title: string
  tone: keyof typeof badgeTones
}

/** A centred badge, title and lead: what happened, in a sentence. */
export function Message(props: MessageProps) {
  const { badge, lead, title, tone } = props
  return (
    <div className="flex flex-col items-center gap-3.5 px-3 py-6 text-center">
      <span
        className={cx(
          'flex size-16 animate-pop items-center justify-center rounded-full',
          badgeTones[tone],
        )}
      >
        {badge}
      </span>
      <h1 className="mt-1 animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
        {title}
      </h1>
      <p className="max-w-80 animate-rise text-pretty text-fg-secondary [animation-delay:180ms]">
        {lead}
      </p>
    </div>
  )
}

/** A whole page that says what happened and offers the way home. */
export function MessageScreen(props: MessageProps) {
  return (
    <div className="flex min-h-dvh flex-col px-4">
      <HeaderLogo />
      <main className="flex flex-1 flex-col justify-center pb-10">
        <Message {...props} />
      </main>
      <div className="flex animate-rise flex-col gap-1 pb-2 [animation-delay:240ms]">
        <Link className={cx(buttonVariants.main, 'w-full')} replace to="/">
          Go home
        </Link>
        <FooterCopyright />
      </div>
    </div>
  )
}
