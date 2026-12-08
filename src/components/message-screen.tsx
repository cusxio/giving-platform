import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { AppShell } from './app-shell'
import { Page } from './page'
import { buttonVariants } from './ui/button'

interface MessageProps {
  lead: ReactNode
  /** The glyph in the grey mark. */
  mark: ReactNode
  title: string
}

/** A grey mark, a title and a lead: what happened, in a sentence. Built like the receipt's top. */
export function Message(props: MessageProps) {
  const { lead, mark, title } = props
  return (
    <div className="flex flex-col items-center gap-3 pt-6 text-center">
      <span aria-hidden className="msg-mark">
        {mark}
      </span>
      <h1 className="text-display text-balance">{title}</h1>
      <p className="max-w-full text-pretty wrap-anywhere text-fg-secondary">{lead}</p>
    </div>
  )
}

/** A whole page on the bare shell that says what happened and offers the way home. */
export function MessageScreen(props: MessageProps) {
  return (
    <AppShell variant="bare">
      <Page className="flex flex-col gap-3" width="col">
        <Message {...props} />
        <Link className={`${buttonVariants.main} mt-3 w-full`} replace to="/">
          Go home
        </Link>
      </Page>
    </AppShell>
  )
}
