import { createFileRoute, useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { Sheet } from '#/components/ui/sheet'
import type { Fund } from '#/core/brand/funds'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { transactionQuery } from '#/modules/history'

import { GiftSheetBody } from './-components/gift-sheet'

// Give declares `giveFill` too (ARCH section 9); the two declarations are the same type, so they merge.
declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Integer cents by fund, for Give to fill in once on arrival. */
    giveFill?: Partial<Record<Fund, number>>
    /** The gift's sheet was opened from the gifts list, so closing it goes back there. */
    fromGifts?: true
  }
}

export const Route = createFileRoute('/(app)/transactions/$transactionId')({
  component: RouteComponent,

  async loader({ params, context }) {
    await context.queryClient.query({
      ...transactionQuery(params.transactionId),
      staleTime: 'static',
    })
  },
})

/**
 * The gift's sheet over the list. It leaves on its own clock: closing only sets `open`, and the
 * address changes once the exit has played.
 */
function RouteComponent() {
  const { transactionId } = Route.useParams()
  const { data: gift } = useSuspenseQueryDeferred(transactionQuery(transactionId))
  const {
    userSettings: { privacyMode },
  } = useAuthUser()
  const navigate = useNavigate()
  const router = useRouter()
  const fromGifts = useLocation({ select: (location) => location.state.fromGifts === true })
  const [open, setOpen] = useState(true)
  const giveAgain = useRef(false)
  const row = useRef<HTMLElement | null>(null)

  const close = () => {
    row.current = document.querySelector<HTMLElement>(`.g-row[data-id="${CSS.escape(gift.id)}"]`)
    setOpen(false)
  }

  return (
    <Sheet
      finalFocus={row}
      label="Gift details"
      onOpenChange={(next) => {
        if (!next) {
          close()
        }
      }}
      onOpenChangeComplete={(next) => {
        if (next) {
          return
        }
        if (giveAgain.current && gift.fill !== null) {
          void navigate({ replace: true, state: { giveFill: gift.fill }, to: '/' })
        } else if (fromGifts) {
          router.history.back()
        } else {
          void navigate({ replace: true, resetScroll: false, search: true, to: '/transactions' })
        }
      }}
      open={open}
    >
      <GiftSheetBody
        gift={gift}
        onAgain={() => {
          giveAgain.current = true
          close()
        }}
        onClose={close}
        privacyMode={privacyMode}
      />
    </Sheet>
  )
}
